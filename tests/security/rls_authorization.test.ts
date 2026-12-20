import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const SUPABASE_DIR = path.join(ROOT, 'supabase');
const MIGRATIONS_DIR = path.join(SUPABASE_DIR, 'migrations');

function readSupabaseFile(...segments: string[]): string {
  return fs.readFileSync(path.join(SUPABASE_DIR, ...segments), 'utf8');
}

const configToml = readSupabaseFile('config.toml');
const sql0001 = readSupabaseFile('migrations', '0001_extensions_and_enums.sql');
const sql0002 = readSupabaseFile('migrations', '0002_core_tables.sql');
const sql0003 = readSupabaseFile('migrations', '0003_auth_role_helpers_and_triggers.sql');
const sql0004 = readSupabaseFile('migrations', '0004_rls_policies.sql');
const sql0005 = readSupabaseFile('migrations', '0005_rpc_functions.sql');
const sql0006 = readSupabaseFile('migrations', '0006_phone_and_admin_helpers.sql');
const seedSql = readSupabaseFile('seed.sql');
const bootstrapSql = readSupabaseFile('bootstrap_admin.sql');

const sharedEdgeSecurity = readSupabaseFile('functions', '_shared', 'security.ts');
const deleteAccountFn = readSupabaseFile('functions', 'delete-account', 'index.ts');
const adminUserActionFn = readSupabaseFile('functions', 'admin-user-action', 'index.ts');
const triggerSyncFn = readSupabaseFile('functions', 'trigger-sync', 'index.ts');
const healthFn = readSupabaseFile('functions', 'health', 'index.ts');

interface ParsedPolicy {
  name: string;
  table: string;
  operation: string;
  roles: string;
  body: string;
}

function parsePolicies(sql: string): ParsedPolicy[] {
  const policies: ParsedPolicy[] = [];
  const regex =
    /CREATE\s+POLICY\s+([a-z0-9_]+)\s+ON\s+([a-z0-9_.]+)\s+FOR\s+(SELECT|INSERT|UPDATE|DELETE|ALL)\s+TO\s+([a-z0-9_,\s]+?)\s+([\s\S]*?);/gi;
  let match: RegExpExecArray | null = regex.exec(sql);
  while (match !== null) {
    policies.push({
      name: match[1],
      table: match[2],
      operation: match[3].toUpperCase(),
      roles: match[4].replace(/\s+/g, ' ').trim(),
      body: match[5],
    });
    match = regex.exec(sql);
  }
  return policies;
}

function extractCreatedPublicTables(sql: string): string[] {
  const tables: string[] = [];
  const regex = /CREATE\s+TABLE\s+public\.([a-z0-9_]+)\s*\(/gi;
  let match: RegExpExecArray | null = regex.exec(sql);
  while (match !== null) {
    tables.push(match[1]);
    match = regex.exec(sql);
  }
  return tables;
}

function extractSecurityDefinerBodies(sql: string): Array<{ name: string; header: string }> {
  const fns: Array<{ name: string; header: string }> = [];
  const regex =
    /CREATE\s+OR\s+REPLACE\s+FUNCTION\s+public\.([a-z0-9_]+)\s*\([^)]*\)([\s\S]*?)AS\s+\$\$/gi;
  let match: RegExpExecArray | null = regex.exec(sql);
  while (match !== null) {
    const header = match[2];
    if (/SECURITY\s+DEFINER/i.test(header)) {
      fns.push({ name: match[1], header });
    }
    match = regex.exec(sql);
  }
  return fns;
}

describe('Rythu Sahayam Backend & Database Security Verification', () => {
  const allPublicTables = extractCreatedPublicTables(sql0002);
  const policies = parsePolicies(sql0004);

  describe('1. Schema, Enums, Storage & Privacy-by-Design (0001 & 0002)', () => {
    it('defines all 10 required PostgreSQL enum types', () => {
      const requiredEnums = [
        'government_type',
        'application_status',
        'verification_status',
        'publication_status',
        'translation_status',
        'language_code',
        'user_role',
        'account_status',
        'update_review_status',
        'job_status',
      ];
      for (const enumName of requiredEnums) {
        expect(sql0001).toMatch(new RegExp(`CREATE\\s+TYPE\\s+public\\.${enumName}\\s+AS\\s+ENUM`, 'i'));
      }
      expect(sql0001).toContain("'applications_open'");
      expect(sql0001).toContain("'verification_required'");
      expect(sql0001).toContain("'awaiting_review'");
      expect(sql0001).toContain("'super_admin'");
      expect(sql0001).toContain("'pending_deletion'");
    });

    it('creates all 24 normalized tables plus the 3 taxonomy link tables', () => {
      const expectedTables = [
        'schemes',
        'scheme_translations',
        'scheme_categories',
        'scheme_category_links',
        'scheme_states',
        'scheme_state_links',
        'scheme_districts',
        'scheme_district_links',
        'scheme_eligibility_rules',
        'scheme_documents',
        'scheme_benefits',
        'scheme_application_steps',
        'scheme_faqs',
        'government_sources',
        'scheme_source_evidence',
        'scheme_versions',
        'source_snapshots',
        'detected_updates',
        'pending_updates',
        'system_job_logs',
        'update_logs',
        'profiles',
        'user_roles',
        'saved_schemes',
        'user_preferences',
        'admin_activity_logs',
        'terminology_glossary',
      ];
      expect(allPublicTables).toHaveLength(27);
      for (const table of expectedTables) {
        expect(allPublicTables).toContain(table);
      }
    });

    it('never includes Aadhaar, bank account, IFSC, or password fields in profiles or user_preferences', () => {
      const profilesSection = sql0002.match(/CREATE TABLE public\.profiles\s*\(([\s\S]*?)\);/i)?.[1] ?? '';
      const prefsSection = sql0002.match(/CREATE TABLE public\.user_preferences\s*\(([\s\S]*?)\);/i)?.[1] ?? '';
      const combined = `${profilesSection}\n${prefsSection}`.toLowerCase();

      expect(combined).not.toMatch(/\baadhaar\b|\badhaar\b|\buidai\b/);
      expect(combined).not.toMatch(/\bbank_account\b|\baccount_number\b|\bifsc\b/);
      expect(combined).not.toMatch(/\bpassword\b|\bpassword_hash\b|\bpan_number\b/);
    });

    it('configures the scheme-evidence bucket as non-public in both config.toml and 0002_core_tables.sql', () => {
      expect(configToml).toMatch(/\[storage\.buckets\.scheme-evidence\][\s\S]*public\s*=\s*false/);
      expect(sql0002).toContain("'scheme-evidence'");
      expect(sql0002).toMatch(/INSERT INTO storage\.buckets[\s\S]*false/);
    });

    it('attaches updated_at BEFORE UPDATE triggers to every table defining an updated_at column', () => {
      const tableBlocks = [...sql0002.matchAll(/CREATE TABLE public\.([a-z0-9_]+)\s*\(([\s\S]*?)\);/gi)];
      const tablesWithUpdatedAt = tableBlocks
        .filter((m) => /\bupdated_at\s+timestamptz\b/i.test(m[2]))
        .map((m) => m[1]);
      expect(tablesWithUpdatedAt.length).toBeGreaterThanOrEqual(18);
      for (const table of tablesWithUpdatedAt) {
        expect(sql0002, `Missing updated_at trigger on ${table}`).toMatch(
          new RegExp(`BEFORE UPDATE ON public\\.${table}\\s+FOR EACH ROW EXECUTE FUNCTION public\\.set_updated_at\\(\\)`, 'i'),
        );
      }
    });

    it('maintains balanced SQL dollar-quoting blocks across all migrations, seed, and bootstrap scripts', () => {
      const sqlFiles = [sql0001, sql0002, sql0003, sql0004, sql0005, sql0006, seedSql, bootstrapSql];
      for (const sql of sqlFiles) {
        const dollarMatches = sql.match(/\$\$/g) ?? [];
        expect(dollarMatches.length % 2).toBe(0);
      }
    });

    it('adds landholding_category to profiles and direct FK user_roles -> profiles without sensitive PII (0006)', () => {
      expect(sql0006).toMatch(/ALTER TABLE public\.profiles\s+ADD COLUMN IF NOT EXISTS landholding_category text/i);
      expect(sql0006).toContain('chk_profiles_landholding_category');
      expect(sql0006).toContain('fk_user_roles_profile');
      expect(sql0006.toLowerCase()).not.toMatch(/\baadhaar\b|\badhaar\b|\buidai\b|\bbank_account\b|\bifsc\b|\bpassword\b/);
    });
  });

  describe('2. SECURITY DEFINER Helpers, Signup Hardening & Trigger Guards (0003)', () => {
    it('locks search_path = public on every SECURITY DEFINER function', () => {
      const definerFns = [
        ...extractSecurityDefinerBodies(sql0003),
        ...extractSecurityDefinerBodies(sql0005),
        ...extractSecurityDefinerBodies(sql0006),
      ];
      expect(definerFns.length).toBeGreaterThanOrEqual(18);
      for (const fn of definerFns) {
        expect(fn.header, `SECURITY DEFINER function ${fn.name} must set search_path = public`).toMatch(
          /SET\s+search_path\s*=\s*public/i,
        );
      }
    });

    it('hardcodes new signup role to farmer (for both email and phone-only users) and never reads role from user metadata', () => {
      const signupFn0003 = sql0003.match(
        /CREATE OR REPLACE FUNCTION public\.handle_new_auth_user[\s\S]*?\$\$;/i,
      )?.[0] ?? '';
      const signupFn0006 = sql0006.match(
        /CREATE OR REPLACE FUNCTION public\.handle_new_auth_user[\s\S]*?\$\$;/i,
      )?.[0] ?? '';

      for (const signupFn of [signupFn0003, signupFn0006]) {
        expect(signupFn).toContain("VALUES (NEW.id, 'farmer'::public.user_role, NULL)");
        expect(signupFn).not.toMatch(/raw_user_meta_data\s*->>\s*'role'/i);
        expect(signupFn).not.toMatch(/raw_app_meta_data\s*->>\s*'role'/i);
      }
      expect(signupFn0006).toContain("NULLIF(trim(COALESCE(NEW.phone, '')), '')");
      expect(signupFn0006).toContain("NULLIF(trim(COALESCE(NEW.email, '')), '')");
      expect(sql0003).toMatch(/CREATE TRIGGER on_auth_user_created\s+AFTER INSERT ON auth\.users/i);
    });

    it('enforces immutable triggers on admin_activity_logs for UPDATE, DELETE, and TRUNCATE', () => {
      expect(sql0003).toMatch(/BEFORE UPDATE OR DELETE ON public\.admin_activity_logs/i);
      expect(sql0003).toMatch(/BEFORE TRUNCATE ON public\.admin_activity_logs/i);
      expect(sql0004).toMatch(/REVOKE UPDATE, DELETE, TRUNCATE ON public\.admin_activity_logs FROM anon, authenticated/i);
    });

    it('blocks users from self-escalating user_roles or altering their own account_status', () => {
      expect(sql0003).toMatch(/CREATE TRIGGER trg_guard_user_roles_mutation[\s\S]*BEFORE INSERT OR UPDATE OR DELETE ON public\.user_roles/i);
      expect(sql0003).toContain('IF v_target_user_id = v_actor_id THEN');
      expect(sql0003).toContain("current_setting('rythu.via_role_rpc', true)");
      expect(sql0003).toMatch(/CREATE TRIGGER trg_guard_profiles_sensitive_fields[\s\S]*BEFORE UPDATE ON public\.profiles/i);
      expect(sql0003).toContain('NEW.account_status IS DISTINCT FROM OLD.account_status');
    });

    it('revokes elevated capabilities immediately when a user account is suspended', () => {
      expect(sql0003).toContain("p.account_status = 'active'::public.account_status");
      expect(sql0003).toContain('public.is_active_account()');
      expect(sql0003).toMatch(/has_min_role[\s\S]*public\.is_active_account\(\)/);
    });
  });

  describe('3. Complete RLS Enablement & Role Matrix Rules (0004)', () => {
    it('enables Row-Level Security on ALL 27 public tables', () => {
      for (const table of allPublicTables) {
        expect(sql0004, `Missing ENABLE ROW LEVEL SECURITY on public.${table}`).toMatch(
          new RegExp(`ALTER\\s+TABLE\\s+public\\.${table}\\s+ENABLE\\s+ROW\\s+LEVEL\\s+SECURITY;`, 'i'),
        );
      }
    });

    it('enforces RLS policies on storage.objects scoped to scheme-evidence', () => {
      const storagePolicies = policies.filter((p) => p.table === 'storage.objects');
      expect(storagePolicies.map((p) => p.operation).sort()).toEqual(['DELETE', 'INSERT', 'SELECT', 'UPDATE']);
      const selectStorage = storagePolicies.find((p) => p.operation === 'SELECT');
      expect(selectStorage?.body).toContain("bucket_id = 'scheme-evidence'");
      expect(selectStorage?.body).toContain('public.is_published_evidence_path(name)');
      expect(selectStorage?.body).toContain('public.is_scheme_editor_or_above()');
      expect(storagePolicies.find((p) => p.operation === 'INSERT')?.body).toContain('public.is_scheme_editor_or_above()');
      expect(storagePolicies.find((p) => p.operation === 'DELETE')?.body).toContain('public.is_admin()');
    });

    it('grants anon (guest) strictly SELECT on published/public tables and ZERO write policies anywhere', () => {
      const anonPolicies = policies.filter((p) => /\banon\b/i.test(p.roles));
      expect(anonPolicies.length).toBeGreaterThanOrEqual(15);

      for (const p of anonPolicies) {
        expect(p.operation, `anon policy ${p.name} must be SELECT only`).toBe('SELECT');
      }

      const anonReadableTables = new Set(anonPolicies.map((p) => p.table));
      const forbiddenForAnon = [
        'public.profiles',
        'public.user_roles',
        'public.saved_schemes',
        'public.user_preferences',
        'public.scheme_versions',
        'public.source_snapshots',
        'public.detected_updates',
        'public.pending_updates',
        'public.update_logs',
        'public.system_job_logs',
        'public.admin_activity_logs',
      ];
      for (const table of forbiddenForAnon) {
        expect(anonReadableTables.has(table), `anon must not read ${table}`).toBe(false);
      }

      const schemesSelect = anonPolicies.find((p) => p.table === 'public.schemes');
      expect(schemesSelect?.body).toContain("publication_status = 'published'::public.publication_status");

      const translationsSelect = anonPolicies.find((p) => p.table === 'public.scheme_translations');
      expect(translationsSelect?.body).toContain("'reviewed'::public.translation_status");
      expect(translationsSelect?.body).toContain("'verified'::public.translation_status");
      expect(translationsSelect?.body).not.toContain("'draft'::public.translation_status");
    });

    it('scopes farmer personal tables strictly to auth.uid() and denies direct writes to user_roles or admin_activity_logs', () => {
      const savedPolicies = policies.filter((p) => p.table === 'public.saved_schemes');
      expect(savedPolicies.map((p) => p.operation).sort()).toEqual(['DELETE', 'INSERT', 'SELECT', 'UPDATE']);
      for (const p of savedPolicies) {
        expect(p.body).toContain('user_id = auth.uid()');
      }
      expect(savedPolicies.find((p) => p.operation === 'INSERT')?.body).toContain(
        "publication_status = 'published'::public.publication_status",
      );

      const prefPolicies = policies.filter((p) => p.table === 'public.user_preferences');
      expect(prefPolicies.map((p) => p.operation).sort()).toEqual(['DELETE', 'INSERT', 'SELECT', 'UPDATE']);
      for (const p of prefPolicies) {
        expect(p.body).toContain('user_id = auth.uid()');
      }

      const rolePolicies = policies.filter((p) => p.table === 'public.user_roles');
      expect(rolePolicies.map((p) => p.operation)).toEqual(['SELECT']);
      expect(rolePolicies[0].body).toContain('user_id = auth.uid() OR public.is_admin()');

      const auditPolicies = policies.filter((p) => p.table === 'public.admin_activity_logs');
      expect(auditPolicies.map((p) => p.operation)).toEqual(['SELECT']);
      expect(auditPolicies[0].body).toBe('USING (public.is_admin())');
    });

    it('enforces separation between scheme_editor and admin capabilities', () => {
      // scheme_editor cannot delete schemes, mutate government_sources, or read system_job_logs
      expect(policies.find((p) => p.table === 'public.schemes' && p.operation === 'DELETE')?.body).toContain(
        'public.is_admin()',
      );
      expect(
        policies.filter((p) => p.table === 'public.government_sources' && p.operation !== 'SELECT').every((p) =>
          p.body.includes('public.is_admin()'),
        ),
      ).toBe(true);
      expect(policies.find((p) => p.table === 'public.system_job_logs' && p.operation === 'SELECT')?.body).toContain(
        'public.is_admin()',
      );
    });
  });

  describe('4. Audited RPC Functions, Seed Alignment & Safe Admin Bootstrap (0005, seed, bootstrap)', () => {
    it('defines all required RPCs with strict grants and authorization checks', () => {
      const requiredRpcs = [
        'log_admin_action',
        'admin_dashboard_stats',
        'approve_pending_update',
        'reject_pending_update',
        'publish_scheme_with_validation',
        'assign_user_role',
        'set_user_account_status',
        'get_public_health_summary',
      ];
      for (const rpc of requiredRpcs) {
        expect(sql0005).toMatch(new RegExp(`CREATE\\s+OR\\s+REPLACE\\s+FUNCTION\\s+public\\.${rpc}`, 'i'));
        expect(sql0005).toMatch(new RegExp(`REVOKE\\s+ALL\\s+ON\\s+FUNCTION\\s+public\\.${rpc}[^;]*FROM\\s+PUBLIC`, 'i'));
      }

      // Only get_public_health_summary is granted to anon
      const anonGrants = [
        ...(sql0005.match(/GRANT EXECUTE ON FUNCTION[^;]*\bTO\s+[^;]*\banon\b[^;]*;/gi) ?? []),
        ...(sql0006.match(/GRANT EXECUTE ON FUNCTION[^;]*\bTO\s+[^;]*\banon\b[^;]*;/gi) ?? []),
      ];
      expect(anonGrants).toHaveLength(1);
      expect(anonGrants[0]).toContain('get_public_health_summary');

      // 0006 admin helpers enforce strict authorization, public revokes, and audit logging
      expect(sql0006).toContain('CREATE OR REPLACE FUNCTION public.admin_upsert_government_source');
      expect(sql0006).toContain('CREATE OR REPLACE FUNCTION public.list_scheme_versions');
      expect(sql0006).toMatch(/REVOKE ALL ON FUNCTION public\.admin_upsert_government_source[^;]*FROM PUBLIC/i);
      expect(sql0006).toMatch(/REVOKE ALL ON FUNCTION public\.list_scheme_versions[^;]*FROM PUBLIC/i);
      expect(sql0006).toContain("Only super_admin may initiate account deletion");

      // assign_user_role enforces admin vs super_admin boundaries and protects last super_admin
      expect(sql0005).toContain("Admins can only assign farmer or scheme_editor roles");
      expect(sql0005).toContain("Cannot demote the last active super_admin account");
      expect(sql0005).toContain("Self-modification of roles is prohibited");
    });

    it('seeds all 11 Stitch categories + welfare, all 26 AP districts, 7 official sources, and marks sample schemes as is_demo_sample = true', () => {
      expect(seedSql).toContain("'financial_assistance'");
      expect(seedSql).toContain("'farmer_training'");
      expect(seedSql).toContain("'farmer_welfare'");

      const apDistrictCodes = [
        'ASR', 'ANP', 'ATP', 'ANY', 'BPT', 'CTR', 'KNS', 'EG', 'ELR', 'GNT', 'KKD', 'KRS', 'KNL',
        'NDL', 'NTR', 'PLN', 'PMM', 'PKM', 'NLR', 'SSS', 'SKL', 'TPT', 'VSP', 'VZM', 'WG', 'KDP',
      ];
      for (const code of apDistrictCodes) {
        expect(seedSql).toContain(`'${code}'`);
      }

      const connectorKeys = [
        'myscheme',
        'api_setu_myscheme',
        'central_agri',
        'ap_agri',
        'ap_egazette',
        'india_egazette',
        'pib',
      ];
      for (const key of connectorKeys) {
        expect(seedSql).toContain(`'${key}'`);
      }

      // All 6 seeded demo schemes are explicitly flagged as demo samples and no real users are seeded
      expect(seedSql).not.toMatch(/INSERT\s+INTO\s+auth\.users/i);
      expect(seedSql).not.toMatch(/INSERT\s+INTO\s+public\.user_roles/i);
      expect(seedSql).toContain('sample-farmer-input-assistance');
      expect(seedSql).toContain('sample-crop-insurance-shield');
      expect(seedSql).toContain('sample-micro-irrigation-subsidy');
    });

    it('provides a safe parameterized bootstrap_admin.sql without hardcoded credentials', () => {
      expect(bootstrapSql).toContain('REPLACE_WITH_FIRST_ADMIN_EMAIL@example.com');
      expect(bootstrapSql).toContain("'super_admin'::public.user_role");
      expect(bootstrapSql).toContain("'bootstrap_super_admin'");
      expect(bootstrapSql).not.toMatch(/password\s*[:=]|encrypted_password|crypt\(|sb_secret_|eyJ[A-Za-z0-9_-]{10,}/i);
    });
  });

  describe('5. Edge Functions & Secrets Hygiene (supabase/functions & config.toml)', () => {
    it('configures verify_jwt appropriately for protected functions vs public health', () => {
      expect(configToml).toMatch(/\[functions\.delete-account\][\s\S]*verify_jwt\s*=\s*true/);
      expect(configToml).toMatch(/\[functions\.admin-user-action\][\s\S]*verify_jwt\s*=\s*true/);
      expect(configToml).toMatch(/\[functions\.trigger-sync\][\s\S]*verify_jwt\s*=\s*true/);
      expect(configToml).toMatch(/\[functions\.health\][\s\S]*verify_jwt\s*=\s*false/);
    });

    it('verifies JWT + database role in all Edge Functions and handles CORS preflight', () => {
      expect(sharedEdgeSecurity).toMatch(/anonClient\.auth\.getUser\(\s*token/);
      expect(sharedEdgeSecurity).toContain('.from("user_roles")');
      expect(sharedEdgeSecurity).toContain('.from("profiles")');
      expect(sharedEdgeSecurity).toContain('handleCorsPreflight');

      expect(deleteAccountFn).toContain('requireAuthenticatedRole(req, "farmer"');
      expect(deleteAccountFn).toContain('adminClient.auth.admin.deleteUser');
      expect(deleteAccountFn).toContain('last_super_admin');

      expect(adminUserActionFn).toContain('requireAuthenticatedRole(\n      req,\n      "admin"');
      expect(adminUserActionFn).toContain('forbidden_role_escalation');
      expect(adminUserActionFn).toContain('super_admin_required');
      expect(adminUserActionFn).toContain('initiate_deletion');
      expect(adminUserActionFn).toContain('pending_deletion');

      expect(triggerSyncFn).toContain('requireAuthenticatedRole(req, "admin")');
      expect(triggerSyncFn).toContain('system_job_logs');
      expect(triggerSyncFn).toContain('writeImmutableAuditLog');

      expect(healthFn).toContain('get_public_health_summary');
      expect(healthFn).toContain('requireAuthenticatedRole(req, "admin")');
    });

    it('contains zero hardcoded keys, tokens, or secrets across supabase/', () => {
      const files = [
        configToml,
        ...fs.readdirSync(MIGRATIONS_DIR).map((f) => readSupabaseFile('migrations', f)),
        seedSql,
        bootstrapSql,
        sharedEdgeSecurity,
        deleteAccountFn,
        adminUserActionFn,
        triggerSyncFn,
        healthFn,
      ];
      for (const content of files) {
        expect(content).not.toMatch(/sb_secret_[A-Za-z0-9_-]{8,}/);
        expect(content).not.toMatch(/sb_publishable_[A-Za-z0-9_-]{8,}/);
        expect(content).not.toMatch(/eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/);
      }
    });
  });
});
