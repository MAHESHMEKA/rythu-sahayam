"""Normalized SHA-256 document hashing and field-by-field structured comparison."""

from __future__ import annotations

import json
import re
from typing import Any

from automation.collectors.base import normalize_sha256
from automation.models import DiffChange, ExtractedSchemeCandidate

COMPARABLE_FIELDS: tuple[str, ...] = (
    "title",
    "description",
    "benefits",
    "eligibility",
    "documents",
    "dates",
    "application_status",
    "official_links",
)


def compute_document_hash(content: str | bytes) -> str:
    """Compute normalized SHA-256 hash ignoring inconsequential whitespace jitter."""
    return normalize_sha256(content)


def _normalize_value(field_name: str, value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, str):
        return re.sub(r"\s+", " ", value).strip()
    if field_name == "official_links" and isinstance(value, list):
        return sorted({str(v).strip().rstrip("/") for v in value if v})
    if field_name == "dates" and isinstance(value, dict):
        return {
            "application_start_date": value.get("application_start_date"),
            "application_deadline": value.get("application_deadline"),
            "effective_date": value.get("effective_date"),
        }
    if isinstance(value, list):
        normalized_items = []
        for item in value:
            if isinstance(item, dict):
                normalized_items.append(
                    {k: _normalize_value(k, v) for k, v in sorted(item.items())}
                )
            else:
                normalized_items.append(_normalize_value("", item))
        return normalized_items
    if isinstance(value, dict):
        return {k: _normalize_value(k, v) for k, v in sorted(value.items())}
    return value


def _canonical_json(value: Any) -> str:
    return json.dumps(value, sort_keys=True, ensure_ascii=False, default=str)


def compare_scheme_snapshots(
    previous_snapshot: dict[str, Any] | None,
    candidate: ExtractedSchemeCandidate,
) -> list[DiffChange]:
    """Compare existing stored scheme snapshot against an ExtractedSchemeCandidate."""
    new_snapshot = candidate.comparable_snapshot()

    if previous_snapshot is None:
        return [
            DiffChange(
                scheme_slug=candidate.scheme_slug,
                field_name="scheme_record",
                previous_value=None,
                new_value=new_snapshot,
                diff_summary=f"New scheme candidate discovered: {candidate.display_name}",
                is_material_change=True,
                materiality_reason="New scheme discovery requires administrator verification before publishing.",
                confidence_score=candidate.confidence_score,
                source_key=candidate.source_key,
                source_url=candidate.source_url,
                source_published_at=candidate.source_publication_date,
                effective_date=candidate.effective_date,
            )
        ]

    diffs: list[DiffChange] = []
    for field_name in COMPARABLE_FIELDS:
        prev_val = _normalize_value(field_name, previous_snapshot.get(field_name))
        curr_val = _normalize_value(field_name, new_snapshot.get(field_name))
        if _canonical_json(prev_val) == _canonical_json(curr_val):
            continue

        summary = f"Field '{field_name}' changed on '{candidate.scheme_slug}'"
        if field_name in {"application_status", "title"}:
            summary = f"{field_name}: {prev_val!r} -> {curr_val!r}"
        elif field_name == "dates":
            summary = f"dates updated: {prev_val} -> {curr_val}"

        diffs.append(
            DiffChange(
                scheme_slug=candidate.scheme_slug,
                field_name=field_name,
                previous_value=prev_val,
                new_value=curr_val,
                diff_summary=summary,
                is_material_change=True,  # Classified definitively by PublicationPolicyEngine
                materiality_reason="Pending policy evaluation",
                confidence_score=candidate.confidence_score,
                source_key=candidate.source_key,
                source_url=candidate.source_url,
                source_published_at=candidate.source_publication_date,
                effective_date=candidate.effective_date,
            )
        )

    return diffs
