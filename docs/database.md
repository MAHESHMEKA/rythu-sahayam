# Rythu Sahayam (రైతు సహాయం) — Database Schema & Operations

The PostgreSQL 15 backend resides in `supabase/` and uses strict normalization, database-enforced RBAC, immutable audit trails, and privacy-by-design user tables.

---

## Migration Execution Order

Apply SQL migrations strictly in numerical order (automated via `supabase db push` or `supabase migration up`, or executed sequentially in the Supabase SQL Editor):

| Order | File | Purpose |
|---|---|---|
| 1 | `supabase/migrations/0001_extensions_and_enums.sql` | Enables `uuid-ossp` and `pgcrypto`; defines 10 canonical enum types (`government_type`, `application_status`, `verification_status`, `publication_status`, `translation_status`, `language_code`, `user_role`, `account_status`, `update_review_status`, `job_status`). |
| 2 | `supabase/migrations/0002_core_tables.sql` | Creates all 24 domain/governance/user tables + 3 taxonomy link tables (27 `public.*` tables), triggers (`set_updated_at()`, `sync_scheme_archived_at()`), indexes, CHECK constraints, and private storage bucket `scheme-evidence`. |
| 3 | `supabase/migrations/0003_auth_role_helpers_and_triggers.sql` | Creates `SECURITY DEFINER` role helpers (`role_rank`, `is_active_account`, `get_my_role`, `has_min_role`, `is_scheme_editor_or_above`, `is_admin`, `is_super_admin`, `is_published_evidence_path`), `on_auth_user_created` trigger (`handle_new_auth_user`), immutable `admin_activity_logs` triggers, and `user_roles`/`profiles` mutation guards. |
| 4 | `supabase/migrations/0004_rls_policies.sql` | Enables RLS on all 27 public tables and `storage.objects`, revokes `UPDATE`/`DELETE`/`TRUNCATE` on `admin_activity_logs`, creates `public_government_sources` view (`security_invoker = true`), and defines role-scoped policies. |
| 5 | `supabase/migrations/0005_rpc_functions.sql` | Defines audited `SECURITY DEFINER` RPCs: `log_admin_action`, `admin_dashboard_stats`, `approve_pending_update`, `reject_pending_update`, `publish_scheme_with_validation`, `assign_user_role`, `set_user_account_status`, `get_public_health_summary`. |
| 6 | `supabase/migrations/0006_phone_and_admin_helpers.sql` | Adds `profiles.landholding_category`, `fk_user_roles_profile` FK for PostgREST joins, phone-only registration handling in `handle_new_auth_user()`, restricts `pending_deletion` in `set_user_account_status()` to `super_admin`, and adds `admin_upsert_government_source()` & `list_scheme_versions()`. |
| Seed | `supabase/seed.sql` | Idempotent seed: 12 categories, 6 states, 26 AP districts + neighboring samples, 7 government sources, 12 glossary terms, and sample demo schemes (`is_demo_sample = true`). Zero real users or credentials. |
| Bootstrap | `supabase/bootstrap_admin.sql` | Manual SQL Editor template to promote the first existing `auth.users` identity to `super_admin` and write an immutable audit entry. |

---

## Complete Table Inventory (27 `public` Tables + Storage + View)

### A. Scheme Catalog & Geographic Taxonomy
1. **`schemes`**: Canonical scheme records (`slug`, `official_name`, `display_name`, `government_type`, `implementing_department`, `application_status`, `verification_status`, `publication_status`, `current_version`, `is_demo_sample`, `archived_at`, and 4 independent freshness timestamps: `last_checked_at`, `last_fetched_at`, `last_verified_at`, `last_content_updated_at`).
2. **`scheme_translations`**: Multilingual content (`en`, `te`, `hi`) with `translation_status` (`draft`, `awaiting_review`, `reviewed`, `verified`), reviewer tracking, and `UNIQUE (scheme_id, language)`.
3. **`scheme_categories`**: 11 Stitch farmer need categories + `farmer_welfare` (`code`, `icon`, `sort_order`, `name_en/te/hi`, `desc_en/te/hi`).
4. **`scheme_category_links`**: Many-to-many mapping between `schemes` and `scheme_categories` (`is_primary`).
5. **`scheme_states`**: Indian state catalog (`AP`, `TG`, `KA`, `TN`, `OD`, `ALL`) with multilingual names.
6. **`scheme_state_links`**: Many-to-many mapping between `schemes` and `scheme_states`.
7. **`scheme_districts`**: District catalog including all 26 Andhra Pradesh districts (`ASR`, `ANP`, `ATP`, `ANY`, `BPT`, `CTR`, `KNS`, `EG`, `ELR`, `GNT`, `KKD`, `KRS`, `KNL`, `NDL`, `NTR`, `PLN`, `PMM`, `PKM`, `NLR`, `SSS`, `SKL`, `TPT`, `VSP`, `VZM`, `WG`, `KDP`).
8. **`scheme_district_links`**: Many-to-many mapping between `schemes` and `scheme_districts`.

### B. Structured Scheme Details & Primary Evidence
9. **`scheme_eligibility_rules`**: Machine-evaluable eligibility predicates (`rule_key`, `operator`, `expected_value` JSONB, `is_mandatory`, multilingual descriptions).
10. **`scheme_documents`**: Required/optional documents checklist (`doc_code`, `is_mandatory`, multilingual names and guidance notes).
11. **`scheme_benefits`**: Structured benefits (`benefit_type`, `amount_min`, `amount_max`, `currency`, `frequency`, multilingual descriptions).
12. **`scheme_application_steps`**: Ordered step-by-step instructions (`step_number`, multilingual titles and instructions).
13. **`scheme_faqs`**: Multilingual farmer FAQs (`question_en/te/hi`, `answer_en/te/hi`).
14. **`scheme_source_evidence`**: Official primary-source citations (`source_url`, `document_title`, `storage_path`, `content_hash`, `published_at`, `fetched_at`, `verified_at`, `excerpt`).

### C. Government Intelligence, Diffing & Versioning
15. **`government_sources`**: Registry of official portals/APIs/gazettes (`connector_key`, `domain`, `base_url`, `source_type`, `reliability_tier`, `fetch_frequency_hours`, `api_config_ref`, `is_enabled`, last check/success/error timestamps).
16. **`scheme_versions`**: Immutable versioned JSONB snapshots (`version_number`, `snapshot`, `change_summary`, `changed_by`, `source_evidence_id`, `UNIQUE (scheme_id, version_number)`).
17. **`source_snapshots`**: Raw document fetch metadata (`external_id`, `url`, `content_hash`, `raw_storage_path`, `extracted_text_excerpt`, `metadata`, `fetched_at`).
18. **`detected_updates`**: Field-level diffs detected by the Python pipeline (`field_name`, `previous_value`, `new_value`, `diff_summary`, `confidence_score`, `is_material_change`, `recommendation`, `review_status`).
19. **`pending_updates`**: Editorial/admin approval queue linked 1:1 to `detected_updates` (`assigned_to`, `priority`, `reviewer_notes`, `status`, `decision_by`, `decided_at`).
20. **`update_logs`**: Per-source fetch/review execution log (`job_run_id`, `source_id`, `detected_update_id`, `action`, `outcome`, `details`).
21. **`system_job_logs`**: Top-level sync job execution records (`job_name`, `triggered_by`, `status`, `started_at`, `finished_at`, `records_checked`, `updates_detected`, `error_message`, `details`).

### D. Privacy-First Users, Auth & Governance
22. **`profiles`**: Minimal user profile linked to `auth.users(id) ON DELETE CASCADE` (`display_name`, `phone`, `email`, `account_status`, `state_code`, `district_code`, `preferred_language`, `primary_crops`, `landholding_category`). **Contains ZERO Aadhaar, bank account, IFSC, or password fields.**
23. **`user_roles`**: Isolated role assignment (`farmer`, `scheme_editor`, `admin`, `super_admin`) linked to both `auth.users(id)` and `profiles(id)`. Never writable directly by clients.
24. **`saved_schemes`**: Farmer's bookmarked published schemes and personal notes (`UNIQUE (user_id, scheme_id)`).
25. **`user_preferences`**: Farmer defaults (`preferred_language`, `default_state_code`, `default_district_code`, `track_recently_viewed`, `recently_viewed_scheme_ids`, `farmer_category`, `irrigation_type`, `landholding_acres`).
26. **`admin_activity_logs`**: Append-only immutable audit trail (`actor_user_id`, `actor_role`, `action_type`, `target_table`, `target_id`, `summary`, `metadata`). Protected by `BEFORE UPDATE OR DELETE` and `BEFORE TRUNCATE` exception triggers plus privilege `REVOKE`.
27. **`terminology_glossary`**: Verified agricultural glossary (`term_key`, `term_en`, `term_te`, `term_hi`, `context_note`, `category`, `is_verified`).

### E. Storage & Views
- **Storage Bucket `scheme-evidence`**: Non-public (`public = false`, 25 MiB limit, PDF/HTML/plain/PNG/JPEG). Access governed by `storage.objects` RLS policies (`is_published_evidence_path(name)` or `is_scheme_editor_or_above()`).
- **View `public_government_sources`**: `security_invoker = true` projection omitting `api_config_ref` and `last_error`.

---

## Scheme Version History & Snapshot Model

- Every `publish_scheme_with_validation(p_scheme_id, p_change_summary)` call validates that:
  1. At least one `reviewed` or `verified` translation exists.
  2. At least one category link exists.
  3. Non-demo schemes have at least one `scheme_source_evidence` row.
- Upon passing validation, `schemes.current_version` increments atomically and a complete JSONB snapshot (`scheme`, `translations`, `benefits`, `eligibility_rules`, `documents`, `application_steps`) is inserted into `scheme_versions` and logged to `admin_activity_logs`.
- Similarly, `approve_pending_update(..., p_apply_to_scheme => true)` versions `schemes` into `scheme_versions` whenever a material field (`application_status`, `application_deadline`, `application_start_date`, `effective_date`, `application_url`, `guidelines_url`) is applied.

---

## Row-Level Security (RLS) Overview

- **RLS is enabled on every single `public.*` table (27/27) and `storage.objects`.**
- Unauthenticated (`anon`) callers can only `SELECT` published schemes (`publication_status = 'published'`), reviewed/verified translations, categories/locations, verified glossary terms, and published evidence.
- Draft schemes, unreviewed/draft translations, `scheme_versions`, `source_snapshots`, `detected_updates`, `pending_updates`, `update_logs`, `system_job_logs`, `profiles`, `user_roles`, `saved_schemes`, `user_preferences`, and `admin_activity_logs` are completely inaccessible to guests.
- See [security.md](./security.md) for the complete 5-role RLS permission matrix.

---

## Backups & Supabase Free-Tier Pausing / Recovery

### Free-Tier Inactivity Pausing
- Supabase Free Tier projects **automatically pause after 7 consecutive days of inactivity** (no API/database traffic).
- When paused, the frontend gracefully falls back or displays a clear notice (`isProductionMisconfigured` / health unreachable), while local Demo Mode continues to operate unaffected.
- **Recovery**: Sign in to [Supabase Dashboard](https://supabase.com/dashboard), select the project, and click **Restore project** (usually completes within 1–3 minutes; all schema, RLS, and rows are preserved).
- **Mitigation**: Enabling `.github/workflows/health-check.yml` (runs every 12 hours against `/functions/v1/health`) and `.github/workflows/gov-sync-daily.yml` (runs daily) keeps database activity healthy without manual intervention.

### Backup Recommendations
- Supabase Free Tier does **not** include automated point-in-time recovery (PITR) or downloadable daily dashboard backups.
- Schedule periodic logical backups using the Supabase CLI or `pg_dump` (using the direct Postgres connection string from Supabase Dashboard -> Project Settings -> Database, stored securely offline or in encrypted storage—never committed to Git):
  ```bash
  # Dump schema + data locally for safe archival
  npx supabase db dump --db-url "$SUPABASE_DB_URL" -f rythu_backup_$(date +%F).sql
  ```
- Keep `supabase/migrations/` and `supabase/seed.sql` under Git version control so the full schema and baseline reference data can always be re-provisioned cleanly on a new project.
