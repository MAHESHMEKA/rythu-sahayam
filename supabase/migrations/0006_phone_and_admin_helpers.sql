-- 0006_phone_and_admin_helpers.sql
-- Rythu Sahayam (రైతు సహాయం) — Phone-Only Auth Support, Profile Landholding Category & Admin RPC Helpers

-- ============================================================================
-- 1. Add landholding_category to public.profiles (aligned with farmer_category)
-- ============================================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS landholding_category text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_profiles_landholding_category'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT chk_profiles_landholding_category CHECK (
        landholding_category IS NULL
        OR landholding_category IN (
          'marginal',
          'small',
          'medium',
          'large',
          'tenant',
          'sharecropper',
          'landless_agri_worker',
          'landless_laborer',
          'fpo_member'
        )
      );
  END IF;
END $$;

-- ============================================================================
-- 2. Add direct FK from user_roles(user_id) -> profiles(id) so PostgREST
--    embedded joins (profiles -> user_roles, user_roles -> profiles) resolve cleanly.
-- ============================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'fk_user_roles_profile'
      AND conrelid = 'public.user_roles'::regclass
  ) THEN
    ALTER TABLE public.user_roles
      ADD CONSTRAINT fk_user_roles_profile
      FOREIGN KEY (user_id)
      REFERENCES public.profiles(id)
      ON DELETE CASCADE;
  END IF;
END $$;

-- ============================================================================
-- 3. Update handle_new_auth_user() for clean phone-only & email registrations
--    SECURITY: Role is ALWAYS hardcoded to 'farmer'; account_status ALWAYS 'active'.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lang_raw text;
  v_lang public.language_code := 'te'::public.language_code;
  v_display_name text;
  v_state_code text;
  v_district_code text;
  v_landholding_raw text;
  v_landholding text := NULL;
BEGIN
  v_lang_raw := NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'preferred_language', '')), '');
  IF v_lang_raw IN ('en', 'te', 'hi') THEN
    v_lang := v_lang_raw::public.language_code;
  END IF;

  v_landholding_raw := NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'landholding_category', '')), '');
  IF v_landholding_raw IN (
    'marginal',
    'small',
    'medium',
    'large',
    'tenant',
    'sharecropper',
    'landless_agri_worker',
    'landless_laborer',
    'fpo_member'
  ) THEN
    v_landholding := v_landholding_raw;
  END IF;

  v_display_name := COALESCE(
    NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'display_name', '')), ''),
    NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
    CASE
      WHEN NULLIF(trim(COALESCE(NEW.phone, '')), '') IS NOT NULL
      THEN 'Farmer (' || right(trim(NEW.phone), 4) || ')'
      ELSE NULL
    END,
    'Farmer'
  );

  v_state_code := COALESCE(
    NULLIF(upper(trim(COALESCE(NEW.raw_user_meta_data ->> 'state_code', ''))), ''),
    'AP'
  );
  v_district_code := NULLIF(upper(trim(COALESCE(NEW.raw_user_meta_data ->> 'district_code', ''))), '');

  INSERT INTO public.profiles (
    id,
    display_name,
    phone,
    email,
    account_status,
    state_code,
    district_code,
    preferred_language,
    landholding_category
  )
  VALUES (
    NEW.id,
    v_display_name,
    NULLIF(trim(COALESCE(NEW.phone, '')), ''),
    NULLIF(trim(COALESCE(NEW.email, '')), ''),
    'active'::public.account_status,
    v_state_code,
    v_district_code,
    v_lang,
    v_landholding
  )
  ON CONFLICT (id) DO NOTHING;

  -- Every newly registered account (email or phone) always starts strictly as 'farmer'.
  INSERT INTO public.user_roles (user_id, role, assigned_by)
  VALUES (NEW.id, 'farmer'::public.user_role, NULL)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_preferences (
    user_id,
    preferred_language,
    default_state_code,
    default_district_code,
    farmer_category
  )
  VALUES (
    NEW.id,
    v_lang,
    v_state_code,
    v_district_code,
    v_landholding
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- ============================================================================
-- 4. Tighten set_user_account_status() so ONLY super_admin can set pending_deletion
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

  IF p_new_status = 'pending_deletion'::public.account_status
     AND v_actor_role <> 'super_admin'::public.user_role THEN
    RAISE EXCEPTION 'Only super_admin may initiate account deletion'
      USING ERRCODE = '42501';
  END IF;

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
    CASE
      WHEN p_new_status = 'pending_deletion'::public.account_status THEN 'initiate_user_deletion'
      ELSE 'set_user_account_status'
    END,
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
-- 5. admin_upsert_government_source — Audited RPC for managing official sources
-- ============================================================================
CREATE OR REPLACE FUNCTION public.admin_upsert_government_source(
  p_id uuid DEFAULT NULL,
  p_name text DEFAULT NULL,
  p_domain text DEFAULT NULL,
  p_base_url text DEFAULT NULL,
  p_source_type text DEFAULT 'portal',
  p_categories text[] DEFAULT '{}'::text[],
  p_connector_key text DEFAULT NULL,
  p_reliability_tier text DEFAULT 'tier_1_official',
  p_fetch_frequency_hours integer DEFAULT 24,
  p_api_config_ref text DEFAULT NULL,
  p_is_enabled boolean DEFAULT true
)
RETURNS public.government_sources
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result public.government_sources%ROWTYPE;
  v_is_insert boolean := (p_id IS NULL);
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: active administrator role required'
      USING ERRCODE = '42501';
  END IF;

  IF NULLIF(trim(COALESCE(p_name, '')), '') IS NULL
     OR NULLIF(trim(COALESCE(p_domain, '')), '') IS NULL
     OR NULLIF(trim(COALESCE(p_base_url, '')), '') IS NULL
     OR NULLIF(trim(COALESCE(p_connector_key, '')), '') IS NULL THEN
    RAISE EXCEPTION 'name, domain, base_url, and connector_key are required'
      USING ERRCODE = '22023';
  END IF;

  IF p_id IS NOT NULL THEN
    UPDATE public.government_sources
    SET
      name = trim(p_name),
      domain = trim(p_domain),
      base_url = trim(p_base_url),
      source_type = p_source_type,
      categories = COALESCE(p_categories, '{}'::text[]),
      connector_key = trim(p_connector_key),
      reliability_tier = p_reliability_tier,
      fetch_frequency_hours = GREATEST(COALESCE(p_fetch_frequency_hours, 24), 1),
      api_config_ref = NULLIF(trim(COALESCE(p_api_config_ref, '')), ''),
      is_enabled = COALESCE(p_is_enabled, true)
    WHERE id = p_id
    RETURNING * INTO v_result;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Government source % not found', p_id
        USING ERRCODE = 'P0002';
    END IF;
  ELSE
    INSERT INTO public.government_sources (
      name,
      domain,
      base_url,
      source_type,
      categories,
      connector_key,
      reliability_tier,
      fetch_frequency_hours,
      api_config_ref,
      is_enabled
    )
    VALUES (
      trim(p_name),
      trim(p_domain),
      trim(p_base_url),
      p_source_type,
      COALESCE(p_categories, '{}'::text[]),
      trim(p_connector_key),
      p_reliability_tier,
      GREATEST(COALESCE(p_fetch_frequency_hours, 24), 1),
      NULLIF(trim(COALESCE(p_api_config_ref, '')), ''),
      COALESCE(p_is_enabled, true)
    )
    ON CONFLICT (connector_key) DO UPDATE SET
      name = EXCLUDED.name,
      domain = EXCLUDED.domain,
      base_url = EXCLUDED.base_url,
      source_type = EXCLUDED.source_type,
      categories = EXCLUDED.categories,
      reliability_tier = EXCLUDED.reliability_tier,
      fetch_frequency_hours = EXCLUDED.fetch_frequency_hours,
      api_config_ref = EXCLUDED.api_config_ref,
      is_enabled = EXCLUDED.is_enabled
    RETURNING * INTO v_result;
  END IF;

  PERFORM public.log_admin_action(
    CASE WHEN v_is_insert THEN 'upsert_government_source' ELSE 'update_government_source' END,
    'government_sources',
    v_result.id::text,
    format('Upserted government source %s (%s)', v_result.name, v_result.connector_key),
    jsonb_build_object(
      'connector_key', v_result.connector_key,
      'domain', v_result.domain,
      'is_enabled', v_result.is_enabled
    )
  );

  RETURN v_result;
END;
$$;

-- ============================================================================
-- 6. list_scheme_versions — Audited/guarded version history query for editors+
-- ============================================================================
CREATE OR REPLACE FUNCTION public.list_scheme_versions(
  p_scheme_id uuid DEFAULT NULL
)
RETURNS SETOF public.scheme_versions
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_scheme_editor_or_above() THEN
    RAISE EXCEPTION 'Forbidden: active scheme_editor or administrator role required'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT sv.*
  FROM public.scheme_versions sv
  WHERE p_scheme_id IS NULL OR sv.scheme_id = p_scheme_id
  ORDER BY sv.created_at DESC, sv.version_number DESC
  LIMIT 100;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_upsert_government_source(uuid, text, text, text, text, text[], text, text, integer, text, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_scheme_versions(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.admin_upsert_government_source(uuid, text, text, text, text, text[], text, text, integer, text, boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.list_scheme_versions(uuid) TO authenticated, service_role;
