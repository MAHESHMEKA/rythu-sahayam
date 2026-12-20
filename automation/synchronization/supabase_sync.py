"""Dry-run reporting and live Supabase PostgREST backend synchronization."""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any

import httpx

from automation.config import AutomationConfig
from automation.models import (
    DiffChange,
    EvidenceRecord,
    ExtractedSchemeCandidate,
    FetchedDocument,
    PublicationRecommendation,
    SourceConfig,
    SyncJobReport,
    TranslationCandidate,
    TranslationStatus,
    utc_now_iso,
)

logger = logging.getLogger(__name__)

SOURCE_TYPE_MAP = {
    "national_portal": "portal",
    "official_api": "api",
    "ministry_portal": "portal",
    "state_portal": "portal",
    "state_gazette": "gazette",
    "central_gazette": "gazette",
    "press_release": "press_release",
    "department_circular": "department_circular",
    "pdf_repository": "pdf_repository",
    "portal": "portal",
    "api": "api",
    "gazette": "gazette",
}

RELIABILITY_TIER_MAP = {
    1: "tier_1_official",
    2: "tier_2_aggregator",
    3: "tier_3_advisory",
}


class SupabaseRestClient:
    """Minimal Supabase PostgREST HTTP client authenticated via SUPABASE_SECRET_KEY."""

    def __init__(
        self,
        supabase_url: str,
        secret_key: str,
        *,
        timeout_seconds: float = 15.0,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        self.rest_base = f"{supabase_url.rstrip('/')}/rest/v1"
        self.headers = {
            "apikey": secret_key,
            "Authorization": f"Bearer {secret_key}",
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        }
        self.timeout_seconds = timeout_seconds
        self._transport = transport

    def _request(
        self,
        method: str,
        table: str,
        *,
        params: dict[str, str] | None = None,
        json_body: Any = None,
        extra_headers: dict[str, str] | None = None,
    ) -> list[dict[str, Any]]:
        url = f"{self.rest_base}/{table}"
        headers = dict(self.headers)
        if extra_headers:
            headers.update(extra_headers)
        with httpx.Client(timeout=self.timeout_seconds, transport=self._transport) as client:
            resp = client.request(method, url, params=params, json=json_body, headers=headers)
            resp.raise_for_status()
            if not resp.text.strip():
                return []
            data = resp.json()
            return data if isinstance(data, list) else [data]

    def select(self, table: str, params: dict[str, str] | None = None) -> list[dict[str, Any]]:
        return self._request("GET", table, params=params)

    def insert(self, table: str, payload: dict[str, Any] | list[dict[str, Any]]) -> list[dict[str, Any]]:
        return self._request("POST", table, json_body=payload)

    def upsert(
        self,
        table: str,
        payload: dict[str, Any] | list[dict[str, Any]],
        *,
        on_conflict: str,
    ) -> list[dict[str, Any]]:
        return self._request(
            "POST",
            table,
            params={"on_conflict": on_conflict},
            json_body=payload,
            extra_headers={"Prefer": "resolution=merge-duplicates,return=representation"},
        )

    def patch(
        self,
        table: str,
        *,
        filters: dict[str, str],
        payload: dict[str, Any],
    ) -> list[dict[str, Any]]:
        return self._request("PATCH", table, params=filters, json_body=payload)


def _diff_priority(diff: DiffChange) -> str:
    if diff.conflict_detected or diff.field_name == "application_status":
        return "urgent"
    if diff.field_name in {"benefits", "eligibility", "dates"}:
        return "high"
    return "normal"


def format_report_markdown(report: SyncJobReport) -> str:
    """Render a human-readable Markdown summary of a sync job report."""
    lines = [
        f"# Rythu Sahayam Intelligence Sync Report ({report.mode})",
        "",
        f"- **Job Run ID:** `{report.job_run_id}`",
        f"- **Status:** `{report.status}`",
        f"- **Started:** `{report.started_at}`",
        f"- **Finished:** `{report.finished_at}`",
        f"- **Sources Checked:** {report.sources_checked} "
        f"(succeeded={report.sources_succeeded}, blocked={report.sources_blocked}, "
        f"unconfigured={report.sources_unconfigured}, failed={report.sources_failed})",
        f"- **Documents Fetched:** {report.documents_fetched}",
        f"- **Candidates Extracted:** {report.candidates_extracted}",
        f"- **Validation Failures:** {report.validation_failures}",
        f"- **Updates Detected:** {report.updates_detected} "
        f"(auto_publish_eligible={report.auto_publish_eligible_count}, "
        f"admin_review_required={report.admin_review_required_count}, "
        f"conflicts={report.conflicts_detected})",
        f"- **Translation Drafts Generated (awaiting_review):** {report.translations_generated}",
        "",
        "## Source Health Summary",
        "| Source Key | Status | Docs | Error / Notice |",
        "|---|---:|---:|---|",
    ]
    for src in report.source_summaries:
        err = (src.get("error_message") or "").replace("|", "/").replace("\n", " ")[:120]
        lines.append(
            f"| `{src.get('source_key')}` | `{src.get('status')}` | "
            f"{src.get('documents_count', 0)} | {err or 'OK'} |"
        )

    if report.diffs:
        lines.extend(
            [
                "",
                "## Detected Updates & Policy Classification",
                "| Scheme | Field | Recommendation | Conflict | Summary |",
                "|---|---|---|---|---|",
            ]
        )
        for d in report.diffs:
            summary = d.diff_summary.replace("|", "/").replace("\n", " ")[:120]
            lines.append(
                f"| `{d.scheme_slug}` | `{d.field_name}` | `{d.recommendation}` | "
                f"{'YES' if d.conflict_detected else 'no'} | {summary} |"
            )

    if report.errors:
        lines.extend(["", "## Errors & Warnings"])
        for err in report.errors:
            lines.append(f"- {err}")

    return "\n".join(lines) + "\n"


class SupabaseSynchronizer:
    """Persists sync artifacts to Supabase PostgREST or writes dry-run report artifacts."""

    def __init__(
        self,
        config: AutomationConfig,
        *,
        client: SupabaseRestClient | None = None,
    ) -> None:
        self.config = config
        self._client = client

    def _get_client(self) -> SupabaseRestClient:
        if self._client is not None:
            return self._client
        if not self.config.is_supabase_configured:
            raise ValueError(
                "Live Supabase sync requires SUPABASE_URL and SUPABASE_SECRET_KEY."
            )
        return SupabaseRestClient(
            self.config.supabase_url or "",
            self.config.supabase_secret_key or "",
            timeout_seconds=self.config.timeout_seconds,
        )

    def fetch_existing_scheme_snapshots(self) -> dict[str, dict[str, Any]]:
        """Read current schemes + latest snapshot from Supabase in live mode."""
        if not self.config.is_supabase_configured and self._client is None:
            return {}
        client = self._get_client()
        schemes = client.select(
            "schemes",
            params={
                "select": (
                    "id,slug,official_name,display_name,application_status,"
                    "application_start_date,application_deadline,effective_date,"
                    "source_publication_date,application_url,guidelines_url,"
                    "last_checked_at,last_fetched_at,last_verified_at,last_content_updated_at,"
                    "current_version"
                )
            },
        )
        snapshots: dict[str, dict[str, Any]] = {}
        for row in schemes:
            slug = row.get("slug")
            if not slug:
                continue
            links = [u for u in (row.get("application_url"), row.get("guidelines_url")) if u]
            snapshots[slug] = {
                "id": row.get("id"),
                "current_version": row.get("current_version", 1),
                "title": row.get("display_name") or row.get("official_name"),
                "official_name": row.get("official_name"),
                "description": "",
                "benefits": [],
                "eligibility": [],
                "documents": [],
                "dates": {
                    "application_start_date": row.get("application_start_date"),
                    "application_deadline": row.get("application_deadline"),
                    "effective_date": row.get("effective_date"),
                    "source_publication_date": row.get("source_publication_date"),
                },
                "application_status": row.get("application_status"),
                "official_links": sorted(set(links)),
                "timestamps": {
                    "last_checked_at": row.get("last_checked_at"),
                    "last_fetched_at": row.get("last_fetched_at"),
                    "last_verified_at": row.get("last_verified_at"),
                    "last_content_updated_at": row.get("last_content_updated_at"),
                },
            }
        return snapshots

    def write_dry_run_artifacts(
        self,
        report: SyncJobReport,
        *,
        output_dir: Path | None = None,
    ) -> dict[str, Path]:
        """Write JSON and Markdown dry-run report files without mutating any DB."""
        target_dir = output_dir or self.config.report_dir
        target_dir.mkdir(parents=True, exist_ok=True)
        json_path = target_dir / f"{report.job_run_id}.json"
        md_path = target_dir / f"{report.job_run_id}.md"
        json_path.write_text(
            json.dumps(report.to_dict(), indent=2, ensure_ascii=False),
            encoding="utf-8",
        )
        md_path.write_text(format_report_markdown(report), encoding="utf-8")
        return {"json": json_path, "markdown": md_path}

    def sync_live(
        self,
        *,
        report: SyncJobReport,
        sources: list[SourceConfig],
        fetched_docs: list[FetchedDocument],
        candidates: list[ExtractedSchemeCandidate],
        evidence_records: list[EvidenceRecord],
        translations: list[TranslationCandidate],
    ) -> dict[str, int]:
        """Persist intelligence artifacts to Supabase backend tables using SUPABASE_SECRET_KEY."""
        if self.config.dry_run or not self.config.live_sync:
            raise RuntimeError("sync_live refused to execute while dry_run=True or live_sync=False.")

        client = self._get_client()
        counts = {
            "source_snapshots": 0,
            "detected_updates": 0,
            "pending_updates": 0,
            "scheme_source_evidence": 0,
            "scheme_versions": 0,
            "scheme_translations": 0,
            "update_logs": 0,
        }

        # 1. Start system_job_logs entry
        job_rows = client.insert(
            "system_job_logs",
            {
                "job_name": report.job_name,
                "status": "running",
                "started_at": report.started_at,
                "records_checked": report.sources_checked,
                "updates_detected": report.updates_detected,
                "details": {"mode": report.mode, "job_run_id": report.job_run_id},
            },
        )
        job_db_id = job_rows[0]["id"] if job_rows else None

        # 2. Upsert government_sources & resolve source_id map
        source_id_by_key: dict[str, str] = {}
        summary_by_key = {s["source_key"]: s for s in report.source_summaries}
        for src in sources:
            src_summary = summary_by_key.get(src.connector_key, {})
            src_status = src_summary.get("status")
            payload: dict[str, Any] = {
                "name": src.name,
                "domain": src.domain,
                "base_url": src.base_url,
                "source_type": SOURCE_TYPE_MAP.get(src.source_type, "portal"),
                "categories": src.categories,
                "connector_key": src.connector_key,
                "reliability_tier": RELIABILITY_TIER_MAP.get(src.reliability_tier, "tier_2_aggregator"),
                "fetch_frequency_hours": src.fetch_frequency_hours,
                "api_config_ref": src.api_config_ref,
                "is_enabled": src.is_enabled,
                "last_checked_at": src_summary.get("checked_at") or utc_now_iso(),
            }
            if src_status == "succeeded":
                payload["last_succeeded_at"] = src_summary.get("fetched_at") or utc_now_iso()
                payload["last_error"] = None
            elif src_status in {"unavailable", "blocked_by_access_control"}:
                payload["last_failed_at"] = utc_now_iso()
                payload["last_error"] = src_summary.get("error_message")

            rows = client.upsert("government_sources", payload, on_conflict="connector_key")
            if rows:
                source_id_by_key[src.connector_key] = rows[0]["id"]

        # 3. Resolve existing schemes by slug
        existing_schemes = client.select(
            "schemes",
            params={"select": "id,slug,current_version,publication_status"},
        )
        scheme_by_slug = {r["slug"]: r for r in existing_schemes if r.get("slug")}

        # 4. Insert source_snapshots for valid fetched documents
        snapshot_id_by_doc_key: dict[tuple[str, str], str] = {}
        for doc in fetched_docs:
            if doc.fetch_outcome != "fetched":
                continue
            source_id = source_id_by_key.get(doc.source_key)
            if not source_id:
                continue
            snap_rows = client.insert(
                "source_snapshots",
                {
                    "source_id": source_id,
                    "external_id": doc.external_id,
                    "url": doc.source_url,
                    "content_hash": doc.content_hash,
                    "extracted_text_excerpt": (doc.evidence_excerpt or doc.text_content[:500]),
                    "metadata": doc.metadata,
                    "fetched_at": doc.fetched_at,
                },
            )
            if snap_rows:
                snapshot_id_by_doc_key[(doc.source_key, doc.source_url)] = snap_rows[0]["id"]
                counts["source_snapshots"] += 1

        # 5. Insert official scheme_source_evidence (NEVER AI-derived)
        evidence_id_by_slug: dict[str, str] = {}
        for ev in evidence_records:
            if not ev.is_official_evidence:
                continue
            scheme_row = scheme_by_slug.get(ev.scheme_slug)
            source_id = source_id_by_key.get(ev.source_key)
            if not scheme_row:
                continue
            ev_rows = client.insert(
                "scheme_source_evidence",
                {
                    "scheme_id": scheme_row["id"],
                    "source_id": source_id,
                    "source_url": ev.source_url,
                    "document_title": ev.document_title,
                    "storage_path": ev.storage_path,
                    "content_hash": ev.content_hash,
                    "published_at": ev.published_at,
                    "fetched_at": ev.fetched_at,
                    "verified_at": ev.verified_at,
                    "excerpt": ev.excerpt,
                },
            )
            if ev_rows:
                evidence_id_by_slug[ev.scheme_slug] = ev_rows[0]["id"]
                counts["scheme_source_evidence"] += 1

        # 6. Insert detected_updates & pending_updates (never directly overwrite material published content)
        candidate_by_slug = {c.scheme_slug: c for c in candidates}
        for diff in report.diffs:
            source_id = source_id_by_key.get(diff.source_key)
            if not source_id:
                continue
            scheme_row = scheme_by_slug.get(diff.scheme_slug)
            snap_id = snapshot_id_by_doc_key.get((diff.source_key, diff.source_url))
            det_rows = client.insert(
                "detected_updates",
                {
                    "scheme_id": scheme_row["id"] if scheme_row else None,
                    "source_id": source_id,
                    "source_snapshot_id": snap_id,
                    "source_url": diff.source_url,
                    "source_published_at": diff.source_published_at,
                    "detected_at": diff.detected_at,
                    "field_name": diff.field_name,
                    "previous_value": diff.previous_value,
                    "new_value": diff.new_value,
                    "diff_summary": diff.diff_summary,
                    "confidence_score": round(diff.confidence_score, 3),
                    "is_material_change": diff.is_material_change,
                    "recommendation": diff.recommendation,
                    "review_status": diff.review_status,
                },
            )
            if not det_rows:
                continue
            detected_id = det_rows[0]["id"]
            counts["detected_updates"] += 1

            if diff.recommendation == PublicationRecommendation.ADMIN_REVIEW_REQUIRED.value:
                client.insert(
                    "pending_updates",
                    {
                        "detected_update_id": detected_id,
                        "priority": _diff_priority(diff),
                        "reviewer_notes": diff.materiality_reason,
                        "status": diff.review_status,
                    },
                )
                counts["pending_updates"] += 1
            elif (
                diff.recommendation == PublicationRecommendation.AUTO_PUBLISH_ELIGIBLE.value
                and scheme_row is not None
            ):
                cand = candidate_by_slug.get(diff.scheme_slug)
                if cand and not cand.is_ai_derived:
                    next_ver = int(scheme_row.get("current_version", 1)) + 1
                    client.insert(
                        "scheme_versions",
                        {
                            "scheme_id": scheme_row["id"],
                            "version_number": next_ver,
                            "snapshot": cand.comparable_snapshot(),
                            "change_summary": diff.diff_summary,
                            "source_evidence_id": evidence_id_by_slug.get(diff.scheme_slug),
                        },
                    )
                    scheme_row["current_version"] = next_ver
                    counts["scheme_versions"] += 1

        # 7. Update scheme freshness timestamps independently (never bumping last_content_updated_at if unchanged)
        for slug, ts in report.timestamp_updates.items():
            scheme_row = scheme_by_slug.get(slug)
            if not scheme_row:
                continue
            patch_body: dict[str, Any] = {}
            for col in ("last_checked_at", "last_fetched_at", "last_verified_at", "last_content_updated_at"):
                if ts.get(col) is not None:
                    patch_body[col] = ts[col]
            if any(
                d.scheme_slug == slug and d.recommendation == PublicationRecommendation.AUTO_PUBLISH_ELIGIBLE.value
                for d in report.diffs
            ):
                patch_body["current_version"] = scheme_row.get("current_version", 1)
            if patch_body:
                client.patch("schemes", filters={"id": f"eq.{scheme_row['id']}"}, payload=patch_body)

        # 8. Persist draft translation candidates strictly as awaiting_review (never overwrite verified)
        for tr in translations:
            if tr.translation_status == TranslationStatus.VERIFIED.value:
                continue
            scheme_row = scheme_by_slug.get(tr.scheme_slug)
            if not scheme_row:
                continue
            existing_tr = client.select(
                "scheme_translations",
                params={
                    "select": "id,translation_status",
                    "scheme_id": f"eq.{scheme_row['id']}",
                    "language": f"eq.{tr.language}",
                },
            )
            if existing_tr and existing_tr[0].get("translation_status") == TranslationStatus.VERIFIED.value:
                continue
            client.upsert(
                "scheme_translations",
                {
                    "scheme_id": scheme_row["id"],
                    "language": tr.language,
                    "title": tr.title,
                    "short_description": tr.short_description,
                    "detailed_description": tr.detailed_description,
                    "benefits_summary": tr.benefits_summary,
                    "eligibility_summary": tr.eligibility_summary,
                    "documents_summary": tr.documents_summary,
                    "application_steps_summary": tr.application_steps_summary,
                    "translation_status": TranslationStatus.AWAITING_REVIEW.value,
                },
                on_conflict="scheme_id,language",
            )
            counts["scheme_translations"] += 1

        # 9. Write update_logs
        for entry in report.update_logs:
            source_id = source_id_by_key.get(entry.get("source_key", ""))
            client.insert(
                "update_logs",
                {
                    "job_run_id": job_db_id,
                    "source_id": source_id,
                    "action": entry.get("action", "sync_check"),
                    "outcome": entry.get("outcome", "succeeded"),
                    "details": entry.get("details", {}),
                },
            )
            counts["update_logs"] += 1

        # 10. Finalize system_job_logs
        if job_db_id:
            client.patch(
                "system_job_logs",
                filters={"id": f"eq.{job_db_id}"},
                payload={
                    "status": report.status,
                    "finished_at": report.finished_at or utc_now_iso(),
                    "records_checked": report.sources_checked,
                    "updates_detected": report.updates_detected,
                    "error_message": "; ".join(report.errors) if report.errors else None,
                    "details": {"counts": counts, "job_run_id": report.job_run_id},
                },
            )

        return counts
