# Rythu Sahayam (రైతు సహాయం) — Multilingual Localization & Translation Governance

Rythu Sahayam serves farmers in **Telugu (`te`)**, **English (`en`)**, and **Hindi (`hi`)** with high-readability fonts, authentic regional agricultural vocabulary, strict editorial verification gates, and explicit anti-silent-fallback guarantees.

---

## Supported Languages & Typography

| Code | Display Name | Font Stack (`index.html` & `src/styles/tokens.css`) | `Intl` Locale |
|---|---|---|---|
| `te` | తెలుగు (Telugu) | `Noto Sans Telugu`, `Inter`, `Plus Jakarta Sans` | `te-IN` |
| `en` | English | `Inter`, `Plus Jakarta Sans` | `en-IN` |
| `hi` | हिंदी (Hindi) | `Noto Sans Devanagari`, `Inter`, `Plus Jakarta Sans` | `hi-IN` |

- `I18nProvider` (`src/localization/i18n.tsx`) persists the user's selected language in `localStorage` (`rythu_sahayam_language`), updates `<html lang="en|te|hi">`, and formats Indian dates (`formatDate`) and Rupee amounts (`formatCurrency` -> `INR`) cleanly using `Intl.DateTimeFormat` and `Intl.NumberFormat`.
- All UI dictionaries (`src/localization/locales/en.ts`, `te.ts`, `hi.ts`) strictly satisfy the `TranslationDictionary` TypeScript contract in `src/localization/types.ts`.

---

## Scheme Content Translation Lifecycle

Each row in `public.scheme_translations` carries a `translation_status` enum (`0001_extensions_and_enums.sql`):

```mermaid
stateDiagram-v2
    [*] --> draft : "Editor creates initial draft"
    [*] --> awaiting_review : "Automation pipeline generates candidate"
    draft --> awaiting_review : "Submitted for editorial review"
    awaiting_review --> reviewed : "Reviewer checks glossary & clarity"
    reviewed --> verified : "Language reviewer verifies against official source"
    verified --> awaiting_review : "Official English source updated (re-review needed)"
```

### Status Definitions & Visibility Rules
1. **`draft`**: Work-in-progress content inside the Admin CMS. **Hidden** from `anon` and `farmer` users in production via RLS (`0004_rls_policies.sql`).
2. **`awaiting_review`**: Machine-assisted or newly drafted translation candidates (including all outputs from `automation/translation/candidate_translator.py`). **Never** marked `verified` automatically; `TranslationCandidate.__post_init__` throws `ValueError` if `verified` is attempted, and `supabase_sync.py` refuses to overwrite existing `verified` rows. **Hidden** from `anon` and `farmer` users in PostgreSQL RLS.
3. **`reviewed`**: Checked by a `scheme_editor` or `admin`; visible to farmers with an explicit review-in-progress notice if not yet `verified`.
4. **`verified`**: Confirmed accurate against the official government circular and agricultural terminology glossary. Displays with zero warning banner.

---

## Agricultural Terminology Glossary

Consistent, farmer-friendly regional terminology prevents misleading bureaucratic literal translations:

- **Database Table**: `public.terminology_glossary` (`term_key`, `term_en`, `term_te`, `term_hi`, `context_note`, `category`, `is_verified`), editable by `scheme_editor`+ in `/admin/translations`.
- **Pipeline Enforcement**: `automation/translation/glossary.py` (`AgriculturalGlossary`) validates 17 canonical agricultural terms during draft generation (`check_compliance()`), including:
  - `PM-KISAN` -> `పీఎం-కిసాన్` / `पीएम-किसान`
  - `Pradhan Mantri Fasal Bima Yojana` -> `ప్రధానమంత్రి ఫసల్ బీమా యోజన` / `प्रधानमंत्री फसल बीमा योजना`
  - `Annadata Sukhibhava` -> `అన్నదాత సుఖీభవ` / `अन्नदाता सुखीभव`
  - `Kisan Credit Card` -> `కిసాన్ క్రెడిట్ కార్డ్` / `किसान क्रेडिट कार्ड`
  - `Rythu Bharosa Kendra` -> `రైతు భరోసా కేంద్రం` / `रायतु भरोसा केंद्र`
  - `Pattadar Passbook` -> `పట్టాదార్ పాస్‌బుక్` / `पट्टादार पासबुक`
  - `ROR-1B / Adangal` -> `ఆర్‌ఓఆర్-1బి / అడంగల్` / `आरओआर-1बी / भूमि अभिलेख`
  - `Drip Irrigation` -> `బిందు సేద్యం` / `ड्रिप सिंचाई`
  - `Small and Marginal Farmers` -> `చిన్న మరియు సన్నకారు రైతులు` / `लघु एवं सीमांत किसान`
  - `Tenant Farmer` -> `కౌలు రైతు` / `बटाईदार किसान`
  - `Crop Loss Compensation` -> `పంట నష్టపరిహారం` / `फसल नुकसान मुआवजा`
  - `Minimum Support Price` -> `కనీస మద్దతు ధర` / `न्यूनतम समर्थन मूल्य`

---

## Anti-Silent-Fallback Guarantees

Rythu Sahayam **never** silently substitutes an English or unverified translation as though it were verified Telugu or Hindi.

Implemented in `src/localization/schemeText.ts` (`resolveSchemeTranslation`) and `src/localization/i18n.tsx` (`getTranslationNoticeMessage`):

| `noticeType` | Condition | UI Behavior |
|---|---|---|
| `exact_verified` | Translation exists in requested language AND `translation_status === 'verified'` | Renders localized content cleanly with verified indicator |
| `exact_unverified` | Translation exists in requested language with status `draft`, `awaiting_review`, or `reviewed` | Renders translation alongside a visible `AlertBanner` / badge stating whether it is draft, awaiting review, or reviewed |
| `fallback_to_english` | Translation is absent in requested language (`te`/`hi`), falling back to `en` | Explicitly notifies the farmer that the selected language translation is unavailable and English is shown (`isFallback: true`) |
| `no_translation` | Neither requested language nor `en` exists | Falls back to `scheme.display_name` / `official_name` with explicit unavailable notice |

This behavior is continuously enforced by automated tests in `src/test/foundation.test.tsx` and `tests/unit/localizationFallback.test.ts`.
