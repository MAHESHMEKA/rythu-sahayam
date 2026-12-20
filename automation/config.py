"""Environment-driven configuration for the Rythu Sahayam intelligence pipeline."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

try:
    from dotenv import load_dotenv
except ImportError:  # pragma: no cover - optional fallback if dotenv absent
    def load_dotenv(*_args: Any, **_kwargs: Any) -> bool:
        return False


DEFAULT_USER_AGENT = (
    "RythuSahayamIntelligenceBot/1.0 "
    "(+https://rythusahayam.org/about; polite-official-scheme-sync)"
)


def _clean_env(name: str) -> str | None:
    value = os.environ.get(name)
    if value is None:
        return None
    stripped = value.strip()
    return stripped if stripped else None


def _parse_float_env(name: str, default: float) -> float:
    raw = _clean_env(name)
    if raw is None:
        return default
    try:
        parsed = float(raw)
        return parsed if parsed >= 0 else default
    except ValueError:
        return default


def _parse_int_env(name: str, default: int) -> int:
    raw = _clean_env(name)
    if raw is None:
        return default
    try:
        parsed = int(raw)
        return parsed if parsed >= 0 else default
    except ValueError:
        return default


def _parse_bool_env(name: str, default: bool) -> bool:
    raw = _clean_env(name)
    if raw is None:
        return default
    return raw.lower() in {"1", "true", "yes", "on"}


@dataclass(slots=True)
class AutomationConfig:
    """Validated runtime configuration without any hardcoded secrets."""

    dry_run: bool = True
    use_fixtures: bool = False
    live_sync: bool = False
    fixtures_dir: Path = field(
        default_factory=lambda: Path(__file__).resolve().parent / "fixtures"
    )
    report_dir: Path = field(
        default_factory=lambda: Path(__file__).resolve().parent / "reports"
    )
    user_agent: str = DEFAULT_USER_AGENT
    rate_limit_seconds: float = 2.0
    timeout_seconds: float = 15.0
    max_retries: int = 2
    respect_robots_txt: bool = True

    # Supabase backend-only sync credentials (NEVER client/anon VITE keys)
    supabase_url: str | None = None
    supabase_secret_key: str | None = None

    # Optional external government API credentials
    api_setu_api_key: str | None = None
    api_setu_client_id: str | None = None
    myscheme_api_key: str | None = None

    # Optional AI extractor / translator config (off by default)
    ai_provider: str | None = None
    ai_api_key: str | None = None
    ai_model: str | None = None
    ai_base_url: str | None = None

    @classmethod
    def from_env(
        cls,
        *,
        env_file: Path | str | None = None,
        dry_run: bool = True,
        use_fixtures: bool = False,
        live_sync: bool = False,
        fixtures_dir: Path | str | None = None,
        report_dir: Path | str | None = None,
    ) -> AutomationConfig:
        """Build configuration from environment variables and CLI flags."""
        if env_file is not None:
            load_dotenv(dotenv_path=env_file, override=False)
        else:
            # Load local .env if present in cwd or automation/, without overriding env
            load_dotenv(override=False)

        base_dir = Path(__file__).resolve().parent
        resolved_fixtures = Path(fixtures_dir) if fixtures_dir else Path(
            _clean_env("AUTOMATION_FIXTURES_DIR") or (base_dir / "fixtures")
        )
        resolved_reports = Path(report_dir) if report_dir else Path(
            _clean_env("AUTOMATION_REPORT_DIR") or (base_dir / "reports")
        )

        ai_provider_raw = _clean_env("AI_PROVIDER")
        ai_provider = ai_provider_raw.lower() if ai_provider_raw else None

        return cls(
            dry_run=dry_run,
            use_fixtures=use_fixtures,
            live_sync=live_sync,
            fixtures_dir=resolved_fixtures,
            report_dir=resolved_reports,
            user_agent=_clean_env("AUTOMATION_USER_AGENT") or DEFAULT_USER_AGENT,
            rate_limit_seconds=_parse_float_env("AUTOMATION_RATE_LIMIT_SECONDS", 2.0),
            timeout_seconds=_parse_float_env("AUTOMATION_TIMEOUT_SECONDS", 15.0),
            max_retries=_parse_int_env("AUTOMATION_MAX_RETRIES", 2),
            respect_robots_txt=_parse_bool_env("AUTOMATION_RESPECT_ROBOTS_TXT", True),
            supabase_url=_clean_env("SUPABASE_URL"),
            supabase_secret_key=_clean_env("SUPABASE_SECRET_KEY"),
            api_setu_api_key=_clean_env("API_SETU_API_KEY"),
            api_setu_client_id=_clean_env("API_SETU_CLIENT_ID"),
            myscheme_api_key=_clean_env("MYSCHEME_API_KEY"),
            ai_provider=ai_provider,
            ai_api_key=_clean_env("AI_API_KEY"),
            ai_model=_clean_env("AI_MODEL"),
            ai_base_url=_clean_env("AI_BASE_URL"),
        )

    @property
    def is_supabase_configured(self) -> bool:
        if not self.supabase_url or not self.supabase_secret_key:
            return False
        parsed = urlparse(self.supabase_url)
        return parsed.scheme in {"http", "https"} and bool(parsed.netloc)

    @property
    def is_api_setu_configured(self) -> bool:
        return bool(self.api_setu_api_key and self.api_setu_client_id)

    @property
    def is_ai_configured(self) -> bool:
        return (
            self.ai_provider in {"openai", "gemini"}
            and bool(self.ai_api_key)
        )

    @property
    def mode_label(self) -> str:
        if self.live_sync and not self.dry_run:
            return "live_sync"
        if self.use_fixtures:
            return "dry_run_fixtures"
        return "dry_run_live"

    def validate(self) -> None:
        """Verify runtime invariants before pipeline execution."""
        if self.live_sync and self.dry_run:
            raise ValueError("Cannot enable live_sync while dry_run is True.")
        if self.live_sync and not self.is_supabase_configured:
            raise ValueError(
                "Live Supabase sync requires SUPABASE_URL and SUPABASE_SECRET_KEY "
                "environment variables."
            )
        if self.ai_provider is not None and self.ai_provider not in {"openai", "gemini"}:
            raise ValueError(
                f"Unsupported AI_PROVIDER '{self.ai_provider}'. Expected 'openai' or 'gemini'."
            )

    def redacted_summary(self) -> dict[str, Any]:
        """Return a safe, secret-redacted representation for logs and reports."""
        return {
            "mode": self.mode_label,
            "dry_run": self.dry_run,
            "use_fixtures": self.use_fixtures,
            "live_sync": self.live_sync,
            "fixtures_dir": str(self.fixtures_dir),
            "user_agent": self.user_agent,
            "rate_limit_seconds": self.rate_limit_seconds,
            "timeout_seconds": self.timeout_seconds,
            "max_retries": self.max_retries,
            "respect_robots_txt": self.respect_robots_txt,
            "supabase_configured": self.is_supabase_configured,
            "supabase_url": self.supabase_url if self.supabase_url else None,
            "supabase_secret_key": "***configured***" if self.supabase_secret_key else None,
            "api_setu_configured": self.is_api_setu_configured,
            "myscheme_api_configured": bool(self.myscheme_api_key),
            "ai_configured": self.is_ai_configured,
            "ai_provider": self.ai_provider,
            "ai_model": self.ai_model,
        }
