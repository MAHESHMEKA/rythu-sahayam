# Rythu Sahayam (రైతు సహాయం) — Official Government Data Sources & Sync Policy

The Python 3.11+ intelligence pipeline under `automation/` monitors official Indian Central and Andhra Pradesh agricultural portals, gazettes, and press releases to detect scheme changes safely without ever fabricating dates, benefits, or official evidence.

---

## Configured Official Connectors (7 Core Sources)

Defined in `automation/collectors/registry.py` (`default_source_configs()`) and mirrored in `public.government_sources` (`supabase/seed.sql`):

| Connector Key | Source Name | Domain & Allowed Hosts | Type | Reliability Tier | Frequency | Credentials |
|---|---|---|---|---|---|---|
| `myscheme` | MyScheme National Portal | `myscheme.gov.in` (`www.myscheme.gov.in`, `api.myscheme.gov.in`) | `national_portal` (`portal`) | Tier 1 (Official) | 24h | Optional `MYSCHEME_API_KEY` |
| `api_setu_myscheme` | API Setu MyScheme Directory | `directory.apisetu.gov.in` (`apisetu.gov.in`) | `official_api` (`api`) | Tier 1 (Official) | 24h | `API_SETU_API_KEY`, `API_SETU_CLIENT_ID` (graceful `unconfigured` skip if absent) |
| `central_agri` | Ministry of Agriculture & Farmers Welfare | `agriwelfare.gov.in` (`pmkisan.gov.in`, `pmfby.gov.in`) | `ministry_portal` (`portal`) | Tier 1 (Official) | 12h | None |
| `ap_agri` | Andhra Pradesh Department of Agriculture | `apagriculture.vassarlabs.com` (`agriculture.ap.gov.in`) | `state_portal` (`portal`) | Tier 1 (Official) | 12h | None |
| `ap_egazette` | Andhra Pradesh e-Gazette | `apegazette.cgg.gov.in` | `state_gazette` (`gazette`) | Tier 1 (Official) | 24h | None |
| `india_egazette` | Gazette of India | `egazette.gov.in` (`www.egazette.gov.in`) | `central_gazette` (`gazette`) | Tier 1 (Official) | 24h | None |
| `pib` | Press Information Bureau (Agriculture Releases) | `pib.gov.in` (`www.pib.gov.in`) | `press_release` | Tier 2 (Official Press Feed) | 12h | None |

### Extensibility
Additional state departments or portals can be added without modifying connector logic via:
1. `SourceRegistry.register()` / `SourceRegistry.from_json_file()` in `automation/collectors/registry.py`.
2. Admin Source Registry UI (`/admin/sources`) backed by `admin_upsert_government_source()` (`0006_phone_and_admin_helpers.sql`).

---

## Polite Fetching, `robots.txt` & CAPTCHA / Access-Control Policy

Implemented in `automation/collectors/base.py` (`PoliteHttpClient` & `BaseGovernmentConnector`):

1. **Domain & SSRF Allow-List (`validate_official_url`)**:
   - Rejects non-HTTP(S) schemes, `localhost`, loopback (`127.0.0.1`, `::1`), private/link-local/reserved IPs, and any domain outside the source's explicit `allowed_domains`.
2. **`robots.txt` Compliance (`check_robots`)**:
   - Uses Python `urllib.robotparser.RobotFileParser` per origin with conservative handling (HTTP 401/403 on `robots.txt` disallows crawling and records `robots_disallowed`).
3. **Rate Limiting & Honest Identification**:
   - Default per-domain rate limit of `2.0` seconds (`AUTOMATION_RATE_LIMIT_SECONDS`), request timeout of `15.0` seconds (`AUTOMATION_TIMEOUT_SECONDS`), max `2` retries (`AUTOMATION_MAX_RETRIES`) with backoff, and explicit `User-Agent` (`RythuSahayamIntelligenceBot/1.0`).
4. **CAPTCHA / Login-Wall Abort Policy (`detect_access_control_block`)**:
   - Immediately aborts and logs `blocked_by_access_control` (and `outcome = 'blocked'` in `update_logs`) if a response returns HTTP `401`/`403`, redirects to login/captcha paths (`/login`, `/signin`, `/auth/`, `/sso`, `/captcha`), or matches patterns for reCAPTCHA, hCaptcha, Cloudflare Turnstile, or human-verification challenges.
   - **Rythu Sahayam NEVER attempts to solve, click through, compute, or bypass CAPTCHAs or authentication gates.**
5. **Per-Source Fault Isolation**:
   - `collect_safe()` catches network, parse, or access-control errors per connector so a single unavailable government site marks the job `partial` without crashing remaining connectors.

---

## Extraction, Validation & Optional AI Boundary

- **Deterministic First**: `html_parser.py` (BeautifulSoup4 + stdlib HTML/RSS/JSON fallback) and `pdf_parser.py` (`pypdf`, safely handling corrupt, encrypted, and image-only scanned PDFs) run end-to-end with **zero AI API key**.
- **Optional AI Fallback (`ai_extractor.py`)**: Runs only when `AI_PROVIDER` (`openai` or `gemini`) and `AI_API_KEY` are configured and deterministic parsing yields no candidate. AI output:
  - Must pass strict JSON schema validation (`schema_validator.py`).
  - Is flagged `is_ai_derived = true` and assigned `reliability_tier >= 2`.
  - **Never** generates official `EvidenceRecord` rows.
  - **Never** qualifies for `auto_publish_eligible`.

---

## Auto-Publish vs Admin-Review Gate (`PublicationPolicyEngine`)

`automation/comparison/policy.py` evaluates every field-level `DiffChange` against strict safety rules:

| Change / Condition | Policy Decision | Review Status | Rationale |
|---|---|---|---|
| **Eligibility rules**, **Financial benefits**, **Application status**, **Documents**, or **New scheme record** | `admin_review_required` | `pending` | Material impact on farmer entitlements or eligibility |
| **Application open/close date changes** (`application_start_date`, `application_deadline`) | `admin_review_required` | `pending` | Deadline shifts directly affect farmer applications |
| **Official URL domain change or link removal** | `admin_review_required` | `pending` | Prevents broken or suspicious external redirects |
| **Substantive text change** (>25% word delta or numeric token shift in title/description) | `admin_review_required` | `pending` | Ensures numeric caps or conditions are human-verified |
| **Cross-source conflicting notifications** | `admin_review_required` | `needs_verification` | Escalates conflicting state vs central circulars |
| **Tier 2+ source**, **confidence < 0.85**, **missing `effective_date`**, or **AI-derived extraction** | `admin_review_required` | `pending` | Unverified or secondary sources require human sign-off |
| **Minor non-material wording clarification** (<=25% word delta, identical numbers, same-host official link addition, Tier-1 official source, confidence >= 0.85, unambiguous `effective_date`, zero conflicts, and no other material diff in batch) | `auto_publish_eligible` | `approved` | Safe non-material editorial clarification logged to `scheme_versions` |

---

## Four Independent Freshness Timestamps

`compute_scheme_timestamps()` in `automation/comparison/policy.py` tracks four separate timestamps on `schemes`:

1. **`last_checked_at`**: Updated whenever a connector inspects the official source—even if nothing changed.
2. **`last_fetched_at`**: Updated only when the remote document/API payload is successfully downloaded (`fetch_outcome == 'fetched'`).
3. **`last_verified_at`**: Updated when deterministic verification against an official source succeeds with zero cross-source conflicts.
4. **`last_content_updated_at`**: Updated **only** when actual scheme content changes are applied (`auto_publish_eligible` or approved via `approve_pending_update()` / `publish_scheme_with_validation()`). Routine daily checks where nothing changed **never** artificially bump `last_content_updated_at`.
