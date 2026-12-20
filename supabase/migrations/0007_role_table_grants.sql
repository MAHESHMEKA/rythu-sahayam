-- 0007_role_table_grants.sql
-- Rythu Sahayam (రైతు సహాయం) — Explicit Schema & Table Privilege Grants
-- Ensures PostgREST `anon` and `authenticated` roles hold schema/table privileges
-- required for Row-Level Security (RLS) policies in 0004_rls_policies.sql.

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Service role full backend access (Edge Functions & Python sync pipeline)
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- Anonymous (guest) read-only access on published public catalog tables only
-- (Row visibility remains strictly filtered by RLS policies)
GRANT SELECT ON
  public.schemes,
  public.scheme_translations,
  public.scheme_categories,
  public.scheme_category_links,
  public.scheme_states,
  public.scheme_state_links,
  public.scheme_districts,
  public.scheme_district_links,
  public.scheme_eligibility_rules,
  public.scheme_documents,
  public.scheme_benefits,
  public.scheme_application_steps,
  public.scheme_faqs,
  public.scheme_source_evidence,
  public.terminology_glossary,
  public.public_government_sources
TO anon;

-- Authenticated read access across application tables (filtered per-role by RLS)
GRANT SELECT ON
  public.schemes,
  public.scheme_translations,
  public.scheme_categories,
  public.scheme_category_links,
  public.scheme_states,
  public.scheme_state_links,
  public.scheme_districts,
  public.scheme_district_links,
  public.scheme_eligibility_rules,
  public.scheme_documents,
  public.scheme_benefits,
  public.scheme_application_steps,
  public.scheme_faqs,
  public.government_sources,
  public.public_government_sources,
  public.scheme_source_evidence,
  public.scheme_versions,
  public.source_snapshots,
  public.detected_updates,
  public.pending_updates,
  public.system_job_logs,
  public.update_logs,
  public.profiles,
  public.user_roles,
  public.saved_schemes,
  public.user_preferences,
  public.admin_activity_logs,
  public.terminology_glossary
TO authenticated;

-- Authenticated farmer self-service writes (strictly user_id = auth.uid() via RLS)
GRANT INSERT, UPDATE, DELETE ON
  public.saved_schemes,
  public.user_preferences
TO authenticated;

GRANT UPDATE ON public.profiles TO authenticated;

-- Authenticated editorial & administrative writes (strictly gated by RLS role helpers)
GRANT INSERT, UPDATE, DELETE ON
  public.schemes,
  public.scheme_translations,
  public.scheme_categories,
  public.scheme_category_links,
  public.scheme_states,
  public.scheme_state_links,
  public.scheme_districts,
  public.scheme_district_links,
  public.scheme_eligibility_rules,
  public.scheme_documents,
  public.scheme_benefits,
  public.scheme_application_steps,
  public.scheme_faqs,
  public.government_sources,
  public.scheme_source_evidence,
  public.source_snapshots,
  public.detected_updates,
  public.pending_updates,
  public.terminology_glossary
TO authenticated;

GRANT INSERT ON public.scheme_versions TO authenticated;

-- Defense-in-depth: never allow direct client writes to immutable audit logs or user_roles
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.admin_activity_logs FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.user_roles FROM anon, authenticated;
