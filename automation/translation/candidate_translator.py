"""Translation candidate generator enforcing agricultural glossary and awaiting_review status."""

from __future__ import annotations

import json
import logging
from typing import Any

import httpx

from automation.config import AutomationConfig
from automation.models import ExtractedSchemeCandidate, TranslationCandidate, TranslationStatus
from automation.translation.glossary import AgriculturalGlossary

logger = logging.getLogger(__name__)

LANG_NAMES = {
    "te": "Telugu (తెలుగు)",
    "hi": "Hindi (हिन्दी)",
    "en": "English",
}


class CandidateTranslator:
    """Generates draft translations strictly flagged as awaiting_review (NEVER verified)."""

    def __init__(
        self,
        config: AutomationConfig,
        *,
        glossary: AgriculturalGlossary | None = None,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        self.config = config
        self.glossary = glossary or AgriculturalGlossary()
        self._transport = transport

    def _ai_translate(
        self,
        candidate: ExtractedSchemeCandidate,
        target_language: str,
        glossary_hints: dict[str, str],
    ) -> dict[str, str] | None:
        if not self.config.is_ai_configured:
            return None

        prompt = (
            f"Translate this Indian agricultural government scheme summary into {LANG_NAMES[target_language]} "
            "using simple, respectful farmer-friendly language. You MUST preserve these official glossary terms "
            f"verbatim when applicable: {json.dumps(glossary_hints, ensure_ascii=False)}. "
            "Return ONLY JSON with keys: title, short_description, detailed_description, "
            "benefits_summary, eligibility_summary, documents_summary."
        )
        source_payload = {
            "title": candidate.display_name,
            "short_description": candidate.short_description,
            "detailed_description": candidate.detailed_description[:1000],
            "benefits_summary": "; ".join(
                str(b.get("description_en", "")) for b in candidate.benefits
            ),
            "eligibility_summary": "; ".join(
                str(e.get("description_en", "")) for e in candidate.eligibility_clauses
            ),
            "documents_summary": "; ".join(
                str(d.get("name_en", "")) for d in candidate.required_documents
            ),
        }

        try:
            if self.config.ai_provider == "openai":
                base_url = (self.config.ai_base_url or "https://api.openai.com/v1").rstrip("/")
                url = f"{base_url}/chat/completions"
                headers = {
                    "Authorization": f"Bearer {self.config.ai_api_key}",
                    "Content-Type": "application/json",
                }
                body = {
                    "model": self.config.ai_model or "gpt-4o-mini",
                    "temperature": 0,
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {"role": "system", "content": prompt},
                        {"role": "user", "content": json.dumps(source_payload, ensure_ascii=False)},
                    ],
                }
                with httpx.Client(timeout=self.config.timeout_seconds, transport=self._transport) as client:
                    resp = client.post(url, headers=headers, json=body)
                    resp.raise_for_status()
                    content = resp.json()["choices"][0]["message"]["content"]
            elif self.config.ai_provider == "gemini":
                base_url = (
                    self.config.ai_base_url or "https://generativelanguage.googleapis.com/v1beta"
                ).rstrip("/")
                model = self.config.ai_model or "gemini-2.0-flash"
                url = f"{base_url}/models/{model}:generateContent"
                headers = {
                    "Content-Type": "application/json",
                    "x-goog-api-key": self.config.ai_api_key or "",
                }
                body = {
                    "contents": [
                        {
                            "parts": [
                                {"text": f"{prompt}\n\nINPUT:\n{json.dumps(source_payload, ensure_ascii=False)}"}
                            ]
                        }
                    ],
                    "generationConfig": {"temperature": 0, "responseMimeType": "application/json"},
                }
                with httpx.Client(timeout=self.config.timeout_seconds, transport=self._transport) as client:
                    resp = client.post(url, headers=headers, json=body)
                    resp.raise_for_status()
                    content = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
            else:
                return None

            parsed = json.loads(content)
            if isinstance(parsed, dict) and parsed.get("title") and parsed.get("short_description"):
                return {k: str(v) for k, v in parsed.items() if v is not None}
        except Exception as exc:
            logger.warning(
                "Optional AI translation failed for %s (%s); falling back to deterministic glossary draft: %s",
                candidate.scheme_slug,
                target_language,
                exc,
            )
        return None

    def _deterministic_glossary_draft(
        self,
        candidate: ExtractedSchemeCandidate,
        target_language: str,
    ) -> dict[str, str]:
        """Generate a clean glossary-anchored draft without any AI dependency."""
        source_bundle = "\n".join(
            [
                candidate.display_name,
                candidate.short_description,
                candidate.detailed_description,
                " ".join(str(b.get("description_en", "")) for b in candidate.benefits),
                " ".join(str(e.get("description_en", "")) for e in candidate.eligibility_clauses),
                " ".join(str(d.get("name_en", "")) for d in candidate.required_documents),
            ]
        )
        matched = self.glossary.find_matching_entries(source_bundle)
        term_list = ", ".join(
            self.glossary.target_term(entry, target_language) for entry in matched
        )

        # Preserve canonical translated title if a matching scheme glossary term exists.
        title = candidate.display_name
        for entry in matched:
            if entry.term_en.lower() in title.lower():
                title = f"{self.glossary.target_term(entry, target_language)} ({candidate.display_name})"
                break

        benefits_summary = "; ".join(
            str(b.get("description_en", "")) for b in candidate.benefits
        )
        eligibility_summary = "; ".join(
            str(e.get("description_en", "")) for e in candidate.eligibility_clauses
        )
        documents_summary = "; ".join(
            str(d.get("name_en", "")) for d in candidate.required_documents
        )

        if target_language == "te":
            prefix = "[సమీక్షకు సిద్ధం - తెలుగు డ్రాఫ్ట్]"
            glossary_note = f"కీలక పదాలు: {term_list}. " if term_list else ""
        elif target_language == "hi":
            prefix = "[समीक्षा हेतु प्रारूप - हिन्दी]"
            glossary_note = f"मुख्य शब्दावली: {term_list}. " if term_list else ""
        else:
            prefix = ""
            glossary_note = ""

        short_desc = f"{prefix} {glossary_note}{candidate.short_description}".strip()
        detailed_desc = f"{prefix} {glossary_note}{candidate.detailed_description[:1200]}".strip()

        return {
            "title": title,
            "short_description": short_desc,
            "detailed_description": detailed_desc,
            "benefits_summary": f"{glossary_note}{benefits_summary}".strip(),
            "eligibility_summary": f"{glossary_note}{eligibility_summary}".strip(),
            "documents_summary": f"{glossary_note}{documents_summary}".strip(),
            "application_steps_summary": candidate.application_method,
        }

    def generate_candidates(
        self,
        candidate: ExtractedSchemeCandidate,
        *,
        languages: tuple[str, ...] = ("te", "hi"),
    ) -> list[TranslationCandidate]:
        """Generate translation drafts marked strictly as awaiting_review."""
        source_bundle = "\n".join(
            [
                candidate.display_name,
                candidate.short_description,
                candidate.detailed_description,
                " ".join(str(b.get("description_en", "")) for b in candidate.benefits),
                " ".join(str(e.get("description_en", "")) for e in candidate.eligibility_clauses),
                " ".join(str(d.get("name_en", "")) for d in candidate.required_documents),
            ]
        )

        outputs: list[TranslationCandidate] = []
        for lang in languages:
            if lang not in {"en", "te", "hi"}:
                continue
            hints = self.glossary.inject_glossary_hints(source_bundle, lang)
            ai_result = self._ai_translate(candidate, lang, hints)
            provider = f"ai_{self.config.ai_provider}" if ai_result else "deterministic_glossary"
            draft = ai_result or self._deterministic_glossary_draft(candidate, lang)

            combined_translated = " ".join(draft.values())
            applied, violations = self.glossary.check_compliance(
                source_english=source_bundle,
                translated_text=combined_translated,
                target_language=lang,
            )

            # Enforce status = awaiting_review unconditionally (NEVER verified!)
            outputs.append(
                TranslationCandidate(
                    scheme_slug=candidate.scheme_slug,
                    language=lang,
                    title=draft["title"],
                    short_description=draft["short_description"],
                    detailed_description=draft.get("detailed_description", draft["short_description"]),
                    benefits_summary=draft.get("benefits_summary", ""),
                    eligibility_summary=draft.get("eligibility_summary", ""),
                    documents_summary=draft.get("documents_summary", ""),
                    application_steps_summary=draft.get("application_steps_summary", ""),
                    translation_status=TranslationStatus.AWAITING_REVIEW.value,
                    glossary_terms_applied=applied,
                    glossary_violations=violations,
                    provider=provider,
                )
            )
        return outputs
