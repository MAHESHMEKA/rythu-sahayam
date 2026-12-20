# Rythu Sahayam (రైతు సహాయం) — Production Deployment Guide

This guide covers end-to-end deployment of **Supabase** (PostgreSQL + Auth + Storage + Edge Functions), **Cloudflare Pages** (SPA hosting + headers), and **GitHub Actions** (CI, deploy, daily government sync, health checks).

For exact service URLs, secret vs public classification, and API approval workflows, see [credentials-setup.md](./credentials-setup.md).

---

## 1. Supabase Setup (Backend, Auth & Edge Functions)

1. **Create a Supabase Project** at [supabase.com/dashboard](https://supabase.com/dashboard) (select a nearby region such as `ap-south-1` Mumbai for Andhra Pradesh/India latency).
2. **Apply Database Migrations (`0001` through `0006`)**:
   - Using Supabase CLI:
     ```bash
     npx supabase login
     npx supabase link --project-ref <YOUR_PROJECT_REF>
     npx supabase db push
     ```
   - Or execute each file in order inside **Supabase Dashboard -> SQL Editor**:
     1. `supabase/migrations/0001_extensions_and_enums.sql`
     2. `supabase/migrations/0002_core_tables.sql`
     3. `supabase/migrations/0003_auth_role_helpers_and_triggers.sql`
     4. `supabase/migrations/0004_rls_policies.sql`
     5. `supabase/migrations/0005_rpc_functions.sql`
     6. `supabase/migrations/0006_phone_and_admin_helpers.sql`
3. **Load Reference Seed Data (`supabase/seed.sql`)**:
   - Run `supabase/seed.sql` in the SQL Editor (or via `psql`). This creates the 12 categories, 6 states, 26 AP districts, 7 official source registry entries, terminology glossary, and optional clearly-flagged `is_demo_sample = true` starter schemes.
4. **Deploy Edge Functions**:
   ```bash
   npx supabase functions deploy health --no-verify-jwt
   npx supabase functions deploy delete-account
   npx supabase functions deploy admin-user-action
   npx supabase functions deploy trigger-sync
   ```
   *(Optional)* If using an external webhook runner for `trigger-sync`, set Edge Function secrets:
   ```bash
   npx supabase secrets set AUTOMATION_SYNC_WEBHOOK_URL="https://..." AUTOMATION_SYNC_WEBHOOK_TOKEN="..."
   ```
5. **Configure Authentication Redirect URLs**:
   - In **Supabase Dashboard -> Authentication -> URL Configuration**, set **Site URL** to your production Cloudflare Pages URL (e.g., `https://rythu-sahayam.pages.dev`) and add `https://rythu-sahayam.pages.dev/**` (plus any custom domain and `http://localhost:5173/**` for local dev) to **Redirect URLs**.
6. **Bootstrap the First Super Admin**:
   - Create your admin user in **Authentication -> Users**, then run a local edited copy of `supabase/bootstrap_admin.sql` in the SQL Editor (never commit real emails to Git). See [security.md](./security.md#first-super-admin-bootstrap-procedure).

---

## 2. Cloudflare Pages Setup (Frontend SPA)

Rythu Sahayam compiles to a static bundle in `dist/`. Vite automatically copies `public/_redirects`, `public/_headers`, and `public/images/*` into `dist/`.

- **SPA Routing (`public/_redirects`)**:
  ```text
  /* /index.html 200
  ```
  Ensures deep links (`/schemes/pm-kisan`, `/eligibility`, `/admin/schemes`) serve `index.html` cleanly on direct refresh without 404 errors.
- **Security & Cache Headers (`public/_headers`)**:
  Enforces `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Strict-Transport-Security`, and a strict `Content-Security-Policy` compatible with Vite chunks, Google Fonts (`fonts.googleapis.com` / `fonts.gstatic.com`), and `https://*.supabase.co` / `wss://*.supabase.co`.

### Option A: Deploy via GitHub Actions (`.github/workflows/deploy-cloudflare.yml`)
1. Add GitHub Repository Secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`.
2. Add GitHub Repository Variables: `CLOUDFLARE_PAGES_PROJECT` (e.g., `rythu-sahayam`), `VITE_APP_MODE=production`, `VITE_ENABLE_GOOGLE_AUTH=false` (or `true`).
3. Every push to `main` (or manual `workflow_dispatch`) runs lint + typecheck + build and deploys `dist/` via `cloudflare/wrangler-action@v3`.

### Option B: Native Cloudflare Pages Git Integration
1. In Cloudflare Dashboard -> **Workers & Pages -> Create -> Pages -> Connect to Git**, select the repository.
2. Set:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Environment variables**: `NODE_VERSION=22`, `VITE_APP_MODE=production`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_ENABLE_GOOGLE_AUTH=false`.
3. If using Option B, **do not** set `CLOUDFLARE_API_TOKEN` in GitHub Secrets (so `deploy-cloudflare.yml` cleanly skips Wrangler upload) or disable `deploy-cloudflare.yml` to avoid duplicate deploys.

---

## 3. GitHub Actions Automation & Monitoring

| Workflow | Schedule / Trigger | Purpose |
|---|---|---|
| `.github/workflows/ci-quality.yml` | PR & push (`main`, `master`, `develop`) | Node 22 `npm ci`, `lint`, `typecheck`, `build`, `dist/` routing/header check, `npm test` + Python 3.11 `pytest automation/tests -v` & `--dry-run --fixtures` |
| `.github/workflows/deploy-cloudflare.yml` | Push to `main` & `workflow_dispatch` | Builds `dist/` and deploys to Cloudflare Pages via `cloudflare/wrangler-action@v3` when Cloudflare secrets are configured |
| `.github/workflows/gov-sync-daily.yml` | Daily `0 2 * * *` UTC (`07:30 IST`) & `workflow_dispatch` | Runs `python -m automation.cli --live-sync --write-reports` (falls back to `--dry-run --fixtures --write-reports` if live Supabase secrets are unset) and uploads JSON/Markdown reports for 14 days |
| `.github/workflows/health-check.yml` | Every 12 hours (`0 */12 * * *`) & `workflow_dispatch` | Verifies production frontend URL (`PRODUCTION_URL` var) and Supabase `/functions/v1/health` (`status == "healthy"`) |

---

## 4. Free-Tier Usage Limits & Inactivity Handling

- **Supabase 7-Day Pause**: Projects on Supabase Free Tier pause automatically after 7 days with no database/API activity.
  - Keep `health-check.yml` (12h) and `gov-sync-daily.yml` (24h) enabled with `SUPABASE_URL` configured so routine health checks keep the database warm.
  - If a project pauses anyway, restore it from the Supabase Dashboard (1–3 minutes); the frontend automatically operates cleanly or shows a graceful status notice while paused.
- **Cloudflare Pages 500 Builds/Month**: Only `main` pushes trigger `deploy-cloudflare.yml`, keeping build usage far below 500/month.
- **GitHub Actions Minutes**: `ci-quality.yml` uses `concurrency.cancel-in-progress: true` and caches `npm` and `pip` dependencies to minimize runtime.

---

## 5. Post-Deployment Verification Checklist

1. **SPA Deep-Link Check**: Open `https://<your-domain>/schemes` and `https://<your-domain>/eligibility` directly in a fresh browser tab and reload (must return HTTP `200`, not `404`).
2. **Security Headers Check**:
   ```bash
   curl -sI https://<your-domain>/ | grep -iE "content-security-policy|x-frame-options|x-content-type-options|referrer-policy|permissions-policy"
   ```
3. **Edge Health Check**:
   ```bash
   curl -s https://<your-project>.supabase.co/functions/v1/health
   # Expected: {"service":"rythu-sahayam-edge","status":"healthy",...}
   ```
4. **Live RLS Authorization Verification**:
   Run `tests/security/live_rls_verify.mjs` against your staging/production project with `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and test user credentials (never run destructive writes against real farmer accounts):
   ```bash
   node tests/security/live_rls_verify.mjs
   ```
5. **E2E & Responsive Verification**:
   ```bash
   PLAYWRIGHT_BASE_URL=https://<your-domain> npx playwright test
   ```
