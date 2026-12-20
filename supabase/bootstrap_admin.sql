-- bootstrap_admin.sql
-- Rythu Sahayam (రైతు సహాయం) — Safe First Super Administrator Promotion Template
--
-- USAGE INSTRUCTIONS (Supabase Dashboard -> SQL Editor):
--   1. Create the administrator user first via Supabase Authentication (Sign Up or Invite User).
--   2. Replace ONLY ONE of the two placeholders below (`v_target_email` OR `v_target_user_id`)
--      with the verified account's email or Auth UUID.
--   3. Execute this script once in the SQL Editor.
--   4. NEVER commit real credentials, passwords, or production admin emails into source control.

DO $$
DECLARE
  -- Set EITHER v_target_email OR v_target_user_id before running:
  v_target_email   text := 'REPLACE_WITH_FIRST_ADMIN_EMAIL@example.com';
  v_target_user_id uuid := NULL;

  v_resolved_id    uuid;
  v_resolved_email text;
  v_previous_role  public.user_role;
BEGIN
  IF v_target_user_id IS NULL
     AND (v_target_email IS NULL OR v_target_email = 'REPLACE_WITH_FIRST_ADMIN_EMAIL@example.com' OR trim(v_target_email) = '') THEN
    RAISE EXCEPTION 'Replace v_target_email or v_target_user_id with an existing auth.users identity before running bootstrap_admin.sql';
  END IF;

  SELECT u.id, u.email
  INTO v_resolved_id, v_resolved_email
  FROM auth.users u
  WHERE (v_target_user_id IS NOT NULL AND u.id = v_target_user_id)
     OR (v_target_user_id IS NULL AND lower(u.email) = lower(trim(v_target_email)))
  LIMIT 1;

  IF v_resolved_id IS NULL THEN
    RAISE EXCEPTION 'No auth.users record found for the specified email/UUID. Create the user via Supabase Auth first.';
  END IF;

  -- Ensure baseline profile exists and is active.
  INSERT INTO public.profiles (id, email, display_name, account_status)
  VALUES (
    v_resolved_id,
    v_resolved_email,
    COALESCE(NULLIF(split_part(COALESCE(v_resolved_email, ''), '@', 1), ''), 'Super Admin'),
    'active'::public.account_status
  )
  ON CONFLICT (id) DO UPDATE SET
    account_status = 'active'::public.account_status;

  SELECT role INTO v_previous_role
  FROM public.user_roles
  WHERE user_id = v_resolved_id;

  -- auth.uid() is NULL in SQL Editor, so trg_guard_user_roles_mutation permits initial bootstrap.
  INSERT INTO public.user_roles (user_id, role, assigned_by, assigned_at)
  VALUES (v_resolved_id, 'super_admin'::public.user_role, v_resolved_id, now())
  ON CONFLICT (user_id) DO UPDATE SET
    role = 'super_admin'::public.user_role,
    assigned_by = v_resolved_id,
    assigned_at = now();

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
    v_resolved_id,
    'super_admin'::public.user_role,
    'bootstrap_super_admin',
    'user_roles',
    v_resolved_id::text,
    format('Bootstrapped initial super_admin role for %s via SQL Editor', COALESCE(v_resolved_email, v_resolved_id::text)),
    jsonb_build_object(
      'previous_role', v_previous_role,
      'new_role', 'super_admin',
      'method', 'sql_editor_bootstrap'
    )
  );

  RAISE NOTICE 'Successfully promoted user % (%) to super_admin.', v_resolved_id, COALESCE(v_resolved_email, 'no-email');
END $$;
