"""Multilingual agricultural terminology glossary (English, Telugu, Hindi) and enforcement."""

from __future__ import annotations

import re
from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class GlossaryEntry:
    term_key: str
    term_en: str
    term_te: str
    term_hi: str
    category: str
    aliases_en: tuple[str, ...] = ()


DEFAULT_GLOSSARY_ENTRIES: tuple[GlossaryEntry, ...] = (
    GlossaryEntry(
        term_key="pm_kisan",
        term_en="PM-KISAN",
        term_te="పీఎం-కిసాన్",
        term_hi="पीएम-किसान",
        category="income_support",
        aliases_en=("pradhan mantri kisan samman nidhi", "pm kisan"),
    ),
    GlossaryEntry(
        term_key="pmfby",
        term_en="Pradhan Mantri Fasal Bima Yojana",
        term_te="ప్రధానమంత్రి ఫసల్ బీమా యోజన",
        term_hi="प्रधानमंत्री फसल बीमा योजना",
        category="crop_insurance",
        aliases_en=("pmfby", "fasal bima"),
    ),
    GlossaryEntry(
        term_key="annadata_sukhibhava",
        term_en="Annadata Sukhibhava",
        term_te="అన్నదాత సుఖీభవ",
        term_hi="अन्नदाता सुखीभव",
        category="income_support",
    ),
    GlossaryEntry(
        term_key="kcc",
        term_en="Kisan Credit Card",
        term_te="కిసాన్ క్రెడిట్ కార్డ్",
        term_hi="किसान क्रेडिट कार्ड",
        category="credit_loans",
        aliases_en=("kcc",),
    ),
    GlossaryEntry(
        term_key="rbk",
        term_en="Rythu Bharosa Kendra",
        term_te="రైతు భరోసా కేంద్రం",
        term_hi="रायतु भरोसा केंद्र",
        category="institutions",
        aliases_en=("rbk",),
    ),
    GlossaryEntry(
        term_key="pattadar_passbook",
        term_en="Pattadar Passbook",
        term_te="పట్టాదార్ పాస్‌బుక్",
        term_hi="पट्टादार पासबुक",
        category="documents",
        aliases_en=("pattadar pass book", "land passbook"),
    ),
    GlossaryEntry(
        term_key="ror_1b",
        term_en="ROR-1B / Adangal",
        term_te="ఆర్‌ఓఆర్-1బి / అడంగల్",
        term_hi="आरओआर-1बी / भूमि अभिलेख",
        category="documents",
        aliases_en=("ror-1b", "adangal", "land record"),
    ),
    GlossaryEntry(
        term_key="dbt",
        term_en="Direct Benefit Transfer",
        term_te="ప్రత్యక్ష నగదు బదిలీ (DBT)",
        term_hi="प्रत्यक्ष लाभ अंतरण (DBT)",
        category="payments",
        aliases_en=("dbt",),
    ),
    GlossaryEntry(
        term_key="drip_irrigation",
        term_en="Drip Irrigation",
        term_te="బిందు సేద్యం",
        term_hi="ड्रिप सिंचाई",
        category="irrigation",
        aliases_en=("micro irrigation",),
    ),
    GlossaryEntry(
        term_key="sprinkler_irrigation",
        term_en="Sprinkler Irrigation",
        term_te="తుంపర సేద్యం",
        term_hi="स्प्रिंकलर सिंचाई",
        category="irrigation",
    ),
    GlossaryEntry(
        term_key="kharif",
        term_en="Kharif",
        term_te="ఖరీఫ్",
        term_hi="खरीफ",
        category="seasons",
    ),
    GlossaryEntry(
        term_key="rabi",
        term_en="Rabi",
        term_te="రబీ",
        term_hi="रबी",
        category="seasons",
    ),
    GlossaryEntry(
        term_key="small_marginal_farmer",
        term_en="Small and Marginal Farmers",
        term_te="చిన్న మరియు సన్నకారు రైతులు",
        term_hi="लघु एवं सीमांत किसान",
        category="eligibility",
        aliases_en=("small & marginal farmers", "marginal farmers"),
    ),
    GlossaryEntry(
        term_key="tenant_farmer",
        term_en="Tenant Farmer",
        term_te="కౌలు రైతు",
        term_hi="बटाईदार किसान",
        category="eligibility",
        aliases_en=("tenant farmers", "sharecropper"),
    ),
    GlossaryEntry(
        term_key="crop_loss",
        term_en="Crop Loss Compensation",
        term_te="పంట నష్టపరిహారం",
        term_hi="फसल नुकसान मुआवजा",
        category="disaster_relief",
        aliases_en=("crop damage", "input subsidy"),
    ),
    GlossaryEntry(
        term_key="ekyc",
        term_en="e-KYC",
        term_te="ఈ-కేవైసీ",
        term_hi="ई-केवाईसी",
        category="verification",
        aliases_en=("ekyc", "aadhaar e-kyc"),
    ),
    GlossaryEntry(
        term_key="msp",
        term_en="Minimum Support Price",
        term_te="కనీస మద్దతు ధర",
        term_hi="न्यूनतम समर्थन मूल्य",
        category="market_storage",
        aliases_en=("msp",),
    ),
)


class AgriculturalGlossary:
    """Provides agricultural term matching and glossary compliance verification."""

    def __init__(self, entries: tuple[GlossaryEntry, ...] = DEFAULT_GLOSSARY_ENTRIES) -> None:
        self.entries = entries

    def find_matching_entries(self, english_text: str) -> list[GlossaryEntry]:
        """Return all glossary entries referenced in English source text."""
        lowered = english_text.lower()
        matched: list[GlossaryEntry] = []
        for entry in self.entries:
            needles = (entry.term_en.lower(), *(a.lower() for a in entry.aliases_en))
            for needle in needles:
                if re.search(rf"\b{re.escape(needle)}\b", lowered):
                    matched.append(entry)
                    break
        return matched

    def target_term(self, entry: GlossaryEntry, language: str) -> str:
        if language == "te":
            return entry.term_te
        if language == "hi":
            return entry.term_hi
        return entry.term_en

    def check_compliance(
        self,
        *,
        source_english: str,
        translated_text: str,
        target_language: str,
    ) -> tuple[list[str], list[str]]:
        """Return (applied_term_keys, missing_or_violated_term_keys) for translated text."""
        expected_entries = self.find_matching_entries(source_english)
        applied: list[str] = []
        violations: list[str] = []
        lowered_target = translated_text.lower()

        for entry in expected_entries:
            canonical = self.target_term(entry, target_language)
            if canonical.lower() in lowered_target:
                applied.append(entry.term_key)
            else:
                violations.append(
                    f"{entry.term_key} (expected '{canonical}')"
                )
        return applied, violations

    def inject_glossary_hints(self, source_english: str, target_language: str) -> dict[str, str]:
        """Build mapping of English phrase -> canonical target language phrase for drafting."""
        hints: dict[str, str] = {}
        for entry in self.find_matching_entries(source_english):
            hints[entry.term_en] = self.target_term(entry, target_language)
        return hints
