"""End-to-end intelligence pipeline orchestrator."""

from __future__ import annotations

import logging
import uuid
from datetime import date
from typing import Any

from automation.collectors.registry import SourceRegistry, build_default_registry
from automation.comparison.diff_engine import compare_scheme_snapshots
from automation.comparison.policy import PublicationPolicyEngine, compute_scheme_timestamps
from automation.config import AutomationConfig
from automation.extraction.ai_extractor import AIExtractionError, AIExtractor
from automation.extraction.html_parser import extract_from_document
from automation.models import (
    EvidenceRecord,
    ExtractedSchemeCandidate,
    FetchOutcome,
    FetchedDocument,
    JobStatus,
    PublicationRecommendation,
    SchemeTimestamps,
    SyncJobReport,
    TranslationCandidate,
    utc_now_iso,
)
from automation.synchronization.supabase_sync import SupabaseSynchronizer
from automation.translation.candidate_translator import CandidateTranslator
from automation.validation.schema_validator import detect_cross_source_conflicts, validate_candidate

logger = logging.getLogger(__name__)


class SchemeIntelligencePipeline:
    """Runs fetch -> extract -> validate -> diff -> policy -> evidence -> translate -> sync."""

    def __init__(
        self,
        config: AutomationConfig,
        *,
        registry: SourceRegistry | None = None,
        policy_engine: PublicationPolicyEngine | None = None,
        ai_extractor: AIExtractor | None = None,
        translator: CandidateTranslator | None = None,
        synchronizer: SupabaseSynchronizer | None = None,
    ) -> None:
        self.config = config
        self.config.validate()
        self.registry = registry or build_default_registry()
        self.policy_engine = policy_engine or PublicationPolicyEngine()
        self.ai_extractor = ai_extractor or AIExtractor(config)
        self.translator = translator or CandidateTranslator(config)
        self.synchronizer = synchronizer or SupabaseSynchronizer(config)

    def run(
        self,
        *,
        source_keys: list[str] | None = None,
        baseline_snapshots: dict[str, dict[str, Any]] | None = None,
        generate_translations: bool = True,
        write_report_files: bool = False,
        reference_date: date | None = None,
    ) -> SyncJobReport:
        """Execute a complete dry-run or live intelligence synchronization run."""
        job_run_id = f"sync-{uuid.uuid4().hex[:12]}"
        report = SyncJobReport(
            job_run_id=job_run_id,
            job_name="government_scheme_intelligence_sync",
            mode=self.config.mode_label,
        )

        baselines = dict(baseline_snapshots or {})
        if not baselines and self.config.live_sync and not self.config.dry_run:
            baselines = self.synchronizer.fetch_existing_scheme_snapshots()

        selected_configs = self.registry.list_configs(enabled_only=True)
        if source_keys:
            wanted = set(source_keys)
            selected_configs = [c for c in selected_configs if c.connector_key in wanted]

        all_fetched_docs: list[FetchedDocument] = []
        valid_candidates: list[ExtractedSchemeCandidate] = []
        evidence_records: list[EvidenceRecord] = []
        doc_by_candidate_key: dict[tuple[str, str], FetchedDocument] = {}
        source_cfg_by_key = {c.connector_key: c for c in selected_configs}

        # Stage 1 & 2: Collect per-source safely and extract candidates
        for src_cfg in selected_configs:
            report.sources_checked += 1
            connector = self.registry.create_connector(src_cfg.connector_key)
            docs, summary = connector.collect_safe(self.config)
            report.source_summaries.append(summary)

            src_status = summary["status"]
            if src_status == "succeeded":
                report.sources_succeeded += 1
                report.update_logs.append(
                    {
                        "source_key": src_cfg.connector_key,
                        "action": "fetch_source",
                        "outcome": "succeeded",
                        "details": {"documents_count": summary["documents_count"]},
                    }
                )
            elif src_status == FetchOutcome.BLOCKED_BY_ACCESS_CONTROL.value:
                report.sources_blocked += 1
                report.errors.append(
                    f"[{src_cfg.connector_key}] blocked_by_access_control: {summary.get('error_message')}"
                )
                report.update_logs.append(
                    {
                        "source_key": src_cfg.connector_key,
                        "action": "fetch_source",
                        "outcome": "blocked",
                        "details": {"reason": summary.get("error_message")},
                    }
                )
            elif src_status == FetchOutcome.UNCONFIGURED.value:
                report.sources_unconfigured += 1
                report.update_logs.append(
                    {
                        "source_key": src_cfg.connector_key,
                        "action": "fetch_source",
                        "outcome": "skipped",
                        "details": {"reason": summary.get("error_message")},
                    }
                )
            elif src_status == FetchOutcome.ROBOTS_DISALLOWED.value:
                report.sources_blocked += 1
                report.update_logs.append(
                    {
                        "source_key": src_cfg.connector_key,
                        "action": "fetch_source",
                        "outcome": "blocked",
                        "details": {"reason": summary.get("error_message")},
                    }
                )
            else:
                report.sources_failed += 1
                if summary.get("error_message"):
                    report.errors.append(f"[{src_cfg.connector_key}] {summary['error_message']}")
                report.update_logs.append(
                    {
                        "source_key": src_cfg.connector_key,
                        "action": "fetch_source",
                        "outcome": "failed",
                        "details": {"reason": summary.get("error_message")},
                    }
                )

            for doc in docs:
                all_fetched_docs.append(doc)
                if doc.fetch_outcome != FetchOutcome.FETCHED.value:
                    continue
                report.documents_fetched += 1

                try:
                    extracted = extract_from_document(doc)
                except Exception as exc:
                    report.errors.append(
                        f"[{src_cfg.connector_key}] Deterministic parse failed for {doc.source_url}: {exc}"
                    )
                    extracted = []

                if not extracted and doc.error_message:
                    report.errors.append(
                        f"[{src_cfg.connector_key}] Extraction skipped ({doc.source_url}): {doc.error_message}"
                    )

                # Optional AI extraction ONLY if configured and deterministic extraction yielded nothing
                if not extracted and self.ai_extractor.is_enabled and doc.text_content.strip():
                    try:
                        ai_cand = self.ai_extractor.extract_candidate(doc)
                        if ai_cand is not None:
                            extracted = [ai_cand]
                    except AIExtractionError as exc:
                        report.validation_failures += 1
                        report.errors.append(
                            f"[{src_cfg.connector_key}] AI schema validation rejected output: {exc}"
                        )

                for cand in extracted:
                    cand.reliability_tier = (
                        src_cfg.reliability_tier if not cand.is_ai_derived else max(2, src_cfg.reliability_tier)
                    )
                    validation = validate_candidate(
                        cand,
                        source_text=doc.text_content,
                        allowed_domains=src_cfg.allowed_domains,
                        reference_date=reference_date,
                    )
                    if not validation.is_valid:
                        report.validation_failures += 1
                        report.errors.append(
                            f"[{src_cfg.connector_key}] Validation rejected candidate '{cand.scheme_slug}': "
                            + "; ".join(validation.errors)
                        )
                        continue

                    valid_candidates.append(cand)
                    doc_by_candidate_key[(cand.source_key, cand.scheme_slug)] = doc

                    # Official EvidenceRecord created ONLY from deterministic official extraction
                    if not cand.is_ai_derived:
                        evidence_records.append(
                            EvidenceRecord(
                                scheme_slug=cand.scheme_slug,
                                source_key=cand.source_key,
                                source_url=cand.source_url,
                                document_title=cand.official_name,
                                content_hash=doc.content_hash,
                                published_at=cand.source_publication_date or doc.published_at,
                                fetched_at=doc.fetched_at,
                                verified_at=utc_now_iso() if src_cfg.reliability_tier == 1 else None,
                                excerpt=doc.evidence_excerpt or cand.raw_excerpt,
                                is_official_evidence=True,
                            )
                        )

        report.candidates_extracted = len(valid_candidates)
        report.evidence_records = evidence_records

        # Stage 3: Cross-source conflict detection
        conflicts_by_slug = detect_cross_source_conflicts(valid_candidates)
        report.conflicts_detected = sum(len(v) for v in conflicts_by_slug.values())

        # Stage 4: Diff & Publication Policy evaluation + Timestamp tracking
        translations: list[TranslationCandidate] = []
        now_ts = utc_now_iso()
        seen_translation_slugs: set[str] = set()

        for cand in valid_candidates:
            baseline = baselines.get(cand.scheme_slug)
            diffs = compare_scheme_snapshots(baseline, cand)
            slug_conflicts = conflicts_by_slug.get(cand.scheme_slug, [])
            evaluated = self.policy_engine.evaluate_all(
                diffs,
                candidate=cand,
                conflicts=slug_conflicts,
            )

            report.diffs.extend(evaluated)
            doc = doc_by_candidate_key.get((cand.source_key, cand.scheme_slug))

            prev_ts_dict = (baseline or {}).get("timestamps") or {}
            prev_ts = SchemeTimestamps(
                last_checked_at=prev_ts_dict.get("last_checked_at"),
                last_fetched_at=prev_ts_dict.get("last_fetched_at"),
                last_verified_at=prev_ts_dict.get("last_verified_at"),
                last_content_updated_at=prev_ts_dict.get("last_content_updated_at"),
            )

            auto_applied = any(
                d.recommendation == PublicationRecommendation.AUTO_PUBLISH_ELIGIBLE.value
                for d in evaluated
            )
            verified_ok = (
                not cand.is_ai_derived
                and not slug_conflicts
                and source_cfg_by_key.get(cand.source_key, None) is not None
            )

            updated_ts = compute_scheme_timestamps(
                previous=prev_ts,
                checked_at=now_ts,
                fetched_succeeded=doc is not None,
                fetched_at=doc.fetched_at if doc else None,
                verified_succeeded=verified_ok,
                verified_at=now_ts if verified_ok else None,
                content_changed_and_applied=auto_applied,
                updated_at=now_ts if auto_applied else None,
            )
            report.timestamp_updates[cand.scheme_slug] = updated_ts.to_dict()

            if generate_translations and cand.scheme_slug not in seen_translation_slugs:
                seen_translation_slugs.add(cand.scheme_slug)
                translations.extend(self.translator.generate_candidates(cand, languages=("te", "hi")))

        report.translation_candidates = translations
        report.translations_generated = len(translations)
        report.updates_detected = len(report.diffs)
        report.auto_publish_eligible_count = sum(
            1
            for d in report.diffs
            if d.recommendation == PublicationRecommendation.AUTO_PUBLISH_ELIGIBLE.value
        )
        report.admin_review_required_count = sum(
            1
            for d in report.diffs
            if d.recommendation == PublicationRecommendation.ADMIN_REVIEW_REQUIRED.value
        )

        report.finished_at = utc_now_iso()
        if report.sources_succeeded == 0 and report.sources_failed > 0:
            report.status = JobStatus.FAILED.value
        elif report.sources_failed > 0 or report.sources_blocked > 0 or report.validation_failures > 0:
            report.status = JobStatus.PARTIAL.value
        else:
            report.status = JobStatus.SUCCEEDED.value

        # Stage 5: Dry-run artifact output or live Supabase backend sync
        if write_report_files:
            self.synchronizer.write_dry_run_artifacts(report)

        if self.config.live_sync and not self.config.dry_run:
            sync_counts = self.synchronizer.sync_live(
                report=report,
                sources=selected_configs,
                fetched_docs=all_fetched_docs,
                candidates=valid_candidates,
                evidence_records=evidence_records,
                translations=translations,
            )
            report.update_logs.append(
                {
                    "source_key": "supabase",
                    "action": "live_sync",
                    "outcome": "succeeded",
                    "details": sync_counts,
                }
            )

        return report
