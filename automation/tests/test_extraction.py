"""Tests for HTML, RSS, JSON, PDF extraction and optional schema-validated AI extractor."""

from __future__ import annotations

import json
import unittest
from pathlib import Path

import httpx

from automation.config import AutomationConfig
from automation.extraction.ai_extractor import AIExtractionError, AIExtractor
from automation.extraction.html_parser import (
    parse_html_document,
    parse_json_document,
    parse_rss_document,
)
from automation.extraction.pdf_parser import extract_pdf_text, parse_pdf_document
from automation.models import FetchOutcome, FetchedDocument

FIXTURES_DIR = Path(__file__).resolve().parents[1] / "fixtures"


class ExtractionTests(unittest.TestCase):
    def test_html_parser_bs4_and_stdlib_fallback_extract_scheme_fields(self) -> None:
        html_bytes = (FIXTURES_DIR / "ap_agri_annadata_sukhibhava.html").read_text(encoding="utf-8")
        meta = json.loads(
            (FIXTURES_DIR / "ap_agri_annadata_sukhibhava.html.meta.json").read_text(encoding="utf-8")
        )
        doc = FetchedDocument(
            source_key="ap_agri",
            source_name="AP Agriculture",
            source_domain="apagriculture.vassarlabs.com",
            source_url=meta["source_url"],
            external_id=meta["external_id"],
            content_type="html",
            title=meta["official_name"],
            text_content=html_bytes,
            published_at=meta["published_at"],
            metadata=meta,
        )

        cand_bs4 = parse_html_document(doc, force_stdlib=False)
        cand_stdlib = parse_html_document(doc, force_stdlib=True)

        for cand in (cand_bs4, cand_stdlib):
            self.assertEqual(cand.scheme_slug, "annadata-sukhibhava")
            self.assertEqual(cand.government_type, "joint")
            self.assertEqual(cand.source_publication_date, "2026-12-05")
            self.assertTrue(any(b.get("amount_max") == 20000.0 for b in cand.benefits))
            self.assertGreaterEqual(len(cand.eligibility_clauses), 1)
            self.assertGreaterEqual(len(cand.required_documents), 1)
            self.assertFalse(cand.is_ai_derived)

    def test_rss_and_json_parsers(self) -> None:
        rss_text = (FIXTURES_DIR / "pib_agriculture_rss.xml").read_text(encoding="utf-8")
        rss_doc = FetchedDocument(
            source_key="pib",
            source_name="PIB",
            source_domain="pib.gov.in",
            source_url="https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3",
            external_id="pib-1",
            content_type="rss",
            text_content=rss_text,
        )
        rss_cands = parse_rss_document(rss_doc)
        self.assertEqual(len(rss_cands), 1)
        self.assertEqual(rss_cands[0].source_publication_date, "2026-12-10")
        self.assertEqual(rss_cands[0].application_deadline, "2026-12-30")

        json_text = (FIXTURES_DIR / "myscheme_pm_kisan.json").read_text(encoding="utf-8")
        json_doc = FetchedDocument(
            source_key="myscheme",
            source_name="MyScheme",
            source_domain="myscheme.gov.in",
            source_url="https://www.myscheme.gov.in/schemes/pm-kisan",
            external_id="myscheme-1",
            content_type="json",
            text_content=json_text,
        )
        json_cands = parse_json_document(json_doc)
        self.assertEqual(len(json_cands), 1)
        self.assertEqual(json_cands[0].scheme_slug, "pm-kisan")
        self.assertEqual(json_cands[0].benefits[0]["amount_max"], 6000)

    def test_valid_pdf_and_corrupt_encrypted_image_only_pdfs(self) -> None:
        valid_bytes = (FIXTURES_DIR / "ap_egazette_drip_subsidy.pdf").read_bytes()
        meta = json.loads(
            (FIXTURES_DIR / "ap_egazette_drip_subsidy.pdf.meta.json").read_text(encoding="utf-8")
        )
        doc = FetchedDocument(
            source_key="ap_egazette",
            source_name="AP e-Gazette",
            source_domain="apegazette.cgg.gov.in",
            source_url=meta["source_url"],
            external_id=meta["external_id"],
            content_type="pdf",
            raw_bytes=valid_bytes,
            metadata=meta,
            fetch_outcome=FetchOutcome.FETCHED.value,
        )
        cand, pdf_res = parse_pdf_document(doc)
        self.assertTrue(pdf_res.ok)
        self.assertIsNotNone(cand)
        assert cand is not None
        self.assertEqual(cand.scheme_slug, "ap-micro-irrigation-drip-subsidy")
        self.assertIn("Drip Irrigation", doc.text_content)
        self.assertTrue(len(doc.content_hash) == 64)

        corrupt_res = extract_pdf_text((FIXTURES_DIR / "edge_cases" / "corrupt_notification.pdf").read_bytes())
        self.assertFalse(corrupt_res.ok)
        self.assertEqual(corrupt_res.error_type, "corrupt_pdf")

        image_only_res = extract_pdf_text((FIXTURES_DIR / "edge_cases" / "image_only_scan.pdf").read_bytes())
        self.assertFalse(image_only_res.ok)
        self.assertEqual(image_only_res.error_type, "image_only_pdf")

        encrypted_res = extract_pdf_text((FIXTURES_DIR / "edge_cases" / "encrypted_gazette.pdf").read_bytes())
        self.assertFalse(encrypted_res.ok)
        self.assertEqual(encrypted_res.error_type, "encrypted_pdf")

    def test_ai_extractor_disabled_without_key_and_rejects_invalid_ai_json(self) -> None:
        cfg_no_ai = AutomationConfig(dry_run=True, ai_provider=None, ai_api_key=None)
        extractor_off = AIExtractor(cfg_no_ai)
        self.assertFalse(extractor_off.is_enabled)
        dummy_doc = FetchedDocument(
            source_key="pib",
            source_name="PIB",
            source_domain="pib.gov.in",
            source_url="https://pib.gov.in/release",
            external_id="pib-x",
            content_type="html",
            text_content="Official release dated 2026-12-10 for farmers.",
        )
        self.assertIsNone(extractor_off.extract_candidate(dummy_doc))

        # Invalid AI JSON payload must fail strict schema checks
        bad_json = (FIXTURES_DIR / "edge_cases" / "invalid_ai_output.json").read_text(encoding="utf-8")
        cfg_ai = AutomationConfig(dry_run=True, ai_provider="openai", ai_api_key="test-only-token")
        extractor_on = AIExtractor(cfg_ai)
        with self.assertRaises(AIExtractionError):
            extractor_on.parse_and_validate_json(bad_json, doc=dummy_doc)

    def test_valid_mocked_openai_and_gemini_ai_extraction_flagged_ai_derived(self) -> None:
        doc = FetchedDocument(
            source_key="pib",
            source_name="PIB",
            source_domain="pib.gov.in",
            source_url="https://pib.gov.in/release/123",
            external_id="pib-123",
            content_type="html",
            text_content=(
                "Pradhan Mantri Krishi Sinchayee Yojana issued on 2026-12-10 by Ministry of Agriculture "
                "effective 2026-12-10 at https://pmksy.gov.in"
            ),
        )
        valid_payload = json.dumps(
            {
                "official_name": "Pradhan Mantri Krishi Sinchayee Yojana",
                "display_name": "PMKSY Irrigation",
                "government_type": "central",
                "implementing_department": "Ministry of Agriculture & Farmers Welfare",
                "short_description": "Micro irrigation subsidy scheme for farmers.",
                "application_status": "applications_open",
                "source_publication_date": "2026-12-10",
                "effective_date": "2026-12-10",
                "official_links": ["https://pmksy.gov.in"],
                "confidence_score": 0.91,
            }
        )

        def openai_handler(_req: httpx.Request) -> httpx.Response:
            return httpx.Response(
                200,
                json={"choices": [{"message": {"content": valid_payload}}]},
            )

        def gemini_handler(_req: httpx.Request) -> httpx.Response:
            return httpx.Response(
                200,
                json={"candidates": [{"content": {"parts": [{"text": valid_payload}]}}]},
            )

        openai_ext = AIExtractor(
            AutomationConfig(dry_run=True, ai_provider="openai", ai_api_key="mock-key"),
            transport=httpx.MockTransport(openai_handler),
        )
        gemini_ext = AIExtractor(
            AutomationConfig(dry_run=True, ai_provider="gemini", ai_api_key="mock-key"),
            transport=httpx.MockTransport(gemini_handler),
        )

        c1 = openai_ext.extract_candidate(doc)
        c2 = gemini_ext.extract_candidate(doc)
        assert c1 is not None and c2 is not None
        self.assertTrue(c1.is_ai_derived)
        self.assertTrue(c2.is_ai_derived)
        self.assertEqual(c1.extraction_method, "ai_assisted")
        self.assertEqual(c2.reliability_tier, 2)


if __name__ == "__main__":  # pragma: no cover
    unittest.main()
