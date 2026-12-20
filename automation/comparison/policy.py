"""Publication Policy Engine separating auto_publish_eligible vs admin_review_required."""

from __future__ import annotations

import re
from typing import Any
from urllib.parse import urlparse

from automation.models import (
    DiffChange,
    ExtractedSchemeCandidate,
    PublicationRecommendation,
    ReviewStatus,
    SchemeTimestamps,
)
from automation.validation.schema_validator import ConflictReport

ALWAYS_MATERIAL_FIELDS = frozenset(
    {
        "scheme_record",
        "eligibility",
        "benefits",
        "application_status",
        "documents",
    }
)

MINOR_TEXT_MAX_RATIO_DELTA = 0.25
NUMERIC_TOKEN_RE = re.compile(r"\d+")


def _domains_unchanged_or_same_host_addition(prev_links: Any, new_links: Any) -> bool:
    if not isinstance(prev_links, list) or not isinstance(new_links, list):
        return False
    prev_set = set(prev_links)
    new_set = set(new_links)
    if not prev_set.issubset(new_set):
        # Removing an official link is material
        return False
    prev_hosts = {urlparse(u).hostname for u in prev_set if urlparse(u).hostname}
    added_hosts = {urlparse(u).hostname for u in (new_set - prev_set) if urlparse(u).hostname}
    return added_hosts.issubset(prev_hosts)


def _is_minor_clarification(prev_text: Any, new_text: Any) -> bool:
    """Return True only for minor non-material wording clarifications without number shifts."""
    if not isinstance(prev_text, str) or not isinstance(new_text, str):
        return False
    if NUMERIC_TOKEN_RE.findall(prev_text) != NUMERIC_TOKEN_RE.findall(new_text):
        return False
    prev_words = set(re.findall(r"[a-z0-9]+", prev_text.lower()))
    new_words = set(re.findall(r"[a-z0-9]+", new_text.lower()))
    if not prev_words:
        return False
    changed = len(prev_words.symmetric_difference(new_words)) / max(len(prev_words), len(new_words), 1)
    return changed <= MINOR_TEXT_MAX_RATIO_DELTA


class PublicationPolicyEngine:
    """Classifies DiffChanges as auto_publish_eligible vs admin_review_required."""

    def __init__(self, *, min_auto_publish_confidence: float = 0.85) -> None:
        self.min_auto_publish_confidence = min_auto_publish_confidence

    def evaluate_diff(
        self,
        diff: DiffChange,
        *,
        candidate: ExtractedSchemeCandidate,
        conflicts: list[ConflictReport] | None = None,
    ) -> DiffChange:
        """Apply strict publication safety rules to a DiffChange."""
        has_conflict = bool(conflicts)
        if has_conflict:
            diff.conflict_detected = True
            diff.conflict_details = "; ".join(c.summary for c in conflicts or [])

        reasons: list[str] = []

        if has_conflict:
            reasons.append("Conflicting official notifications detected across sources.")
        if candidate.is_ai_derived:
            reasons.append("AI-assisted extractions are never eligible for auto-publishing.")
        if candidate.reliability_tier > 1:
            reasons.append(f"Source reliability tier {candidate.reliability_tier} requires human verification.")
        if candidate.confidence_score < self.min_auto_publish_confidence:
            reasons.append(f"Confidence score {candidate.confidence_score:.2f} below {self.min_auto_publish_confidence:.2f}.")
        if not candidate.effective_date:
            reasons.append("Unambiguous effective_date is missing.")

        if diff.field_name in ALWAYS_MATERIAL_FIELDS:
            reasons.append(f"Material field '{diff.field_name}' always requires admin review.")
        elif diff.field_name == "dates":
            prev_d = diff.previous_value or {}
            new_d = diff.new_value or {}
            if (
                prev_d.get("application_start_date") != new_d.get("application_start_date")
                or prev_d.get("application_deadline") != new_d.get("application_deadline")
            ):
                reasons.append("Application open/close date change requires admin review.")
        elif diff.field_name == "official_links":
            if not _domains_unchanged_or_same_host_addition(diff.previous_value, diff.new_value):
                reasons.append("Official link domain change or link removal requires admin review.")
        elif diff.field_name in {"title", "description"}:
            if not _is_minor_clarification(diff.previous_value, diff.new_value):
                reasons.append(f"Substantive {diff.field_name} change requires admin review.")
        else:
            reasons.append(f"Unclassified field '{diff.field_name}' requires admin review.")

        if reasons:
            diff.is_material_change = True
            diff.materiality_reason = " ".join(reasons)
            diff.recommendation = PublicationRecommendation.ADMIN_REVIEW_REQUIRED.value
            diff.review_status = (
                ReviewStatus.NEEDS_VERIFICATION.value
                if has_conflict
                else ReviewStatus.PENDING.value
            )
        else:
            diff.is_material_change = False
            diff.materiality_reason = (
                "Minor verified non-material clarification from authorized Tier-1 official source "
                "with unambiguous effective_date and zero conflicts."
            )
            diff.recommendation = PublicationRecommendation.AUTO_PUBLISH_ELIGIBLE.value
            diff.review_status = ReviewStatus.APPROVED.value

        return diff

    def evaluate_all(
        self,
        diffs: list[DiffChange],
        *,
        candidate: ExtractedSchemeCandidate,
        conflicts: list[ConflictReport] | None = None,
    ) -> list[DiffChange]:
        evaluated = [
            self.evaluate_diff(d, candidate=candidate, conflicts=conflicts)
            for d in diffs
        ]
        # If ANY material change or conflict exists in this batch for the scheme,
        # escalate all changes in the batch for unified admin review so partial updates don't split.
        if any(d.is_material_change or d.conflict_detected for d in evaluated):
            for d in evaluated:
                if d.recommendation == PublicationRecommendation.AUTO_PUBLISH_ELIGIBLE.value:
                    d.recommendation = PublicationRecommendation.ADMIN_REVIEW_REQUIRED.value
                    d.review_status = ReviewStatus.PENDING.value
                    d.materiality_reason += " Held for batch review alongside material changes on this scheme."
        return evaluated


def compute_scheme_timestamps(
    *,
    previous: SchemeTimestamps | None,
    checked_at: str,
    fetched_succeeded: bool,
    fetched_at: str | None,
    verified_succeeded: bool,
    verified_at: str | None,
    content_changed_and_applied: bool,
    updated_at: str | None,
) -> SchemeTimestamps:
    """Update the 4 freshness timestamps independently without conflating check vs content change."""
    prev = previous or SchemeTimestamps()
    return SchemeTimestamps(
        last_checked_at=checked_at,
        last_fetched_at=fetched_at if fetched_succeeded and fetched_at else prev.last_fetched_at,
        last_verified_at=verified_at if verified_succeeded and verified_at else prev.last_verified_at,
        last_content_updated_at=(
            updated_at if content_changed_and_applied and updated_at else prev.last_content_updated_at
        ),
    )
