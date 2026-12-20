"""Base government source connector with domain, robots.txt, rate-limit, retry, and access-control guards."""

from __future__ import annotations

import hashlib
import ipaddress
import json
import logging
import re
import time
from abc import ABC, abstractmethod
from collections.abc import Callable
from pathlib import Path
from typing import Any
from urllib.parse import urlparse
from urllib.robotparser import RobotFileParser

import httpx

from automation.config import AutomationConfig
from automation.models import FetchOutcome, FetchedDocument, SourceConfig, utc_now_iso

logger = logging.getLogger(__name__)

# Patterns indicating a CAPTCHA, anti-bot challenge, or authentication/login wall.
# When encountered, the connector MUST abort politely and NEVER attempt bypasses.
ACCESS_CONTROL_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"g-recaptcha|recaptcha/api\.js", re.IGNORECASE),
    re.compile(r"h-captcha|hcaptcha\.com", re.IGNORECASE),
    re.compile(r"cf-turnstile|challenges\.cloudflare\.com", re.IGNORECASE),
    re.compile(r"verify\s+you\s+are\s+human|human\s+verification", re.IGNORECASE),
    re.compile(r"attention\s+required!\s*\|\s*cloudflare", re.IGNORECASE),
    re.compile(r"enable\s+javascript\s+and\s+cookies\s+to\s+continue", re.IGNORECASE),
    re.compile(r"please\s+complete\s+the\s+security\s+check", re.IGNORECASE),
    re.compile(r"captcha-challenge|captcha_image|enter\s+captcha", re.IGNORECASE),
    re.compile(r"sign\s+in\s+to\s+continue|login\s+required|unauthorized\s+access", re.IGNORECASE),
)

LOGIN_REDIRECT_SEGMENTS = ("/login", "/signin", "/auth/", "/sso", "/oauth", "/captcha")


class AccessControlBlockedError(RuntimeError):
    """Raised when a target resource presents a CAPTCHA, anti-bot gate, or login wall."""


class RobotsDisallowedError(RuntimeError):
    """Raised when robots.txt forbids fetching the target URL."""


class InvalidDomainError(ValueError):
    """Raised when a URL fails domain allow-list or SSRF safety validation."""


def normalize_sha256(content: str | bytes) -> str:
    """Compute a normalized SHA-256 hex digest for text or raw bytes."""
    if isinstance(content, bytes):
        return hashlib.sha256(content).hexdigest()
    normalized = " ".join(content.split()).strip()
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


def is_hostname_allowed(hostname: str, allowed_domains: tuple[str, ...]) -> bool:
    """Check strict hostname equality or dot-bounded subdomain match."""
    host = hostname.lower().rstrip(".")
    for allowed in allowed_domains:
        target = allowed.lower().rstrip(".")
        if host == target or host.endswith(f".{target}"):
            return True
    return False


def validate_official_url(url: str, allowed_domains: tuple[str, ...]) -> str:
    """Validate scheme, reject private/loopback IPs, and enforce allowed_domains."""
    parsed = urlparse(url.strip())
    if parsed.scheme not in {"https", "http"} or not parsed.hostname:
        raise InvalidDomainError(f"Invalid URL scheme or missing host: {url}")

    hostname = parsed.hostname.lower()
    if hostname in {"localhost", "127.0.0.1", "::1"}:
        raise InvalidDomainError(f"Localhost URL rejected: {url}")

    try:
        ip = ipaddress.ip_address(hostname)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
            raise InvalidDomainError(f"Private/reserved IP URL rejected: {url}")
    except ValueError:
        # Hostname is a DNS name, not an IP literal.
        pass

    if not is_hostname_allowed(hostname, allowed_domains):
        raise InvalidDomainError(
            f"Domain '{hostname}' is not in allowed domains {allowed_domains}"
        )
    return url.strip()


def detect_access_control_block(
    status_code: int | None,
    headers: dict[str, str],
    body_text: str,
    final_url: str | None = None,
) -> str | None:
    """Return block reason if response indicates CAPTCHA, anti-bot gate, or login wall."""
    if status_code in {401, 403}:
        lowered_headers = {k.lower(): v.lower() for k, v in headers.items()}
        if "www-authenticate" in lowered_headers or "cf-mitigated" in lowered_headers:
            return f"HTTP {status_code} access control header"
        for pattern in ACCESS_CONTROL_PATTERNS:
            if pattern.search(body_text):
                return f"HTTP {status_code} matched access-control pattern ({pattern.pattern})"
        if status_code == 401:
            return "HTTP 401 authentication required"
        return "HTTP 403 forbidden/access denied"

    if final_url:
        parsed_final = urlparse(final_url)
        path_lower = parsed_final.path.lower()
        if any(seg in path_lower for seg in LOGIN_REDIRECT_SEGMENTS):
            return f"Redirected to login/captcha gate ({parsed_final.path})"

    for pattern in ACCESS_CONTROL_PATTERNS:
        if pattern.search(body_text):
            return f"Response body matched access-control pattern ({pattern.pattern})"

    return None


class PoliteHttpClient:
    """HTTP client enforcing rate limits, robots.txt, retries, timeouts, and CAPTCHA abort."""

    def __init__(
        self,
        *,
        user_agent: str,
        rate_limit_seconds: float = 2.0,
        timeout_seconds: float = 15.0,
        max_retries: int = 2,
        respect_robots_txt: bool = True,
        transport: httpx.BaseTransport | None = None,
        clock: Callable[[], float] = time.monotonic,
        sleeper: Callable[[float], None] = time.sleep,
    ) -> None:
        self.user_agent = user_agent
        self.rate_limit_seconds = rate_limit_seconds
        self.timeout_seconds = timeout_seconds
        self.max_retries = max_retries
        self.respect_robots_txt = respect_robots_txt
        self._transport = transport
        self._clock = clock
        self._sleeper = sleeper
        self._last_request_by_domain: dict[str, float] = {}
        self._robots_cache: dict[str, RobotFileParser | None] = {}

    def _apply_rate_limit(self, domain: str) -> None:
        if self.rate_limit_seconds <= 0:
            return
        last_ts = self._last_request_by_domain.get(domain)
        now = self._clock()
        if last_ts is not None:
            elapsed = now - last_ts
            if elapsed < self.rate_limit_seconds:
                self._sleeper(self.rate_limit_seconds - elapsed)
        self._last_request_by_domain[domain] = self._clock()

    def _build_client(self) -> httpx.Client:
        return httpx.Client(
            timeout=self.timeout_seconds,
            headers={"User-Agent": self.user_agent},
            follow_redirects=True,
            transport=self._transport,
        )

    def check_robots(self, url: str) -> bool:
        """Check robots.txt compliance using urllib.robotparser."""
        if not self.respect_robots_txt:
            return True
        parsed = urlparse(url)
        origin = f"{parsed.scheme}://{parsed.netloc}"
        if origin not in self._robots_cache:
            robots_url = f"{origin}/robots.txt"
            rp = RobotFileParser()
            rp.set_url(robots_url)
            try:
                self._apply_rate_limit(parsed.netloc.lower())
                with self._build_client() as client:
                    resp = client.get(robots_url)
                if resp.status_code == 200:
                    rp.parse(resp.text.splitlines())
                    self._robots_cache[origin] = rp
                elif resp.status_code in {401, 403}:
                    # Conservative: treat denied robots.txt as disallowing crawling.
                    rp.disallow_all = True
                    self._robots_cache[origin] = rp
                else:
                    # 404 or missing robots.txt allows polite crawling.
                    self._robots_cache[origin] = None
            except httpx.HTTPError as exc:
                logger.warning("Could not fetch %s (%s); proceeding cautiously.", robots_url, exc)
                self._robots_cache[origin] = None

        cached = self._robots_cache[origin]
        if cached is None:
            return True
        return cached.can_fetch(self.user_agent, url)

    def get(
        self,
        url: str,
        *,
        allowed_domains: tuple[str, ...],
        extra_headers: dict[str, str] | None = None,
    ) -> httpx.Response:
        """Perform a polite GET with domain validation, robots check, rate limit, and backoff."""
        validated_url = validate_official_url(url, allowed_domains)
        parsed = urlparse(validated_url)
        domain = (parsed.hostname or "").lower()

        if not self.check_robots(validated_url):
            raise RobotsDisallowedError(f"robots.txt disallows {validated_url}")

        last_exc: Exception | None = None
        for attempt in range(self.max_retries + 1):
            self._apply_rate_limit(domain)
            try:
                with self._build_client() as client:
                    resp = client.get(validated_url, headers=extra_headers)
            except httpx.HTTPError as exc:
                last_exc = exc
                if attempt < self.max_retries:
                    self._sleeper(0.5 * (2**attempt))
                    continue
                raise

            headers_dict = {k: v for k, v in resp.headers.items()}
            # Check final redirect domain as well!
            validate_official_url(str(resp.url), allowed_domains)

            body_sample = ""
            content_type = resp.headers.get("content-type", "").lower()
            if "pdf" not in content_type and "octet-stream" not in content_type:
                body_sample = resp.text[:25000]

            block_reason = detect_access_control_block(
                resp.status_code,
                headers_dict,
                body_sample,
                final_url=str(resp.url),
            )
            if block_reason is not None:
                raise AccessControlBlockedError(block_reason)

            if resp.status_code in {429, 500, 502, 503, 504} and attempt < self.max_retries:
                self._sleeper(0.5 * (2**attempt))
                continue

            resp.raise_for_status()
            return resp

        if last_exc is not None:
            raise last_exc
        raise RuntimeError(f"Request failed unexpectedly for {validated_url}")


class BaseGovernmentConnector(ABC):
    """Abstract base class for all official government scheme source connectors."""

    def __init__(
        self,
        source_config: SourceConfig,
        *,
        http_client: PoliteHttpClient | None = None,
    ) -> None:
        self.source_config = source_config
        self.http_client = http_client

    @property
    def source_key(self) -> str:
        return self.source_config.connector_key

    def missing_credentials(self, config: AutomationConfig) -> list[str]:
        """Return any required env var names missing from config."""
        missing: list[str] = []
        mapping = {
            "API_SETU_API_KEY": config.api_setu_api_key,
            "API_SETU_CLIENT_ID": config.api_setu_client_id,
            "MYSCHEME_API_KEY": config.myscheme_api_key,
        }
        for env_name in self.source_config.required_env_vars:
            if not mapping.get(env_name):
                missing.append(env_name)
        return missing

    def build_http_client(self, config: AutomationConfig) -> PoliteHttpClient:
        if self.http_client is not None:
            return self.http_client
        return PoliteHttpClient(
            user_agent=config.user_agent,
            rate_limit_seconds=self.source_config.rate_limit_seconds or config.rate_limit_seconds,
            timeout_seconds=self.source_config.timeout_seconds or config.timeout_seconds,
            max_retries=self.source_config.max_retries,
            respect_robots_txt=config.respect_robots_txt,
        )

    def collect_safe(self, config: AutomationConfig) -> tuple[list[FetchedDocument], dict[str, Any]]:
        """Execute collection with isolated per-source error handling."""
        checked_at = utc_now_iso()
        summary: dict[str, Any] = {
            "source_key": self.source_key,
            "source_name": self.source_config.name,
            "domain": self.source_config.domain,
            "reliability_tier": self.source_config.reliability_tier,
            "checked_at": checked_at,
            "fetched_at": None,
            "status": "unknown",
            "documents_count": 0,
            "error_message": None,
        }

        if not self.source_config.is_enabled:
            summary["status"] = "disabled"
            return [], summary

        try:
            if config.use_fixtures:
                docs = self.fetch_fixtures(config)
            else:
                missing = self.missing_credentials(config)
                if missing:
                    msg = f"Missing required credentials for {self.source_key}: {', '.join(missing)}"
                    logger.info(msg)
                    summary["status"] = FetchOutcome.UNCONFIGURED.value
                    summary["error_message"] = msg
                    return [
                        FetchedDocument(
                            source_key=self.source_key,
                            source_name=self.source_config.name,
                            source_domain=self.source_config.domain,
                            source_url=self.source_config.base_url,
                            external_id=f"{self.source_key}-unconfigured",
                            content_type="text",
                            title=f"{self.source_config.name} (unconfigured)",
                            fetch_outcome=FetchOutcome.UNCONFIGURED.value,
                            error_message=msg,
                            fetched_at=checked_at,
                        )
                    ], summary
                docs = self.fetch_live(config)

            fetched_docs = [d for d in docs if d.fetch_outcome == FetchOutcome.FETCHED.value]
            blocked_docs = [
                d for d in docs if d.fetch_outcome == FetchOutcome.BLOCKED_BY_ACCESS_CONTROL.value
            ]
            robots_docs = [
                d for d in docs if d.fetch_outcome == FetchOutcome.ROBOTS_DISALLOWED.value
            ]
            unavailable_docs = [
                d for d in docs if d.fetch_outcome == FetchOutcome.UNAVAILABLE.value
            ]
            unconfigured_docs = [
                d for d in docs if d.fetch_outcome == FetchOutcome.UNCONFIGURED.value
            ]

            summary["documents_count"] = len(fetched_docs)
            if fetched_docs:
                summary["fetched_at"] = fetched_docs[0].fetched_at
                summary["status"] = "succeeded"
                if blocked_docs or unavailable_docs:
                    summary["status"] = "partial"
                    summary["error_message"] = "; ".join(
                        d.error_message or d.fetch_outcome
                        for d in (blocked_docs + unavailable_docs)
                    )
            elif blocked_docs:
                summary["status"] = FetchOutcome.BLOCKED_BY_ACCESS_CONTROL.value
                summary["error_message"] = blocked_docs[0].error_message
            elif robots_docs:
                summary["status"] = FetchOutcome.ROBOTS_DISALLOWED.value
                summary["error_message"] = robots_docs[0].error_message
            elif unconfigured_docs:
                summary["status"] = FetchOutcome.UNCONFIGURED.value
                summary["error_message"] = unconfigured_docs[0].error_message
            elif unavailable_docs:
                summary["status"] = FetchOutcome.UNAVAILABLE.value
                summary["error_message"] = unavailable_docs[0].error_message
            else:
                summary["status"] = "succeeded"

            return docs, summary

        except AccessControlBlockedError as exc:
            msg = f"Aborted politely due to access control/CAPTCHA on {self.source_key}: {exc}"
            logger.warning(msg)
            summary["status"] = FetchOutcome.BLOCKED_BY_ACCESS_CONTROL.value
            summary["error_message"] = msg
            return [
                FetchedDocument(
                    source_key=self.source_key,
                    source_name=self.source_config.name,
                    source_domain=self.source_config.domain,
                    source_url=self.source_config.base_url,
                    external_id=f"{self.source_key}-blocked",
                    content_type="text",
                    title=f"{self.source_config.name} blocked by access control",
                    fetch_outcome=FetchOutcome.BLOCKED_BY_ACCESS_CONTROL.value,
                    error_message=msg,
                    fetched_at=checked_at,
                )
            ], summary
        except RobotsDisallowedError as exc:
            msg = f"Respecting robots.txt disallow on {self.source_key}: {exc}"
            logger.info(msg)
            summary["status"] = FetchOutcome.ROBOTS_DISALLOWED.value
            summary["error_message"] = msg
            return [
                FetchedDocument(
                    source_key=self.source_key,
                    source_name=self.source_config.name,
                    source_domain=self.source_config.domain,
                    source_url=self.source_config.base_url,
                    external_id=f"{self.source_key}-robots-disallowed",
                    content_type="text",
                    title=f"{self.source_config.name} disallowed by robots.txt",
                    fetch_outcome=FetchOutcome.ROBOTS_DISALLOWED.value,
                    error_message=msg,
                    fetched_at=checked_at,
                )
            ], summary
        except Exception as exc:
            msg = f"Isolated source failure for {self.source_key}: {exc}"
            logger.exception(msg)
            summary["status"] = FetchOutcome.UNAVAILABLE.value
            summary["error_message"] = msg
            return [
                FetchedDocument(
                    source_key=self.source_key,
                    source_name=self.source_config.name,
                    source_domain=self.source_config.domain,
                    source_url=self.source_config.base_url,
                    external_id=f"{self.source_key}-unavailable",
                    content_type="text",
                    title=f"{self.source_config.name} unavailable",
                    fetch_outcome=FetchOutcome.UNAVAILABLE.value,
                    error_message=msg,
                    fetched_at=checked_at,
                )
            ], summary

    def load_fixture_documents(self, fixtures_dir: Path) -> list[FetchedDocument]:
        """Default fixture loader reading configured HTML/JSON/PDF/RSS/meta fixtures."""
        docs: list[FetchedDocument] = []
        for rel_path in self.source_config.fixture_files:
            path = fixtures_dir / rel_path
            if not path.exists():
                raise FileNotFoundError(f"Fixture file missing for {self.source_key}: {path}")

            meta_path = path.with_suffix(path.suffix + ".meta.json")
            meta: dict[str, Any] = {}
            if meta_path.exists():
                meta = json.loads(meta_path.read_text(encoding="utf-8"))

            simulated_outcome = meta.get("simulate_outcome")
            if simulated_outcome == FetchOutcome.BLOCKED_BY_ACCESS_CONTROL.value:
                raw_text = path.read_text(encoding="utf-8", errors="replace")
                reason = (
                    detect_access_control_block(
                        meta.get("http_status", 403),
                        meta.get("headers", {}),
                        raw_text,
                        final_url=meta.get("source_url"),
                    )
                    or meta.get("error_message")
                    or "Access control / CAPTCHA gate detected"
                )
                docs.append(
                    FetchedDocument(
                        source_key=self.source_key,
                        source_name=self.source_config.name,
                        source_domain=self.source_config.domain,
                        source_url=meta.get("source_url", self.source_config.base_url),
                        external_id=meta.get("external_id", path.stem),
                        content_type="html",
                        title=meta.get("title", path.stem),
                        http_status=meta.get("http_status", 403),
                        metadata=meta,
                        fetch_outcome=FetchOutcome.BLOCKED_BY_ACCESS_CONTROL.value,
                        error_message=f"blocked_by_access_control: {reason}",
                    )
                )
                continue

            if simulated_outcome == FetchOutcome.UNAVAILABLE.value:
                docs.append(
                    FetchedDocument(
                        source_key=self.source_key,
                        source_name=self.source_config.name,
                        source_domain=self.source_config.domain,
                        source_url=meta.get("source_url", self.source_config.base_url),
                        external_id=meta.get("external_id", path.stem),
                        content_type="text",
                        title=meta.get("title", path.stem),
                        http_status=meta.get("http_status", 503),
                        metadata=meta,
                        fetch_outcome=FetchOutcome.UNAVAILABLE.value,
                        error_message=meta.get("error_message", "Simulated source outage (HTTP 503)"),
                    )
                )
                continue

            raw_bytes = path.read_bytes()
            ext = path.suffix.lower()
            if ext == ".pdf":
                content_type = "pdf"
                text_content = ""
                content_hash = normalize_sha256(raw_bytes)
            elif ext == ".json":
                content_type = "json"
                text_content = raw_bytes.decode("utf-8")
                content_hash = normalize_sha256(text_content)
            elif ext in {".xml", ".rss"}:
                content_type = "rss"
                text_content = raw_bytes.decode("utf-8")
                content_hash = normalize_sha256(text_content)
            else:
                content_type = "html"
                text_content = raw_bytes.decode("utf-8")
                # Also check HTML fixtures for incidental CAPTCHA markers unless explicitly normal
                block_reason = detect_access_control_block(
                    meta.get("http_status", 200),
                    meta.get("headers", {}),
                    text_content,
                )
                if block_reason is not None:
                    docs.append(
                        FetchedDocument(
                            source_key=self.source_key,
                            source_name=self.source_config.name,
                            source_domain=self.source_config.domain,
                            source_url=meta.get("source_url", self.source_config.base_url),
                            external_id=meta.get("external_id", path.stem),
                            content_type="html",
                            title=meta.get("title", path.stem),
                            http_status=meta.get("http_status", 403),
                            metadata=meta,
                            fetch_outcome=FetchOutcome.BLOCKED_BY_ACCESS_CONTROL.value,
                            error_message=f"blocked_by_access_control: {block_reason}",
                        )
                    )
                    continue
                content_hash = normalize_sha256(text_content)

            source_url = validate_official_url(
                meta.get("source_url", self.source_config.base_url),
                self.source_config.allowed_domains,
            )
            docs.append(
                FetchedDocument(
                    source_key=self.source_key,
                    source_name=self.source_config.name,
                    source_domain=self.source_config.domain,
                    source_url=source_url,
                    external_id=meta.get("external_id", path.stem),
                    content_type=content_type,
                    title=meta.get("title", path.stem),
                    raw_bytes=raw_bytes,
                    text_content=text_content,
                    content_hash=content_hash,
                    published_at=meta.get("published_at"),
                    http_status=meta.get("http_status", 200),
                    metadata=meta,
                    fetch_outcome=FetchOutcome.FETCHED.value,
                    evidence_excerpt=text_content[:400] if text_content else "",
                )
            )
        return docs

    def fetch_fixtures(self, config: AutomationConfig) -> list[FetchedDocument]:
        """Fetch documents from offline fixtures directory."""
        return self.load_fixture_documents(config.fixtures_dir)

    @abstractmethod
    def fetch_live(self, config: AutomationConfig) -> list[FetchedDocument]:
        """Fetch documents politely from the live official source."""
