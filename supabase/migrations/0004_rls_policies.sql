-- 0004_rls_policies.sql
-- Rythu Sahayam (రైతు సహాయం) — Strict Row-Level Security (RLS) Across All 27 Tables & Storage Objects
--
-- Role Access Summary:
--   anon (guest)  : Read-only on published public schemes & verified reference/evidence tables. Zero PII/drafts/logs.
--   farmer        : Guest read permissions + CRUD on own saved_schemes/user_preferences + read/limited-update own active profile + read-only own role.
--   scheme_editor : Manage schemes, translations, rules, docs, benefits, steps, faqs, evidence, versions, glossary, review detected/pending updates.
--   admin         : Full scheme, source, snapshot, and update management + view users/logs + audit-logged farmer/editor management.
--   super_admin   : Full admin powers + admin role governance + account deletion initiation. Still CANNOT mutate admin_activity_logs.

-- ============================================================================
-- Enable RLS on EVERY single table in public schema
-- ============================================================================
ALTER TABLE public.schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_category_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_state_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_district_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_eligibility_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_benefits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_application_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.government_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_source_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.source_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.detected_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pending_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_job_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.update_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.terminology_glossary ENABLE ROW LEVEL SECURITY;

-- Enforce immutability at privilege level on admin_activity_logs as defense-in-depth.
REVOKE UPDATE, DELETE, TRUNCATE ON public.admin_activity_logs FROM anon, authenticated;

-- ============================================================================
-- Safe public view for government_sources (omits operational api_config_ref & last_error)
-- ============================================================================
CREATE OR REPLACE VIEW public.public_government_sources
WITH (security_invoker = true)
AS
SELECT
  id,
  name,
  domain,
  base_url,
  source_type,
  categories,
  reliability_tier,
  fetch_frequency_hours,
  is_enabled,
  last_checked_at,
  last_succeeded_at,
  created_at,
  updated_at
FROM public.government_sources
WHERE is_enabled = true;

GRANT SELECT ON public.public_government_sources TO anon, authenticated;

-- ============================================================================
-- 1. schemes
-- ============================================================================
CREATE POLICY schemes_select_public_or_editor
  ON public.schemes FOR SELECT
  TO anon, authenticated
  USING (
    publication_status = 'published'::public.publication_status
    OR public.is_scheme_editor_or_above()
  );

CREATE POLICY schemes_insert_editor
  ON public.schemes FOR INSERT
  TO authenticated
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY schemes_update_editor
  ON public.schemes FOR UPDATE
  TO authenticated
  USING (public.is_scheme_editor_or_above())
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY schemes_delete_admin
  ON public.schemes FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 2. scheme_translations
--    Guests/farmers only read reviewed/verified translations of published schemes;
--    unreviewed/draft translations remain hidden until reviewed by editors.
-- ============================================================================
CREATE POLICY scheme_translations_select_public_or_editor
  ON public.scheme_translations FOR SELECT
  TO anon, authenticated
  USING (
    public.is_scheme_editor_or_above()
    OR (
      translation_status IN ('reviewed'::public.translation_status, 'verified'::public.translation_status)
      AND EXISTS (
        SELECT 1 FROM public.schemes s
        WHERE s.id = scheme_id
          AND s.publication_status = 'published'::public.publication_status
      )
    )
  );

CREATE POLICY scheme_translations_insert_editor
  ON public.scheme_translations FOR INSERT
  TO authenticated
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_translations_update_editor
  ON public.scheme_translations FOR UPDATE
  TO authenticated
  USING (public.is_scheme_editor_or_above())
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_translations_delete_admin
  ON public.scheme_translations FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 3. scheme_categories & scheme_category_links
-- ============================================================================
CREATE POLICY scheme_categories_select_all
  ON public.scheme_categories FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY scheme_categories_insert_admin
  ON public.scheme_categories FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY scheme_categories_update_admin
  ON public.scheme_categories FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY scheme_categories_delete_admin
  ON public.scheme_categories FOR DELETE
  TO authenticated
  USING (public.is_admin());

CREATE POLICY scheme_category_links_select_public_or_editor
  ON public.scheme_category_links FOR SELECT
  TO anon, authenticated
  USING (
    public.is_scheme_editor_or_above()
    OR EXISTS (
      SELECT 1 FROM public.schemes s
      WHERE s.id = scheme_id
        AND s.publication_status = 'published'::public.publication_status
    )
  );

CREATE POLICY scheme_category_links_insert_editor
  ON public.scheme_category_links FOR INSERT
  TO authenticated
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_category_links_update_editor
  ON public.scheme_category_links FOR UPDATE
  TO authenticated
  USING (public.is_scheme_editor_or_above())
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_category_links_delete_editor
  ON public.scheme_category_links FOR DELETE
  TO authenticated
  USING (public.is_scheme_editor_or_above());

-- ============================================================================
-- 4. scheme_states & scheme_state_links
-- ============================================================================
CREATE POLICY scheme_states_select_active_or_editor
  ON public.scheme_states FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_scheme_editor_or_above());

CREATE POLICY scheme_states_insert_admin
  ON public.scheme_states FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY scheme_states_update_admin
  ON public.scheme_states FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY scheme_states_delete_admin
  ON public.scheme_states FOR DELETE
  TO authenticated
  USING (public.is_admin());

CREATE POLICY scheme_state_links_select_public_or_editor
  ON public.scheme_state_links FOR SELECT
  TO anon, authenticated
  USING (
    public.is_scheme_editor_or_above()
    OR EXISTS (
      SELECT 1 FROM public.schemes s
      WHERE s.id = scheme_id
        AND s.publication_status = 'published'::public.publication_status
    )
  );

CREATE POLICY scheme_state_links_insert_editor
  ON public.scheme_state_links FOR INSERT
  TO authenticated
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_state_links_update_editor
  ON public.scheme_state_links FOR UPDATE
  TO authenticated
  USING (public.is_scheme_editor_or_above())
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_state_links_delete_editor
  ON public.scheme_state_links FOR DELETE
  TO authenticated
  USING (public.is_scheme_editor_or_above());

-- ============================================================================
-- 5. scheme_districts & scheme_district_links
-- ============================================================================
CREATE POLICY scheme_districts_select_active_or_editor
  ON public.scheme_districts FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_scheme_editor_or_above());

CREATE POLICY scheme_districts_insert_admin
  ON public.scheme_districts FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY scheme_districts_update_admin
  ON public.scheme_districts FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY scheme_districts_delete_admin
  ON public.scheme_districts FOR DELETE
  TO authenticated
  USING (public.is_admin());

CREATE POLICY scheme_district_links_select_public_or_editor
  ON public.scheme_district_links FOR SELECT
  TO anon, authenticated
  USING (
    public.is_scheme_editor_or_above()
    OR EXISTS (
      SELECT 1 FROM public.schemes s
      WHERE s.id = scheme_id
        AND s.publication_status = 'published'::public.publication_status
    )
  );

CREATE POLICY scheme_district_links_insert_editor
  ON public.scheme_district_links FOR INSERT
  TO authenticated
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_district_links_update_editor
  ON public.scheme_district_links FOR UPDATE
  TO authenticated
  USING (public.is_scheme_editor_or_above())
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_district_links_delete_editor
  ON public.scheme_district_links FOR DELETE
  TO authenticated
  USING (public.is_scheme_editor_or_above());

-- ============================================================================
-- 6. scheme_eligibility_rules
-- ============================================================================
CREATE POLICY scheme_eligibility_rules_select_public_or_editor
  ON public.scheme_eligibility_rules FOR SELECT
  TO anon, authenticated
  USING (
    public.is_scheme_editor_or_above()
    OR EXISTS (
      SELECT 1 FROM public.schemes s
      WHERE s.id = scheme_id
        AND s.publication_status = 'published'::public.publication_status
    )
  );

CREATE POLICY scheme_eligibility_rules_insert_editor
  ON public.scheme_eligibility_rules FOR INSERT
  TO authenticated
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_eligibility_rules_update_editor
  ON public.scheme_eligibility_rules FOR UPDATE
  TO authenticated
  USING (public.is_scheme_editor_or_above())
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_eligibility_rules_delete_editor
  ON public.scheme_eligibility_rules FOR DELETE
  TO authenticated
  USING (public.is_scheme_editor_or_above());

-- ============================================================================
-- 7. scheme_documents
-- ============================================================================
CREATE POLICY scheme_documents_select_public_or_editor
  ON public.scheme_documents FOR SELECT
  TO anon, authenticated
  USING (
    public.is_scheme_editor_or_above()
    OR EXISTS (
      SELECT 1 FROM public.schemes s
      WHERE s.id = scheme_id
        AND s.publication_status = 'published'::public.publication_status
    )
  );

CREATE POLICY scheme_documents_insert_editor
  ON public.scheme_documents FOR INSERT
  TO authenticated
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_documents_update_editor
  ON public.scheme_documents FOR UPDATE
  TO authenticated
  USING (public.is_scheme_editor_or_above())
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_documents_delete_editor
  ON public.scheme_documents FOR DELETE
  TO authenticated
  USING (public.is_scheme_editor_or_above());

-- ============================================================================
-- 8. scheme_benefits
-- ============================================================================
CREATE POLICY scheme_benefits_select_public_or_editor
  ON public.scheme_benefits FOR SELECT
  TO anon, authenticated
  USING (
    public.is_scheme_editor_or_above()
    OR EXISTS (
      SELECT 1 FROM public.schemes s
      WHERE s.id = scheme_id
        AND s.publication_status = 'published'::public.publication_status
    )
  );

CREATE POLICY scheme_benefits_insert_editor
  ON public.scheme_benefits FOR INSERT
  TO authenticated
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_benefits_update_editor
  ON public.scheme_benefits FOR UPDATE
  TO authenticated
  USING (public.is_scheme_editor_or_above())
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_benefits_delete_editor
  ON public.scheme_benefits FOR DELETE
  TO authenticated
  USING (public.is_scheme_editor_or_above());

-- ============================================================================
-- 9. scheme_application_steps
-- ============================================================================
CREATE POLICY scheme_application_steps_select_public_or_editor
  ON public.scheme_application_steps FOR SELECT
  TO anon, authenticated
  USING (
    public.is_scheme_editor_or_above()
    OR EXISTS (
      SELECT 1 FROM public.schemes s
      WHERE s.id = scheme_id
        AND s.publication_status = 'published'::public.publication_status
    )
  );

CREATE POLICY scheme_application_steps_insert_editor
  ON public.scheme_application_steps FOR INSERT
  TO authenticated
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_application_steps_update_editor
  ON public.scheme_application_steps FOR UPDATE
  TO authenticated
  USING (public.is_scheme_editor_or_above())
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_application_steps_delete_editor
  ON public.scheme_application_steps FOR DELETE
  TO authenticated
  USING (public.is_scheme_editor_or_above());

-- ============================================================================
-- 10. scheme_faqs
-- ============================================================================
CREATE POLICY scheme_faqs_select_public_or_editor
  ON public.scheme_faqs FOR SELECT
  TO anon, authenticated
  USING (
    public.is_scheme_editor_or_above()
    OR EXISTS (
      SELECT 1 FROM public.schemes s
      WHERE s.id = scheme_id
        AND s.publication_status = 'published'::public.publication_status
    )
  );

CREATE POLICY scheme_faqs_insert_editor
  ON public.scheme_faqs FOR INSERT
  TO authenticated
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_faqs_update_editor
  ON public.scheme_faqs FOR UPDATE
  TO authenticated
  USING (public.is_scheme_editor_or_above())
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_faqs_delete_editor
  ON public.scheme_faqs FOR DELETE
  TO authenticated
  USING (public.is_scheme_editor_or_above());

-- ============================================================================
-- 11. government_sources
--     Public can read active/enabled official source listings; only admins can manage sources.
-- ============================================================================
CREATE POLICY government_sources_select_enabled_or_editor
  ON public.government_sources FOR SELECT
  TO anon, authenticated
  USING (is_enabled = true OR public.is_scheme_editor_or_above());

CREATE POLICY government_sources_insert_admin
  ON public.government_sources FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY government_sources_update_admin
  ON public.government_sources FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY government_sources_delete_admin
  ON public.government_sources FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 12. scheme_source_evidence
-- ============================================================================
CREATE POLICY scheme_source_evidence_select_public_or_editor
  ON public.scheme_source_evidence FOR SELECT
  TO anon, authenticated
  USING (
    public.is_scheme_editor_or_above()
    OR EXISTS (
      SELECT 1 FROM public.schemes s
      WHERE s.id = scheme_id
        AND s.publication_status = 'published'::public.publication_status
    )
  );

CREATE POLICY scheme_source_evidence_insert_editor
  ON public.scheme_source_evidence FOR INSERT
  TO authenticated
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_source_evidence_update_editor
  ON public.scheme_source_evidence FOR UPDATE
  TO authenticated
  USING (public.is_scheme_editor_or_above())
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY scheme_source_evidence_delete_admin
  ON public.scheme_source_evidence FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 13. scheme_versions (editorial/audit history; hidden from anon/farmer)
-- ============================================================================
CREATE POLICY scheme_versions_select_editor
  ON public.scheme_versions FOR SELECT
  TO authenticated
  USING (public.is_scheme_editor_or_above());

CREATE POLICY scheme_versions_insert_editor
  ON public.scheme_versions FOR INSERT
  TO authenticated
  WITH CHECK (public.is_scheme_editor_or_above());

-- ============================================================================
-- 14. source_snapshots (internal ingestion snapshots; hidden from anon/farmer)
-- ============================================================================
CREATE POLICY source_snapshots_select_editor
  ON public.source_snapshots FOR SELECT
  TO authenticated
  USING (public.is_scheme_editor_or_above());

CREATE POLICY source_snapshots_insert_admin
  ON public.source_snapshots FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY source_snapshots_update_admin
  ON public.source_snapshots FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY source_snapshots_delete_admin
  ON public.source_snapshots FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 15. detected_updates (editors review; admins manage lifecycle)
-- ============================================================================
CREATE POLICY detected_updates_select_editor
  ON public.detected_updates FOR SELECT
  TO authenticated
  USING (public.is_scheme_editor_or_above());

CREATE POLICY detected_updates_insert_admin
  ON public.detected_updates FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY detected_updates_update_editor
  ON public.detected_updates FOR UPDATE
  TO authenticated
  USING (public.is_scheme_editor_or_above())
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY detected_updates_delete_admin
  ON public.detected_updates FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 16. pending_updates (editors review queue; admins manage queue)
-- ============================================================================
CREATE POLICY pending_updates_select_editor
  ON public.pending_updates FOR SELECT
  TO authenticated
  USING (public.is_scheme_editor_or_above());

CREATE POLICY pending_updates_insert_admin
  ON public.pending_updates FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY pending_updates_update_editor
  ON public.pending_updates FOR UPDATE
  TO authenticated
  USING (public.is_scheme_editor_or_above())
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY pending_updates_delete_admin
  ON public.pending_updates FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 17. system_job_logs (admin+ read-only; written by backend/Edge/RPC)
-- ============================================================================
CREATE POLICY system_job_logs_select_admin
  ON public.system_job_logs FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 18. update_logs (editor+ read-only; written by backend/Edge/RPC)
-- ============================================================================
CREATE POLICY update_logs_select_editor
  ON public.update_logs FOR SELECT
  TO authenticated
  USING (public.is_scheme_editor_or_above());

-- ============================================================================
-- 19. profiles (strict self-ownership or admin view; status changes via RPC only)
-- ============================================================================
CREATE POLICY profiles_select_own_or_admin
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.is_admin());

CREATE POLICY profiles_update_own_active
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid() AND public.is_active_account())
  WITH CHECK (id = auth.uid() AND account_status = 'active'::public.account_status);

-- ============================================================================
-- 20. user_roles (read-only to owner or admin; mutations strictly via assign_user_role RPC)
-- ============================================================================
CREATE POLICY user_roles_select_own_or_admin
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

-- ============================================================================
-- 21. saved_schemes (farmer owns own bookmarks on published schemes)
-- ============================================================================
CREATE POLICY saved_schemes_select_own
  ON public.saved_schemes FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY saved_schemes_insert_own_active
  ON public.saved_schemes FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND public.is_active_account()
    AND EXISTS (
      SELECT 1 FROM public.schemes s
      WHERE s.id = scheme_id
        AND s.publication_status = 'published'::public.publication_status
    )
  );

CREATE POLICY saved_schemes_update_own_active
  ON public.saved_schemes FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() AND public.is_active_account())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY saved_schemes_delete_own_active
  ON public.saved_schemes FOR DELETE
  TO authenticated
  USING (user_id = auth.uid() AND public.is_active_account());

-- ============================================================================
-- 22. user_preferences (farmer owns own non-sensitive preferences)
-- ============================================================================
CREATE POLICY user_preferences_select_own
  ON public.user_preferences FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY user_preferences_insert_own_active
  ON public.user_preferences FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.is_active_account());

CREATE POLICY user_preferences_update_own_active
  ON public.user_preferences FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() AND public.is_active_account())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY user_preferences_delete_own_active
  ON public.user_preferences FOR DELETE
  TO authenticated
  USING (user_id = auth.uid() AND public.is_active_account());

-- ============================================================================
-- 23. admin_activity_logs (immutable; admin+ read-only; no client INSERT/UPDATE/DELETE)
-- ============================================================================
CREATE POLICY admin_activity_logs_select_admin
  ON public.admin_activity_logs FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 24. terminology_glossary
-- ============================================================================
CREATE POLICY terminology_glossary_select_verified_or_editor
  ON public.terminology_glossary FOR SELECT
  TO anon, authenticated
  USING (is_verified = true OR public.is_scheme_editor_or_above());

CREATE POLICY terminology_glossary_insert_editor
  ON public.terminology_glossary FOR INSERT
  TO authenticated
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY terminology_glossary_update_editor
  ON public.terminology_glossary FOR UPDATE
  TO authenticated
  USING (public.is_scheme_editor_or_above())
  WITH CHECK (public.is_scheme_editor_or_above());

CREATE POLICY terminology_glossary_delete_admin
  ON public.terminology_glossary FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- Storage Objects RLS (bucket: scheme-evidence)
-- ============================================================================
DO $$
BEGIN
  IF to_regclass('storage.objects') IS NOT NULL THEN
    BEGIN
      EXECUTE 'ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY';
    EXCEPTION WHEN insufficient_privilege THEN
      NULL;
    END;
  END IF;
END $$;

CREATE POLICY storage_scheme_evidence_select
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id = 'scheme-evidence'
    AND (
      public.is_scheme_editor_or_above()
      OR public.is_published_evidence_path(name)
    )
  );

CREATE POLICY storage_scheme_evidence_insert
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'scheme-evidence'
    AND public.is_scheme_editor_or_above()
  );

CREATE POLICY storage_scheme_evidence_update
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'scheme-evidence'
    AND public.is_scheme_editor_or_above()
  )
  WITH CHECK (
    bucket_id = 'scheme-evidence'
    AND public.is_scheme_editor_or_above()
  );

CREATE POLICY storage_scheme_evidence_delete
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'scheme-evidence'
    AND public.is_admin()
  );
