-- 0003_auth_role_helpers_and_triggers.sql
-- Rythu Sahayam (రైతు సహాయం) — SECURITY DEFINER Role Helpers, Signup Triggers & Security Guards

-- ============================================================================
-- 1. Role hierarchy & active-account helpers (SECURITY DEFINER, locked search_path)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.role_rank(target_role public.user_role)
RETURNS integer
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE target_role
    WHEN 'farmer'::public.user_role THEN 1
    WHEN 'scheme_editor'::public.user_role THEN 2
    WHEN 'admin'::public.user_role THEN 3
    WHEN 'super_admin'::public.user_role THEN 4
    ELSE 0
  END;
$$;

CREATE OR REPLACE FUNCTION public.is_active_account()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.account_status = 'active'::public.account_status
    );
$$;

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT ur.role
  FROM public.user_roles ur
  WHERE ur.user_id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.has_min_role(required_role public.user_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_active_account()
    AND public.role_rank(public.get_my_role()) >= public.role_rank(required_role);
$$;

CREATE OR REPLACE FUNCTION public.is_scheme_editor_or_above()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_min_role('scheme_editor'::public.user_role);
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_min_role('admin'::public.user_role);
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_min_role('super_admin'::public.user_role);
$$;

-- Helper used by storage.objects SELECT policy to verify whether an object path
-- belongs to a published scheme's official evidence without exposing draft evidence.
CREATE OR REPLACE FUNCTION public.is_published_evidence_path(object_path text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.scheme_source_evidence sse
    JOIN public.schemes s ON s.id = sse.scheme_id
    WHERE sse.storage_path = object_path
      AND s.publication_status = 'published'::public.publication_status
  );
$$;

REVOKE ALL ON FUNCTION public.role_rank(public.user_role) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_active_account() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_my_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_min_role(public.user_role) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_scheme_editor_or_above() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_published_evidence_path(text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.role_rank(public.user_role) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_active_account() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_my_role() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_min_role(public.user_role) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_scheme_editor_or_above() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_published_evidence_path(text) TO anon, authenticated, service_role;

-- ============================================================================
-- 2. Auth signup trigger: provision profiles + user_roles('farmer') + user_preferences
--    SECURITY: Never trusts raw_user_meta_data for role or account_status.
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
BEGIN
  v_lang_raw := NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'preferred_language', '')), '');
  IF v_lang_raw IN ('en', 'te', 'hi') THEN
    v_lang := v_lang_raw::public.language_code;
  END IF;

  v_display_name := COALESCE(
    NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'display_name', '')), ''),
    NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
    NULLIF(trim(COALESCE(NEW.phone, '')), ''),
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
    preferred_language
  )
  VALUES (
    NEW.id,
    v_display_name,
    NEW.phone,
    NEW.email,
    'active'::public.account_status,
    v_state_code,
    v_district_code,
    v_lang
  )
  ON CONFLICT (id) DO NOTHING;

  -- Every newly registered account always starts strictly as 'farmer'.
  INSERT INTO public.user_roles (user_id, role, assigned_by)
  VALUES (NEW.id, 'farmer'::public.user_role, NULL)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_preferences (
    user_id,
    preferred_language,
    default_state_code,
    default_district_code
  )
  VALUES (
    NEW.id,
    v_lang,
    v_state_code,
    v_district_code
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- ============================================================================
-- 3. Immutable audit trail guard on admin_activity_logs
-- ============================================================================
CREATE OR REPLACE FUNCTION public.prevent_admin_activity_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  RAISE EXCEPTION 'admin_activity_logs is an append-only immutable audit trail; UPDATE, DELETE, and TRUNCATE are forbidden'
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS trg_admin_activity_logs_immutable_row ON public.admin_activity_logs;
CREATE TRIGGER trg_admin_activity_logs_immutable_row
  BEFORE UPDATE OR DELETE ON public.admin_activity_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_admin_activity_log_mutation();

DROP TRIGGER IF EXISTS trg_admin_activity_logs_immutable_truncate ON public.admin_activity_logs;
CREATE TRIGGER trg_admin_activity_logs_immutable_truncate
  BEFORE TRUNCATE ON public.admin_activity_logs
  FOR EACH STATEMENT EXECUTE FUNCTION public.prevent_admin_activity_log_mutation();

-- ============================================================================
-- 4. Guard preventing users from self-escalating user_roles
-- ============================================================================
CREATE OR REPLACE FUNCTION public.guard_user_roles_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id uuid := auth.uid();
  v_actor_role public.user_role;
  v_target_user_id uuid;
  v_existing_role public.user_role;
  v_via_rpc text := current_setting('rythu.via_role_rpc', true);
BEGIN
  -- Allow server/bootstrap operations where no authenticated JWT user is active
  -- (e.g. handle_new_auth_user trigger, bootstrap_admin.sql, or Edge service_role).
  IF v_actor_id IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  -- Any authenticated user mutation MUST flow through assign_user_role() RPC.
  IF v_via_rpc IS DISTINCT FROM 'true' THEN
    RAISE EXCEPTION 'Direct modification of user_roles is forbidden; use audited assign_user_role() RPC'
      USING ERRCODE = '42501';
  END IF;

  v_target_user_id := COALESCE(NEW.user_id, OLD.user_id);

  -- Users can never modify or escalate their own role.
  IF v_target_user_id = v_actor_id THEN
    RAISE EXCEPTION 'Users cannot modify their own user_roles assignment'
      USING ERRCODE = '42501';
  END IF;

  IF NOT public.is_active_account() THEN
    RAISE EXCEPTION 'Suspended or inactive accounts cannot modify user_roles'
      USING ERRCODE = '42501';
  END IF;

  v_actor_role := public.get_my_role();

  IF v_actor_role = 'super_admin'::public.user_role THEN
    RETURN COALESCE(NEW, OLD);
  ELSIF v_actor_role = 'admin'::public.user_role THEN
    IF TG_OP = 'DELETE' THEN
      RAISE EXCEPTION 'Only super_admin may delete user_roles records'
        USING ERRCODE = '42501';
    END IF;
    SELECT role INTO v_existing_role FROM public.user_roles WHERE user_id = v_target_user_id;
    IF v_existing_role IN ('admin'::public.user_role, 'super_admin'::public.user_role) THEN
      RAISE EXCEPTION 'Admins cannot modify existing admin or super_admin roles'
        USING ERRCODE = '42501';
    END IF;
    IF NEW.role NOT IN ('farmer'::public.user_role, 'scheme_editor'::public.user_role) THEN
      RAISE EXCEPTION 'Admins can only assign farmer or scheme_editor roles'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  ELSE
    RAISE EXCEPTION 'Insufficient privileges to modify user_roles'
      USING ERRCODE = '42501';
  END IF;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_user_roles_mutation ON public.user_roles;
CREATE TRIGGER trg_guard_user_roles_mutation
  BEFORE INSERT OR UPDATE OR DELETE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.guard_user_roles_mutation();

-- ============================================================================
-- 5. Guard preventing users from changing their own account_status on profiles
-- ============================================================================
CREATE OR REPLACE FUNCTION public.guard_profiles_sensitive_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id uuid := auth.uid();
  v_actor_role public.user_role;
  v_target_role public.user_role;
  v_via_admin_rpc text := current_setting('rythu.via_profile_admin_rpc', true);
BEGIN
  -- Server/service_role operations without an interactive user JWT are permitted.
  IF v_actor_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'Profile primary key cannot be modified'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.account_status IS DISTINCT FROM OLD.account_status THEN
    -- Self-modification of account_status is forbidden (account deletion uses Edge Function).
    IF NEW.id = v_actor_id AND v_via_admin_rpc IS DISTINCT FROM 'true' THEN
      RAISE EXCEPTION 'Users cannot change their own account_status directly'
        USING ERRCODE = '42501';
    END IF;

    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'Only administrators may alter account_status'
        USING ERRCODE = '42501';
    END IF;

    v_actor_role := public.get_my_role();
    SELECT role INTO v_target_role FROM public.user_roles WHERE user_id = NEW.id;

    IF v_actor_role = 'admin'::public.user_role
       AND v_target_role IN ('admin'::public.user_role, 'super_admin'::public.user_role) THEN
      RAISE EXCEPTION 'Admins cannot alter account_status of admin or super_admin accounts'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profiles_sensitive_fields ON public.profiles;
CREATE TRIGGER trg_guard_profiles_sensitive_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profiles_sensitive_fields();
