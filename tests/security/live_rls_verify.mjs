/**
 * Live Supabase RLS & Authorization Verification Runner
 *
 * Exercises live Supabase PostgREST + Auth + RPC + Edge Functions when
 * SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, and SUPABASE_SECRET_KEY are provided.
 * Exits cleanly with a clear skip notice when no local/staging Supabase server is configured.
 *
 * Usage:
 *   SUPABASE_URL=http://127.0.0.1:54321 \
 *   SUPABASE_PUBLISHABLE_KEY=... \
 *   SUPABASE_SECRET_KEY=... \
 *   node tests/security/live_rls_verify.mjs
 */

import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const anonKey =
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const serviceKey =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !anonKey || !serviceKey) {
  console.log(
    '[live_rls_verify] Skipping live RLS integration run: set SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, and SUPABASE_SECRET_KEY to execute against a live Supabase stack.',
  );
  process.exit(0);
}

const anonClient = createClient(url, anonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const adminClient = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const createdUserIds = [];

async function createTestUser(label, targetRole = 'farmer') {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `rls-${label}-${suffix}@example.invalid`;
  const password = `Rythu!Test#${suffix}9A`;

  const { data, error } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: `Test ${label}`, role: 'super_admin' }, // intentionally hostile metadata
  });
  assert.ifError(error);
  const userId = data.user.id;
  createdUserIds.push(userId);

  // Confirm signup trigger ignored hostile metadata role='super_admin' and defaulted to 'farmer'.
  const { data: initialRole } = await adminClient
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)
    .single();
  assert.equal(initialRole.role, 'farmer', 'Signup trigger must ignore hostile client metadata role');

  if (targetRole !== 'farmer') {
    const { error: promoteErr } = await adminClient
      .from('user_roles')
      .update({ role: targetRole })
      .eq('user_id', userId);
    assert.ifError(promoteErr);
  }

  const client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: signInErr } = await client.auth.signInWithPassword({ email, password });
  assert.ifError(signInErr);

  return { userId, email, client };
}

try {
  // 1. Guest (anon) read-only verification
  const { data: pubSchemes, error: pubErr } = await anonClient
    .from('schemes')
    .select('id, publication_status');
  assert.ifError(pubErr);
  assert(
    (pubSchemes ?? []).every((s) => s.publication_status === 'published'),
    'Anon must only see published schemes',
  );

  for (const restrictedTable of ['profiles', 'user_roles', 'admin_activity_logs', 'pending_updates', 'system_job_logs']) {
    const { data, error } = await anonClient.from(restrictedTable).select('*');
    assert(
      error || (Array.isArray(data) && data.length === 0),
      `Anon must not retrieve rows from ${restrictedTable}`,
    );
  }

  // 2. Farmer isolation & anti-escalation verification
  const farmerA = await createTestUser('farmer-a', 'farmer');
  const farmerB = await createTestUser('farmer-b', 'farmer');

  const { error: selfEscalateErr } = await farmerA.client
    .from('user_roles')
    .update({ role: 'super_admin' })
    .eq('user_id', farmerA.userId);
  assert(selfEscalateErr, 'Farmer must not update own user_roles');

  const { error: rpcEscalateErr } = await farmerA.client.rpc('assign_user_role', {
    p_target_user_id: farmerB.userId,
    p_new_role: 'admin',
    p_reason: 'unauthorized test',
  });
  assert(rpcEscalateErr, 'Farmer must not call assign_user_role');

  const { error: statusSelfErr } = await farmerA.client
    .from('profiles')
    .update({ account_status: 'suspended' })
    .eq('id', farmerA.userId);
  assert(statusSelfErr, 'User must not alter own account_status');

  // Cross-user profile isolation
  const { data: bProfiles } = await farmerA.client
    .from('profiles')
    .select('id')
    .eq('id', farmerB.userId);
  assert.equal((bProfiles ?? []).length, 0, 'Farmer A must not view Farmer B profile');

  // 3. Scheme editor boundaries
  const editor = await createTestUser('editor', 'scheme_editor');
  const { error: editorRoleErr } = await editor.client.rpc('assign_user_role', {
    p_target_user_id: farmerA.userId,
    p_new_role: 'scheme_editor',
  });
  assert(editorRoleErr, 'scheme_editor must not assign roles');

  // 4. Admin vs Super Admin boundaries & immutable audit log
  const admin = await createTestUser('admin', 'admin');
  const superAdmin = await createTestUser('superadmin', 'super_admin');

  const { error: adminPromoteSuperErr } = await admin.client.rpc('assign_user_role', {
    p_target_user_id: farmerA.userId,
    p_new_role: 'admin',
  });
  assert(adminPromoteSuperErr, 'admin must not promote a user to admin or super_admin');

  const { error: adminPromoteEditorErr } = await admin.client.rpc('assign_user_role', {
    p_target_user_id: farmerA.userId,
    p_new_role: 'scheme_editor',
    p_reason: 'Authorized promotion by admin',
  });
  assert.ifError(adminPromoteEditorErr);

  const { error: superPromoteAdminErr } = await superAdmin.client.rpc('assign_user_role', {
    p_target_user_id: farmerB.userId,
    p_new_role: 'admin',
    p_reason: 'Authorized promotion by super_admin',
  });
  assert.ifError(superPromoteAdminErr);

  // 4.5. Phone-only user registration & super_admin-only pending_deletion check
  const phoneSuffix = String(Math.floor(100000 + Math.random() * 899999));
  const phoneNumber = `+919999${phoneSuffix}`;
  const { data: phoneUserRes, error: phoneUserErr } = await adminClient.auth.admin.createUser({
    phone: phoneNumber,
    phone_confirm: true,
    user_metadata: { display_name: 'Phone Only Farmer', landholding_category: 'small' },
  });
  assert.ifError(phoneUserErr);
  createdUserIds.push(phoneUserRes.user.id);

  const { data: phoneProfile, error: phoneProfErr } = await adminClient
    .from('profiles')
    .select('id, phone, email, landholding_category')
    .eq('id', phoneUserRes.user.id)
    .single();
  assert.ifError(phoneProfErr);
  assert.equal(phoneProfile.phone, phoneNumber);
  assert.equal(phoneProfile.email, null);
  assert.equal(phoneProfile.landholding_category, 'small');

  // Admin must NOT be able to mark user as pending_deletion
  const { error: adminDeleteInitErr } = await admin.client.rpc('set_user_account_status', {
    p_target_user_id: phoneUserRes.user.id,
    p_new_status: 'pending_deletion',
  });
  assert(adminDeleteInitErr, 'Only super_admin may initiate pending_deletion');

  // Super admin CAN initiate pending_deletion
  const { error: superDeleteInitErr } = await superAdmin.client.rpc('set_user_account_status', {
    p_target_user_id: phoneUserRes.user.id,
    p_new_status: 'pending_deletion',
    p_reason: 'Verified super_admin deletion initiation test',
  });
  assert.ifError(superDeleteInitErr);

  // 5. Immutable admin_activity_logs check even for super_admin
  const { data: logRows } = await superAdmin.client
    .from('admin_activity_logs')
    .select('id')
    .limit(1);
  assert((logRows ?? []).length >= 1, 'Audited actions must populate admin_activity_logs');

  const { error: deleteLogErr } = await superAdmin.client
    .from('admin_activity_logs')
    .delete()
    .eq('id', logRows[0].id);
  assert(deleteLogErr, 'Even super_admin must not delete admin_activity_logs');

  // Public health RPC check
  const { data: healthSummary, error: healthErr } = await anonClient.rpc('get_public_health_summary');
  assert.ifError(healthErr);
  assert.equal(healthSummary.status, 'healthy');

  console.log('[live_rls_verify] All live Supabase RLS, RPC, and immutability checks PASSED.');
} finally {
  for (const uid of createdUserIds) {
    await adminClient.auth.admin.deleteUser(uid).catch(() => {});
  }
}
