# Rythu Sahayam (రైతు సహాయం) — System Architecture

Rythu Sahayam is a multilingual (Telugu, English, and Hindi) government agricultural scheme discovery, eligibility evaluation, disaster relief guidance, and verification platform built for Indian farmers—with deep initial coverage across all 26 Andhra Pradesh districts and Central Government programs.

## High-Level Architecture

```mermaid
flowchart TB
    Browser["Farmer & Staff Browser (React 19 + TypeScript + Vite SPA)"]
    CF["Cloudflare Pages Edge CDN (dist/, _redirects, _headers + CSP)"]
    Demo["DemoDataProvider (localStorage + src/data/demoSeed.ts)"]
    SupaProvider["SupabaseDataProvider (Anon/Publishable Key + User JWT)"]

    subgraph Supabase["Supabase Platform (PostgreSQL 15 + Auth + Storage + Edge)"]
        Auth["Supabase Auth (Email, Phone OTP, Optional Google OAuth)"]
        PG["PostgreSQL 15 (27 RLS-Protected Tables + SECURITY DEFINER RPCs)"]
        Storage["Private Bucket: scheme-evidence (Official PDFs)"]
        Edge["Deno Edge Functions (health, delete-account, admin-user-action, trigger-sync)"]
    end

    subgraph Automation["Python 3.11+ Government Scheme Intelligence Pipeline (automation/)"]
        Collectors["7 Polite Official Collectors (robots.txt + CAPTCHA abort + rate limit)"]
        Extractors["Deterministic Parsers (HTML/RSS/JSON/pypdf) + Optional AI Schema Extractor"]
        Policy["Diff Engine + Schema Validator + Publication Policy Engine"]
        Translator["Glossary-Checked Draft Translator (strictly awaiting_review)"]
        Sync["PostgREST Backend Synchronizer (SUPABASE_SECRET_KEY)"]
    end

    GH["GitHub Actions (CI Quality, Cloudflare Deploy, Daily Gov Sync, 12h Health Check)"]

    Browser --> CF
    Browser --> Demo
    Browser --> SupaProvider
    SupaProvider --> Auth
    SupaProvider --> PG
    SupaProvider --> Storage
    SupaProvider --> Edge
    Edge --> PG
    Edge --> Auth
    GH --> CF
    GH --> Automation
    Collectors --> Extractors --> Policy --> Translator --> Sync
    Sync --> PG
```

---

## Architectural Boundaries

### 1. Frontend SPA (`src/`, `public/`, `dist/`)
- **Stack**: React 19, TypeScript (strict mode, `noImplicitAny`), Vite, Tailwind CSS v4, React Router v7, `lucide-react`.
- **Fonts & Typography**: `Plus Jakarta Sans` + `Inter` + `Noto Sans Telugu` + `Noto Sans Devanagari` loaded in `index.html` and mapped via CSS variables in `src/styles/tokens.css`.
- **Hosting**: Cloudflare Pages serves static assets (`dist/`) with SPA fallback (`public/_redirects`) and strict HTTP security headers (`public/_headers`).
- **Environment Isolation**: Frontend code (`src/config/env.ts`, `src/integrations/supabase/client.ts`) reads **only** `VITE_*` variables (`VITE_APP_MODE`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_ENABLE_GOOGLE_AUTH`). It never accesses or bundles `SUPABASE_SECRET_KEY` or third-party API secrets.

### 2. Backend & Security Layer (`supabase/`)
- **Database**: PostgreSQL 15 across 6 ordered migrations (`0001` through `0006`) managing 24 core domain/governance tables plus 3 normalized taxonomy link tables (27 `public.*` tables total) and 1 private storage bucket (`scheme-evidence`).
- **Authorization**: Database-backed RBAC (`user_roles` table) enforced via Row-Level Security (`0004_rls_policies.sql`), `SECURITY DEFINER` helpers with locked `search_path = public` (`0003_auth_role_helpers_and_triggers.sql`), and audited RPC functions (`0005_rpc_functions.sql`, `0006_phone_and_admin_helpers.sql`).
- **Edge Functions (`supabase/functions/`)**:
  - `health`: Public non-sensitive health summary (`verify_jwt = false`) returning latency and `get_public_health_summary()`, plus optional `admin_diagnostics` only when a verified `admin`/`super_admin` JWT is supplied.
  - `delete-account`: Authenticated self-service account deletion (`verify_jwt = true`) with `last_super_admin` quorum guard and immutable audit logging.
  - `admin-user-action`: Authenticated `admin`/`super_admin` user lifecycle actions (`assign_role`, `suspend`, `reactivate`, `initiate_deletion`, `delete_user`).
  - `trigger-sync`: Authenticated `admin`/`super_admin` trigger logging job execution to `system_job_logs` and optionally dispatching an external `AUTOMATION_SYNC_WEBHOOK_URL`.

### 3. Government Scheme Intelligence Pipeline (`automation/`)
- **Runtime**: Python 3.11+ CLI (`python -m automation.cli`) supporting offline fixture dry runs (`--dry-run --fixtures`), live dry runs (`--dry-run`), and authenticated PostgREST synchronization (`--live-sync` via backend `SUPABASE_URL` + `SUPABASE_SECRET_KEY`).
- **Safety Boundaries**:
  - Runs strictly in backend/CI environments (`gov-sync-daily.yml` or operator runners)—never in the browser.
  - Runs 100% deterministically without any AI key; optional AI extraction/translation (`AI_PROVIDER` + `AI_API_KEY`) is schema-validated, never treated as official `EvidenceRecord`, and never auto-published.
  - Writes detected material diffs into `detected_updates` and `pending_updates` for human editorial/admin approval instead of silently mutating published farmer-facing schemes.

---

## Demo Mode vs Production Mode Adapters

All frontend pages consume a single `DataProvider` interface (`src/services/dataProvider.ts`) via `getDataProvider()` (`src/services/index.ts`):

| Capability | `DemoDataProvider` (`src/services/demoProvider.ts`) | `SupabaseDataProvider` (`src/services/supabaseProvider.ts`) |
|---|---|---|
| **Activation** | `VITE_APP_MODE=demo` OR missing/invalid Supabase URL/key | `VITE_APP_MODE=production` AND valid `VITE_SUPABASE_URL` + `VITE_SUPABASE_PUBLISHABLE_KEY` |
| **Persistence** | Browser `localStorage` (`rythu_sahayam_demo_store_v1`) seeded from `src/data/demoSeed.ts` | Supabase PostgreSQL 15 + Supabase Auth + Edge Functions |
| **Authentication** | Pre-seeded demo accounts (`farmer`, `scheme_editor`, `admin`, `super_admin`), sign-up, and simulated dev-only OTP (`123456`) | Real Supabase Auth (Email/Password, Phone SMS OTP, optional Google OAuth) + DB `user_roles` |
| **Eligibility Engine** | Shared deterministic evaluator (`src/services/eligibilityEngine.ts`) | Identical shared deterministic evaluator (`src/services/eligibilityEngine.ts`) |
| **Account Deletion** | Updates/clears demo local state | Invokes `delete-account` Edge Function (`{ confirm: true }`) |
| **Disclaimer Behavior** | Footer & banners display explicit **Demonstration Mode** warnings | Footer displays live official-verification caveat |

### Shared Eligibility Engine (`src/services/eligibilityEngine.ts`)
Both adapters run identical rule evaluation (`evaluateSchemeEligibility` / `evaluateAllSchemes`) producing:
- `overallStatus`: `'likely_eligible' | 'possibly_eligible' | 'verification_required' | 'not_eligible'`
- `matchedCriteria`, `unmatchedCriteria`, `unverifiedCriteria`, `missingInfo`
- `confidence`: `'high' | 'medium' | 'low'`
- Mandatory indicative disclaimer reminding farmers that final disbursal depends on official department verification.

---

## Free-Tier Allowances & Operational Limits

Rythu Sahayam is designed to operate reliably within zero-cost developer/NGO tiers:

| Service | Free-Tier Allowance | Design Mitigations in Rythu Sahayam |
|---|---|---|
| **Cloudflare Pages** | Unlimited sites/bandwidth, 500 builds/month, 100k Workers requests/day (static pages consume 0 Workers invocations) | Static SPA served from CDN; `ci-quality.yml` builds only for verification while `deploy-cloudflare.yml` deploys `main`; immutable asset caching via `public/_headers` |
| **Supabase Free Tier** | 500 MB database, 1 GB file storage, 5 GB egress, 50,000 MAU, 500,000 Edge Function invocations/month, **pauses after 7 days of project inactivity** | Normalized schema with compact JSONB snapshots, `scheme-evidence` capped at 25 MiB per file, `health-check.yml` (every 12h) + `gov-sync-daily.yml` keep production active when configured |
| **GitHub Actions** | Unlimited minutes on public repos; 2,000 minutes/month on private repos | `concurrency.cancel-in-progress` on `ci-quality.yml`, npm/pip dependency caching, lightweight `curl` health check |
| **Supabase Built-in Email** | ~2–4 emails/hour rate limit on default SMTP | Production deployments should configure custom SMTP (Resend / Brevo / SES); Phone OTP uses optional Twilio/SMS gateway (see [credentials-setup.md](./credentials-setup.md)) |
