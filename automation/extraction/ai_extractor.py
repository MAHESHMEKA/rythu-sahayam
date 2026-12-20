"""Optional, provider-independent AI extractor with strict JSON schema validation.

Safety guarantees:
1. Runs ONLY when AI_API_KEY and AI_PROVIDER ('openai' or 'gemini') are configured.
2. Enforces strict JSON schema validation on all AI output.
3. NEVER writes directly to published database records.
4. NEVER treats AI output as official EvidenceRecord.
5. The entire pipeline runs cleanly when zero AI keys are configured.
"""

from __future__ import annotations

import json
import logging
from typing import Any

import httpx

from automation.config import AutomationConfig
from automation.extraction.html_parser import parse_date_string, slugify
from automation.models import (
    ApplicationStatus,
    ExtractedSchemeCandidate,
    FetchedDocument,
    GovernmentType,
)
from automation.validation.schema_validator import validate_ai_payload_dict

logger = logging.getLogger(__name__)


class AIExtractionError(ValueError):
    """Raised when optional AI extraction returns malformed or schema-invalid output."""


SYSTEM_PROMPT = (
    "You extract Indian government agricultural scheme metadata strictly from the provided official text. "
    "Return ONLY valid JSON with keys: official_name, display_name, government_type "
    "('central'|'state'|'joint'), implementing_department, short_description, detailed_description, "
    "application_status ('applications_open'|'upcoming'|'applications_closed'|'continuous'|"
    "'temporarily_suspended'|'availability_unknown'|'verification_required'), "
    "source_publication_date (YYYY-MM-DD or null), effective_date (YYYY-MM-DD or null), "
    "application_start_date (YYYY-MM-DD or null), application_deadline (YYYY-MM-DD or null), "
    "benefits (list of objects), eligibility_clauses (list of objects), required_documents (list of objects), "
    "official_links (list of https URLs), confidence_score (float 0..1). "
    "NEVER invent dates, amounts, or URLs not explicitly present in the source text."
)


class AIExtractor:
    """Optional OpenAI- or Gemini-compatible JSON extractor with strict schema checks."""

    def __init__(
        self,
        config: AutomationConfig,
        *,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        self.config = config
        self._transport = transport

    @property
    def is_enabled(self) -> bool:
        return self.config.is_ai_configured

    def _call_openai_compatible(self, prompt_text: str) -> str:
        base_url = (self.config.ai_base_url or "https://api.openai.com/v1").rstrip("/")
        model = self.config.ai_model or "gpt-4o-mini"
        url = f"{base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.config.ai_api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": model,
            "temperature": 0,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": prompt_text[:12000]},
            ],
        }
        with httpx.Client(timeout=self.config.timeout_seconds, transport=self._transport) as client:
            resp = client.post(url, headers=headers, json=payload)
            resp.raise_for_status()
            data = resp.json()
        return str(data["choices"][0]["message"]["content"])

    def _call_gemini(self, prompt_text: str) -> str:
        base_url = (
            self.config.ai_base_url or "https://generativelanguage.googleapis.com/v1beta"
        ).rstrip("/")
        model = self.config.ai_model or "gemini-2.0-flash"
        url = f"{base_url}/models/{model}:generateContent"
        headers = {
            "Content-Type": "application/json",
            "x-goog-api-key": self.config.ai_api_key or "",
        }
        payload = {
            "contents": [
                {"parts": [{"text": f"{SYSTEM_PROMPT}\n\nSOURCE DOCUMENT:\n{prompt_text[:12000]}"}]}
            ],
            "generationConfig": {
                "temperature": 0,
                "responseMimeType": "application/json",
            },
        }
        with httpx.Client(timeout=self.config.timeout_seconds, transport=self._transport) as client:
            resp = client.post(url, headers=headers, json=payload)
            resp.raise_for_status()
            data = resp.json()
        return str(data["candidates"][0]["content"]["parts"][0]["text"])

    def parse_and_validate_json(
        self,
        raw_json_text: str,
        *,
        doc: FetchedDocument,
    ) -> ExtractedSchemeCandidate:
        """Strictly parse and validate AI JSON output, rejecting fabricated or malformed payloads."""
        try:
            payload = json.loads(raw_json_text)
        except json.JSONDecodeError as exc:
            raise AIExtractionError(f"AI output is not valid JSON: {exc}") from exc

        validation = validate_ai_payload_dict(payload, source_text=doc.text_content)
        if not validation.is_valid:
            raise AIExtractionError(
                f"AI output failed strict schema validation: {'; '.join(validation.errors)}"
            )

        official_name = str(payload["official_name"]).strip()
        display_name = str(payload.get("display_name") or official_name).strip()
        gov_type = str(payload["government_type"])
        if gov_type not in {g.value for g in GovernmentType}:
            raise AIExtractionError(f"Invalid government_type from AI: {gov_type}")

        app_status = str(payload.get("application_status") or ApplicationStatus.VERIFICATION_REQUIRED.value)
        if app_status not in {s.value for s in ApplicationStatus}:
            raise AIExtractionError(f"Invalid application_status from AI: {app_status}")

        return ExtractedSchemeCandidate(
            scheme_slug=slugify(display_name),
            official_name=official_name,
            display_name=display_name,
            government_type=gov_type,
            implementing_department=str(payload["implementing_department"]).strip(),
            source_key=doc.source_key,
            source_url=doc.source_url,
            short_description=str(payload["short_description"]).strip(),
            detailed_description=str(payload.get("detailed_description") or payload["short_description"]).strip(),
            benefits=list(payload.get("benefits") or []),
            eligibility_clauses=list(payload.get("eligibility_clauses") or []),
            required_documents=list(payload.get("required_documents") or []),
            official_links=list(payload.get("official_links") or [doc.source_url]),
            application_start_date=parse_date_string(payload.get("application_start_date")),
            application_deadline=parse_date_string(payload.get("application_deadline")),
            application_status=app_status,
            source_publication_date=parse_date_string(payload.get("source_publication_date")),
            effective_date=parse_date_string(payload.get("effective_date")),
            reliability_tier=2,  # AI-assisted extraction never holds Tier-1 auto-publish trust
            extraction_method="ai_assisted",
            confidence_score=min(0.85, float(payload.get("confidence_score", 0.7))),
            is_ai_derived=True,
            raw_excerpt=doc.text_content[:300],
            warnings=[
                "AI-assisted extraction: requires human verification and cannot serve as official evidence.",
                *validation.warnings,
            ],
        )

    def extract_candidate(self, doc: FetchedDocument) -> ExtractedSchemeCandidate | None:
        """Run optional AI extraction if configured; return None when unconfigured."""
        if not self.is_enabled:
            return None
        if not doc.text_content.strip():
            return None

        if self.config.ai_provider == "openai":
            raw = self._call_openai_compatible(doc.text_content)
        elif self.config.ai_provider == "gemini":
            raw = self._call_gemini(doc.text_content)
        else:  # pragma: no cover
            return None

        return self.parse_and_validate_json(raw, doc=doc)
