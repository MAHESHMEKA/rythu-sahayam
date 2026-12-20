-- 0005_rpc_functions.sql
-- Rythu Sahayam (రైతు సహాయం) — Audited SECURITY DEFINER RPC Functions

-- ============================================================================
-- 1. log_admin_action — Append an entry to the immutable admin_activity_logs
-- ============================================================================
CREATE OR REPLACE FUNCTION public.log_admin_action(
  p_action_type text,
  p_target_table text,
  p_target_id text DEFAULT NULL,
  p_summary text DEFAULT '',
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id uuid := auth.uid();
  v_actor_role public.user_role;
  v_log_id uuid;
BEGIN
  IF v_actor_id IS NULL OR NOT public.is_scheme_editor_or_above() THEN
    RAISE EXCEPTION 'Forbidden: active scheme_editor or administrator role required to log admin actions'
      USING ERRCODE = '42501';
  END IF;

  IF NULLIF(trim(COALESCE(p_action_type, '')), '') IS NULL
     OR NULLIF(trim(COALESCE(p_target_table, '')), '') IS NULL THEN
    RAISE EXCEPTION 'action_type and target_table are required'
      USING ERRCODE = '22023';
  END IF;

  v_actor_role := public.get_my_role();

  INSERT INTO public.admin_activity_logs (
    actor_user_id,
    actor_role,
    action_type,
    target_table,
    target_id,
    summary,
    metadata
  )
  VALUES (
    v_actor_id,
    v_actor_role,
    trim(p_action_type),
    trim(p_target_table),
    p_target_id,
    COALESCE(NULLIF(trim(p_summary), ''), trim(p_action_type) || ' on ' || trim(p_target_table)),
    COALESCE(p_metadata, '{}'::jsonb)
  )
  RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$;

-- ============================================================================
-- 2. admin_dashboard_stats — Aggregated governance metrics for editor/admin consoles
-- ============================================================================
CREATE OR REPLACE FUNCTION public.admin_dashboard_stats()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_admin boolean;
  v_total_schemes integer;
  v_published_schemes integer;
  v_draft_schemes integer;
  v_archived_schemes integer;
  v_demo_sample_schemes integer;
  v_verified_schemes integer;
  v_outdated_schemes integer;
  v_pending_updates integer;
  v_urgent_pending_updates integer;
  v_translations_awaiting integer;
  v_translations_verified integer;
  v_enabled_sources integer;
  v_failing_sources integer;
  v_total_users integer := NULL;
  v_active_users integer := NULL;
  v_suspended_users integer := NULL;
  v_recent_jobs jsonb := '[]'::jsonb;
BEGIN
  IF NOT public.is_scheme_editor_or_above() THEN
    RAISE EXCEPTION 'Forbidden: active scheme_editor or administrator role required'
      USING ERRCODE = '42501';
  END IF;

  v_is_admin := public.is_admin();

  SELECT
    count(*),
    count(*) FILTER (WHERE publication_status = 'published'::public.publication_status),
    count(*) FILTER (WHERE publication_status = 'draft'::public.publication_status),
    count(*) FILTER (WHERE publication_status = 'archived'::public.publication_status),
    count(*) FILTER (WHERE is_demo_sample = true),
    count(*) FILTER (WHERE verification_status = 'verified'::public.verification_status),
    count(*) FILTER (WHERE verification_status = 'outdated'::public.verification_status)
  INTO
    v_total_schemes,
    v_published_schemes,
    v_draft_schemes,
    v_archived_schemes,
    v_demo_sample_schemes,
    v_verified_schemes,
    v_outdated_schemes
  FROM public.schemes;

  SELECT
    count(*) FILTER (WHERE status IN ('pending'::public.update_review_status, 'needs_verification'::public.update_review_status)),
    count(*) FILTER (WHERE status IN ('pending'::public.update_review_status, 'needs_verification'::public.update_review_status) AND priority IN ('high', 'urgent', 'critical'))
  INTO v_pending_updates, v_urgent_pending_updates
  FROM public.pending_updates;

  SELECT
    count(*) FILTER (WHERE translation_status IN ('draft'::public.translation_status, 'awaiting_review'::public.translation_status)),
    count(*) FILTER (WHERE translation_status = 'verified'::public.translation_status)
  INTO v_translations_awaiting, v_translations_verified
  FROM public.scheme_translations;

  SELECT
    count(*) FILTER (WHERE is_enabled = true),
    count(*) FILTER (WHERE is_enabled = true AND last_failed_at IS NOT NULL AND (last_succeeded_at IS NULL OR last_failed_at > last_succeeded_at))
  INTO v_enabled_sources, v_failing_sources
  FROM public.government_sources;

  IF v_is_admin THEN
    SELECT
      count(*),
      count(*) FILTER (WHERE account_status = 'active'::public.account_status),
      count(*) FILTER (WHERE account_status = 'suspended'::public.account_status)
    INTO v_total_users, v_active_users, v_suspended_users
    FROM public.profiles;

    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'id', j.id,
          'job_name', j.job_name,
          'status', j.status,
          'started_at', j.started_at,
          'finished_at', j.finished_at,
          'records_checked', j.records_checked,
          'updates_detected', j.updates_detected
        )
        ORDER BY j.started_at DESC
      ),
      '[]'::jsonb
    )
    INTO v_recent_jobs
    FROM (
      SELECT id, job_name, status, started_at, finished_at, records_checked, updates_detected
      FROM public.system_job_logs
      ORDER BY started_at DESC
      LIMIT 5
    ) j;
  END IF;

  RETURN jsonb_build_object(
    'total_schemes', v_total_schemes,
    'published_schemes', v_published_schemes,
    'draft_schemes', v_draft_schemes,
    'archived_schemes', v_archived_schemes,
    'demo_sample_schemes', v_demo_sample_schemes,
    'verified_schemes', v_verified_schemes,
    'outdated_schemes', v_outdated_schemes,
    'pending_updates_count', v_pending_updates,
    'urgent_pending_updates_count', v_urgent_pending_updates,
    'translations_awaiting_review', v_translations_awaiting,
    'translations_verified', v_translations_verified,
    'enabled_sources_count', v_enabled_sources,
    'failing_sources_count', v_failing_sources,
    'total_users_count', v_total_users,
    'active_users_count', v_active_users,
    'suspended_users_count', v_suspended_users,
    'recent_job_runs', v_recent_jobs,
    'generated_at', now()
  );
END;
$$;

-- ============================================================================
-- 3. approve_pending_update — Approve queued change and optionally apply safe field update
-- ============================================================================
CREATE OR REPLACE FUNCTION public.approve_pending_update(
  p_pending_update_id uuid,
  p_reviewer_notes text DEFAULT NULL,
  p_apply_to_scheme boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id uuid := auth.uid();
  v_pending public.pending_updates%ROWTYPE;
  v_detected public.detected_updates%ROWTYPE;
  v_scheme public.schemes%ROWTYPE;
  v_applied boolean := false;
  v_next_version integer;
  v_new_val_text text;
BEGIN
  IF NOT public.is_scheme_editor_or_above() THEN
    RAISE EXCEPTION 'Forbidden: active scheme_editor or administrator role required'
      USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_pending
  FROM public.pending_updates
  WHERE id = p_pending_update_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pending update % not found', p_pending_update_id
      USING ERRCODE = 'P0002';
  END IF;

  IF v_pending.status NOT IN ('pending'::public.update_review_status, 'needs_verification'::public.update_review_status) THEN
    RAISE EXCEPTION 'Pending update % has already been finalized with status %', p_pending_update_id, v_pending.status
      USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_detected
  FROM public.detected_updates
  WHERE id = v_pending.detected_update_id
  FOR UPDATE;

  UPDATE public.pending_updates
  SET
    status = 'approved'::public.update_review_status,
    reviewer_notes = COALESCE(NULLIF(trim(p_reviewer_notes), ''), reviewer_notes),
    decision_by = v_actor_id,
    decided_at = now()
  WHERE id = v_pending.id;

  UPDATE public.detected_updates
  SET review_status = 'approved'::public.update_review_status
  WHERE id = v_detected.id;

  IF p_apply_to_scheme AND v_detected.scheme_id IS NOT NULL THEN
    SELECT * INTO v_scheme
    FROM public.schemes
    WHERE id = v_detected.scheme_id
    FOR UPDATE;

    IF FOUND THEN
      -- Extract scalar string value safely from jsonb when applicable
      v_new_val_text := NULLIF(trim(v_detected.new_value #>> '{}'), '');

      IF v_detected.field_name = 'application_status' AND v_new_val_text IN (
        'applications_open', 'upcoming', 'applications_closed', 'continuous',
        'temporarily_suspended', 'availability_unknown', 'verification_required'
      ) THEN
        UPDATE public.schemes
        SET
          application_status = v_new_val_text::public.application_status,
          last_verified_at = now(),
          last_content_updated_at = now(),
          verification_status = 'verified'::public.verification_status,
          updated_by = v_actor_id
        WHERE id = v_scheme.id;
        v_applied := true;
      ELSIF v_detected.field_name = 'application_deadline' AND v_new_val_text IS NOT NULL THEN
        UPDATE public.schemes
        SET
          application_deadline = v_new_val_text::date,
          last_verified_at = now(),
          last_content_updated_at = now(),
          verification_status = 'verified'::public.verification_status,
          updated_by = v_actor_id
        WHERE id = v_scheme.id;
        v_applied := true;
      ELSIF v_detected.field_name = 'application_start_date' AND v_new_val_text IS NOT NULL THEN
        UPDATE public.schemes
        SET
          application_start_date = v_new_val_text::date,
          last_verified_at = now(),
          last_content_updated_at = now(),
          verification_status = 'verified'::public.verification_status,
          updated_by = v_actor_id
        WHERE id = v_scheme.id;
        v_applied := true;
      ELSIF v_detected.field_name = 'effective_date' AND v_new_val_text IS NOT NULL THEN
        UPDATE public.schemes
        SET
          effective_date = v_new_val_text::date,
          last_verified_at = now(),
          last_content_updated_at = now(),
          verification_status = 'verified'::public.verification_status,
          updated_by = v_actor_id
        WHERE id = v_scheme.id;
        v_applied := true;
      ELSIF v_detected.field_name = 'application_url' AND v_new_val_text ~* '^https?://' THEN
        UPDATE public.schemes
        SET
          application_url = v_new_val_text,
          last_verified_at = now(),
          last_content_updated_at = now(),
          verification_status = 'verified'::public.verification_status,
          updated_by = v_actor_id
        WHERE id = v_scheme.id;
        v_applied := true;
      ELSIF v_detected.field_name = 'guidelines_url' AND v_new_val_text ~* '^https?://' THEN
        UPDATE public.schemes
        SET
          guidelines_url = v_new_val_text,
          last_verified_at = now(),
          last_content_updated_at = now(),
          verification_status = 'verified'::public.verification_status,
          updated_by = v_actor_id
        WHERE id = v_scheme.id;
        v_applied := true;
      END IF;

      IF v_applied THEN
        SELECT COALESCE(max(version_number), 0) + 1
        INTO v_next_version
        FROM public.scheme_versions
        WHERE scheme_id = v_scheme.id;

        UPDATE public.schemes
        SET current_version = v_next_version
        WHERE id = v_scheme.id
        RETURNING * INTO v_scheme;

        INSERT INTO public.scheme_versions (
          scheme_id,
          version_number,
          snapshot,
          change_summary,
          changed_by
        )
        VALUES (
          v_scheme.id,
          v_next_version,
          to_jsonb(v_scheme),
          format('Applied approved update to %s from %s', v_detected.field_name, v_detected.source_url),
          v_actor_id
        );
      END IF;
    END IF;
  END IF;

  INSERT INTO public.update_logs (
    source_id,
    detected_update_id,
    action,
    outcome,
    details
  )
  VALUES (
    v_detected.source_id,
    v_detected.id,
    'approve_pending_update',
    'succeeded',
    jsonb_build_object(
      'pending_update_id', v_pending.id,
      'applied_to_scheme', v_applied,
      'field_name', v_detected.field_name,
      'actor_user_id', v_actor_id
    )
  );

  PERFORM public.log_admin_action(
    'approve_pending_update',
    'pending_updates',
    v_pending.id::text,
    format('Approved detected update on %s (applied=%s)', v_detected.field_name, v_applied),
    jsonb_build_object(
      'detected_update_id', v_detected.id,
      'scheme_id', v_detected.scheme_id,
      'applied_to_scheme', v_applied,
      'reviewer_notes', p_reviewer_notes
    )
  );

  RETURN jsonb_build_object(
    'pending_update_id', v_pending.id,
    'detected_update_id', v_detected.id,
    'status', 'approved',
    'scheme_id', v_detected.scheme_id,
    'applied_to_scheme', v_applied
  );
END;
$$;

-- ============================================================================
-- 4. reject_pending_update — Reject or flag detected update for further verification
-- ============================================================================
CREATE OR REPLACE FUNCTION public.reject_pending_update(
  p_pending_update_id uuid,
  p_reviewer_notes text,
  p_needs_verification boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id uuid := auth.uid();
  v_pending public.pending_updates%ROWTYPE;
  v_detected public.detected_updates%ROWTYPE;
  v_target_status public.update_review_status;
BEGIN
  IF NOT public.is_scheme_editor_or_above() THEN
    RAISE EXCEPTION 'Forbidden: active scheme_editor or administrator role required'
      USING ERRCODE = '42501';
  END IF;

  IF NULLIF(trim(COALESCE(p_reviewer_notes, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Reviewer notes are required when rejecting or flagging an update'
      USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_pending
  FROM public.pending_updates
  WHERE id = p_pending_update_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pending update % not found', p_pending_update_id
      USING ERRCODE = 'P0002';
  END IF;

  SELECT * INTO v_detected
  FROM public.detected_updates
  WHERE id = v_pending.detected_update_id
  FOR UPDATE;

  v_target_status := CASE
    WHEN p_needs_verification THEN 'needs_verification'::public.update_review_status
    ELSE 'rejected'::public.update_review_status
  END;

  UPDATE public.pending_updates
  SET
    status = v_target_status,
    reviewer_notes = trim(p_reviewer_notes),
    decision_by = v_actor_id,
    decided_at = now()
  WHERE id = v_pending.id;

  UPDATE public.detected_updates
  SET review_status = v_target_status
  WHERE id = v_detected.id;

  INSERT INTO public.update_logs (
    source_id,
    detected_update_id,
    action,
    outcome,
    details
  )
  VALUES (
    v_detected.source_id,
    v_detected.id,
    CASE WHEN p_needs_verification THEN 'flag_needs_verification' ELSE 'reject_pending_update' END,
    'succeeded',
    jsonb_build_object(
      'pending_update_id', v_pending.id,
      'status', v_target_status,
      'actor_user_id', v_actor_id
    )
  );

  PERFORM public.log_admin_action(
    CASE WHEN p_needs_verification THEN 'flag_pending_update' ELSE 'reject_pending_update' END,
    'pending_updates',
    v_pending.id::text,
    format('Marked pending update %s as %s', v_pending.id, v_target_status),
    jsonb_build_object(
      'detected_update_id', v_detected.id,
      'scheme_id', v_detected.scheme_id,
      'reviewer_notes', trim(p_reviewer_notes)
    )
  );

  RETURN jsonb_build_object(
    'pending_update_id', v_pending.id,
    'detected_update_id', v_detected.id,
    'status', v_target_status
  );
END;
$$;

-- ============================================================================
-- 5. publish_scheme_with_validation — Validate completeness, snapshot version & publish
-- ============================================================================
CREATE OR REPLACE FUNCTION public.publish_scheme_with_validation(
  p_scheme_id uuid,
  p_change_summary text DEFAULT 'Published after editorial verification'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id uuid := auth.uid();
  v_scheme public.schemes%ROWTYPE;
  v_has_reviewed_translation boolean;
  v_has_category boolean;
  v_has_evidence boolean;
  v_next_version integer;
  v_snapshot jsonb;
  v_evidence_id uuid;
BEGIN
  IF NOT public.is_scheme_editor_or_above() THEN
    RAISE EXCEPTION 'Forbidden: active scheme_editor or administrator role required'
      USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_scheme
  FROM public.schemes
  WHERE id = p_scheme_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Scheme % not found', p_scheme_id
      USING ERRCODE = 'P0002';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.scheme_translations
    WHERE scheme_id = p_scheme_id
      AND translation_status IN ('reviewed'::public.translation_status, 'verified'::public.translation_status)
  ) INTO v_has_reviewed_translation;

  IF NOT v_has_reviewed_translation THEN
    RAISE EXCEPTION 'Cannot publish scheme without at least one reviewed or verified translation'
      USING ERRCODE = '22023';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.scheme_category_links
    WHERE scheme_id = p_scheme_id
  ) INTO v_has_category;

  IF NOT v_has_category THEN
    RAISE EXCEPTION 'Cannot publish scheme without at least one assigned category'
      USING ERRCODE = '22023';
  END IF;

  SELECT id INTO v_evidence_id
  FROM public.scheme_source_evidence
  WHERE scheme_id = p_scheme_id
  ORDER BY verified_at DESC NULLS LAST, fetched_at DESC
  LIMIT 1;

  v_has_evidence := v_evidence_id IS NOT NULL;

  IF NOT v_scheme.is_demo_sample AND NOT v_has_evidence THEN
    RAISE EXCEPTION 'Cannot publish non-demo scheme without official primary source evidence'
      USING ERRCODE = '22023';
  END IF;

  SELECT COALESCE(max(version_number), 0) + 1
  INTO v_next_version
  FROM public.scheme_versions
  WHERE scheme_id = p_scheme_id;

  UPDATE public.schemes
  SET
    publication_status = 'published'::public.publication_status,
    verification_status = CASE
      WHEN v_scheme.is_demo_sample THEN v_scheme.verification_status
      ELSE 'verified'::public.verification_status
    END,
    current_version = v_next_version,
    last_verified_at = COALESCE(last_verified_at, now()),
    last_content_updated_at = now(),
    updated_by = v_actor_id
  WHERE id = p_scheme_id
  RETURNING * INTO v_scheme;

  v_snapshot := jsonb_build_object(
    'scheme', to_jsonb(v_scheme),
    'translations', COALESCE((SELECT jsonb_agg(t) FROM public.scheme_translations t WHERE t.scheme_id = p_scheme_id), '[]'::jsonb),
    'benefits', COALESCE((SELECT jsonb_agg(b ORDER BY b.sort_order) FROM public.scheme_benefits b WHERE b.scheme_id = p_scheme_id), '[]'::jsonb),
    'eligibility_rules', COALESCE((SELECT jsonb_agg(r ORDER BY r.sort_order) FROM public.scheme_eligibility_rules r WHERE r.scheme_id = p_scheme_id), '[]'::jsonb),
    'documents', COALESCE((SELECT jsonb_agg(d ORDER BY d.sort_order) FROM public.scheme_documents d WHERE d.scheme_id = p_scheme_id), '[]'::jsonb),
    'application_steps', COALESCE((SELECT jsonb_agg(st ORDER BY st.step_number) FROM public.scheme_application_steps st WHERE st.scheme_id = p_scheme_id), '[]'::jsonb)
  );

  INSERT INTO public.scheme_versions (
    scheme_id,
    version_number,
    snapshot,
    change_summary,
    changed_by,
    source_evidence_id
  )
  VALUES (
    p_scheme_id,
    v_next_version,
    v_snapshot,
    COALESCE(NULLIF(trim(p_change_summary), ''), 'Published after editorial verification'),
    v_actor_id,
    v_evidence_id
  );

  PERFORM public.log_admin_action(
    'publish_scheme',
    'schemes',
    p_scheme_id::text,
    format('Published scheme %s (version %s)', v_scheme.slug, v_next_version),
    jsonb_build_object(
      'version_number', v_next_version,
      'is_demo_sample', v_scheme.is_demo_sample,
      'evidence_id', v_evidence_id
    )
  );

  RETURN jsonb_build_object(
    'scheme_id', p_scheme_id,
    'slug', v_scheme.slug,
    'version_number', v_next_version,
    'publication_status', v_scheme.publication_status
  );
END;
$$;

-- ============================================================================
-- 6. assign_user_role — Audited role assignment with strict privilege hierarchy
-- ============================================================================
CREATE OR REPLACE FUNCTION public.assign_user_role(
  p_target_user_id uuid,
  p_new_role public.user_role,
  p_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id uuid := auth.uid();
  v_actor_role public.user_role;
  v_previous_role public.user_role;
  v_super_admin_count integer;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: active administrator role required'
      USING ERRCODE = '42501';
  END IF;

  IF p_target_user_id IS NULL THEN
    RAISE EXCEPTION 'target_user_id is required'
      USING ERRCODE = '22023';
  END IF;

  IF p_target_user_id = v_actor_id THEN
    RAISE EXCEPTION 'Self-modification of roles is prohibited'
      USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_target_user_id) THEN
    RAISE EXCEPTION 'Target user profile % not found', p_target_user_id
      USING ERRCODE = 'P0002';
  END IF;

  v_actor_role := public.get_my_role();

  SELECT role INTO v_previous_role
  FROM public.user_roles
  WHERE user_id = p_target_user_id
  FOR UPDATE;

  IF v_actor_role = 'admin'::public.user_role THEN
    IF v_previous_role IN ('admin'::public.user_role, 'super_admin'::public.user_role) THEN
      RAISE EXCEPTION 'Admins cannot modify existing admin or super_admin accounts'
        USING ERRCODE = '42501';
    END IF;
    IF p_new_role NOT IN ('farmer'::public.user_role, 'scheme_editor'::public.user_role) THEN
      RAISE EXCEPTION 'Admins can only assign farmer or scheme_editor roles'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  -- Prevent removing the last active super_admin
  IF v_previous_role = 'super_admin'::public.user_role AND p_new_role <> 'super_admin'::public.user_role THEN
    SELECT count(*) INTO v_super_admin_count
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.role = 'super_admin'::public.user_role
      AND p.account_status = 'active'::public.account_status;

    IF v_super_admin_count <= 1 THEN
      RAISE EXCEPTION 'Cannot demote the last active super_admin account'
        USING ERRCODE = '22023';
    END IF;
  END IF;

  PERFORM set_config('rythu.via_role_rpc', 'true', true);

  INSERT INTO public.user_roles (user_id, role, assigned_by, assigned_at)
  VALUES (p_target_user_id, p_new_role, v_actor_id, now())
  ON CONFLICT (user_id) DO UPDATE SET
    role = EXCLUDED.role,
    assigned_by = EXCLUDED.assigned_by,
    assigned_at = EXCLUDED.assigned_at;

  PERFORM public.log_admin_action(
    'assign_user_role',
    'user_roles',
    p_target_user_id::text,
    format('Changed role for %s from %s to %s', p_target_user_id, COALESCE(v_previous_role::text, 'none'), p_new_role::text),
    jsonb_build_object(
      'previous_role', v_previous_role,
      'new_role', p_new_role,
      'reason', p_reason
    )
  );

  RETURN jsonb_build_object(
    'target_user_id', p_target_user_id,
    'previous_role', v_previous_role,
    'new_role', p_new_role
  );
END;
$$;

-- ============================================================================
-- 7. set_user_account_status — Audited suspension / reactivation by admins
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_user_account_status(
  p_target_user_id uuid,
  p_new_status public.account_status,
  p_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id uuid := auth.uid();
  v_actor_role public.user_role;
  v_target_role public.user_role;
  v_previous_status public.account_status;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: active administrator role required'
      USING ERRCODE = '42501';
  END IF;

  IF p_target_user_id IS NULL OR p_target_user_id = v_actor_id THEN
    RAISE EXCEPTION 'Cannot change your own account status via this RPC'
      USING ERRCODE = '42501';
  END IF;

  SELECT account_status INTO v_previous_status
  FROM public.profiles
  WHERE id = p_target_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target user profile % not found', p_target_user_id
      USING ERRCODE = 'P0002';
  END IF;

  v_actor_role := public.get_my_role();
  SELECT role INTO v_target_role FROM public.user_roles WHERE user_id = p_target_user_id;

  IF v_actor_role = 'admin'::public.user_role
     AND v_target_role IN ('admin'::public.user_role, 'super_admin'::public.user_role) THEN
    RAISE EXCEPTION 'Admins cannot modify status of admin or super_admin accounts'
      USING ERRCODE = '42501';
  END IF;

  IF v_target_role = 'super_admin'::public.user_role AND p_new_status <> 'active'::public.account_status THEN
    IF (
      SELECT count(*)
      FROM public.user_roles ur
      JOIN public.profiles p ON p.id = ur.user_id
      WHERE ur.role = 'super_admin'::public.user_role
        AND p.account_status = 'active'::public.account_status
    ) <= 1 THEN
      RAISE EXCEPTION 'Cannot suspend or mark the last active super_admin for deletion'
        USING ERRCODE = '22023';
    END IF;
  END IF;

  PERFORM set_config('rythu.via_profile_admin_rpc', 'true', true);

  UPDATE public.profiles
  SET account_status = p_new_status
  WHERE id = p_target_user_id;

  PERFORM public.log_admin_action(
    'set_user_account_status',
    'profiles',
    p_target_user_id::text,
    format('Updated account_status for %s from %s to %s', p_target_user_id, v_previous_status, p_new_status),
    jsonb_build_object(
      'previous_status', v_previous_status,
      'new_status', p_new_status,
      'reason', p_reason
    )
  );

  RETURN jsonb_build_object(
    'target_user_id', p_target_user_id,
    'previous_status', v_previous_status,
    'new_status', p_new_status
  );
END;
$$;

-- ============================================================================
-- 8. get_public_health_summary — Non-sensitive operational summary for health endpoint
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_public_health_summary()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'status', 'healthy',
    'published_schemes_count', (SELECT count(*) FROM public.schemes WHERE publication_status = 'published'::public.publication_status),
    'verified_schemes_count', (SELECT count(*) FROM public.schemes WHERE publication_status = 'published'::public.publication_status AND verification_status = 'verified'::public.verification_status),
    'categories_count', (SELECT count(*) FROM public.scheme_categories),
    'active_states_count', (SELECT count(*) FROM public.scheme_states WHERE is_active = true),
    'active_districts_count', (SELECT count(*) FROM public.scheme_districts WHERE is_active = true),
    'enabled_sources_count', (SELECT count(*) FROM public.government_sources WHERE is_enabled = true),
    'last_successful_sync_at', (SELECT max(finished_at) FROM public.system_job_logs WHERE status IN ('succeeded'::public.job_status, 'partial'::public.job_status)),
    'checked_at', now()
  );
$$;

-- ============================================================================
-- Strict EXECUTE grants
-- ============================================================================
REVOKE ALL ON FUNCTION public.log_admin_action(text, text, text, text, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_dashboard_stats() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.approve_pending_update(uuid, text, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reject_pending_update(uuid, text, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.publish_scheme_with_validation(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.assign_user_role(uuid, public.user_role, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.set_user_account_status(uuid, public.account_status, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_public_health_summary() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.log_admin_action(text, text, text, text, jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_dashboard_stats() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.approve_pending_update(uuid, text, boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reject_pending_update(uuid, text, boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.publish_scheme_with_validation(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.assign_user_role(uuid, public.user_role, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.set_user_account_status(uuid, public.account_status, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_public_health_summary() TO anon, authenticated, service_role;
