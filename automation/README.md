# Rythu Sahayam (రైతు సహాయం) — Government Scheme Intelligence & Synchronization Pipeline

Modular Python 3.11+ pipeline that politely collects official Indian Central and Andhra Pradesh agricultural scheme notifications, parses HTML/RSS/JSON/PDF documents deterministically, validates extracted fields, diffs against stored snapshots, enforces strict publication governance, drafts glossary-checked multilingual translations, and synchronizes artifacts to Supabase PostgREST.

## Safety & Governance Guarantees

1. **Zero Hardcoded Secrets**: All credentials (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `API_SETU_API_KEY`, `API_SETU_CLIENT_ID`, `AI_API_KEY`) are read strictly from environment variables. Live synchronization uses backend `SUPABASE_SECRET_KEY` only—never frontend publishable/anon keys.
2. **Respectful Fetching Only**:
   - Strict domain allow-list validation (blocks private IPs, localhost, and unapproved domains).
   - `robots.txt` compliance via `urllib.robotparser`.
   - Per-domain rate limiting, request timeouts, exponential backoff retries, and honest `User-Agent` identification.
   - **CAPTCHA / Login-Wall Policy**: Any HTTP 401/403 challenge, Cloudflare Turnstile, reCAPTCHA, hCaptcha, or login redirect immediately aborts politely and logs `blocked_by_access_control`. The pipeline **never** attempts to solve, click through, or bypass access controls.
3. **Zero Mandatory AI Dependency**: Deterministic HTML, RSS, JSON, and PDF (`pypdf`) extraction runs end-to-end with **zero AI API key configured**. Optional OpenAI- or Gemini-compatible extraction runs only when `AI_API_KEY` + `AI_PROVIDER` are explicitly configured, enforces strict JSON schema validation, is **never** treated as official `EvidenceRecord`, and **never** writes directly to published database records.
4. **Publication Safety**: Material changes (eligibility, financial benefits, application open/close dates, suspensions/cancellations, document changes, cross-source conflicts, Tier-2/AI extractions) always route to `admin_review_required` (`detected_updates` + `pending_updates`). Only minor non-material clarifications from authorized Tier-1 official sources with unambiguous `effective_date` and zero conflicts qualify as `auto_publish_eligible`.
5. **Translation Review Gate**: All generated Telugu (`te`) and Hindi (`hi`) translation drafts are strictly marked `awaiting_review` and never overwrite human-`verified` translations.

## Directory Structure

```text
automation/
  pyproject.toml
  requirements.txt
  config.py                      # Env configuration, dry-run / fixtures / live-sync validation
  models.py                      # Typed dataclasses & canonical status enums
  cli.py                         # CLI entrypoint (`python -m automation.cli`)
  collectors/
    base.py                      # BaseGovernmentConnector, PoliteHttpClient, CAPTCHA/robots guards
    registry.py                  # All 7 required official sources + extensible SourceRegistry
  extraction/
    html_parser.py               # Deterministic HTML/RSS/JSON parser (BS4 + stdlib fallback)
    pdf_parser.py                # Deterministic pypdf extractor (corrupt/encrypted/image-only safe)
    ai_extractor.py              # Optional schema-validated OpenAI/Gemini extractor
  comparison/
    diff_engine.py               # Normalized SHA-256 hashing & field-by-field structured diff
    policy.py                    # PublicationPolicyEngine & 4 independent freshness timestamps
  validation/
    schema_validator.py          # Strict URL/date/status/AI schema & cross-source conflict checks
  translation/
    glossary.py                  # Authentic EN/TE/HI agricultural glossary & compliance verifier
    candidate_translator.py      # Glossary-anchored draft translator (`awaiting_review` only)
  synchronization/
    supabase_sync.py             # Dry-run report writer & Supabase PostgREST backend writer
    pipeline.py                  # End-to-end orchestrator
  fixtures/                      # Realistic offline HTML/JSON/RSS/PDF & edge-case fixtures
  tests/                         # Pytest / unittest test suite
```

## Quick Start

Install dependencies (from repository root):

```bash
pip install -r automation/requirements.txt
```

Run offline dry-run with built-in fixtures (safe, zero network calls, zero DB writes):

```bash
python -m automation.cli --dry-run --fixtures
```

Run dry-run with JSON output and write Markdown/JSON reports to `automation/reports/`:

```bash
python -m automation.cli --dry-run --fixtures --write-reports --json
```

Run tests:

```bash
pytest automation/tests
# or
python -m unittest discover -s automation/tests -p "test_*.py"
```

## Environment Variables

| Variable | Required For | Purpose |
|---|---|---|
| `SUPABASE_URL` | `--live-sync` | Supabase project REST base URL |
| `SUPABASE_SECRET_KEY` | `--live-sync` | Backend service-role/secret key for PostgREST sync |
| `API_SETU_API_KEY` | Live API Setu source | API Setu subscriber key (gracefully skipped if unset) |
| `API_SETU_CLIENT_ID` | Live API Setu source | API Setu client ID (gracefully skipped if unset) |
| `MYSCHEME_API_KEY` | Optional live MyScheme API | Optional API key header |
| `AI_PROVIDER` | Optional AI mode | `openai` or `gemini` (omit to disable AI) |
| `AI_API_KEY` | Optional AI mode | Provider API key |
| `AI_MODEL` | Optional AI mode | Override default model name |
| `AI_BASE_URL` | Optional AI mode | Override OpenAI/Gemini-compatible endpoint |
| `AUTOMATION_RATE_LIMIT_SECONDS` | Live fetching | Polite delay between requests per domain (default `2.0`) |
| `AUTOMATION_TIMEOUT_SECONDS` | Live fetching | HTTP request timeout (default `15.0`) |
| `AUTOMATION_MAX_RETRIES` | Live fetching | Transient error retry count (default `2`) |
