"""Strict validation rejecting fabricated dates, missing/invalid URLs, conflicts, and bad AI JSON."""

from __future__ import annotations

import ipaddress
import re
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone
from typing import Any
from urllib.parse import urlparse

from automation.collectors.base import is_hostname_allowed
from automation.models import (
    ApplicationStatus,
    ExtractedSchemeCandidate,
    GovernmentType,
    ValidationResult,
)

VALID_GOV_TYPES = {g.value for g in GovernmentType}
VALID_APP_STATUSES = {s.value for s in ApplicationStatus}
ISO_DATE_EXACT_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


@dataclass(slots=True)
class ConflictReport:
    """Represents a conflict across multiple sources for the same scheme."""

    scheme_slug: str
    field_name: str
    values_by_source: dict[str, Any] = field(default_factory=dict)
    summary: str = ""


def is_valid_http_url(url: str | None) -> bool:
    """Return True if url is a well-formed public http/https URL."""
    if not url or not isinstance(url, str):
        return False
    stripped = url.strip()
    if any(ch.isspace() for ch in stripped):
        return False
    parsed = urlparse(stripped)
    if parsed.scheme not in {"http", "https"} or not parsed.hostname:
        return False
    hostname = parsed.hostname.lower()
    if hostname in {"localhost", "127.0.0.1", "::1"} or "." not in hostname:
        return False
    try:
        ip = ipaddress.ip_address(hostname)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
            return False
    except ValueError:
        pass
    return True


def _parse_strict_iso_date(val: str) -> date | None:
    if not ISO_DATE_EXACT_RE.match(val):
        return None
    try:
        return datetime.strptime(val, "%Y-%m-%d").date()
    except ValueError:
        return None


def _date_appears_in_source(iso_date: str, source_text: str) -> bool:
    """Check whether an ISO date (or its DD-MM-YYYY / DD Month YYYY equivalents) appears in source_text."""
    if not source_text:
        return False
    if iso_date in source_text:
        return True
    parsed = _parse_strict_iso_date(iso_date)
    if parsed is None:
        return False
    variants = (
        parsed.strftime("%d-%m-%Y"),
        parsed.strftime("%d/%m/%Y"),
        parsed.strftime("%d %B %Y"),
        parsed.strftime("%d %b %Y"),
        f"{parsed.day} {parsed.strftime('%B')} {parsed.year}",
        f"{parsed.day} {parsed.strftime('%b')} {parsed.year}",
        parsed.strftime("%B %d, %Y"),
        parsed.strftime("%b %d, %Y"),
    )
    lowered = source_text.lower()
    return any(v.lower() in lowered for v in variants)


def validate_ai_payload_dict(
    payload: Any,
    *,
    source_text: str | None = None,
    reference_date: date | None = None,
) -> ValidationResult:
    """Strictly validate raw dictionary produced by an AI extraction call."""
    errors: list[str] = []
    warnings: list[str] = []

    if not isinstance(payload, dict):
        return ValidationResult(is_valid=False, errors=["AI payload must be a JSON object."])

    required_strings = (
        "official_name",
        "government_type",
        "implementing_department",
        "short_description",
    )
    for key in required_strings:
        val = payload.get(key)
        if not isinstance(val, str) or not val.strip():
            errors.append(f"Missing or empty required string field '{key}'.")

    gov_type = payload.get("government_type")
    if isinstance(gov_type, str) and gov_type not in VALID_GOV_TYPES:
        errors.append(f"Invalid government_type '{gov_type}'.")

    app_status = payload.get("application_status")
    if app_status is not None and app_status not in VALID_APP_STATUSES:
        errors.append(f"Invalid application_status '{app_status}'.")

    for list_key in ("benefits", "eligibility_clauses", "required_documents", "official_links"):
        val = payload.get(list_key)
        if val is not None and not isinstance(val, list):
            errors.append(f"Field '{list_key}' must be a JSON array.")

    links = payload.get("official_links") or []
    if isinstance(links, list):
        for link in links:
            if not is_valid_http_url(link):
                errors.append(f"Invalid URL in AI official_links: {link!r}")

    conf = payload.get("confidence_score", 0.7)
    if not isinstance(conf, (int, float)) or isinstance(conf, bool) or not (0.0 <= float(conf) <= 1.0):
        errors.append(f"Invalid confidence_score: {conf!r} (must be between 0.0 and 1.0).")

    ref_date = reference_date or datetime.now(timezone.utc).date()
    for date_key in (
        "source_publication_date",
        "effective_date",
        "application_start_date",
        "application_deadline",
    ):
        raw_date = payload.get(date_key)
        if raw_date is None or raw_date == "":
            continue
        if not isinstance(raw_date, str):
            errors.append(f"Date field '{date_key}' must be YYYY-MM-DD string or null.")
            continue
        parsed = _parse_strict_iso_date(raw_date.strip())
        if parsed is None:
            errors.append(f"Invalid date format for '{date_key}': {raw_date!r}.")
            continue
        if parsed.year < 2000 or parsed.year > 2030:
            errors.append(f"Out-of-range fabricated date for '{date_key}': {raw_date}.")
        if date_key == "source_publication_date" and parsed > ref_date + timedelta(days=7):
            errors.append(f"Future fabricated publication date '{raw_date}' beyond reference date {ref_date}.")
        if source_text is not None and not _date_appears_in_source(raw_date.strip(), source_text):
            errors.append(
                f"Fabricated AI date '{raw_date}' for '{date_key}' does not appear in source text."
            )

    return ValidationResult(is_valid=len(errors) == 0, errors=errors, warnings=warnings)


def validate_candidate(
    candidate: ExtractedSchemeCandidate,
    *,
    source_text: str | None = None,
    allowed_domains: tuple[str, ...] | None = None,
    reference_date: date | None = None,
) -> ValidationResult:
    """Validate an ExtractedSchemeCandidate before diffing or DB sync."""
    errors: list[str] = []
    warnings: list[str] = list(candidate.warnings)
    ref_date = reference_date or datetime.now(timezone.utc).date()

    if not candidate.scheme_slug.strip():
        errors.append("Missing scheme_slug.")
    if not candidate.official_name.strip():
        errors.append("Missing official_name.")
    if not candidate.implementing_department.strip():
        errors.append("Missing implementing_department.")

    if candidate.government_type not in VALID_GOV_TYPES:
        errors.append(f"Invalid government_type '{candidate.government_type}'.")
    if candidate.application_status not in VALID_APP_STATUSES:
        errors.append(f"Invalid application_status '{candidate.application_status}'.")

    if not is_valid_http_url(candidate.source_url):
        errors.append(f"Missing or invalid official source_url: {candidate.source_url!r}")
    elif allowed_domains:
        hostname = urlparse(candidate.source_url).hostname or ""
        if not is_hostname_allowed(hostname, allowed_domains):
            errors.append(
                f"source_url domain '{hostname}' is not in allowed domains {allowed_domains}."
            )

    for field_label, url_val in (
        ("application_url", candidate.application_url),
        ("guidelines_url", candidate.guidelines_url),
    ):
        if url_val is not None and not is_valid_http_url(url_val):
            errors.append(f"Invalid URL in {field_label}: {url_val!r}")

    for link in candidate.official_links:
        if not is_valid_http_url(link):
            errors.append(f"Invalid URL in official_links: {link!r}")

    if not candidate.official_links:
        errors.append("Candidate must include at least one verified official_link.")

    parsed_dates: dict[str, date] = {}
    for date_field in (
        "source_publication_date",
        "effective_date",
        "application_start_date",
        "application_deadline",
    ):
        raw_val = getattr(candidate, date_field)
        if raw_val is None or raw_val == "":
            continue
        parsed = _parse_strict_iso_date(str(raw_val).strip())
        if parsed is None:
            errors.append(f"Invalid ISO date for '{date_field}': {raw_val!r}")
            continue
        if parsed.year < 2000 or parsed.year > 2030:
            errors.append(f"Out-of-range fabricated date for '{date_field}': {raw_val}")
        if date_field == "source_publication_date" and parsed > ref_date + timedelta(days=7):
            errors.append(
                f"Fabricated future source_publication_date '{raw_val}' exceeds {ref_date}."
            )
        if candidate.is_ai_derived and source_text and not _date_appears_in_source(str(raw_val), source_text):
            errors.append(
                f"AI-derived date '{raw_val}' in '{date_field}' not grounded in official source text."
            )
        parsed_dates[date_field] = parsed

    if "application_start_date" in parsed_dates and "application_deadline" in parsed_dates:
        if parsed_dates["application_deadline"] < parsed_dates["application_start_date"]:
            errors.append(
                f"application_deadline ({candidate.application_deadline}) precedes "
                f"application_start_date ({candidate.application_start_date})."
            )

    # Check internal status contradiction
    combined_text = f"{candidate.official_name} {candidate.short_description} {candidate.detailed_description}".lower()
    if candidate.application_status == ApplicationStatus.APPLICATIONS_OPEN.value:
        if "temporarily suspended" in combined_text or "scheme cancelled" in combined_text:
            errors.append(
                "Conflicting status: application_status is 'applications_open' while text states suspended/cancelled."
            )
        if "application_deadline" in parsed_dates and parsed_dates["application_deadline"] < ref_date:
            warnings.append(
                f"application_status is 'applications_open' but deadline {candidate.application_deadline} is before {ref_date}."
            )

    if not (0.0 <= candidate.confidence_score <= 1.0):
        errors.append(f"Invalid confidence_score: {candidate.confidence_score}")

    return ValidationResult(is_valid=len(errors) == 0, errors=errors, warnings=warnings)


def detect_cross_source_conflicts(
    candidates: list[ExtractedSchemeCandidate],
) -> dict[str, list[ConflictReport]]:
    """Detect conflicting status, financial benefit, or deadline assertions across sources."""
    by_slug: dict[str, list[ExtractedSchemeCandidate]] = {}
    for cand in candidates:
        by_slug.setdefault(cand.scheme_slug, []).append(cand)

    conflicts: dict[str, list[ConflictReport]] = {}
    for slug, group in by_slug.items():
        if len(group) < 2:
            continue
        slug_conflicts: list[ConflictReport] = []

        # 1. Application status conflict
        statuses = {
            c.source_key: c.application_status
            for c in group
            if c.application_status != ApplicationStatus.VERIFICATION_REQUIRED.value
        }
        if len(set(statuses.values())) > 1:
            slug_conflicts.append(
                ConflictReport(
                    scheme_slug=slug,
                    field_name="application_status",
                    values_by_source=statuses,
                    summary=f"Conflicting application_status across sources: {statuses}",
                )
            )

        # 2. Deadline conflict
        deadlines = {
            c.source_key: c.application_deadline
            for c in group
            if c.application_deadline is not None
        }
        if len(set(deadlines.values())) > 1:
            slug_conflicts.append(
                ConflictReport(
                    scheme_slug=slug,
                    field_name="application_deadline",
                    values_by_source=deadlines,
                    summary=f"Conflicting application_deadline across sources: {deadlines}",
                )
            )

        # 3. Benefit amount conflict
        amounts_by_source: dict[str, tuple[float | None, ...]] = {}
        for c in group:
            nums = tuple(
                b.get("amount_max") or b.get("amount_min")
                for b in c.benefits
                if isinstance(b, dict) and (b.get("amount_max") is not None or b.get("amount_min") is not None)
            )
            if nums:
                amounts_by_source[c.source_key] = nums
        if len(set(amounts_by_source.values())) > 1:
            slug_conflicts.append(
                ConflictReport(
                    scheme_slug=slug,
                    field_name="benefits",
                    values_by_source={k: list(v) for k, v in amounts_by_source.items()},
                    summary=f"Conflicting benefit amounts across sources: {amounts_by_source}",
                )
            )

        if slug_conflicts:
            conflicts[slug] = slug_conflicts

    return conflicts
