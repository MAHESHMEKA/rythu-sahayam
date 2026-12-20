"""Configurable registry for all 7 official government scheme sources + extensible connectors."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from automation.collectors.base import BaseGovernmentConnector, normalize_sha256
from automation.config import AutomationConfig
from automation.models import FetchOutcome, FetchedDocument, SourceConfig


class StandardWebConnector(BaseGovernmentConnector):
    """Generic polite HTML/PDF/RSS connector for configured official endpoints."""

    def fetch_live(self, config: AutomationConfig) -> list[FetchedDocument]:
        client = self.build_http_client(config)
        docs: list[FetchedDocument] = []
        targets = self.source_config.endpoints or [self.source_config.base_url]
        for idx, url in enumerate(targets):
            resp = client.get(url, allowed_domains=self.source_config.allowed_domains)
            ctype_header = resp.headers.get("content-type", "").lower()
            if "pdf" in ctype_header or url.lower().endswith(".pdf"):
                ctype = "pdf"
                text_content = ""
                raw_bytes = resp.content
                content_hash = normalize_sha256(raw_bytes)
            elif "json" in ctype_header:
                ctype = "json"
                text_content = resp.text
                raw_bytes = resp.content
                content_hash = normalize_sha256(text_content)
            elif "xml" in ctype_header or "rss" in ctype_header:
                ctype = "rss"
                text_content = resp.text
                raw_bytes = resp.content
                content_hash = normalize_sha256(text_content)
            else:
                ctype = "html"
                text_content = resp.text
                raw_bytes = resp.content
                content_hash = normalize_sha256(text_content)

            docs.append(
                FetchedDocument(
                    source_key=self.source_key,
                    source_name=self.source_config.name,
                    source_domain=self.source_config.domain,
                    source_url=str(resp.url),
                    external_id=f"{self.source_key}-{idx + 1}",
                    content_type=ctype,
                    title=self.source_config.name,
                    raw_bytes=raw_bytes,
                    text_content=text_content,
                    content_hash=content_hash,
                    http_status=resp.status_code,
                    fetch_outcome=FetchOutcome.FETCHED.value,
                    evidence_excerpt=text_content[:400] if text_content else "",
                )
            )
        return docs


class MySchemeConnector(StandardWebConnector):
    """Connector for myscheme.gov.in public catalog / documented API."""

    def fetch_live(self, config: AutomationConfig) -> list[FetchedDocument]:
        client = self.build_http_client(config)
        headers: dict[str, str] = {"Accept": "application/json, text/html"}
        if config.myscheme_api_key:
            headers["x-api-key"] = config.myscheme_api_key

        docs: list[FetchedDocument] = []
        targets = self.source_config.endpoints or [self.source_config.base_url]
        for idx, url in enumerate(targets):
            resp = client.get(
                url,
                allowed_domains=self.source_config.allowed_domains,
                extra_headers=headers,
            )
            ctype = "json" if "json" in resp.headers.get("content-type", "").lower() else "html"
            docs.append(
                FetchedDocument(
                    source_key=self.source_key,
                    source_name=self.source_config.name,
                    source_domain=self.source_config.domain,
                    source_url=str(resp.url),
                    external_id=f"{self.source_key}-{idx + 1}",
                    content_type=ctype,
                    title=self.source_config.name,
                    raw_bytes=resp.content,
                    text_content=resp.text,
                    content_hash=normalize_sha256(resp.text),
                    http_status=resp.status_code,
                    fetch_outcome=FetchOutcome.FETCHED.value,
                    evidence_excerpt=resp.text[:400],
                )
            )
        return docs


class APISetuMySchemeConnector(BaseGovernmentConnector):
    """Connector for API Setu MyScheme API (directory.apisetu.gov.in/api-collection/myscheme)."""

    def fetch_live(self, config: AutomationConfig) -> list[FetchedDocument]:
        # Credentials are checked in collect_safe; double-check defensively.
        missing = self.missing_credentials(config)
        if missing:
            return [
                FetchedDocument(
                    source_key=self.source_key,
                    source_name=self.source_config.name,
                    source_domain=self.source_config.domain,
                    source_url=self.source_config.base_url,
                    external_id=f"{self.source_key}-unconfigured",
                    content_type="json",
                    title="API Setu MyScheme (unconfigured)",
                    fetch_outcome=FetchOutcome.UNCONFIGURED.value,
                    error_message=f"Missing credentials: {', '.join(missing)}",
                )
            ]

        client = self.build_http_client(config)
        headers = {
            "Accept": "application/json",
            "X-APISETU-APIKEY": config.api_setu_api_key or "",
            "X-APISETU-CLIENTID": config.api_setu_client_id or "",
        }
        docs: list[FetchedDocument] = []
        for idx, url in enumerate(self.source_config.endpoints or [self.source_config.base_url]):
            resp = client.get(
                url,
                allowed_domains=self.source_config.allowed_domains,
                extra_headers=headers,
            )
            docs.append(
                FetchedDocument(
                    source_key=self.source_key,
                    source_name=self.source_config.name,
                    source_domain=self.source_config.domain,
                    source_url=str(resp.url),
                    external_id=f"{self.source_key}-{idx + 1}",
                    content_type="json",
                    title=self.source_config.name,
                    raw_bytes=resp.content,
                    text_content=resp.text,
                    content_hash=normalize_sha256(resp.text),
                    http_status=resp.status_code,
                    fetch_outcome=FetchOutcome.FETCHED.value,
                    evidence_excerpt=resp.text[:400],
                )
            )
        return docs


class CentralAgricultureConnector(StandardWebConnector):
    """Connector for Ministry of Agriculture & Farmers Welfare (agriwelfare.gov.in)."""


class APAgricultureConnector(StandardWebConnector):
    """Connector for Andhra Pradesh Department of Agriculture (apagriculture.vassarlabs.com)."""


class APEGazetteConnector(StandardWebConnector):
    """Connector for Andhra Pradesh e-Gazette (apegazette.cgg.gov.in)."""


class IndiaEGazetteConnector(StandardWebConnector):
    """Connector for Gazette of India (egazette.gov.in)."""


class PIBConnector(StandardWebConnector):
    """Connector for Press Information Bureau (pib.gov.in) agricultural releases."""


CONNECTOR_CLASSES: dict[str, type[BaseGovernmentConnector]] = {
    "myscheme": MySchemeConnector,
    "api_setu_myscheme": APISetuMySchemeConnector,
    "central_agri": CentralAgricultureConnector,
    "ap_agri": APAgricultureConnector,
    "ap_egazette": APEGazetteConnector,
    "india_egazette": IndiaEGazetteConnector,
    "pib": PIBConnector,
}


def default_source_configs() -> list[SourceConfig]:
    """Return the 7 required official Indian/Andhra Pradesh government scheme sources."""
    return [
        SourceConfig(
            connector_key="myscheme",
            name="MyScheme National Portal",
            domain="myscheme.gov.in",
            allowed_domains=("myscheme.gov.in", "www.myscheme.gov.in", "api.myscheme.gov.in"),
            base_url="https://www.myscheme.gov.in",
            source_type="national_portal",
            categories=["income_support", "crop_insurance", "credit_loans", "irrigation", "subsidies"],
            reliability_tier=1,
            fetch_frequency_hours=24,
            requires_credentials=False,
            required_env_vars=[],
            endpoints=["https://www.myscheme.gov.in/schemes"],
            fixture_files=["myscheme_pm_kisan.json"],
            api_config_ref="MYSCHEME_API_KEY",
        ),
        SourceConfig(
            connector_key="api_setu_myscheme",
            name="API Setu MyScheme Directory",
            domain="directory.apisetu.gov.in",
            allowed_domains=("directory.apisetu.gov.in", "apisetu.gov.in"),
            base_url="https://directory.apisetu.gov.in/api-collection/myscheme",
            source_type="official_api",
            categories=["income_support", "crop_insurance", "credit_loans", "soil_seeds"],
            reliability_tier=1,
            fetch_frequency_hours=24,
            requires_credentials=True,
            required_env_vars=["API_SETU_API_KEY", "API_SETU_CLIENT_ID"],
            endpoints=["https://directory.apisetu.gov.in/api-collection/myscheme"],
            fixture_files=["apisetu_myscheme_catalog.json"],
            api_config_ref="API_SETU_API_KEY,API_SETU_CLIENT_ID",
        ),
        SourceConfig(
            connector_key="central_agri",
            name="Ministry of Agriculture & Farmers Welfare",
            domain="agriwelfare.gov.in",
            allowed_domains=(
                "agriwelfare.gov.in",
                "www.agriwelfare.gov.in",
                "pmkisan.gov.in",
                "pmfby.gov.in",
            ),
            base_url="https://agriwelfare.gov.in",
            source_type="ministry_portal",
            categories=["income_support", "crop_insurance", "soil_seeds", "machinery"],
            reliability_tier=1,
            fetch_frequency_hours=12,
            endpoints=["https://agriwelfare.gov.in/en/Major"],
            fixture_files=["central_agri_pmfby.html"],
        ),
        SourceConfig(
            connector_key="ap_agri",
            name="Andhra Pradesh Department of Agriculture",
            domain="apagriculture.vassarlabs.com",
            allowed_domains=("apagriculture.vassarlabs.com", "agriculture.ap.gov.in"),
            base_url="https://apagriculture.vassarlabs.com",
            source_type="state_portal",
            categories=["income_support", "soil_seeds", "irrigation", "disaster_relief"],
            reliability_tier=1,
            fetch_frequency_hours=12,
            endpoints=["https://apagriculture.vassarlabs.com"],
            fixture_files=["ap_agri_annadata_sukhibhava.html"],
        ),
        SourceConfig(
            connector_key="ap_egazette",
            name="Andhra Pradesh e-Gazette",
            domain="apegazette.cgg.gov.in",
            allowed_domains=("apegazette.cgg.gov.in",),
            base_url="https://apegazette.cgg.gov.in",
            source_type="state_gazette",
            categories=["disaster_relief", "income_support", "irrigation", "subsidies"],
            reliability_tier=1,
            fetch_frequency_hours=24,
            endpoints=["https://apegazette.cgg.gov.in"],
            fixture_files=["ap_egazette_drip_subsidy.pdf"],
        ),
        SourceConfig(
            connector_key="india_egazette",
            name="Gazette of India",
            domain="egazette.gov.in",
            allowed_domains=("egazette.gov.in", "www.egazette.gov.in"),
            base_url="https://egazette.gov.in",
            source_type="central_gazette",
            categories=["income_support", "crop_insurance", "credit_loans"],
            reliability_tier=1,
            fetch_frequency_hours=24,
            endpoints=["https://egazette.gov.in"],
            fixture_files=["india_egazette_kcc_revision.html"],
        ),
        SourceConfig(
            connector_key="pib",
            name="Press Information Bureau (Agriculture Releases)",
            domain="pib.gov.in",
            allowed_domains=("pib.gov.in", "www.pib.gov.in"),
            base_url="https://pib.gov.in",
            source_type="press_release",
            categories=["income_support", "crop_insurance", "market_storage", "disaster_relief"],
            reliability_tier=2,
            fetch_frequency_hours=12,
            endpoints=["https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3"],
            fixture_files=["pib_agriculture_rss.xml"],
        ),
    ]


class SourceRegistry:
    """Extensible registry managing official government connectors."""

    def __init__(self, configs: list[SourceConfig] | None = None) -> None:
        self._configs: dict[str, SourceConfig] = {}
        self._connector_classes: dict[str, type[BaseGovernmentConnector]] = dict(CONNECTOR_CLASSES)
        for cfg in (configs if configs is not None else default_source_configs()):
            self.register(cfg)

    def register(
        self,
        source_config: SourceConfig,
        connector_cls: type[BaseGovernmentConnector] | None = None,
    ) -> None:
        """Register or extend a government scheme source configuration."""
        self._configs[source_config.connector_key] = source_config
        if connector_cls is not None:
            self._connector_classes[source_config.connector_key] = connector_cls
        elif source_config.connector_key not in self._connector_classes:
            self._connector_classes[source_config.connector_key] = StandardWebConnector

    def list_configs(self, *, enabled_only: bool = False) -> list[SourceConfig]:
        configs = list(self._configs.values())
        if enabled_only:
            return [c for c in configs if c.is_enabled]
        return configs

    def get_config(self, connector_key: str) -> SourceConfig:
        if connector_key not in self._configs:
            raise KeyError(f"Unknown source connector '{connector_key}'")
        return self._configs[connector_key]

    def create_connector(
        self,
        connector_key: str,
        *,
        http_client: Any = None,
    ) -> BaseGovernmentConnector:
        cfg = self.get_config(connector_key)
        cls = self._connector_classes.get(connector_key, StandardWebConnector)
        return cls(cfg, http_client=http_client)

    @classmethod
    def from_json_file(cls, path: Path) -> SourceRegistry:
        """Load custom source definitions merged on top of defaults."""
        registry = cls()
        raw = json.loads(path.read_text(encoding="utf-8"))
        for entry in raw:
            cfg = SourceConfig(
                connector_key=entry["connector_key"],
                name=entry["name"],
                domain=entry["domain"],
                allowed_domains=tuple(entry.get("allowed_domains", [entry["domain"]])),
                base_url=entry["base_url"],
                source_type=entry.get("source_type", "official_portal"),
                categories=entry.get("categories", []),
                reliability_tier=int(entry.get("reliability_tier", 2)),
                fetch_frequency_hours=int(entry.get("fetch_frequency_hours", 24)),
                requires_credentials=bool(entry.get("requires_credentials", False)),
                required_env_vars=list(entry.get("required_env_vars", [])),
                is_enabled=bool(entry.get("is_enabled", True)),
                rate_limit_seconds=float(entry.get("rate_limit_seconds", 2.0)),
                timeout_seconds=float(entry.get("timeout_seconds", 15.0)),
                max_retries=int(entry.get("max_retries", 2)),
                endpoints=list(entry.get("endpoints", [])),
                fixture_files=list(entry.get("fixture_files", [])),
                api_config_ref=entry.get("api_config_ref"),
            )
            registry.register(cfg)
        return registry


def build_default_registry() -> SourceRegistry:
    """Create the default registry containing all 7 required sources."""
    return SourceRegistry()
