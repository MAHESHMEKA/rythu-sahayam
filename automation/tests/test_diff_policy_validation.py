"""Tests for SHA-256 diffing, PublicationPolicyEngine, validation, and cross-source conflicts."""

from __future__ import annotations

import unittest
from datetime import date

from automation.comparison.diff_engine import compare_scheme_snapshots, compute_document_hash
from automation.comparison.policy import PublicationPolicyEngine, compute_scheme_timestamps
from automation.models import (
    ApplicationStatus,
    ExtractedSchemeCandidate,
    PublicationRecommendation,
    ReviewStatus,
    SchemeTimestamps,
)
from automation.validation.schema_validator import (
    detect_cross_source_conflicts,
    validate_candidate,
)


def _sample_candidate(**overrides: object) -> ExtractedSchemeCandidate:
    base = dict(
        scheme_slug="pm-kisan",
        official_name="Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
        display_name="PM-KISAN Income Support",
        government_type="central",
        implementing_department="Ministry of Agriculture & Farmers Welfare",
        source_key="myscheme",
        source_url="https://www.myscheme.gov.in/schemes/pm-kisan",
        short_description="Income support of Rs. 6,000 per year to farmer families.",
        detailed_description="Eligible farmer families receive Rs. 6,000 per year via DBT.",
        benefits=[{"benefit_type": "cash_transfer", "amount_min": 6000, "amount_max": 6000, "currency": "INR"}],
        eligibility_clauses=[{"rule_key": "land", "description_en": "Cultivable landholding family"}],
        required_documents=[{"doc_code": "aadhaar", "name_en": "Aadhaar Card"}],
        official_links=["https://pmkisan.gov.in", "https://www.myscheme.gov.in/schemes/pm-kisan"],
        application_status=ApplicationStatus.CONTINUOUS.value,
        source_publication_date="2026-11-15",
        effective_date="2026-11-15",
        reliability_tier=1,
        confidence_score=0.96,
        is_ai_derived=False,
    )
    base.update(overrides)
    return ExtractedSchemeCandidate(**base)  # type: ignore[arg-type]


class DiffPolicyValidationTests(unittest.TestCase):
    def test_normalized_sha256_ignores_whitespace_jitter(self) -> None:
        h1 = compute_document_hash("PM-KISAN   Rs. 6,000\n\nper year")
        h2 = compute_document_hash("  PM-KISAN Rs. 6,000 per year  ")
        self.assertEqual(h1, h2)

    def test_auto_publish_eligible_only_for_minor_tier1_clarification(self) -> None:
        baseline = _sample_candidate().comparable_snapshot()
        minor_update = _sample_candidate(
            detailed_description="Eligible farmer families receive Rs. 6,000 per year via DBT and e-KYC."
        )
        diffs = compare_scheme_snapshots(baseline, minor_update)
        self.assertEqual(len(diffs), 1)
        evaluated = PublicationPolicyEngine().evaluate_all(diffs, candidate=minor_update)
        self.assertEqual(evaluated[0].recommendation, PublicationRecommendation.AUTO_PUBLISH_ELIGIBLE.value)
        self.assertFalse(evaluated[0].is_material_change)

    def test_material_changes_force_admin_review_required(self) -> None:
        baseline = _sample_candidate().comparable_snapshot()
        policy = PublicationPolicyEngine()

        # 1. Benefit amount change
        benefit_cand = _sample_candidate(
            benefits=[{"benefit_type": "cash_transfer", "amount_min": 8000, "amount_max": 8000, "currency": "INR"}]
        )
        eval_benefit = policy.evaluate_all(compare_scheme_snapshots(baseline, benefit_cand), candidate=benefit_cand)
        self.assertEqual(eval_benefit[0].recommendation, PublicationRecommendation.ADMIN_REVIEW_REQUIRED.value)

        # 2. Eligibility change
        elig_cand = _sample_candidate(
            eligibility_clauses=[{"rule_key": "tenant", "description_en": "Includes tenant farmers"}]
        )
        eval_elig = policy.evaluate_all(compare_scheme_snapshots(baseline, elig_cand), candidate=elig_cand)
        self.assertEqual(eval_elig[0].recommendation, PublicationRecommendation.ADMIN_REVIEW_REQUIRED.value)

        # 3. Status suspension change
        susp_cand = _sample_candidate(application_status=ApplicationStatus.TEMPORARILY_SUSPENDED.value)
        eval_susp = policy.evaluate_all(compare_scheme_snapshots(baseline, susp_cand), candidate=susp_cand)
        self.assertEqual(eval_susp[0].recommendation, PublicationRecommendation.ADMIN_REVIEW_REQUIRED.value)

        # 4. Date change
        date_cand = _sample_candidate(application_deadline="2026-12-31")
        eval_date = policy.evaluate_all(compare_scheme_snapshots(baseline, date_cand), candidate=date_cand)
        self.assertEqual(eval_date[0].recommendation, PublicationRecommendation.ADMIN_REVIEW_REQUIRED.value)

        # 5. AI-derived or low confidence or Tier-2 source on minor text change still requires admin review
        ai_minor = _sample_candidate(
            detailed_description="Eligible farmer families receive Rs. 6,000 per year via DBT and e-KYC.",
            is_ai_derived=True,
        )
        eval_ai = policy.evaluate_all(compare_scheme_snapshots(baseline, ai_minor), candidate=ai_minor)
        self.assertEqual(eval_ai[0].recommendation, PublicationRecommendation.ADMIN_REVIEW_REQUIRED.value)

    def test_cross_source_conflict_forces_needs_verification(self) -> None:
        c_open = _sample_candidate(
            scheme_slug="pmfby",
            source_key="central_agri",
            source_url="https://agriwelfare.gov.in/en/Major",
            application_status=ApplicationStatus.APPLICATIONS_OPEN.value,
        )
        c_susp = _sample_candidate(
            scheme_slug="pmfby",
            source_key="ap_agri",
            source_url="https://apagriculture.vassarlabs.com/pmfby-notice",
            application_status=ApplicationStatus.TEMPORARILY_SUSPENDED.value,
        )
        conflicts = detect_cross_source_conflicts([c_open, c_susp])
        self.assertIn("pmfby", conflicts)

        diffs = compare_scheme_snapshots(None, c_open)
        evaluated = PublicationPolicyEngine().evaluate_all(
            diffs,
            candidate=c_open,
            conflicts=conflicts["pmfby"],
        )
        self.assertTrue(evaluated[0].conflict_detected)
        self.assertEqual(evaluated[0].recommendation, PublicationRecommendation.ADMIN_REVIEW_REQUIRED.value)
        self.assertEqual(evaluated[0].review_status, ReviewStatus.NEEDS_VERIFICATION.value)

    def test_four_freshness_timestamps_tracked_independently(self) -> None:
        initial = SchemeTimestamps(
            last_checked_at="2026-12-01T00:00:00Z",
            last_fetched_at="2026-12-01T00:00:00Z",
            last_verified_at="2026-12-01T00:00:00Z",
            last_content_updated_at="2026-11-15T00:00:00Z",
        )
        unchanged = compute_scheme_timestamps(
            previous=initial,
            checked_at="2026-12-19T09:00:00Z",
            fetched_succeeded=True,
            fetched_at="2026-12-19T09:00:00Z",
            verified_succeeded=True,
            verified_at="2026-12-19T09:00:00Z",
            content_changed_and_applied=False,
            updated_at=None,
        )
        self.assertEqual(unchanged.last_checked_at, "2026-12-19T09:00:00Z")
        self.assertEqual(unchanged.last_fetched_at, "2026-12-19T09:00:00Z")
        self.assertEqual(unchanged.last_verified_at, "2026-12-19T09:00:00Z")
        # Content update timestamp must remain unchanged when nothing changed!
        self.assertEqual(unchanged.last_content_updated_at, "2026-11-15T00:00:00Z")

    def test_schema_validator_rejects_fabricated_dates_bad_urls_and_status_contradiction(self) -> None:
        bad_url_cand = _sample_candidate(source_url="ftp://fake.local/bad")
        res1 = validate_candidate(bad_url_cand, reference_date=date(2026, 12, 19))
        self.assertFalse(res1.is_valid)

        bad_date_cand = _sample_candidate(
            application_start_date="2026-12-20",
            application_deadline="2026-12-01",
            source_publication_date="2099-01-01",
        )
        res2 = validate_candidate(bad_date_cand, reference_date=date(2026, 12, 19))
        self.assertFalse(res2.is_valid)
        self.assertGreaterEqual(len(res2.errors), 2)

        contradictory_cand = _sample_candidate(
            application_status=ApplicationStatus.APPLICATIONS_OPEN.value,
            short_description="Scheme is temporarily suspended for Rabi season.",
        )
        res3 = validate_candidate(contradictory_cand, reference_date=date(2026, 12, 19))
        self.assertFalse(res3.is_valid)


if __name__ == "__main__":  # pragma: no cover
    unittest.main()
