"""Tests for agricultural glossary enforcement, translation awaiting_review gate, dry-run CLI, and live Supabase sync."""

from __future__ import annotations

import json
import unittest
from pathlib import Path
from unittest.mock import patch

import httpx

from automation.cli import main as cli_main
from automation.config import AutomationConfig
from automation.models import (
    ExtractedSchemeCandidate,
    TranslationCandidate,
    TranslationStatus,
)
from automation.synchronization.pipeline import SchemeIntelligencePipeline
from automation.synchronization.supabase_sync import SupabaseRestClient, SupabaseSynchronizer
from automation.translation.candidate_translator import CandidateTranslator
from automation.translation.glossary import AgriculturalGlossary

FIXTURES_DIR = Path(__file__).resolve().parents[1] / "fixtures"


class TranslationAndSyncTests(unittest.TestCase):
    def test_glossary_compliance_and_awaiting_review_enforcement(self) -> None:
        glossary = AgriculturalGlossary()
        applied, violations = glossary.check_compliance(
            source_english="PM-KISAN Direct Benefit Transfer with Pattadar Passbook",
            translated_text="పీఎం-కిసాన్ మరియు పట్టాదార్ పాస్‌బుక్ ద్వారా ప్రత్యక్ష నగదు బదిలీ (DBT)",
            target_language="te",
        )
        self.assertEqual(set(applied), {"pm_kisan", "dbt", "pattadar_passbook"})
        self.assertEqual(violations, [])

        # Missing glossary translation triggers violation detection
        _, bad_violations = glossary.check_compliance(
            source_english="Drip Irrigation under Rythu Bharosa Kendra",
            translated_text="Generic irrigation note",
            target_language="te",
        )
        self.assertEqual(len(bad_violations), 2)

        # Model strictly refuses 'verified' on generated TranslationCandidate
        with self.assertRaises(ValueError):
            TranslationCandidate(
                scheme_slug="pm-kisan",
                language="te",
                title="Test",
                short_description="Test",
                detailed_description="Test",
                translation_status=TranslationStatus.VERIFIED.value,
            )

        cfg = AutomationConfig(dry_run=True, ai_provider=None, ai_api_key=None)
        translator = CandidateTranslator(cfg)
        cand = ExtractedSchemeCandidate(
            scheme_slug="pm-kisan",
            official_name="PM-KISAN",
            display_name="PM-KISAN",
            government_type="central",
            implementing_department="Ministry of Agriculture",
            source_key="myscheme",
            source_url="https://www.myscheme.gov.in/schemes/pm-kisan",
            short_description="Direct Benefit Transfer for Small and Marginal Farmers.",
            detailed_description="Requires Pattadar Passbook and e-KYC.",
        )
        drafts = translator.generate_candidates(cand, languages=("te", "hi"))
        self.assertEqual(len(drafts), 2)
        for d in drafts:
            self.assertEqual(d.translation_status, TranslationStatus.AWAITING_REVIEW.value)
            self.assertEqual(d.glossary_violations, [])

    def test_end_to_end_dry_run_fixtures_cli(self) -> None:
        exit_code = cli_main(["--dry-run", "--fixtures", "--json"])
        self.assertEqual(exit_code, 0)

        cfg = AutomationConfig.from_env(dry_run=True, use_fixtures=True)
        baselines = json.loads((FIXTURES_DIR / "baseline_schemes.json").read_text(encoding="utf-8"))
        report = SchemeIntelligencePipeline(cfg).run(baseline_snapshots=baselines)

        self.assertEqual(report.sources_checked, 7)
        self.assertEqual(report.sources_succeeded, 7)
        self.assertGreaterEqual(report.documents_fetched, 7)
        self.assertGreaterEqual(report.candidates_extracted, 7)
        self.assertGreater(report.auto_publish_eligible_count, 0)
        self.assertGreater(report.admin_review_required_count, 0)
        self.assertTrue(all(ev.is_official_evidence for ev in report.evidence_records))
        self.assertTrue(
            all(tr.translation_status == TranslationStatus.AWAITING_REVIEW.value for tr in report.translation_candidates)
        )
        # Verify unchanged timestamp stayed intact when PM-KISAN had only auto-publish vs check
        self.assertIn("pm-kisan", report.timestamp_updates)

    def test_live_sync_requires_supabase_secret_key(self) -> None:
        with patch.dict("os.environ", {}, clear=True):
            cfg = AutomationConfig.from_env(dry_run=False, use_fixtures=True, live_sync=True)
            with self.assertRaises(ValueError):
                cfg.validate()

    def test_live_sync_persists_snapshots_evidence_pending_updates_and_never_overwrites_verified_translations(self) -> None:
        recorded_requests: list[tuple[str, str, object]] = []

        def mock_supabase_handler(request: httpx.Request) -> httpx.Response:
            path = request.url.path.split("/rest/v1/")[-1]
            body = json.loads(request.content.decode("utf-8")) if request.content else None
            recorded_requests.append((request.method, path, body))

            if request.method == "GET" and path == "schemes":
                return httpx.Response(
                    200,
                    json=[
                        {
                            "id": "11111111-1111-1111-1111-111111111111",
                            "slug": "pm-kisan",
                            "official_name": "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
                            "display_name": "PM-KISAN Income Support",
                            "current_version": 1,
                            "publication_status": "published",
                            "application_status": "continuous",
                            "application_url": "https://pmkisan.gov.in",
                            "guidelines_url": "https://www.myscheme.gov.in/schemes/pm-kisan",
                        },
                        {
                            "id": "22222222-2222-2222-2222-222222222222",
                            "slug": "pmfby",
                            "official_name": "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
                            "display_name": "PMFBY Crop Insurance",
                            "current_version": 1,
                            "publication_status": "published",
                            "application_status": "applications_open",
                            "application_deadline": "2026-12-15",
                        },
                    ],
                )
            if request.method == "GET" and path == "scheme_translations":
                # Simulate existing human-verified Telugu translation for pm-kisan
                scheme_filter = request.url.params.get("scheme_id", "")
                lang_filter = request.url.params.get("language", "")
                if "11111111" in scheme_filter and "te" in lang_filter:
                    return httpx.Response(200, json=[{"id": "tr-1", "translation_status": "verified"}])
                return httpx.Response(200, json=[])
            if request.method == "POST":
                return httpx.Response(201, json=[{"id": f"gen-{path}-{len(recorded_requests)}"}])
            if request.method == "PATCH":
                return httpx.Response(200, json=[{"id": "patched"}])
            return httpx.Response(200, json=[])

        cfg = AutomationConfig(
            dry_run=False,
            use_fixtures=True,
            live_sync=True,
            fixtures_dir=FIXTURES_DIR,
            supabase_url="https://example.supabase.co",
            supabase_secret_key="test-service-role-secret",
        )
        rest_client = SupabaseRestClient(
            "https://example.supabase.co",
            "test-service-role-secret",
            transport=httpx.MockTransport(mock_supabase_handler),
        )
        syncer = SupabaseSynchronizer(cfg, client=rest_client)
        baselines = json.loads((FIXTURES_DIR / "baseline_schemes.json").read_text(encoding="utf-8"))

        report = SchemeIntelligencePipeline(cfg, synchronizer=syncer).run(
            baseline_snapshots=baselines,
        )

        self.assertEqual(report.status, "succeeded")
        posted_tables = [p for m, p, _b in recorded_requests if m == "POST"]
        for required_table in (
            "system_job_logs",
            "government_sources",
            "source_snapshots",
            "scheme_source_evidence",
            "detected_updates",
            "pending_updates",
            "scheme_versions",
            "scheme_translations",
            "update_logs",
        ):
            self.assertIn(required_table, posted_tables, f"Expected insert/upsert to {required_table}")

        # Verify verified Telugu translation for pm-kisan was NOT overwritten
        tr_posts = [
            b for m, p, b in recorded_requests
            if m == "POST" and p == "scheme_translations" and isinstance(b, dict)
        ]
        self.assertFalse(
            any(
                row.get("scheme_id") == "11111111-1111-1111-1111-111111111111"
                and row.get("language") == "te"
                for row in tr_posts
            )
        )
        self.assertTrue(
            all(row.get("translation_status") == "awaiting_review" for row in tr_posts)
        )

    def test_mixed_resilience_pipeline_with_captcha_outage_corrupt_pdf_conflicts_and_unchanged_rerun(self) -> None:
        from automation.collectors.registry import SourceRegistry
        from automation.models import SourceConfig

        registry = SourceRegistry(
            configs=[
                SourceConfig(
                    connector_key="central_agri",
                    name="Central Agriculture",
                    domain="agriwelfare.gov.in",
                    allowed_domains=("agriwelfare.gov.in",),
                    base_url="https://agriwelfare.gov.in",
                    source_type="ministry_portal",
                    reliability_tier=1,
                    fixture_files=["central_agri_pmfby.html"],
                ),
                SourceConfig(
                    connector_key="ap_agri",
                    name="AP Agriculture Conflict",
                    domain="apagriculture.vassarlabs.com",
                    allowed_domains=("apagriculture.vassarlabs.com",),
                    base_url="https://apagriculture.vassarlabs.com",
                    source_type="state_portal",
                    reliability_tier=1,
                    fixture_files=["edge_cases/conflicting_pmfby_ap.html"],
                ),
                SourceConfig(
                    connector_key="captcha_portal",
                    name="CAPTCHA Portal",
                    domain="apegazette.cgg.gov.in",
                    allowed_domains=("apegazette.cgg.gov.in",),
                    base_url="https://apegazette.cgg.gov.in",
                    source_type="gazette",
                    fixture_files=["edge_cases/captcha_gate.html"],
                ),
                SourceConfig(
                    connector_key="down_portal",
                    name="Unavailable Portal",
                    domain="egazette.gov.in",
                    allowed_domains=("egazette.gov.in",),
                    base_url="https://egazette.gov.in",
                    source_type="gazette",
                    fixture_files=["edge_cases/unavailable_source.txt"],
                ),
                SourceConfig(
                    connector_key="corrupt_pdf_portal",
                    name="Corrupt PDF Portal",
                    domain="apegazette.cgg.gov.in",
                    allowed_domains=("apegazette.cgg.gov.in",),
                    base_url="https://apegazette.cgg.gov.in",
                    source_type="gazette",
                    fixture_files=["edge_cases/corrupt_notification.pdf"],
                ),
            ]
        )
        cfg = AutomationConfig(dry_run=True, use_fixtures=True, fixtures_dir=FIXTURES_DIR)
        report = SchemeIntelligencePipeline(cfg, registry=registry).run()

        self.assertEqual(report.status, "partial")
        self.assertEqual(report.sources_checked, 5)
        self.assertEqual(report.sources_blocked, 1)
        self.assertEqual(report.sources_failed, 1)
        self.assertGreaterEqual(report.conflicts_detected, 1)
        self.assertTrue(any(d.conflict_detected for d in report.diffs))
        self.assertTrue(all(d.recommendation == "admin_review_required" for d in report.diffs))

        # Unchanged re-run on myscheme must produce 0 diffs and preserve last_content_updated_at
        myscheme_reg = SourceRegistry(
            configs=[
                SourceConfig(
                    connector_key="myscheme",
                    name="MyScheme",
                    domain="myscheme.gov.in",
                    allowed_domains=("myscheme.gov.in", "www.myscheme.gov.in"),
                    base_url="https://www.myscheme.gov.in",
                    source_type="national_portal",
                    reliability_tier=1,
                    fixture_files=["myscheme_pm_kisan.json"],
                )
            ]
        )
        first_run = SchemeIntelligencePipeline(cfg, registry=myscheme_reg).run()
        pm_cand_snapshot = json.loads((FIXTURES_DIR / "myscheme_pm_kisan.json").read_text())["schemes"][0]
        # Build matching exact snapshot from first run candidate via diff new_value
        exact_baseline = {
            "pm-kisan": {
                **first_run.diffs[0].new_value,
                "timestamps": {
                    "last_checked_at": "2026-12-01T00:00:00Z",
                    "last_fetched_at": "2026-12-01T00:00:00Z",
                    "last_verified_at": "2026-12-01T00:00:00Z",
                    "last_content_updated_at": "2026-11-15T00:00:00Z",
                },
            }
        }
        unchanged_run = SchemeIntelligencePipeline(cfg, registry=myscheme_reg).run(
            baseline_snapshots=exact_baseline
        )
        self.assertEqual(unchanged_run.updates_detected, 0)
        self.assertEqual(
            unchanged_run.timestamp_updates["pm-kisan"]["last_content_updated_at"],
            "2026-11-15T00:00:00Z",
        )
        self.assertNotEqual(
            unchanged_run.timestamp_updates["pm-kisan"]["last_checked_at"],
            "2026-12-01T00:00:00Z",
        )


if __name__ == "__main__":  # pragma: no cover
    unittest.main()
