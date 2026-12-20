# Rythu Sahayam (రైతు సహాయం) — Credentials, API Approvals & Secrets Setup

> [!CAUTION]
> **NEVER commit real API keys, tokens, passwords, or service-role keys into Git, `.env.example`, documentation, or client `VITE_*` variables.** Use this guide to configure environment variables and secrets safely per environment.

---

## Section A: Supabase Credentials

### 1. Public Client Project URL & Publishable (Anon) Key
- **Service Purpose**: Connects the React SPA (`SupabaseDataProvider`) to PostgreSQL PostgREST, Supabase Auth, Storage (`scheme-evidence`), and Edge Functions. Security is enforced by PostgreSQL Row-Level Security (RLS).
- **Signup / Dashboard URL**: [https://supabase.com/dashboard](https://supabase.com/dashboard) -> Project -> **Project Settings -> API** (or **Data API** / **API Keys**).
- **Exact Env Var Names**:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY` (newer `sb_publishable_...` key or legacy `anon` public JWT)
  - `VITE_APP_MODE` (`demo` or `production`)
- **Classification**: **Public / Browser-Safe** (bundled into client JS; protected strictly by RLS).
- **Where Configured**:
  - Local dev: `.env.local` (gitignored)
  - Cloudflare Pages: Dashboard Build Environment Variables (if using native Git integration) OR GitHub Secrets (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`) + GitHub Vars (`VITE_APP_MODE=production`) for `deploy-cloudflare.yml`
- **Approval Requirements**: Instant upon free account signup and project creation.
- **How to Test**:
  1. Set `VITE_APP_MODE=production`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local`.
  2. Run `npm run dev`, open the site footer: status indicator should show **`Live Supabase`** instead of **`Demonstration Mode`**.
  3. Run `curl -s "$VITE_SUPABASE_URL/functions/v1/health"` and verify `"status": "healthy"`.

### 2. Backend Service-Role / Secret Key (`SUPABASE_SECRET_KEY`)
- **Service Purpose**: Privileged backend credential used exclusively by the Python scheme intelligence sync (`automation/synchronization/supabase_sync.py`) to write `source_snapshots`, `detected_updates`, `pending_updates`, `scheme_source_evidence`, `system_job_logs`, and `update_logs`, and internally by Deno Edge Functions (`delete-account`, `admin-user-action`, `trigger-sync`).
- **Signup / Dashboard URL**: [https://supabase.com/dashboard](https://supabase.com/dashboard) -> Project -> **Project Settings -> API -> Service Role / Secret Key (`sb_secret_...`)**.
- **Exact Env Var Names**:
  - `SUPABASE_URL`
  - `SUPABASE_SECRET_KEY`
- **Classification**: **STRICTLY SECRET (Backend-Only)**. Bypasses RLS. **NEVER** prefix with `VITE_` and **NEVER** expose to browser builds or CI stdout logs.
- **Where Configured**:
  - GitHub Repository Secrets (for `.github/workflows/gov-sync-daily.yml` and `health-check.yml`)
  - Local backend operator `.env` (gitignored, for manual CLI `--live-sync`)
  - Automatically injected inside Supabase Edge Functions runtime (`SUPABASE_SERVICE_ROLE_KEY`)
- **Approval Requirements**: Instant upon project creation.
- **How to Test**:
  1. Export `SUPABASE_URL` and `SUPABASE_SECRET_KEY` in a private shell (never logged).
  2. Run `python -m automation.cli --live-sync --sources pib --write-reports` (or run `gov-sync-daily.yml` manually) and confirm a new row appears in `public.system_job_logs` and `public.update_logs`.

---

## Section B: Cloudflare Pages Configuration

- **Service Purpose**: Hosts the static Vite SPA (`dist/`), enforces SPA routing (`public/_redirects`), and injects strict HTTP security headers & CSP (`public/_headers`) at the edge.
- **Signup / Dashboard URL**: [https://dash.cloudflare.com](https://dash.cloudflare.com)
  - Account ID: Dashboard sidebar -> **Account Home -> Account ID**
  - API Token: **My Profile -> API Tokens -> Create Token -> Custom Token** with permission `Account -> Cloudflare Pages -> Edit`
- **Exact Env Var / Secret Names**:
  - `CLOUDFLARE_API_TOKEN` (**Secret** — GitHub Actions Secret for `cloudflare/wrangler-action@v3`)
  - `CLOUDFLARE_ACCOUNT_ID` (**Secret** — GitHub Actions Secret)
  - `CLOUDFLARE_PAGES_PROJECT` (**Public/Config Variable** — GitHub Repository Variable, default `rythu-sahayam`)
  - Build-time frontend variables (if using Cloudflare native Git integration): `NODE_VERSION=22`, `VITE_APP_MODE=production`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_ENABLE_GOOGLE_AUTH`
- **Classification**: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are **Secrets**; `CLOUDFLARE_PAGES_PROJECT` is a **non-secret configuration variable**.
- **Where Configured**:
  - GitHub Repository -> **Settings -> Secrets and variables -> Actions** (if deploying via `deploy-cloudflare.yml`), **OR**
  - Cloudflare Dashboard -> **Workers & Pages -> Settings -> Environment variables** (if using native Cloudflare Pages Git integration).
- **Approval Requirements**: Instant upon free Cloudflare signup; no waiting period.
- **How to Test**:
  1. Trigger **Actions -> Deploy Frontend to Cloudflare Pages -> Run workflow**.
  2. Verify the deployment URL opens `/` and deep link `/schemes`, and inspect response headers via `curl -sI https://<project>.pages.dev/ | grep -i content-security-policy`.

---

## Section C: GitHub Actions Secrets & Variables

Configure under **GitHub Repository -> Settings -> Secrets and variables -> Actions**.

| Name | Type | Classification | Used By Workflow(s) | Required? | Purpose |
|---|---|---|---|---|---|
| `CLOUDFLARE_API_TOKEN` | Secret | **Secret** | `deploy-cloudflare.yml` | Optional (if using native CF Git, leave unset) | Authenticates Wrangler CLI upload of `dist/` |
| `CLOUDFLARE_ACCOUNT_ID` | Secret | **Secret** | `deploy-cloudflare.yml` | Optional (paired with token) | Target Cloudflare account ID |
| `CLOUDFLARE_PAGES_PROJECT` | Variable | Public config | `deploy-cloudflare.yml` | Optional (defaults to `rythu-sahayam`) | Cloudflare Pages project name |
| `VITE_SUPABASE_URL` | Secret or Var | Public client config | `deploy-cloudflare.yml`, `health-check.yml` | Required for Production frontend | Supabase project URL baked into Vite client |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Secret or Var | Public client config | `deploy-cloudflare.yml`, `health-check.yml` | Required for Production frontend | Public publishable key baked into Vite client |
| `VITE_APP_MODE` | Variable | Public config | `deploy-cloudflare.yml` | Optional (defaults to `production` in deploy workflow) | Sets `'production'` or `'demo'` |
| `VITE_ENABLE_GOOGLE_AUTH` | Variable | Public config | `deploy-cloudflare.yml` | Optional (defaults to `'false'`) | Shows/hides Google Sign-In UI |
| `SUPABASE_URL` | Secret | Config/Endpoint | `gov-sync-daily.yml`, `health-check.yml` | Required for live sync & DB health | Target Supabase REST base URL |
| `SUPABASE_SECRET_KEY` | Secret | **Secret** | `gov-sync-daily.yml` | Required for `--live-sync` (falls back to `--dry-run` if unset) | PostgREST service-role sync authentication |
| `API_SETU_API_KEY` | Secret | **Secret** | `gov-sync-daily.yml` | Optional | API Setu MyScheme connector auth |
| `API_SETU_CLIENT_ID` | Secret | **Secret** | `gov-sync-daily.yml` | Optional | API Setu client identifier |
| `MYSCHEME_API_KEY` | Secret | **Secret** | `gov-sync-daily.yml` | Optional | Optional MyScheme API key header |
| `AI_PROVIDER` | Variable | Public config | `gov-sync-daily.yml` | Optional | `'openai'` or `'gemini'` (omit to disable AI) |
| `AI_API_KEY` | Secret | **Secret** | `gov-sync-daily.yml` | Optional | API key for optional AI extraction/translation |
| `AI_MODEL` | Variable | Public config | `gov-sync-daily.yml` | Optional | Model override (e.g., `gpt-4o-mini` or `gemini-2.0-flash`) |
| `PRODUCTION_URL` | Variable | Public config | `health-check.yml` | Optional | Deployed Cloudflare Pages URL for 12-hour uptime checks |

- **How to Test**: Trigger `ci-quality.yml`, `gov-sync-daily.yml` (selecting `dry-run` first, then `auto`/`live-sync`), and `health-check.yml` manually via **Actions -> Run workflow**, confirming green checks and zero secrets printed in logs.

---

## Section D: Government API Approvals (API Setu, MyScheme & Official Portals)

### 1. API Setu — MyScheme Directory API (`api_setu_myscheme`)
- **Service Purpose**: Official structured catalog endpoint for Central & State government schemes via National e-Governance Division (NeGD) API Setu (`directory.apisetu.gov.in/api-collection/myscheme`).
- **Signup / Portal URL**: [https://directory.apisetu.gov.in](https://directory.apisetu.gov.in) / [https://apisetu.gov.in](https://apisetu.gov.in)
- **Exact Env Var Names**:
  - `API_SETU_API_KEY` (sent as `X-APISETU-APIKEY`)
  - `API_SETU_CLIENT_ID` (sent as `X-APISETU-CLIENTID`)
- **Classification**: **Secrets (Backend-Only)**.
- **Where Configured**: GitHub Actions Secrets (`gov-sync-daily.yml`) and backend Python `.env`.
- **Approval Requirements**: **Requires registration and API subscription approval** (organizational/developer verification on API Setu; typically takes several business days to weeks depending on partner tier). Until approved, `APISetuMySchemeConnector` gracefully reports `unconfigured` without breaking the rest of the pipeline.
- **How to Test**:
  ```bash
  # Dry run without network:
  python -m automation.cli --dry-run --fixtures --sources api_setu_myscheme
  # Live test once API Setu credentials are set:
  python -m automation.cli --dry-run --sources api_setu_myscheme
  ```

### 2. MyScheme Portal (`myscheme`) & Other Official Government Portals
- **Service Purpose**:
  - `myscheme.gov.in` (National Portal — optional `MYSCHEME_API_KEY` if partner API key is granted; otherwise public catalog endpoint subject to `robots.txt` & access-control checks).
  - Direct official connectors (`agriwelfare.gov.in`, `apagriculture.vassarlabs.com`, `apegazette.cgg.gov.in`, `egazette.gov.in`, `pib.gov.in`): public official web/RSS/PDF endpoints requiring **no API key**.
- **Signup URL (if requesting MyScheme partner access)**: [https://www.myscheme.gov.in](https://www.myscheme.gov.in)
- **Exact Env Var Name**: `MYSCHEME_API_KEY` (**Secret**, optional).
- **Approval Requirements**: Partner API access (if needed) requires official approval; public portals require zero registration and strictly obey `robots.txt` and CAPTCHA/login-wall immediate abort rules.
- **How to Test**: `python -m automation.cli --dry-run --sources pib central_agri` and inspect the Markdown/JSON source health summary.

---

## Section E: Optional AI Provider Configuration

> [!NOTE]
> Rythu Sahayam's entire scheme extraction, diffing, validation, and glossary-anchored translation pipeline runs **100% deterministically with zero AI keys configured**. AI is strictly optional and **never** creates official evidence or auto-publishes changes.

- **Service Purpose**: Optional fallback structured extraction (`automation/extraction/ai_extractor.py`) when deterministic HTML/PDF parsing returns no candidate, and optional draft translation enrichment (`automation/translation/candidate_translator.py` marked strictly `awaiting_review`).
- **Signup / Dashboard URLs**:
  - OpenAI-compatible: [https://platform.openai.com/api-keys](https://platform.openai.com/api-keys)
  - Google Gemini: [https://aistudio.google.com/apikey](https://aistudio.google.com/apikey)
- **Exact Env Var Names**:
  - `AI_PROVIDER` (`openai` or `gemini`; omit to disable AI) — **Config Variable**
  - `AI_API_KEY` — **Secret (Backend-Only)**
  - `AI_MODEL` (optional override) — **Config Variable**
  - `AI_BASE_URL` (optional custom OpenAI/Gemini-compatible endpoint) — **Config Variable**
- **Where Configured**: GitHub Actions Secrets/Variables (`gov-sync-daily.yml`) or backend Python `.env`. **Never** expose `AI_API_KEY` in `VITE_*` or frontend code.
- **Approval Requirements**: Instant upon developer account creation and API billing/free-tier quota activation.
- **How to Test**:
  ```bash
  # Verify pipeline runs cleanly with AI disabled:
  python -m pytest automation/tests -v
  # Test with AI configured in dry-run mode (writes zero DB changes):
  AI_PROVIDER=gemini AI_API_KEY="<your-key>" python -m automation.cli --dry-run --fixtures
  ```

---

## Section F: Optional Email, SMS / Phone OTP & Google OAuth Configuration

### 1. Custom Email SMTP (Password Recovery & Email Confirmation)
- **Service Purpose**: Sends reliable sign-up verification and password reset emails beyond Supabase's free built-in rate limit (~2–4 emails/hour).
- **Signup URLs**: [Resend](https://resend.com), [Brevo](https://www.brevo.com), or [Amazon SES](https://aws.amazon.com/ses/), configured in **Supabase Dashboard -> Project Settings -> Authentication -> SMTP Settings**.
- **Exact Env Var Names**: Configured inside Supabase Auth dashboard (`SMTP Host`, `Port`, `Username`, `Password`, `Sender email`).
- **Classification**: **Secret** (stored securely inside Supabase Auth server settings; zero keys in repo or frontend).
- **Approval Requirements**: Domain DNS verification (SPF/DKIM records) with your email provider.
- **How to Test**: Trigger **Forgot Password** (`/forgot-password`) or **Register** (`/register`) with a test email in Production mode and confirm delivery.

### 2. SMS / Phone OTP Authentication (Easy Farmer Mobile Login)
- **Service Purpose**: Enables Indian farmers to register and sign in seamlessly using a 10-digit mobile number (`+91XXXXXXXXXX`) and 6-digit SMS OTP via `SupabaseDataProvider.requestPhoneOtp()` / `verifyPhoneOtp()`.
- **Signup URL**: [Twilio Console](https://console.twilio.com) or [MSG91](https://msg91.com) (configured in **Supabase Dashboard -> Authentication -> Providers -> Phone**; local CLI template in `supabase/config.toml` under `[auth.sms.twilio]`).
- **Exact Env Var Names**:
  - `SUPABASE_AUTH_SMS_TWILIO_ACCOUNT_SID` (**Secret**, local CLI / Supabase Auth)
  - `SUPABASE_AUTH_SMS_TWILIO_MESSAGE_SERVICE_SID` (**Secret/Config**)
  - `SUPABASE_AUTH_SMS_TWILIO_AUTH_TOKEN` (**Secret**)
- **Classification**: **Secrets (Supabase Auth Server-Only)**.
- **Where Configured**: **Supabase Dashboard -> Authentication -> Providers -> Phone** (or local `.env` referenced by `supabase/config.toml`).
- **Approval Requirements**: **Requires India DLT (Distributed Ledger Technology) sender ID & SMS template registration** (TRAI compliance) for live Indian `+91` transactional OTP delivery, plus provider KYC.
- **How to Test**:
  - **Demo Mode (Zero SMS Gateway Needed)**: Set `VITE_APP_MODE=demo`, open `/login`, enter pre-seeded mobile `+91 90000 00001` (or any 10-digit mobile), click **Send OTP**, and enter the simulated dev-only OTP **`123456`**.
  - **Production Mode**: Enable Phone provider + test phone numbers in Supabase Auth Dashboard, test `/login` SMS OTP flow, and verify `profiles` + `user_roles('farmer')` are auto-created by `0006_phone_and_admin_helpers.sql`.

### 3. Optional Google OAuth Sign-In
- **Service Purpose**: Optional one-click Google login button on `/login` and `/register` when enabled.
- **Signup URL**: [Google Cloud Console -> APIs & Services -> Credentials](https://console.cloud.google.com/apis/credentials) -> OAuth 2.0 Client ID (Web application), with Authorized Redirect URI `https://<your-project-ref>.supabase.co/auth/v1/callback`.
- **Exact Env Var / Config Names**:
  - Frontend toggle: `VITE_ENABLE_GOOGLE_AUTH=true` (**Public**, `.env.local` / Cloudflare Pages / GitHub Var; default `false`)
  - Backend provider credentials: Google `Client ID` & `Client Secret` entered inside **Supabase Dashboard -> Authentication -> Providers -> Google** (**Secret**, never in repo).
- **Approval Requirements**: Instant for Testing mode (up to 100 test users); Google OAuth consent screen verification required for public unverified-app warning removal.
- **How to Test**: Set `VITE_ENABLE_GOOGLE_AUTH=true`, click **Continue with Google** on `/login`, complete consent, and verify redirect back to `/dashboard` with an active `farmer` session.
