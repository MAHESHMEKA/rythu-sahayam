"""Core typed data models and JSON schema helpers for the intelligence pipeline."""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from enum import Enum
from typing import Any


def utc_now_iso() -> str:
    """Return current UTC timestamp in ISO-8601 format with Z suffix."""
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


class GovernmentType(str, Enum):
    CENTRAL = "central"
    STATE = "state"
    JOINT = "joint"


class ApplicationStatus(str, Enum):
    APPLICATIONS_OPEN = "applications_open"
    UPCOMING = "upcoming"
    APPLICATIONS_CLOSED = "applications_closed"
    CONTINUOUS = "continuous"
    TEMPORARILY_SUSPENDED = "temporarily_suspended"
    AVAILABILITY_UNKNOWN = "availability_unknown"
    VERIFICATION_REQUIRED = "verification_required"


class VerificationStatus(str, Enum):
    UNVERIFIED = "unverified"
    PENDING_REVIEW = "pending_review"
    VERIFIED = "verified"
    OUTDATED = "outdated"


class TranslationStatus(str, Enum):
    DRAFT = "draft"
    AWAITING_REVIEW = "awaiting_review"
    REVIEWED = "reviewed"
    VERIFIED = "verified"


class FetchOutcome(str, Enum):
    FETCHED = "fetched"
    BLOCKED_BY_ACCESS_CONTROL = "blocked_by_access_control"
    ROBOTS_DISALLOWED = "robots_disallowed"
    UNAVAILABLE = "unavailable"
    UNCONFIGURED = "unconfigured"
    PARSE_ERROR = "parse_error"
    INVALID_DOMAIN = "invalid_domain"


class PublicationRecommendation(str, Enum):
    AUTO_PUBLISH_ELIGIBLE = "auto_publish_eligible"
    ADMIN_REVIEW_REQUIRED = "admin_review_required"


class ReviewStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    NEEDS_VERIFICATION = "needs_verification"


class JobStatus(str, Enum):
    RUNNING = "running"
    SUCCEEDED = "succeeded"
    PARTIAL = "partial"
    FAILED = "failed"


@dataclass(slots=True)
class SourceConfig:
    """Configuration for a registered official government scheme source."""

    connector_key: str
    name: str
    domain: str
    allowed_domains: tuple[str, ...]
    base_url: str
    source_type: str
    categories: list[str] = field(default_factory=list)
    reliability_tier: int = 1
    fetch_frequency_hours: int = 24
    requires_credentials: bool = False
    required_env_vars: list[str] = field(default_factory=list)
    is_enabled: bool = True
    rate_limit_seconds: float = 2.0
    timeout_seconds: float = 15.0
    max_retries: int = 2
    endpoints: list[str] = field(default_factory=list)
    fixture_files: list[str] = field(default_factory=list)
    api_config_ref: str | None = None

    def to_dict(self) -> dict[str, Any]:
        data = asdict(self)
        data["allowed_domains"] = list(self.allowed_domains)
        return data


@dataclass(slots=True)
class FetchedDocument:
    """Raw and text-extracted document fetched from an official source or fixture."""

    source_key: str
    source_name: str
    source_domain: str
    source_url: str
    external_id: str
    content_type: str
    title: str = ""
    raw_bytes: bytes = field(default=b"", repr=False)
    text_content: str = ""
    content_hash: str = ""
    published_at: str | None = None
    fetched_at: str = field(default_factory=utc_now_iso)
    http_status: int | None = None
    metadata: dict[str, Any] = field(default_factory=dict)
    fetch_outcome: str = FetchOutcome.FETCHED.value
    error_message: str | None = None
    evidence_excerpt: str = ""

    def to_dict(self, include_raw: bool = False) -> dict[str, Any]:
        data = asdict(self)
        if not include_raw:
            data.pop("raw_bytes", None)
        else:
            data["raw_bytes_len"] = len(self.raw_bytes)
            data.pop("raw_bytes", None)
        return data


@dataclass(slots=True)
class ExtractedSchemeCandidate:
    """Normalized scheme candidate extracted deterministically or via optional AI."""

    scheme_slug: str
    official_name: str
    display_name: str
    government_type: str
    implementing_department: str
    source_key: str
    source_url: str
    country: str = "IN"
    state_codes: list[str] = field(default_factory=list)
    district_codes: list[str] = field(default_factory=list)
    categories: list[str] = field(default_factory=list)
    crop_applicability: list[str] = field(default_factory=list)
    short_description: str = ""
    detailed_description: str = ""
    benefits: list[dict[str, Any]] = field(default_factory=list)
    eligibility_clauses: list[dict[str, Any]] = field(default_factory=list)
    required_documents: list[dict[str, Any]] = field(default_factory=list)
    application_method: str = ""
    application_url: str | None = None
    guidelines_url: str | None = None
    official_links: list[str] = field(default_factory=list)
    application_start_date: str | None = None
    application_deadline: str | None = None
    application_status: str = ApplicationStatus.VERIFICATION_REQUIRED.value
    source_publication_date: str | None = None
    effective_date: str | None = None
    reliability_tier: int = 1
    extraction_method: str = "deterministic_html"
    confidence_score: float = 1.0
    is_ai_derived: bool = False
    raw_excerpt: str = ""
    warnings: list[str] = field(default_factory=list)
    metadata: dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)

    def comparable_snapshot(self) -> dict[str, Any]:
        """Return canonical structured fields used by the diff engine."""
        return {
            "title": self.display_name or self.official_name,
            "official_name": self.official_name,
            "description": self.detailed_description or self.short_description,
            "short_description": self.short_description,
            "benefits": self.benefits,
            "eligibility": self.eligibility_clauses,
            "documents": self.required_documents,
            "dates": {
                "application_start_date": self.application_start_date,
                "application_deadline": self.application_deadline,
                "effective_date": self.effective_date,
                "source_publication_date": self.source_publication_date,
            },
            "application_status": self.application_status,
            "official_links": sorted(set(self.official_links)),
        }


@dataclass(slots=True)
class DiffChange:
    """Field-level difference detected between stored scheme state and fetched candidate."""

    scheme_slug: str
    field_name: str
    previous_value: Any
    new_value: Any
    diff_summary: str
    is_material_change: bool
    materiality_reason: str
    confidence_score: float
    source_key: str
    source_url: str
    source_published_at: str | None = None
    effective_date: str | None = None
    recommendation: str = PublicationRecommendation.ADMIN_REVIEW_REQUIRED.value
    review_status: str = ReviewStatus.PENDING.value
    conflict_detected: bool = False
    conflict_details: str | None = None
    detected_at: str = field(default_factory=utc_now_iso)

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(slots=True)
class EvidenceRecord:
    """Official source evidence record linked to a scheme and source snapshot."""

    scheme_slug: str
    source_key: str
    source_url: str
    document_title: str
    content_hash: str
    published_at: str | None
    fetched_at: str
    excerpt: str
    verified_at: str | None = None
    storage_path: str | None = None
    is_official_evidence: bool = True

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(slots=True)
class SchemeTimestamps:
    """Four distinct freshness timestamps tracked independently per policy."""

    last_checked_at: str | None = None
    last_fetched_at: str | None = None
    last_verified_at: str | None = None
    last_content_updated_at: str | None = None

    def to_dict(self) -> dict[str, str | None]:
        return asdict(self)


@dataclass(slots=True)
class TranslationCandidate:
    """Draft translation candidate awaiting human review (never auto-verified)."""

    scheme_slug: str
    language: str
    title: str
    short_description: str
    detailed_description: str
    benefits_summary: str = ""
    eligibility_summary: str = ""
    documents_summary: str = ""
    application_steps_summary: str = ""
    translation_status: str = TranslationStatus.AWAITING_REVIEW.value
    glossary_terms_applied: list[str] = field(default_factory=list)
    glossary_violations: list[str] = field(default_factory=list)
    provider: str = "deterministic_glossary"
    generated_at: str = field(default_factory=utc_now_iso)

    def __post_init__(self) -> None:
        if self.translation_status == TranslationStatus.VERIFIED.value:
            raise ValueError(
                "Generated TranslationCandidate cannot be marked 'verified'; human verification is required."
            )

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(slots=True)
class ValidationResult:
    """Outcome of strict validation checks on an extracted candidate or AI payload."""

    is_valid: bool
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(slots=True)
class SyncJobReport:
    """Comprehensive execution summary for a dry-run or live sync job."""

    job_run_id: str
    job_name: str
    mode: str
    status: str = JobStatus.RUNNING.value
    started_at: str = field(default_factory=utc_now_iso)
    finished_at: str | None = None
    sources_checked: int = 0
    sources_succeeded: int = 0
    sources_blocked: int = 0
    sources_unconfigured: int = 0
    sources_failed: int = 0
    documents_fetched: int = 0
    candidates_extracted: int = 0
    validation_failures: int = 0
    updates_detected: int = 0
    auto_publish_eligible_count: int = 0
    admin_review_required_count: int = 0
    conflicts_detected: int = 0
    translations_generated: int = 0
    source_summaries: list[dict[str, Any]] = field(default_factory=list)
    timestamp_updates: dict[str, dict[str, str | None]] = field(default_factory=dict)
    diffs: list[DiffChange] = field(default_factory=list)
    evidence_records: list[EvidenceRecord] = field(default_factory=list)
    translation_candidates: list[TranslationCandidate] = field(default_factory=list)
    update_logs: list[dict[str, Any]] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return {
            "job_run_id": self.job_run_id,
            "job_name": self.job_name,
            "mode": self.mode,
            "status": self.status,
            "started_at": self.started_at,
            "finished_at": self.finished_at,
            "sources_checked": self.sources_checked,
            "sources_succeeded": self.sources_succeeded,
            "sources_blocked": self.sources_blocked,
            "sources_unconfigured": self.sources_unconfigured,
            "sources_failed": self.sources_failed,
            "documents_fetched": self.documents_fetched,
            "candidates_extracted": self.candidates_extracted,
            "validation_failures": self.validation_failures,
            "updates_detected": self.updates_detected,
            "auto_publish_eligible_count": self.auto_publish_eligible_count,
            "admin_review_required_count": self.admin_review_required_count,
            "conflicts_detected": self.conflicts_detected,
            "translations_generated": self.translations_generated,
            "source_summaries": self.source_summaries,
            "timestamp_updates": self.timestamp_updates,
            "diffs": [d.to_dict() for d in self.diffs],
            "evidence_records": [e.to_dict() for e in self.evidence_records],
            "translation_candidates": [t.to_dict() for t in self.translation_candidates],
            "update_logs": self.update_logs,
            "errors": self.errors,
        }
