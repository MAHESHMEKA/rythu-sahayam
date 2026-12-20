# Rythu Sahayam (రైతు సహాయం)

**Government Schemes Made Simple for Every Farmer** — a production full-stack, multilingual Central & Andhra Pradesh agricultural support platform in **English**, **Telugu (`తెలుగు`)**, and **Hindi (`हिंदी`)**.

**Live Website:** [https://rythu-sahayam.pages.dev](https://rythu-sahayam.pages.dev)

---

## Key Features

- **67+ Verified Agricultural Schemes**: Covers Central Government and Andhra Pradesh state schemes across 11 farmer categories—Financial Assistance, Crop Insurance, Irrigation & Water, Seeds & Fertilizers, Agricultural Equipment & Drones, Loans & Subsidies, Disaster Relief, Soil Health, Market & MSP Procurement, Allied Livestock/Fisheries, and Farmer Training.
- **3-Language Voice & Text Search**:
  - Normalized, ranked search across English, Telugu (`తెలుగు`), and Hindi (`हिंदी`) with crop/scheme synonyms and fast in-memory caching.
  - Built-in **Voice Search (`en-IN`, `te-IN`, `hi-IN`)** supporting both short keywords and long natural-language spoken sentences (conversational stop-word filtering + domain intent extraction).
- **Farmer-Friendly Guided Eligibility Checker**:
  - Evaluates schemes transparently using a deterministic rule engine ([eligibilityEngine.ts](./src/services/eligibilityEngine.ts)) with optional fields for support needs, quick-select land size presets, crops, allied farming (dairy, goat/poultry, fisheries, beekeeping, horticulture), farmer cards (`KCC`, `Soil Health Card`, `SHG/FPO`, farm power), and live profile summary.
  - Searchable, paginated results clearly separated into `Likely Eligible`, `Possibly Eligible`, `Verification Required`, and `Not Eligible` with indicative disclaimers.
- **Disaster & Crop Loss Assistance Center**:
  - **Human-Sounding Neural Audio Guides** in all 3 languages (`public/audio/disaster-{te,en,hi}.mp3`) playable on any browser or phone.
  - **1-Tap Toll-Free `tel:` Helplines** (`14447` PMFBY Crop Loss, `1800-180-1551` Kisan Call Centre, `1070` State Disaster, `112` Emergency).
  - Interactive farm situation selector, 4-step action guide, direct official `.gov.in` filing portal links, walk-in office guidance (RSK / VRO / Bank / CSC), document readiness checklist, and live disaster relief schemes.
- **100% Guest Browsing & Accessibility**:
  - No login required to browse schemes, run eligibility checks, or view disaster help.
  - Mobile-first layouts tested at `360px`–`1440px`, 1-tap mobile language bar, and `44px+` touch targets.
- **Defense-in-Depth Auth, Governance & Automation (Toggleable)**:
  - Full Supabase PostgreSQL schema with Row Level Security (`supabase/migrations/0001`–`0007`), Edge Functions (`supabase/functions/`), Admin portal, and Python automated government collector pipeline (`automation/`).
  - Farmer accounts & Admin portal visibility is controlled cleanly via `VITE_ENABLE_PORTALS` (`false` by default while guest experience is prioritized; set `VITE_ENABLE_PORTALS=true` to re-enable).

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript (strict), Vite, Tailwind CSS v4 |
| Database & Auth | Supabase PostgreSQL, Supabase Auth, Row Level Security (RLS), Edge Functions |
| Hosting | Cloudflare Pages (`public/_headers`, `public/_redirects`) |
| Automation | Python 3.11+ collectors, HTML/PDF extractors, diff/policy engine (`automation/`) |
| CI / Scheduled Sync | GitHub Actions (`.github/workflows/`) |
| Testing | Vitest, Playwright, pytest |

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js 22+** and `npm`
- **Python 3.11+** and `pip` *(optional, for running the scheme collection pipeline)*

### 1. Run Locally in Demonstration Mode (Zero Keys Required)

```bash
cp .env.example .env.local
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). In `demo` mode, `DemoDataProvider` serves illustrative local sample data without external credentials.

### 2. Connect to Live Supabase (Production Mode)

1. Apply ordered SQL migrations `supabase/migrations/0001` through `0007` in your Supabase project, and deploy Edge Functions in `supabase/functions/`.
2. Update `.env.local` *(never commit `.env.local` to Git)*:
   ```env
   VITE_APP_MODE=production
   VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=<your-publishable-key>
   VITE_ENABLE_GOOGLE_AUTH=false
   VITE_ENABLE_PORTALS=false
   ```
3. Run `npm run dev` or build `npm run build`.

### 3. Run Python Scheme Intelligence Pipeline (Dry-Run)

```bash
pip install -r automation/requirements.txt
python -m automation.cli --dry-run --fixtures
```

---

## Command Reference

| Task | Command |
|---|---|
| Start dev server | `npm run dev` |
| TypeScript strict check | `npm run typecheck` |
| ESLint check | `npm run lint` |
| Production build (`dist/`) | `npm run build` |
| Run unit, integration & security tests (Vitest) | `npm test` |
| Run Playwright E2E & responsive checks | `npm run test:e2e` |
| Run Python pipeline test suite | `python -m pytest automation/tests -v` |

---

## Deployment & GitHub Actions Secrets

To enable automated CI/CD deploys (`.github/workflows/deploy-cloudflare.yml`) and daily government sync (`.github/workflows/gov-sync-daily.yml`), configure the following **GitHub Repository Secrets**:

| Secret Name | Purpose |
|---|---|
| `VITE_SUPABASE_URL` | Public Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase public/anon publishable key |
| `SUPABASE_URL` | Supabase URL for backend/sync workflows |
| `SUPABASE_SECRET_KEY` | Privileged Supabase secret key *(workflows only, never exposed to browser)* |
| `CLOUDFLARE_API_TOKEN` | Cloudflare Pages deploy token |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID |

*(See [docs/credentials-setup.md](./docs/credentials-setup.md) and [docs/deployment.md](./docs/deployment.md) for step-by-step instructions.)*

---

## Repository Structure

```text
rythu-sahayam/
├── .github/workflows/     # CI quality checks, Cloudflare Pages deploy, daily gov sync & health checks
├── automation/            # Python 3.11+ government scheme collectors, parsers, comparison & sync engine
├── docs/                  # Architecture, database, security, data sources, localization & deployment docs
├── public/                # Static images, 3-language neural audio (.mp3), Cloudflare _headers & _redirects
├── src/                   # React 19 + TypeScript SPA, components, i18n, search, eligibility & providers
├── supabase/              # PostgreSQL migrations (0001–0007), seed.sql, bootstrap_admin.sql & Edge Functions
├── tests/                 # Vitest unit/integration/security tests & Playwright E2E responsive specs
├── .env.example           # Safe environment variable template
├── .gitignore             # Excludes node_modules, dist, .env.local, and local caches
└── package.json           # Scripts and dependencies
```

---

## Documentation Index

- [System Architecture](./docs/architecture.md) — Component boundaries, Demo vs Production adapters, free-tier limits
- [Database Schema & Operations](./docs/database.md) — Tables, migrations, versioning, backups & recovery
- [Security & Privacy](./docs/security.md) — Defense-in-depth, 5-role RLS matrix, secret hygiene
- [Official Data Sources & Sync Policy](./docs/data-sources.md) — Official connectors, `robots.txt` / CAPTCHA policy, change-review gate
- [Multilingual Localization](./docs/localization.md) — `en` / `te` / `hi` workflow & terminology consistency
- [Production Deployment](./docs/deployment.md) — Supabase, Cloudflare Pages, GitHub Actions checklist
- [Credentials & API Approvals Setup](./docs/credentials-setup.md) — Setup guide for Supabase, Cloudflare, GitHub & Gov APIs
