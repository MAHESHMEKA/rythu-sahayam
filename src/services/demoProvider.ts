// =============================================================================
// Rythu Sahayam (రైతు సహాయం) — LocalStorage Demo DataProvider
// Functional offline/demonstration adapter seeded from `src/data/demoSeed.ts`.
// =============================================================================

import { envConfig } from '../config/env';
import {
  DEMO_GLOSSARY_SEED,
  DEMO_PENDING_UPDATES_SEED,
  DEMO_SCHEMES_SEED,
  DEMO_SOURCES_SEED,
} from '../data/demoSeed';
import { DEFAULT_DISTRICT_CODE, DEFAULT_STATE_CODE } from '../config/locations';
import type {
  AccountStatus,
  AdminActivityLog,
  AdminDashboardStats,
  AdminUserSummary,
  AuthSession,
  DatabaseHealthSummary,
  EligibilityEvaluationResult,
  EligibilityProfileInput,
  GovernmentSource,
  LanguageCode,
  PaginatedResult,
  PendingUpdate,
  SavedSchemeRecord,
  Scheme,
  SchemeApplicationStep,
  SchemeBenefit,
  SchemeDocument,
  SchemeEligibilityRule,
  SchemeFaq,
  SchemeFilterParams,
  SchemeTranslation,
  SchemeVersion,
  SignInCredentials,
  SignUpInput,
  SourceEvidence,
  SystemJobLog,
  TerminologyGlossaryEntry,
  TranslationStatus,
  UpdateReviewStatus,
  UserPreferences,
  UserProfile,
  UserRole,
} from '../types';
import {
  normalizeIndianPhone,
  type DataProvider,
  type PhoneOtpRequestResult,
  type SchemeUpsertPayload,
  type SignUpVerificationResult,
} from './dataProvider';
import { evaluateAllSchemes } from './eligibilityEngine';
import { filterAndRankSchemes, scoreSchemeForQuery } from './schemeSearch';

const STORAGE_KEY = 'rythu_sahayam_demo_store_v1';
const DEV_SIMULATED_OTP = '123456';

interface DemoStoreState {
  schemes: Scheme[];
  schemeVersions: SchemeVersion[];
  sources: GovernmentSource[];
  glossary: TerminologyGlossaryEntry[];
  pendingUpdates: PendingUpdate[];
  users: AdminUserSummary[];
  currentUserId: string | null;
  pendingPhoneOtps: Record<string, string>;
  savedSchemes: SavedSchemeRecord[];
  preferencesByUser: Record<string, UserPreferences>;
  activityLogs: AdminActivityLog[];
  jobLogs: SystemJobLog[];
}

const DEFAULT_DEMO_USERS: AdminUserSummary[] = [
  {
    profile: {
      id: 'demo-farmer-1',
      display_name: 'Ramesh Rao (Demo Farmer)',
      email: 'farmer@demo.rythusahayam.local',
      phone: '+919000000001',
      preferred_language: 'te',
      state_code: DEFAULT_STATE_CODE,
      district_code: DEFAULT_DISTRICT_CODE,
      primary_crops: ['Paddy', 'Pulses'],
      landholding_category: 'small',
      account_status: 'active',
      created_at: '2026-10-01T08:00:00Z',
    },
    role: 'farmer',
    account_status: 'active',
  },
  {
    profile: {
      id: 'demo-editor-1',
      display_name: 'Lakshmi Devi (Demo Scheme Editor)',
      email: 'editor@demo.rythusahayam.local',
      preferred_language: 'te',
      state_code: DEFAULT_STATE_CODE,
      district_code: 'GNT',
      primary_crops: [],
      account_status: 'active',
      created_at: '2026-09-15T08:00:00Z',
    },
    role: 'scheme_editor',
    account_status: 'active',
  },
  {
    profile: {
      id: 'demo-admin-1',
      display_name: 'Suresh Kumar (Demo Admin)',
      email: 'admin@demo.rythusahayam.local',
      preferred_language: 'en',
      state_code: DEFAULT_STATE_CODE,
      district_code: 'VSP',
      primary_crops: [],
      account_status: 'active',
      created_at: '2026-09-01T08:00:00Z',
    },
    role: 'admin',
    account_status: 'active',
  },
  {
    profile: {
      id: 'demo-superadmin-1',
      display_name: 'Chief Coordinator (Demo Super Admin)',
      email: 'superadmin@demo.rythusahayam.local',
      preferred_language: 'en',
      state_code: DEFAULT_STATE_CODE,
      district_code: 'NTR',
      primary_crops: [],
      account_status: 'active',
      created_at: '2026-08-15T08:00:00Z',
    },
    role: 'super_admin',
    account_status: 'active',
  },
];

function createInitialVersions(schemes: Scheme[]): SchemeVersion[] {
  return schemes.map((scheme) => ({
    id: `ver-${scheme.id}-1`,
    scheme_id: scheme.id,
    version_number: scheme.current_version || 1,
    snapshot: {
      official_name: scheme.official_name,
      display_name: scheme.display_name,
      application_status: scheme.application_status,
      publication_status: scheme.publication_status,
      verification_status: scheme.verification_status,
    },
    change_summary: 'Initial demonstration seed snapshot.',
    changed_by: 'demo-admin-1',
    created_at: scheme.last_content_updated_at ?? '2026-12-12T08:00:00Z',
  }));
}

function createInitialState(): DemoStoreState {
  const initialSchemes = structuredClone(DEMO_SCHEMES_SEED);
  return {
    schemes: initialSchemes,
    schemeVersions: createInitialVersions(initialSchemes),
    sources: structuredClone(DEMO_SOURCES_SEED),
    glossary: structuredClone(DEMO_GLOSSARY_SEED),
    pendingUpdates: structuredClone(DEMO_PENDING_UPDATES_SEED),
    users: structuredClone(DEFAULT_DEMO_USERS),
    currentUserId: null,
    pendingPhoneOtps: {},
    savedSchemes: [],
    preferencesByUser: {
      'demo-farmer-1': {
        user_id: 'demo-farmer-1',
        preferred_language: 'te',
        default_state_code: DEFAULT_STATE_CODE,
        default_district_code: DEFAULT_DISTRICT_CODE,
        track_recently_viewed: true,
        recently_viewed_scheme_ids: ['demo-scheme-input-assistance'],
        farmer_category: 'small',
        irrigation_type: 'canal',
        landholding_acres: 2.5,
        updated_at: '2026-12-10T08:00:00Z',
      },
    },
    activityLogs: [
      {
        id: 'log-demo-1',
        actor_user_id: 'demo-admin-1',
        actor_role: 'admin',
        action_type: 'scheme_verified',
        target_table: 'schemes',
        target_id: 'demo-scheme-input-assistance',
        summary: 'Verified demonstration scheme seed record.',
        metadata: { mode: 'demo' },
        created_at: '2026-12-12T08:00:00Z',
      },
    ],
    jobLogs: [
      {
        id: 'job-demo-1',
        job_name: 'demo_government_sync_dry_run',
        triggered_by: 'scheduler',
        status: 'succeeded',
        started_at: '2026-12-12T07:00:00Z',
        finished_at: '2026-12-12T07:01:12Z',
        records_checked: 3,
        updates_detected: 1,
        details: { mode: 'demo', sourcesChecked: 3 },
      },
    ],
  };
}

let memoryFallbackStore: DemoStoreState | null = null;

function hydrateMissingStoreFields(raw: Partial<DemoStoreState>): DemoStoreState {
  const base = createInitialState();
  const schemes = Array.isArray(raw.schemes) ? raw.schemes : base.schemes;
  return {
    ...base,
    ...raw,
    schemes,
    schemeVersions: Array.isArray(raw.schemeVersions)
      ? raw.schemeVersions
      : createInitialVersions(schemes),
    pendingPhoneOtps: raw.pendingPhoneOtps ?? {},
  };
}

function readStore(): DemoStoreState {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DemoStoreState>;
        if (parsed && Array.isArray(parsed.schemes)) {
          return hydrateMissingStoreFields(parsed);
        }
      }
      const initial = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
  } catch {
    // Fallback cleanly to in-memory state if storage is restricted
  }

  if (!memoryFallbackStore) {
    memoryFallbackStore = createInitialState();
  }
  return memoryFallbackStore;
}

function writeStore(next: DemoStoreState): void {
  memoryFallbackStore = next;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function tryNormalizePhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  try {
    return normalizeIndianPhone(phone);
  } catch {
    return phone.trim();
  }
}

function buildAuthSession(user: AdminUserSummary): AuthSession {
  return {
    userId: user.profile.id,
    email: user.profile.email ?? null,
    phone: user.profile.phone ?? null,
    role: user.role,
    profile: user.profile,
    isDemoSession: true,
  };
}

function requireCurrentUser(store: DemoStoreState): AdminUserSummary {
  const user = store.users.find((u) => u.profile.id === store.currentUserId);
  if (!user) {
    throw new Error('Authentication required. Please sign in first.');
  }
  if (user.account_status === 'suspended') {
    throw new Error('This account is suspended.');
  }
  return user;
}

function assertRole(
  user: AdminUserSummary,
  allowed: UserRole[],
  actionLabel: string
): void {
  if (!allowed.includes(user.role)) {
    throw new Error(
      `Permission denied for ${actionLabel}. Required role: ${allowed.join(' or ')}.`
    );
  }
}

function appendAuditLog(
  store: DemoStoreState,
  actor: AdminUserSummary,
  actionType: string,
  targetTable: string,
  targetId: string | undefined,
  summary: string
): void {
  store.activityLogs.unshift({
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    actor_user_id: actor.profile.id,
    actor_role: actor.role,
    action_type: actionType,
    target_table: targetTable,
    target_id: targetId ?? null,
    summary,
    metadata: { demo: true },
    created_at: new Date().toISOString(),
  });
}

function appendSchemeVersion(
  store: DemoStoreState,
  scheme: Scheme,
  actorId: string,
  changeSummary: string
): void {
  store.schemeVersions.unshift({
    id: `ver-${scheme.id}-${scheme.current_version}-${Date.now()}`,
    scheme_id: scheme.id,
    version_number: scheme.current_version,
    snapshot: {
      official_name: scheme.official_name,
      display_name: scheme.display_name,
      implementing_department: scheme.implementing_department,
      application_status: scheme.application_status,
      publication_status: scheme.publication_status,
      verification_status: scheme.verification_status,
      application_url: scheme.application_url,
      guidelines_url: scheme.guidelines_url,
    },
    change_summary: changeSummary,
    changed_by: actorId,
    source_evidence_id: scheme.source_evidence?.[0]?.id ?? null,
    created_at: new Date().toISOString(),
  });
}

function matchesSearchQuery(scheme: Scheme, query: string): boolean {
  return scoreSchemeForQuery(scheme, query) > 0;
}

function hydrateChildrenWithSchemeId<T extends { id?: string }>(
  items: T[] | undefined,
  schemeId: string,
  prefix: string
): Array<T & { id: string; scheme_id: string }> | undefined {
  if (!items) return undefined;
  return items.map((item, idx) => ({
    ...item,
    id: item.id || `${prefix}-${schemeId}-${idx + 1}-${Date.now()}`,
    scheme_id: schemeId,
  }));
}

export class DemoDataProvider implements DataProvider {
  public readonly mode = 'demo' as const;

  async getHealthSummary(): Promise<DatabaseHealthSummary> {
    const store = readStore();
    return {
      mode: 'demo',
      isSupabaseConfigured: false,
      isReachable: true,
      latencyMs: 1,
      checkedAt: new Date().toISOString(),
      publishedSchemeCount: store.schemes.filter(
        (s) => s.publication_status === 'published'
      ).length,
      activeSourceCount: store.sources.filter((s) => s.is_enabled).length,
      message:
        'Running in Demonstration Mode with local browser persistence and sample data.',
    };
  }

  async getGlossaryTerms(): Promise<TerminologyGlossaryEntry[]> {
    return readStore().glossary;
  }

  async getGovernmentSources(): Promise<GovernmentSource[]> {
    return readStore().sources;
  }

  async listSchemes(
    params: SchemeFilterParams = {}
  ): Promise<PaginatedResult<Scheme>> {
    const store = readStore();
    const {
      query = '',
      category = 'all',
      governmentType = 'all',
      applicationStatus = 'all',
      stateCode,
      districtCode,
      crop,
      disasterOnly = false,
      featuredOnly = false,
      includeDrafts = false,
      page = 1,
      pageSize = 12,
      sortBy = 'featured',
    } = params;

    let filtered = store.schemes.filter((s) => {
      if (!includeDrafts && s.publication_status !== 'published') return false;
      if (featuredOnly && !s.is_featured) return false;
      if (disasterOnly && !s.categories.includes('disaster_relief')) {
        return false;
      }
      if (category !== 'all' && !s.categories.includes(category)) return false;
      if (
        governmentType !== 'all' &&
        s.government_type !== governmentType
      ) {
        return false;
      }
      if (
        applicationStatus !== 'all' &&
        s.application_status !== applicationStatus
      ) {
        return false;
      }
      if (
        stateCode &&
        stateCode !== 'ALL' &&
        !s.state_codes.includes('ALL') &&
        !s.state_codes.includes(stateCode)
      ) {
        return false;
      }
      if (
        districtCode &&
        s.district_codes.length > 0 &&
        !s.district_codes.includes(districtCode)
      ) {
        return false;
      }
      if (crop) {
        const cropLower = crop.toLowerCase();
        const matchesCrop =
          s.crop_applicability.includes('All Crops') ||
          s.crop_applicability.some((c) => c.toLowerCase() === cropLower);
        if (!matchesCrop) return false;
      }
      if (query && !matchesSearchQuery(s, query)) return false;
      return true;
    });

    if (query.trim()) {
      filtered = filterAndRankSchemes(filtered, query);
    } else {
      filtered = [...filtered].sort((a, b) => {
        if (sortBy === 'recently_updated') {
          return (b.last_content_updated_at ?? '').localeCompare(
            a.last_content_updated_at ?? ''
          );
        }
        if (sortBy === 'deadline') {
          return (a.application_deadline ?? '9999-12-31').localeCompare(
            b.application_deadline ?? '9999-12-31'
          );
        }
        if (sortBy === 'title') {
          return a.display_name.localeCompare(b.display_name);
        }
        if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
        return (b.last_content_updated_at ?? '').localeCompare(
          a.last_content_updated_at ?? ''
        );
      });
    }

    const safePageSize = Math.max(1, pageSize);
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / safePageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const start = (safePage - 1) * safePageSize;
    const items = filtered.slice(start, start + safePageSize);

    return {
      items,
      total,
      page: safePage,
      pageSize: safePageSize,
      totalPages,
    };
  }

  async getFeaturedSchemes(limit = 3): Promise<Scheme[]> {
    const result = await this.listSchemes({
      featuredOnly: true,
      page: 1,
      pageSize: limit,
    });
    return result.items;
  }

  async getRecentlyUpdatedSchemes(limit = 3): Promise<Scheme[]> {
    const result = await this.listSchemes({
      sortBy: 'recently_updated',
      page: 1,
      pageSize: limit,
    });
    return result.items;
  }

  async getDisasterSchemes(
    stateCode?: string,
    districtCode?: string
  ): Promise<Scheme[]> {
    const result = await this.listSchemes({
      disasterOnly: true,
      stateCode,
      districtCode,
      page: 1,
      pageSize: 50,
    });
    return result.items;
  }

  async getSchemeBySlug(
    slug: string,
    includeDrafts = false
  ): Promise<Scheme | null> {
    const store = readStore();
    return (
      store.schemes.find(
        (s) =>
          s.slug === slug &&
          (includeDrafts || s.publication_status === 'published')
      ) ?? null
    );
  }

  async getSchemeById(id: string): Promise<Scheme | null> {
    const store = readStore();
    return store.schemes.find((s) => s.id === id) ?? null;
  }

  async evaluateEligibility(
    input: EligibilityProfileInput
  ): Promise<EligibilityEvaluationResult[]> {
    const store = readStore();
    return evaluateAllSchemes(store.schemes, input);
  }

  async getSession(): Promise<AuthSession | null> {
    const store = readStore();
    if (!store.currentUserId) return null;
    const found = store.users.find((u) => u.profile.id === store.currentUserId);
    if (!found || found.account_status === 'suspended') return null;

    return buildAuthSession(found);
  }

  async signIn(credentials: SignInCredentials): Promise<AuthSession> {
    const store = readStore();
    let found: AdminUserSummary | undefined;

    if ('phone' in credentials) {
      const normalizedPhone = normalizeIndianPhone(credentials.phone);
      found = store.users.find(
        (u) => tryNormalizePhone(u.profile.phone) === normalizedPhone
      );
    } else {
      const normalizedEmail = credentials.email.trim().toLowerCase();
      found = store.users.find(
        (u) => (u.profile.email ?? '').toLowerCase() === normalizedEmail
      );
    }

    if (!found) {
      throw new Error(
        'Demo account not found. Register a new account, use Phone OTP, or select a Demo Role.'
      );
    }
    if (found.account_status === 'suspended') {
      throw new Error('This account has been suspended.');
    }

    store.currentUserId = found.profile.id;
    writeStore(store);

    return buildAuthSession(found);
  }

  async requestPhoneOtp(phone: string): Promise<PhoneOtpRequestResult> {
    const normalizedPhone = normalizeIndianPhone(phone);
    const store = readStore();
    store.pendingPhoneOtps[normalizedPhone] = DEV_SIMULATED_OTP;
    writeStore(store);

    return {
      message: `DEV MODE ONLY — Simulated OTP sent to ${normalizedPhone}. Enter ${DEV_SIMULATED_OTP} to sign in.`,
      devOtpPreview: DEV_SIMULATED_OTP,
    };
  }

  async verifyPhoneOtp(phone: string, otp: string): Promise<AuthSession> {
    const normalizedPhone = normalizeIndianPhone(phone);
    const store = readStore();
    const expectedOtp =
      store.pendingPhoneOtps[normalizedPhone] ?? DEV_SIMULATED_OTP;

    if (otp.trim() !== expectedOtp) {
      throw new Error(
        `Invalid verification code. DEV MODE ONLY — use simulated OTP ${DEV_SIMULATED_OTP}.`
      );
    }

    delete store.pendingPhoneOtps[normalizedPhone];

    let user = store.users.find(
      (u) => tryNormalizePhone(u.profile.phone) === normalizedPhone
    );

    if (!user) {
      const newId = `demo-farmer-phone-${Date.now()}`;
      const newProfile: UserProfile = {
        id: newId,
        display_name: `Farmer (${normalizedPhone.slice(-4)})`,
        phone: normalizedPhone,
        email: null,
        preferred_language: 'te',
        state_code: DEFAULT_STATE_CODE,
        district_code: DEFAULT_DISTRICT_CODE,
        primary_crops: [],
        landholding_category: null,
        account_status: 'active',
        created_at: new Date().toISOString(),
      };
      user = {
        profile: newProfile,
        role: 'farmer',
        account_status: 'active',
      };
      store.users.push(user);
      store.preferencesByUser[newId] = {
        user_id: newId,
        preferred_language: 'te',
        default_state_code: DEFAULT_STATE_CODE,
        default_district_code: DEFAULT_DISTRICT_CODE,
        track_recently_viewed: true,
        recently_viewed_scheme_ids: [],
        updated_at: new Date().toISOString(),
      };
    }

    if (user.account_status === 'suspended') {
      throw new Error('This account has been suspended.');
    }

    store.currentUserId = user.profile.id;
    writeStore(store);
    return buildAuthSession(user);
  }

  async signInWithGoogle(): Promise<void> {
    if (!envConfig.enableGoogleAuth) {
      throw new Error(
        'Google sign-in is disabled (VITE_ENABLE_GOOGLE_AUTH=false).'
      );
    }
    await this.signInDemoRole('farmer');
  }

  async signInDemoRole(role: UserRole): Promise<AuthSession> {
    if (role === 'guest') {
      await this.signOut();
      throw new Error('Guest users do not hold an authenticated session.');
    }

    const store = readStore();
    const found = store.users.find(
      (u) => u.role === role && u.account_status === 'active'
    );
    if (!found) {
      throw new Error(`No active demo user configured for role: ${role}`);
    }

    store.currentUserId = found.profile.id;
    writeStore(store);

    return buildAuthSession(found);
  }

  async signUpWithVerification(
    input: SignUpInput
  ): Promise<SignUpVerificationResult> {
    const store = readStore();
    const normalizedEmail = input.email?.trim().toLowerCase() || null;
    const normalizedPhone = input.phone?.trim()
      ? normalizeIndianPhone(input.phone)
      : null;

    if (!normalizedEmail && !normalizedPhone) {
      throw new Error(
        'Please provide either a mobile number or an email address to register.'
      );
    }

    if (
      normalizedEmail &&
      store.users.some(
        (u) => (u.profile.email ?? '').toLowerCase() === normalizedEmail
      )
    ) {
      throw new Error('An account with this email already exists.');
    }

    if (
      normalizedPhone &&
      store.users.some(
        (u) => tryNormalizePhone(u.profile.phone) === normalizedPhone
      )
    ) {
      throw new Error('An account with this mobile number already exists.');
    }

    const newId = `demo-farmer-${Date.now()}`;
    const newProfile: UserProfile = {
      id: newId,
      display_name: input.display_name.trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      preferred_language: input.preferred_language ?? 'te',
      state_code: input.state_code ?? DEFAULT_STATE_CODE,
      district_code: input.district_code ?? DEFAULT_DISTRICT_CODE,
      primary_crops: input.primary_crops ?? [],
      landholding_category: input.landholding_category ?? null,
      account_status: 'active',
      created_at: new Date().toISOString(),
    };

    const newSummary: AdminUserSummary = {
      profile: newProfile,
      role: 'farmer',
      account_status: 'active',
    };

    store.users.push(newSummary);
    store.preferencesByUser[newId] = {
      user_id: newId,
      preferred_language: newProfile.preferred_language,
      default_state_code: newProfile.state_code,
      default_district_code: newProfile.district_code ?? null,
      track_recently_viewed: true,
      recently_viewed_scheme_ids: [],
      farmer_category: newProfile.landholding_category ?? null,
      updated_at: new Date().toISOString(),
    };

    if (normalizedPhone) {
      store.pendingPhoneOtps[normalizedPhone] = DEV_SIMULATED_OTP;
      writeStore(store);
      return {
        status: 'otp_required',
        session: null,
        phone: normalizedPhone,
        devOtpPreview: DEV_SIMULATED_OTP,
        message: `DEV MODE ONLY — Enter simulated OTP ${DEV_SIMULATED_OTP} to verify ${normalizedPhone}.`,
      };
    }

    store.currentUserId = newId;
    writeStore(store);
    return {
      status: 'authenticated',
      session: buildAuthSession(newSummary),
    };
  }

  async signUp(input: SignUpInput): Promise<AuthSession> {
    const res = await this.signUpWithVerification(input);
    if (res.session) return res.session;
    if (res.phone) {
      return this.verifyPhoneOtp(res.phone, DEV_SIMULATED_OTP);
    }
    throw new Error(res.message ?? 'Verification required.');
  }

  async signOut(): Promise<void> {
    const store = readStore();
    store.currentUserId = null;
    writeStore(store);
  }

  async requestPasswordReset(email: string): Promise<{ message: string }> {
    return {
      message: `In Demonstration Mode, password reset email is simulated for ${email.trim()}.`,
    };
  }

  async updateProfile(
    patch: Partial<
      Pick<
        UserProfile,
        | 'display_name'
        | 'phone'
        | 'preferred_language'
        | 'state_code'
        | 'district_code'
        | 'primary_crops'
        | 'landholding_category'
      >
    >
  ): Promise<UserProfile> {
    const store = readStore();
    const user = requireCurrentUser(store);
    const normalizedPhone =
      patch.phone !== undefined
        ? patch.phone
          ? normalizeIndianPhone(patch.phone)
          : null
        : user.profile.phone;

    user.profile = {
      ...user.profile,
      ...patch,
      phone: normalizedPhone,
      updated_at: new Date().toISOString(),
    };

    if (patch.landholding_category !== undefined) {
      const existingPrefs = store.preferencesByUser[user.profile.id];
      if (existingPrefs) {
        existingPrefs.farmer_category = patch.landholding_category;
        existingPrefs.updated_at = new Date().toISOString();
      }
    }

    writeStore(store);
    return user.profile;
  }

  async getUserPreferences(): Promise<UserPreferences | null> {
    const store = readStore();
    if (!store.currentUserId) return null;
    return store.preferencesByUser[store.currentUserId] ?? null;
  }

  async updateUserPreferences(
    patch: Partial<Omit<UserPreferences, 'user_id' | 'updated_at'>>
  ): Promise<UserPreferences> {
    const store = readStore();
    const user = requireCurrentUser(store);
    const existing = store.preferencesByUser[user.profile.id] ?? {
      user_id: user.profile.id,
      preferred_language: user.profile.preferred_language,
      default_state_code: user.profile.state_code,
      default_district_code: user.profile.district_code ?? null,
      track_recently_viewed: true,
      recently_viewed_scheme_ids: [],
    };
    const updated: UserPreferences = {
      ...existing,
      ...patch,
      user_id: user.profile.id,
      updated_at: new Date().toISOString(),
    };
    store.preferencesByUser[user.profile.id] = updated;
    writeStore(store);
    return updated;
  }

  async recordRecentlyViewed(schemeId: string): Promise<void> {
    const store = readStore();
    if (!store.currentUserId) return;
    const prefs = await this.getUserPreferences();
    if (prefs && !prefs.track_recently_viewed) return;

    const currentIds = prefs?.recently_viewed_scheme_ids ?? [];
    const nextIds = [
      schemeId,
      ...currentIds.filter((id) => id !== schemeId),
    ].slice(0, 10);

    await this.updateUserPreferences({ recently_viewed_scheme_ids: nextIds });
  }

  async getSavedSchemes(): Promise<SavedSchemeRecord[]> {
    const store = readStore();
    if (!store.currentUserId) return [];
    return store.savedSchemes.filter((s) => s.user_id === store.currentUserId);
  }

  async getSavedSchemesWithDetails(): Promise<
    Array<{ record: SavedSchemeRecord; scheme: Scheme }>
  > {
    const store = readStore();
    if (!store.currentUserId) return [];
    const records = store.savedSchemes.filter(
      (s) => s.user_id === store.currentUserId
    );
    const results: Array<{ record: SavedSchemeRecord; scheme: Scheme }> = [];
    for (const record of records) {
      const scheme = store.schemes.find((sc) => sc.id === record.scheme_id);
      if (scheme) {
        results.push({ record, scheme });
      }
    }
    return results;
  }

  async saveScheme(
    schemeId: string,
    notes?: string
  ): Promise<SavedSchemeRecord> {
    const store = readStore();
    const user = requireCurrentUser(store);

    const existing = store.savedSchemes.find(
      (s) => s.user_id === user.profile.id && s.scheme_id === schemeId
    );
    if (existing) {
      existing.notes = notes ?? existing.notes;
      writeStore(store);
      return existing;
    }

    const record: SavedSchemeRecord = {
      id: `saved-${Date.now()}`,
      user_id: user.profile.id,
      scheme_id: schemeId,
      notes: notes ?? null,
      created_at: new Date().toISOString(),
    };
    store.savedSchemes.unshift(record);
    writeStore(store);
    return record;
  }

  async unsaveScheme(schemeId: string): Promise<void> {
    const store = readStore();
    const user = requireCurrentUser(store);
    store.savedSchemes = store.savedSchemes.filter(
      (s) => !(s.user_id === user.profile.id && s.scheme_id === schemeId)
    );
    writeStore(store);
  }

  async requestAccountDeletion(): Promise<{
    status: 'pending_deletion' | 'deleted';
    message: string;
  }> {
    const store = readStore();
    const user = requireCurrentUser(store);
    const targetId = user.profile.id;

    store.savedSchemes = store.savedSchemes.filter(
      (s) => s.user_id !== targetId
    );
    delete store.preferencesByUser[targetId];
    store.users = store.users.filter((u) => u.profile.id !== targetId);
    store.currentUserId = null;
    writeStore(store);

    return {
      status: 'deleted',
      message:
        'Your demonstration profile, saved schemes, and preferences have been removed.',
    };
  }

  async getAdminDashboardStats(): Promise<AdminDashboardStats> {
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(
      actor,
      ['scheme_editor', 'admin', 'super_admin'],
      'admin dashboard'
    );

    let unverifiedTranslations = 0;
    for (const scheme of store.schemes) {
      if (scheme.translations) {
        for (const tr of Object.values(scheme.translations)) {
          if (tr && tr.translation_status !== 'verified') {
            unverifiedTranslations += 1;
          }
        }
      }
    }

    const latestJob = store.jobLogs[0];

    return {
      totalPublishedSchemes: store.schemes.filter(
        (s) => s.publication_status === 'published'
      ).length,
      totalDraftSchemes: store.schemes.filter(
        (s) => s.publication_status === 'draft'
      ).length,
      totalArchivedSchemes: store.schemes.filter(
        (s) => s.publication_status === 'archived'
      ).length,
      pendingUpdateCount: store.pendingUpdates.filter(
        (u) => u.status === 'pending' || u.status === 'needs_verification'
      ).length,
      unverifiedTranslationsCount: unverifiedTranslations,
      activeSourcesCount: store.sources.filter((s) => s.is_enabled).length,
      failingSourcesCount: store.sources.filter((s) => Boolean(s.last_error))
        .length,
      registeredFarmersCount: store.users.filter((u) => u.role === 'farmer')
        .length,
      lastSyncJobAt: latestJob?.finished_at ?? latestJob?.started_at ?? null,
      lastSyncStatus: latestJob?.status ?? null,
    };
  }

  async upsertScheme(payload: SchemeUpsertPayload): Promise<Scheme> {
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(
      actor,
      ['scheme_editor', 'admin', 'super_admin'],
      'upsert scheme'
    );

    const now = new Date().toISOString();
    const existingIndex = payload.id
      ? store.schemes.findIndex((s) => s.id === payload.id)
      : store.schemes.findIndex((s) => s.slug === payload.slug);

    const {
      benefits,
      eligibility_rules,
      documents,
      application_steps,
      faqs,
      source_evidence,
      change_summary,
      ...corePayload
    } = payload;

    if (existingIndex >= 0) {
      const existing = store.schemes[existingIndex];
      const schemeId = existing.id;
      const nextVersion = existing.current_version + 1;
      const updated: Scheme = {
        ...existing,
        ...corePayload,
        benefits:
          (hydrateChildrenWithSchemeId(
            benefits,
            schemeId,
            'ben'
          ) as SchemeBenefit[] | undefined) ?? existing.benefits,
        eligibility_rules:
          (hydrateChildrenWithSchemeId(
            eligibility_rules,
            schemeId,
            'rule'
          ) as SchemeEligibilityRule[] | undefined) ??
          existing.eligibility_rules,
        documents:
          (hydrateChildrenWithSchemeId(
            documents,
            schemeId,
            'doc'
          ) as SchemeDocument[] | undefined) ?? existing.documents,
        application_steps:
          (hydrateChildrenWithSchemeId(
            application_steps,
            schemeId,
            'step'
          ) as SchemeApplicationStep[] | undefined) ??
          existing.application_steps,
        faqs:
          (hydrateChildrenWithSchemeId(faqs, schemeId, 'faq') as
            | SchemeFaq[]
            | undefined) ?? existing.faqs,
        source_evidence:
          (hydrateChildrenWithSchemeId(
            source_evidence,
            schemeId,
            'ev'
          ) as SourceEvidence[] | undefined) ?? existing.source_evidence,
        current_version: nextVersion,
        last_content_updated_at: now,
        updated_at: now,
      };
      store.schemes[existingIndex] = updated;
      appendSchemeVersion(
        store,
        updated,
        actor.profile.id,
        change_summary?.trim() || `Updated scheme "${updated.display_name}".`
      );
      appendAuditLog(
        store,
        actor,
        'scheme_updated',
        'schemes',
        updated.id,
        `Updated scheme "${updated.display_name}" (v${nextVersion}).`
      );
      writeStore(store);
      return updated;
    }

    const schemeId = corePayload.id ?? `demo-scheme-${Date.now()}`;
    const created: Scheme = {
      id: schemeId,
      slug: corePayload.slug,
      official_name: corePayload.official_name,
      display_name: corePayload.display_name,
      government_type: corePayload.government_type,
      implementing_department: corePayload.implementing_department,
      country: corePayload.country ?? 'India',
      is_featured: corePayload.is_featured ?? false,
      is_demo_sample: corePayload.is_demo_sample ?? true,
      categories: corePayload.categories ?? ['financial_assistance'],
      state_codes: corePayload.state_codes ?? ['AP'],
      district_codes: corePayload.district_codes ?? [],
      crop_applicability: corePayload.crop_applicability ?? ['All Crops'],
      application_method: corePayload.application_method ?? 'online',
      application_url: corePayload.application_url ?? null,
      guidelines_url: corePayload.guidelines_url ?? null,
      application_start_date: corePayload.application_start_date ?? null,
      application_deadline: corePayload.application_deadline ?? null,
      application_status:
        corePayload.application_status ?? 'verification_required',
      verification_status:
        corePayload.verification_status ?? 'pending_review',
      publication_status: corePayload.publication_status ?? 'draft',
      effective_date: corePayload.effective_date ?? null,
      last_content_updated_at: now,
      current_version: 1,
      created_at: now,
      updated_at: now,
      translations: {},
      benefits:
        (hydrateChildrenWithSchemeId(benefits, schemeId, 'ben') as
          | SchemeBenefit[]
          | undefined) ?? [],
      eligibility_rules:
        (hydrateChildrenWithSchemeId(eligibility_rules, schemeId, 'rule') as
          | SchemeEligibilityRule[]
          | undefined) ?? [],
      documents:
        (hydrateChildrenWithSchemeId(documents, schemeId, 'doc') as
          | SchemeDocument[]
          | undefined) ?? [],
      application_steps:
        (hydrateChildrenWithSchemeId(application_steps, schemeId, 'step') as
          | SchemeApplicationStep[]
          | undefined) ?? [],
      faqs:
        (hydrateChildrenWithSchemeId(faqs, schemeId, 'faq') as
          | SchemeFaq[]
          | undefined) ?? [],
      source_evidence:
        (hydrateChildrenWithSchemeId(source_evidence, schemeId, 'ev') as
          | SourceEvidence[]
          | undefined) ?? [],
    };

    store.schemes.unshift(created);
    appendSchemeVersion(
      store,
      created,
      actor.profile.id,
      change_summary?.trim() || `Created draft scheme "${created.display_name}".`
    );
    appendAuditLog(
      store,
      actor,
      'scheme_created',
      'schemes',
      created.id,
      `Created draft scheme "${created.display_name}".`
    );
    writeStore(store);
    return created;
  }

  async publishSchemeWithValidation(schemeId: string): Promise<Scheme> {
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(
      actor,
      ['scheme_editor', 'admin', 'super_admin'],
      'publish scheme'
    );

    const scheme = store.schemes.find((s) => s.id === schemeId);
    if (!scheme) {
      throw new Error(`Scheme not found: ${schemeId}`);
    }

    const hasTitle = Boolean(
      scheme.display_name.trim() || scheme.official_name.trim()
    );
    const hasDepartment = Boolean(scheme.implementing_department.trim());
    const hasOfficialReference = Boolean(
      scheme.guidelines_url?.trim() ||
        scheme.application_url?.trim() ||
        (scheme.source_evidence && scheme.source_evidence.length > 0)
    );

    if (!hasTitle || !hasDepartment || !hasOfficialReference) {
      throw new Error(
        'Cannot publish scheme: title, implementing department, and at least one official reference (guidelines URL, application URL, or source evidence) are required.'
      );
    }

    const now = new Date().toISOString();
    scheme.publication_status = 'published';
    scheme.archived_at = null;
    if (!scheme.is_demo_sample) {
      scheme.verification_status = 'verified';
    }
    scheme.last_verified_at = scheme.last_verified_at ?? now;
    scheme.last_content_updated_at = now;
    scheme.updated_at = now;
    scheme.current_version += 1;

    appendSchemeVersion(
      store,
      scheme,
      actor.profile.id,
      'Published after editorial validation.'
    );
    appendAuditLog(
      store,
      actor,
      'scheme_published',
      'schemes',
      scheme.id,
      `Published scheme "${scheme.display_name}" (v${scheme.current_version}).`
    );
    writeStore(store);
    return scheme;
  }

  async archiveScheme(schemeId: string): Promise<Scheme> {
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(
      actor,
      ['scheme_editor', 'admin', 'super_admin'],
      'archive scheme'
    );

    const scheme = store.schemes.find((s) => s.id === schemeId);
    if (!scheme) {
      throw new Error(`Scheme not found: ${schemeId}`);
    }

    const now = new Date().toISOString();
    scheme.publication_status = 'archived';
    scheme.archived_at = now;
    scheme.updated_at = now;
    scheme.current_version += 1;

    appendSchemeVersion(
      store,
      scheme,
      actor.profile.id,
      'Archived scheme.'
    );
    appendAuditLog(
      store,
      actor,
      'scheme_archived',
      'schemes',
      scheme.id,
      `Archived scheme "${scheme.display_name}".`
    );
    writeStore(store);
    return scheme;
  }

  async listSchemeVersions(schemeId?: string): Promise<SchemeVersion[]> {
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(
      actor,
      ['scheme_editor', 'admin', 'super_admin'],
      'view scheme versions'
    );

    const filtered = schemeId
      ? store.schemeVersions.filter((v) => v.scheme_id === schemeId)
      : store.schemeVersions;

    return [...filtered].sort((a, b) =>
      b.created_at.localeCompare(a.created_at)
    );
  }

  async updateSchemeTranslation(
    schemeId: string,
    translation: Omit<SchemeTranslation, 'id' | 'scheme_id'>
  ): Promise<SchemeTranslation> {
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(
      actor,
      ['scheme_editor', 'admin', 'super_admin'],
      'update scheme translation'
    );

    const scheme = store.schemes.find((s) => s.id === schemeId);
    if (!scheme) {
      throw new Error(`Scheme not found: ${schemeId}`);
    }

    const now = new Date().toISOString();
    const nextTranslation: SchemeTranslation = {
      id:
        scheme.translations?.[translation.language]?.id ??
        `tr-${schemeId}-${translation.language}`,
      scheme_id: schemeId,
      ...translation,
      updated_at: now,
    };

    scheme.translations = {
      ...(scheme.translations ?? {}),
      [translation.language]: nextTranslation,
    };

    appendAuditLog(
      store,
      actor,
      'translation_updated',
      'scheme_translations',
      nextTranslation.id,
      `Updated ${translation.language.toUpperCase()} translation for "${scheme.display_name}" (${translation.translation_status}).`
    );
    writeStore(store);
    return nextTranslation;
  }

  async listPendingUpdates(
    statusFilter: UpdateReviewStatus | 'all' = 'all'
  ): Promise<PendingUpdate[]> {
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(
      actor,
      ['scheme_editor', 'admin', 'super_admin'],
      'view pending updates'
    );

    if (statusFilter === 'all') return store.pendingUpdates;
    return store.pendingUpdates.filter((u) => u.status === statusFilter);
  }

  async reviewPendingUpdate(
    pendingUpdateId: string,
    decision: 'approved' | 'rejected' | 'needs_verification',
    notes?: string
  ): Promise<PendingUpdate> {
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(
      actor,
      ['scheme_editor', 'admin', 'super_admin'],
      'review pending update'
    );

    const item = store.pendingUpdates.find((u) => u.id === pendingUpdateId);
    if (!item) {
      throw new Error(`Pending update not found: ${pendingUpdateId}`);
    }

    item.status = decision;
    item.reviewer_notes = notes ?? item.reviewer_notes;
    item.decision_by = actor.profile.id;
    item.decided_at = new Date().toISOString();
    if (item.detected_update) {
      item.detected_update.review_status = decision;
    }

    appendAuditLog(
      store,
      actor,
      `pending_update_${decision}`,
      'pending_updates',
      item.id,
      `Marked update ${item.id} as ${decision}.`
    );
    writeStore(store);
    return item;
  }

  async listPendingTranslations(): Promise<
    Array<{ scheme: Scheme; translation: SchemeTranslation }>
  > {
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(
      actor,
      ['scheme_editor', 'admin', 'super_admin'],
      'list pending translations'
    );

    const items: Array<{ scheme: Scheme; translation: SchemeTranslation }> = [];
    for (const scheme of store.schemes) {
      if (!scheme.translations) continue;
      for (const tr of Object.values(scheme.translations)) {
        if (tr && tr.translation_status !== 'verified') {
          items.push({ scheme, translation: tr });
        }
      }
    }
    return items;
  }

  async verifyTranslation(
    schemeId: string,
    language: LanguageCode,
    status: TranslationStatus
  ): Promise<SchemeTranslation> {
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(
      actor,
      ['scheme_editor', 'admin', 'super_admin'],
      'verify translation'
    );

    const scheme = store.schemes.find((s) => s.id === schemeId);
    const translation = scheme?.translations?.[language];
    if (!scheme || !translation) {
      throw new Error(`Translation not found for ${schemeId} (${language}).`);
    }

    translation.translation_status = status;
    translation.reviewed_by = actor.profile.id;
    translation.reviewed_at = new Date().toISOString();

    appendAuditLog(
      store,
      actor,
      'translation_reviewed',
      'scheme_translations',
      translation.id,
      `Set ${language.toUpperCase()} translation for "${scheme.display_name}" to ${status}.`
    );
    writeStore(store);
    return translation;
  }

  async listAdminActivityLogs(limit = 50): Promise<AdminActivityLog[]> {
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(
      actor,
      ['scheme_editor', 'admin', 'super_admin'],
      'view activity logs'
    );
    return store.activityLogs.slice(0, limit);
  }

  async listSystemJobLogs(limit = 30): Promise<SystemJobLog[]> {
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(
      actor,
      ['scheme_editor', 'admin', 'super_admin'],
      'view system job logs'
    );
    return store.jobLogs.slice(0, limit);
  }

  async listUsers(): Promise<AdminUserSummary[]> {
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(actor, ['admin', 'super_admin'], 'list users');
    return store.users;
  }

  async assignUserRole(userId: string, role: UserRole): Promise<void> {
    if (role === 'guest') {
      throw new Error('Cannot assign guest as a persisted user role.');
    }
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(actor, ['admin', 'super_admin'], 'assign role');

    if (
      actor.role === 'admin' &&
      (role === 'admin' || role === 'super_admin')
    ) {
      throw new Error(
        'Only Super Admins may assign admin or super_admin roles.'
      );
    }

    const target = store.users.find((u) => u.profile.id === userId);
    if (!target) {
      throw new Error(`User not found: ${userId}`);
    }

    target.role = role;
    appendAuditLog(
      store,
      actor,
      'user_role_assigned',
      'user_roles',
      userId,
      `Assigned role ${role} to ${target.profile.display_name}.`
    );
    writeStore(store);
  }

  async setUserAccountStatus(
    userId: string,
    status: AccountStatus
  ): Promise<void> {
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(actor, ['admin', 'super_admin'], 'change user status');

    if (actor.profile.id === userId) {
      throw new Error('Administrators cannot suspend their own account.');
    }

    const target = store.users.find((u) => u.profile.id === userId);
    if (!target) {
      throw new Error(`User not found: ${userId}`);
    }
    if (target.role === 'super_admin' && actor.role !== 'super_admin') {
      throw new Error('Only Super Admins can modify another Super Admin.');
    }

    target.account_status = status;
    target.profile.account_status = status;
    appendAuditLog(
      store,
      actor,
      'user_status_changed',
      'profiles',
      userId,
      `Updated account status of ${target.profile.display_name} to ${status}.`
    );
    writeStore(store);
  }

  async initiateUserDeletion(userId: string): Promise<void> {
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(actor, ['super_admin'], 'initiate user deletion');

    if (actor.profile.id === userId) {
      throw new Error('Super Admins cannot initiate deletion of themselves.');
    }

    const target = store.users.find((u) => u.profile.id === userId);
    if (!target) {
      throw new Error(`User not found: ${userId}`);
    }

    if (target.role === 'super_admin') {
      const activeSuperAdmins = store.users.filter(
        (u) => u.role === 'super_admin' && u.account_status === 'active'
      );
      if (activeSuperAdmins.length <= 1) {
        throw new Error(
          'Cannot initiate deletion of the final active Super Admin.'
        );
      }
    }

    target.account_status = 'pending_deletion';
    target.profile.account_status = 'pending_deletion';
    appendAuditLog(
      store,
      actor,
      'user_deletion_initiated',
      'profiles',
      userId,
      `Super Admin initiated deletion for ${target.profile.display_name}.`
    );
    writeStore(store);
  }

  async upsertGovernmentSource(
    source: Omit<GovernmentSource, 'id'> & { id?: string }
  ): Promise<GovernmentSource> {
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(actor, ['admin', 'super_admin'], 'upsert government source');

    const existingIndex = source.id
      ? store.sources.findIndex((s) => s.id === source.id)
      : store.sources.findIndex((s) => s.connector_key === source.connector_key);

    if (existingIndex >= 0) {
      const updated: GovernmentSource = {
        ...store.sources[existingIndex],
        ...source,
        id: store.sources[existingIndex].id,
      };
      store.sources[existingIndex] = updated;
      appendAuditLog(
        store,
        actor,
        'source_updated',
        'government_sources',
        updated.id,
        `Updated government source ${updated.name}.`
      );
      writeStore(store);
      return updated;
    }

    const created: GovernmentSource = {
      ...source,
      id: source.id ?? `src-${Date.now()}`,
    };
    store.sources.push(created);
    appendAuditLog(
      store,
      actor,
      'source_created',
      'government_sources',
      created.id,
      `Added government source ${created.name}.`
    );
    writeStore(store);
    return created;
  }

  async toggleSourceEnabled(
    sourceId: string,
    isEnabled: boolean
  ): Promise<GovernmentSource> {
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(actor, ['admin', 'super_admin'], 'toggle government source');

    const source = store.sources.find((s) => s.id === sourceId);
    if (!source) {
      throw new Error(`Source not found: ${sourceId}`);
    }

    source.is_enabled = isEnabled;
    appendAuditLog(
      store,
      actor,
      'source_toggled',
      'government_sources',
      sourceId,
      `${isEnabled ? 'Enabled' : 'Disabled'} source ${source.name}.`
    );
    writeStore(store);
    return source;
  }

  async triggerManualSync(sourceId?: string): Promise<SystemJobLog> {
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(
      actor,
      ['scheme_editor', 'admin', 'super_admin'],
      'trigger manual sync'
    );

    const targets = sourceId
      ? store.sources.filter((s) => s.id === sourceId)
      : store.sources.filter((s) => s.is_enabled);

    if (sourceId && targets.length === 0) {
      throw new Error(`Government source not found: ${sourceId}`);
    }

    const now = new Date().toISOString();
    for (const src of targets) {
      src.last_checked_at = now;
      src.last_succeeded_at = now;
      src.last_error = null;
    }

    const job: SystemJobLog = {
      id: `job-${Date.now()}`,
      job_name: sourceId
        ? 'manual_source_sync_dry_run'
        : 'manual_full_sync_dry_run',
      triggered_by: actor.profile.id,
      status: 'succeeded',
      started_at: now,
      finished_at: now,
      records_checked: targets.length,
      updates_detected: 0,
      details: {
        mode: 'demo_dry_run',
        sourceIds: targets.map((t) => t.id),
      },
    };

    store.jobLogs.unshift(job);
    appendAuditLog(
      store,
      actor,
      'manual_sync_triggered',
      'system_job_logs',
      job.id,
      `Triggered demo dry-run check across ${targets.length} source(s).`
    );
    writeStore(store);
    return job;
  }

  async upsertGlossaryTerm(
    entry: Omit<TerminologyGlossaryEntry, 'id'> & { id?: string }
  ): Promise<TerminologyGlossaryEntry> {
    const store = readStore();
    const actor = requireCurrentUser(store);
    assertRole(
      actor,
      ['scheme_editor', 'admin', 'super_admin'],
      'upsert glossary term'
    );

    const existingIndex = entry.id
      ? store.glossary.findIndex((g) => g.id === entry.id)
      : store.glossary.findIndex((g) => g.term_key === entry.term_key);

    if (existingIndex >= 0) {
      const updated: TerminologyGlossaryEntry = {
        ...store.glossary[existingIndex],
        ...entry,
        id: store.glossary[existingIndex].id,
      };
      store.glossary[existingIndex] = updated;
      writeStore(store);
      return updated;
    }

    const created: TerminologyGlossaryEntry = {
      ...entry,
      id: entry.id ?? `gl-${Date.now()}`,
    };
    store.glossary.push(created);
    writeStore(store);
    return created;
  }
}

export const demoDataProvider = new DemoDataProvider();
