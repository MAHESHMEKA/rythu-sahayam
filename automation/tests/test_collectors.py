"""Tests for collectors, registry, domain validation, robots.txt, rate limiting, and CAPTCHA/outage handling."""

from __future__ import annotations

import json
import shutil
import tempfile
import unittest
from pathlib import Path

import httpx

from automation.collectors.base import (
    AccessControlBlockedError,
    InvalidDomainError,
    PoliteHttpClient,
    RobotsDisallowedError,
    detect_access_control_block,
    validate_official_url,
)
from automation.collectors.registry import (
    APISetuMySchemeConnector,
    StandardWebConnector,
    build_default_registry,
)
from automation.config import AutomationConfig
from automation.models import FetchOutcome, SourceConfig

FIXTURES_DIR = Path(__file__).resolve().parents[1] / "fixtures"


class FakeClock:
    def __init__(self) -> None:
        self.now = 100.0
        self.sleeps: list[float] = []

    def time(self) -> float:
        return self.now

    def sleep(self, seconds: float) -> None:
        self.sleeps.append(seconds)
        self.now += seconds


class CollectorSafetyTests(unittest.TestCase):
    def test_registry_contains_all_seven_required_sources(self) -> None:
        registry = build_default_registry()
        keys = {cfg.connector_key for cfg in registry.list_configs()}
        expected = {
            "myscheme",
            "api_setu_myscheme",
            "central_agri",
            "ap_agri",
            "ap_egazette",
            "india_egazette",
            "pib",
        }
        self.assertEqual(keys, expected)

    def test_extensible_registry_accepts_custom_source(self) -> None:
        registry = build_default_registry()
        registry.register(
            SourceConfig(
                connector_key="ap_horticulture",
                name="AP Horticulture Department",
                domain="horticulture.ap.gov.in",
                allowed_domains=("horticulture.ap.gov.in",),
                base_url="https://horticulture.ap.gov.in",
                source_type="state_portal",
            )
        )
        self.assertIn("ap_horticulture", {c.connector_key for c in registry.list_configs()})

    def test_domain_validation_blocks_spoofing_and_private_ips(self) -> None:
        allowed = ("myscheme.gov.in", "www.myscheme.gov.in")
        self.assertEqual(
            validate_official_url("https://www.myscheme.gov.in/schemes", allowed),
            "https://www.myscheme.gov.in/schemes",
        )
        self.assertEqual(
            validate_official_url("https://api.myscheme.gov.in/v1/schemes", allowed),
            "https://api.myscheme.gov.in/v1/schemes",
        )
        for bad_url in (
            "https://evil-myscheme.gov.in/schemes",
            "https://myscheme.gov.in.attacker.com/schemes",
            "http://localhost:8000/secret",
            "http://127.0.0.1/admin",
            "http://169.254.169.254/latest/meta-data",
            "ftp://myscheme.gov.in/file",
        ):
            with self.assertRaises(InvalidDomainError, msg=f"Should reject {bad_url}"):
                validate_official_url(bad_url, allowed)

    def test_robots_txt_disallow_aborts_politely(self) -> None:
        def handler(request: httpx.Request) -> httpx.Response:
            if request.url.path == "/robots.txt":
                return httpx.Response(200, text="User-agent: *\nDisallow: /private/\n")
            return httpx.Response(200, text="<html><body>Should not fetch</body></html>")

        clock = FakeClock()
        client = PoliteHttpClient(
            user_agent="RythuSahayamIntelligenceBot/1.0",
            rate_limit_seconds=1.5,
            respect_robots_txt=True,
            transport=httpx.MockTransport(handler),
            clock=clock.time,
            sleeper=clock.sleep,
        )
        with self.assertRaises(RobotsDisallowedError):
            client.get(
                "https://agriwelfare.gov.in/private/draft",
                allowed_domains=("agriwelfare.gov.in",),
            )

    def test_rate_limiting_and_exponential_backoff_retries(self) -> None:
        attempts = {"count": 0}

        def handler(request: httpx.Request) -> httpx.Response:
            if request.url.path == "/robots.txt":
                return httpx.Response(404)
            attempts["count"] += 1
            if attempts["count"] < 3:
                return httpx.Response(503, text="Temporary Maintenance")
            return httpx.Response(200, text="<html><h1>PM-KISAN</h1></html>")

        clock = FakeClock()
        client = PoliteHttpClient(
            user_agent="RythuSahayamIntelligenceBot/1.0",
            rate_limit_seconds=2.0,
            max_retries=2,
            respect_robots_txt=True,
            transport=httpx.MockTransport(handler),
            clock=clock.time,
            sleeper=clock.sleep,
        )
        resp = client.get(
            "https://agriwelfare.gov.in/en/Major",
            allowed_domains=("agriwelfare.gov.in",),
        )
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(attempts["count"], 3)
        # Verify rate-limit sleeps (2.0s) and exponential backoff sleeps (0.5s, 1.0s) occurred
        self.assertIn(2.0, clock.sleeps)
        self.assertIn(0.5, clock.sleeps)
        self.assertIn(1.0, clock.sleeps)

    def test_captcha_or_login_wall_aborts_politely_never_retries_or_bypasses(self) -> None:
        calls = {"count": 0}

        def handler(request: httpx.Request) -> httpx.Response:
            if request.url.path == "/robots.txt":
                return httpx.Response(404)
            calls["count"] += 1
            html = (FIXTURES_DIR / "edge_cases" / "captcha_gate.html").read_text(encoding="utf-8")
            return httpx.Response(403, text=html, headers={"cf-mitigated": "challenge"})

        clock = FakeClock()
        client = PoliteHttpClient(
            user_agent="RythuSahayamIntelligenceBot/1.0",
            rate_limit_seconds=0.0,
            max_retries=3,
            transport=httpx.MockTransport(handler),
            clock=clock.time,
            sleeper=clock.sleep,
        )
        src_cfg = SourceConfig(
            connector_key="ap_egazette",
            name="AP e-Gazette",
            domain="apegazette.cgg.gov.in",
            allowed_domains=("apegazette.cgg.gov.in",),
            base_url="https://apegazette.cgg.gov.in",
            source_type="gazette",
            endpoints=["https://apegazette.cgg.gov.in"],
        )
        connector = StandardWebConnector(src_cfg, http_client=client)
        cfg = AutomationConfig.from_env(dry_run=True, use_fixtures=False)
        docs, summary = connector.collect_safe(cfg)

        # Must abort on first attempt without retrying CAPTCHA
        self.assertEqual(calls["count"], 1)
        self.assertEqual(summary["status"], FetchOutcome.BLOCKED_BY_ACCESS_CONTROL.value)
        self.assertEqual(docs[0].fetch_outcome, FetchOutcome.BLOCKED_BY_ACCESS_CONTROL.value)

    def test_login_redirect_detected_as_access_control(self) -> None:
        reason = detect_access_control_block(
            200,
            {},
            "<html><body>Sign in to continue</body></html>",
            final_url="https://myscheme.gov.in/login?next=/admin",
        )
        self.assertIsNotNone(reason)

    def test_unconfigured_api_setu_returns_graceful_notice_without_crashing(self) -> None:
        registry = build_default_registry()
        cfg_obj = registry.get_config("api_setu_myscheme")
        connector = APISetuMySchemeConnector(cfg_obj)
        runtime_cfg = AutomationConfig(dry_run=True, use_fixtures=False)
        docs, summary = connector.collect_safe(runtime_cfg)

        self.assertEqual(summary["status"], FetchOutcome.UNCONFIGURED.value)
        self.assertEqual(docs[0].fetch_outcome, FetchOutcome.UNCONFIGURED.value)
        self.assertIn("API_SETU_API_KEY", summary["error_message"])

    def test_unavailable_fixture_and_captcha_fixture_in_isolation(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            shutil.copytree(FIXTURES_DIR, tmp_path / "fixtures")
            fdir = tmp_path / "fixtures"

            blocked_cfg = SourceConfig(
                connector_key="blocked_test",
                name="Blocked Portal",
                domain="apegazette.cgg.gov.in",
                allowed_domains=("apegazette.cgg.gov.in",),
                base_url="https://apegazette.cgg.gov.in",
                source_type="gazette",
                fixture_files=["edge_cases/captcha_gate.html"],
            )
            unavailable_cfg = SourceConfig(
                connector_key="down_test",
                name="Down Portal",
                domain="egazette.gov.in",
                allowed_domains=("egazette.gov.in",),
                base_url="https://egazette.gov.in",
                source_type="gazette",
                fixture_files=["edge_cases/unavailable_source.txt"],
            )

            runtime_cfg = AutomationConfig(dry_run=True, use_fixtures=True, fixtures_dir=fdir)
            docs1, sum1 = StandardWebConnector(blocked_cfg).collect_safe(runtime_cfg)
            docs2, sum2 = StandardWebConnector(unavailable_cfg).collect_safe(runtime_cfg)

            self.assertEqual(sum1["status"], FetchOutcome.BLOCKED_BY_ACCESS_CONTROL.value)
            self.assertEqual(docs1[0].fetch_outcome, FetchOutcome.BLOCKED_BY_ACCESS_CONTROL.value)
            self.assertEqual(sum2["status"], FetchOutcome.UNAVAILABLE.value)
            self.assertEqual(docs2[0].fetch_outcome, FetchOutcome.UNAVAILABLE.value)


if __name__ == "__main__":  # pragma: no cover
    unittest.main()
