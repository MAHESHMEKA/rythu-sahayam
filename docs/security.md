# Rythu Sahayam (రైతు సహాయం) — Security Architecture & Governance

Rythu Sahayam implements defense-in-depth security across the browser layer, Edge Functions, PostgreSQL Row-Level Security (RLS), and backend synchronization tooling.

---

## Defense-in-Depth Layers

1. **Browser & CDN Edge (`public/_headers`)**:
   - Strict `Content-Security-Policy` blocking inline scripts (`script-src 'self'`), disallowing plugins (`object-src 'none'`), locking framing (`frame-ancestors 'none'`), and restricting `connect-src` to `'self'` and `https://*.supabase.co` / `wss://*.supabase.co`.
   - Enforces `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Strict-Transport-Security`.
2. **Client Transport & Key Isolation**:
   - Browser bundles include **only** `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
   - All `AuthContext` sessions use Supabase JWTs stored securely by `@supabase/supabase-js` with automatic token refresh.
3. **Edge Function Gateway (`supabase/functions/_shared/security.ts`)**:
   - Privileged endpoints (`delete-account`, `admin-user-action`, `trigger-sync`) enforce `verify_jwt = true`, validate callers via `anonClient.auth.getUser(token)`, verify `profiles.account_status = 'active'` and `user_roles.role` from PostgreSQL (never trusting JWT metadata), and verify role hierarchy before touching service-role operations.
4. **PostgreSQL Row-Level Security & Trigger Guards (`0003`, `0004`, `0005`, `0006`)**:
   - Every `SECURITY DEFINER` function locks `SET search_path = public` and revokes default `PUBLIC` execute grants.
   - `handle_new_auth_user()` hardcodes every new user's role to `'farmer'` regardless of client-supplied `raw_user_meta_data`.
   - `guard_user_roles_mutation()` blocks all direct `INSERT`/`UPDATE`/`DELETE` on `user_roles` unless executed inside the audited `assign_user_role()` RPC (verified via transaction-local `rythu.via_role_rpc` setting).
   - `guard_profiles_sensitive_fields()` prevents users from modifying their own `account_status`.
   - `is_active_account()` is checked inside `has_min_role()`, immediately revoking elevated capabilities if an editor/admin account is suspended.

---

## Five-Role Permission Matrix

| Resource / Action | `guest` (`anon`) | `farmer` | `scheme_editor` | `admin` | `super_admin` |
|---|---|---|---|---|---|
| Read published schemes, benefits, rules, docs, steps, FAQs | Yes | Yes | Yes | Yes | Yes |
| Read draft or archived schemes | **No** | **No** | Yes | Yes | Yes |
| Read `reviewed` / `verified` scheme translations | Yes | Yes | Yes | Yes | Yes |
| Read `draft` / `awaiting_review` translations | **No** | **No** | Yes | Yes | Yes |
| Read `public_government_sources` / enabled sources | Yes | Yes | Yes | Yes | Yes |
| Read published files in `scheme-evidence` bucket | Yes | Yes | Yes | Yes | Yes |
| Manage own `saved_schemes` & `user_preferences` | **No** | Yes (`auth.uid()`) | Yes (`auth.uid()`) | Yes (`auth.uid()`) | Yes (`auth.uid()`) |
| Read/update limited own active `profiles` fields | **No** | Yes (`auth.uid()`) | Yes (`auth.uid()`) | Yes (`auth.uid()`) | Yes (`auth.uid()`) |
| Read own `user_roles` row | **No** | Yes (read-only) | Yes (read-only) | Yes (read-only) | Yes (read-only) |
| Self-service permanent deletion (`delete-account` Edge Fn) | **No** | Yes | Yes | Yes | Yes (unless last active `super_admin`) |
| Create/edit schemes, translations, rules, docs, evidence, glossary | **No** | **No** | Yes | Yes | Yes |
| Publish schemes (`publish_scheme_with_validation`), review `pending_updates` | **No** | **No** | Yes | Yes | Yes |
| View `scheme_versions`, `source_snapshots`, `detected_updates`, `update_logs` | **No** | **No** | Yes | Yes | Yes |
| Delete schemes, evidence, categories, states, districts, glossary terms | **No** | **No** | **No** | Yes | Yes |
| View `system_job_logs`, trigger sync (`trigger-sync`), manage `government_sources` | **No** | **No** | **No** | Yes | Yes |
| View all user profiles & assign `farmer` / `scheme_editor` roles; suspend farmers/editors | **No** | **No** | **No** | Yes (audited RPC) | Yes (audited RPC) |
| Assign/revoke `admin` or `super_admin` roles; suspend admins; initiate/delete accounts | **No** | **No** | **No** | **No** | Yes (audited RPC / Edge Fn) |
| Modify or delete `admin_activity_logs` | **NEVER** | **NEVER** | **NEVER** | **NEVER** | **NEVER (Immutable)** |

---

## Secret Hygiene Rules

- **NEVER** commit `.env`, `.env.local`, service-role keys (`sb_secret_*`), Cloudflare API tokens, or personal admin emails/passwords to Git.
- **NEVER** reference `SUPABASE_SECRET_KEY`, `API_SETU_API_KEY`, `AI_API_KEY`, or `CLOUDFLARE_API_TOKEN` in `src/` or any `VITE_*` variable.
- GitHub Actions workflows never echo secrets, never dump `env`, and check secret presence via boolean expressions (`${{ secrets.FOO != '' }}`).
- Static verification (`tests/security/rls_authorization.test.ts` and `tests/unit/devopsConfig.test.ts`) automatically scans `supabase/`, workflows, and documentation for accidental key/token leaks.

---

## First Super Admin Bootstrap Procedure

Client registration endpoints always create `'farmer'` accounts. To provision the first `super_admin` safely:

1. Ensure migrations `0001` through `0006` have been applied to your Supabase database.
2. Create the administrator account via **Supabase Dashboard -> Authentication -> Users -> Add User** (or normal sign-up in the app).
3. Open **Supabase Dashboard -> SQL Editor**, copy `supabase/bootstrap_admin.sql`, and edit **only** the local SQL Editor copy:
   - Replace `'REPLACE_WITH_FIRST_ADMIN_EMAIL@example.com'` with the administrator's email (or set `v_target_user_id` to their Auth UUID).
4. Execute the script once. It promotes the user in `public.user_roles` to `super_admin` and writes a `bootstrap_super_admin` record to `public.admin_activity_logs`.
5. **Do not** save or commit the edited `bootstrap_admin.sql` with the real email back into Git.
6. Subsequent `scheme_editor` and `admin` staff can then be promoted directly inside the Rythu Sahayam Admin Portal (`/admin/users`) via audited `assign_user_role` / `admin-user-action`.

---

## Privacy Minimization Policy

Rythu Sahayam is built on strict data minimization for rural farmers:
- **Never Collected or Stored**: Aadhaar / UIDAI numbers, bank account numbers, IFSC codes, PAN numbers, ration card copies, or biometric data.
- **Minimal Profile Fields**: Only optional `display_name`, `phone` or `email`, `state_code`, `district_code`, `preferred_language`, `primary_crops`, and broad `landholding_category` (e.g., `small`, `marginal`, `tenant`).
- **Right to Erasure**: Authenticated users can permanently delete their account and personal records (`profiles`, `user_roles`, `saved_schemes`, `user_preferences`, and `auth.users`) directly from `/profile` via the `delete-account` Edge Function.

---

## Multi-Factor Authentication (MFA) Recommendations

- **Required Policy Recommendation for Staff**: All `scheme_editor`, `admin`, and `super_admin` accounts in production should enroll in **Time-based One-Time Password (TOTP) MFA** in Supabase Auth (`Authentication -> MFA`).
- **Password Policy**: Enforce minimum 8+ characters with mixed lowercase, uppercase, and digits (configured in `supabase/config.toml` under `[auth]`: `minimum_password_length = 8`, `password_requirements = "lower_upper_letters_digits"`).
- **Quorum Protection**: Keep at least two active `super_admin` accounts across separate trusted operators so recovery is possible without compromising the `last_super_admin` safeguard.
