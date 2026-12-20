// =============================================================================
// Rythu Sahayam (రైతు సహాయం) — Supabase Production DataProvider
// Queries RLS-protected PostgreSQL tables and audited Supabase RPCs.
// =============================================================================

import { envConfig } from '../config/env';
import { DEFAULT_DISTRICT_CODE, DEFAULT_STATE_CODE } from '../config/locations';
import { requireSupabaseClient } from '../integrations/supabase/client';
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
  SchemeCategory,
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

interface RawSchemeRow {
  id: string;
  slug: string;
  official_name: string;
  display_name: string;
  government_type: Scheme['government_type'];
  implementing_department: string;
  country: string;
  is_featured: boolean;
  is_demo_sample: boolean;
  crop_applicability: string[] | null;
  application_method: Scheme['application_method'];
  application_url: string | null;
  guidelines_url: string | null;
  application_start_date: string | null;
  application_deadline: string | null;
  application_status: Scheme['application_status'];
  source_publication_date: string | null;
  effective_date: string | null;
  last_checked_at: string | null;
  last_fetched_at: string | null;
  last_verified_at: string | null;
  last_content_updated_at: string | null;
  verification_status: Scheme['verification_status'];
  publication_status: Scheme['publication_status'];
  current_version: number;
  archived_at: string | null;
  created_at?: string;
  updated_at?: string;
  scheme_translations?: SchemeTranslation[];
  scheme_benefits?: SchemeBenefit[];
  scheme_eligibility_rules?: SchemeEligibilityRule[];
  scheme_documents?: SchemeDocument[];
  scheme_application_steps?: SchemeApplicationStep[];
  scheme_faqs?: SchemeFaq[];
  scheme_source_evidence?: SourceEvidence[];
  scheme_category_links?: Array<{
    scheme_categories?: { code: string } | null;
  }>;
  scheme_state_links?: Array<{
    scheme_states?: { code: string } | null;
  }>;
  scheme_district_links?: Array<{
    scheme_districts?: { code: string } | null;
  }>;
}

function hydrateSchemeRow(row: RawSchemeRow): Scheme {
  const translations: Partial<Record<LanguageCode, SchemeTranslation>> = {};
  for (const tr of row.scheme_translations ?? []) {
    translations[tr.language] = tr;
  }

  const categories = (row.scheme_category_links ?? [])
    .map((link) => link.scheme_categories?.code as SchemeCategory | undefined)
    .filter((code): code is SchemeCategory => Boolean(code));

  const stateCodes = (row.scheme_state_links ?? [])
    .map((link) => link.scheme_states?.code)
    .filter((code): code is string => Boolean(code));

  const districtCodes = (row.scheme_district_links ?? [])
    .map((link) => link.scheme_districts?.code)
    .filter((code): code is string => Boolean(code));

  return {
    id: row.id,
    slug: row.slug,
    official_name: row.official_name,
    display_name: row.display_name,
    government_type: row.government_type,
    implementing_department: row.implementing_department,
    country: row.country,
    is_featured: row.is_featured,
    is_demo_sample: row.is_demo_sample,
    categories,
    state_codes: stateCodes.length > 0 ? stateCodes : ['ALL'],
    district_codes: districtCodes,
    crop_applicability: row.crop_applicability ?? [],
    application_method: row.application_method,
    application_url: row.application_url,
    guidelines_url: row.guidelines_url,
    application_start_date: row.application_start_date,
    application_deadline: row.application_deadline,
    application_status: row.application_status,
    source_publication_date: row.source_publication_date,
    effective_date: row.effective_date,
    last_checked_at: row.last_checked_at,
    last_fetched_at: row.last_fetched_at,
    last_verified_at: row.last_verified_at,
    last_content_updated_at: row.last_content_updated_at,
    verification_status: row.verification_status,
    publication_status: row.publication_status,
    current_version: row.current_version,
    archived_at: row.archived_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
    translations,
    benefits: [...(row.scheme_benefits ?? [])].sort(
      (a, b) => a.sort_order - b.sort_order
    ),
    eligibility_rules: [...(row.scheme_eligibility_rules ?? [])].sort(
      (a, b) => a.sort_order - b.sort_order
    ),
    documents: [...(row.scheme_documents ?? [])].sort(
      (a, b) => a.sort_order - b.sort_order
    ),
    application_steps: [...(row.scheme_application_steps ?? [])].sort(
      (a, b) => a.step_number - b.step_number
    ),
    faqs: [...(row.scheme_faqs ?? [])].sort(
      (a, b) => a.sort_order - b.sort_order
    ),
    source_evidence: row.scheme_source_evidence ?? [],
  };
}

const SCHEME_SELECT = `
  *,
  scheme_translations(*),
  scheme_benefits(*),
  scheme_eligibility_rules(*),
  scheme_documents(*),
  scheme_application_steps(*),
  scheme_faqs(*),
  scheme_source_evidence(*),
  scheme_category_links(scheme_categories(code)),
  scheme_state_links(scheme_states(code)),
  scheme_district_links(scheme_districts(code))
`;

function mapDbReliabilityTier(raw: unknown): 1 | 2 | 3 {
  if (raw === 2 || raw === '2' || raw === 'tier_2_aggregator') return 2;
  if (raw === 3 || raw === '3' || raw === 'tier_3_advisory') return 3;
  return 1;
}

function toDbReliabilityTier(tier: 1 | 2 | 3): string {
  if (tier === 2) return 'tier_2_aggregator';
  if (tier === 3) return 'tier_3_advisory';
  return 'tier_1_official';
}

function hydrateGovernmentSourceRow(
  row: Record<string, unknown>
): GovernmentSource {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    domain: String(row.domain ?? ''),
    base_url: String(row.base_url ?? ''),
    source_type: (row.source_type as GovernmentSource['source_type']) ?? 'html_portal',
    categories: Array.isArray(row.categories)
      ? row.categories.map(String)
      : [],
    connector_key: String(row.connector_key ?? ''),
    reliability_tier: mapDbReliabilityTier(row.reliability_tier),
    fetch_frequency_hours: Number(row.fetch_frequency_hours ?? 24),
    is_enabled: Boolean(row.is_enabled),
    last_checked_at: (row.last_checked_at as string | null | undefined) ?? null,
    last_succeeded_at:
      (row.last_succeeded_at as string | null | undefined) ?? null,
    last_failed_at: (row.last_failed_at as string | null | undefined) ?? null,
    last_error: (row.last_error as string | null | undefined) ?? null,
  };
}

export class SupabaseDataProvider implements DataProvider {
  public readonly mode = 'production' as const;
  private cachedPublishedSchemes: { items: Scheme[]; fetchedAt: number } | null =
    null;
  private publishedSchemesInFlight: Promise<Scheme[]> | null = null;
  private static readonly PUBLISHED_CACHE_TTL_MS = 60_000;

  private invalidatePublishedCache(): void {
    this.cachedPublishedSchemes = null;
    this.publishedSchemesInFlight = null;
  }

  private async getPublishedSchemesCached(): Promise<Scheme[]> {
    const now = Date.now();
    if (
      this.cachedPublishedSchemes &&
      now - this.cachedPublishedSchemes.fetchedAt <
        SupabaseDataProvider.PUBLISHED_CACHE_TTL_MS
    ) {
      return this.cachedPublishedSchemes.items;
    }

    if (this.publishedSchemesInFlight) {
      return this.publishedSchemesInFlight;
    }

    const client = requireSupabaseClient();
    const requestPromise = (async () => {
      const { data, error } = await client
        .from('schemes')
        .select(SCHEME_SELECT)
        .eq('publication_status', 'published');
      if (error) throw new Error(error.message);
      const hydrated = ((data ?? []) as RawSchemeRow[]).map(hydrateSchemeRow);
      this.cachedPublishedSchemes = {
        items: hydrated,
        fetchedAt: Date.now(),
      };
      return hydrated;
    })();

    this.publishedSchemesInFlight = requestPromise;
    try {
      return await requestPromise;
    } finally {
      if (this.publishedSchemesInFlight === requestPromise) {
        this.publishedSchemesInFlight = null;
      }
    }
  }

  async getHealthSummary(): Promise<DatabaseHealthSummary> {
    const client = requireSupabaseClient();
    const started = performance.now();
    const { data, error } = await client.rpc('get_public_health_summary');
    const latencyMs = Math.round(performance.now() - started);

    if (error) {
      return {
        mode: 'production',
        isSupabaseConfigured: true,
        isReachable: false,
        latencyMs,
        checkedAt: new Date().toISOString(),
        publishedSchemeCount: 0,
        activeSourceCount: 0,
        message: error.message,
      };
    }

    const summary = (data ?? {}) as {
      published_schemes_count?: number;
      enabled_sources_count?: number;
    };

    return {
      mode: 'production',
      isSupabaseConfigured: true,
      isReachable: true,
      latencyMs,
      checkedAt: new Date().toISOString(),
      publishedSchemeCount: summary.published_schemes_count ?? 0,
      activeSourceCount: summary.enabled_sources_count ?? 0,
      message: 'Connected to Supabase PostgreSQL.',
    };
  }

  async getGlossaryTerms(): Promise<TerminologyGlossaryEntry[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('terminology_glossary')
      .select('*')
      .order('term_key', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as TerminologyGlossaryEntry[];
  }

  async getGovernmentSources(): Promise<GovernmentSource[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('government_sources')
      .select('*')
      .order('reliability_tier', { ascending: true });
    if (error) throw new Error(error.message);
    return ((data ?? []) as Array<Record<string, unknown>>).map(
      hydrateGovernmentSourceRow
    );
  }

  async listSchemes(
    params: SchemeFilterParams = {}
  ): Promise<PaginatedResult<Scheme>> {
    const client = requireSupabaseClient();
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

    let schemes: Scheme[];
    if (!includeDrafts) {
      schemes = await this.getPublishedSchemesCached();
    } else {
      const req = client.from('schemes').select(SCHEME_SELECT);
      const { data, error } = await req;
      if (error) throw new Error(error.message);
      schemes = ((data ?? []) as RawSchemeRow[]).map(hydrateSchemeRow);
    }

    schemes = schemes.filter((s) => {
      if (featuredOnly && !s.is_featured) return false;
      if (governmentType !== 'all' && s.government_type !== governmentType) {
        return false;
      }
      if (
        applicationStatus !== 'all' &&
        s.application_status !== applicationStatus
      ) {
        return false;
      }
      if (disasterOnly && !s.categories.includes('disaster_relief')) {
        return false;
      }
      if (category !== 'all' && !s.categories.includes(category)) return false;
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
      if (query.trim()) {
        return scoreSchemeForQuery(s, query) > 0;
      }
      return true;
    });

    if (query.trim()) {
      schemes = filterAndRankSchemes(schemes, query);
    } else {
      schemes.sort((a, b) => {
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
    const total = schemes.length;
    const totalPages = Math.max(1, Math.ceil(total / safePageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const start = (safePage - 1) * safePageSize;

    return {
      items: schemes.slice(start, start + safePageSize),
      total,
      page: safePage,
      pageSize: safePageSize,
      totalPages,
    };
  }

  async getFeaturedSchemes(limit = 3): Promise<Scheme[]> {
    const res = await this.listSchemes({
      featuredOnly: true,
      page: 1,
      pageSize: limit,
    });
    return res.items;
  }

  async getRecentlyUpdatedSchemes(limit = 3): Promise<Scheme[]> {
    const res = await this.listSchemes({
      sortBy: 'recently_updated',
      page: 1,
      pageSize: limit,
    });
    return res.items;
  }

  async getDisasterSchemes(
    stateCode?: string,
    districtCode?: string
  ): Promise<Scheme[]> {
    const res = await this.listSchemes({
      disasterOnly: true,
      stateCode,
      districtCode,
      page: 1,
      pageSize: 50,
    });
    return res.items;
  }

  async getSchemeBySlug(
    slug: string,
    includeDrafts = false
  ): Promise<Scheme | null> {
    const client = requireSupabaseClient();
    let req = client.from('schemes').select(SCHEME_SELECT).eq('slug', slug);
    if (!includeDrafts) {
      req = req.eq('publication_status', 'published');
    }
    const { data, error } = await req.maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    return hydrateSchemeRow(data as RawSchemeRow);
  }

  async getSchemeById(id: string): Promise<Scheme | null> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('schemes')
      .select(SCHEME_SELECT)
      .eq('id', id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    return hydrateSchemeRow(data as RawSchemeRow);
  }

  async evaluateEligibility(
    input: EligibilityProfileInput
  ): Promise<EligibilityEvaluationResult[]> {
    const res = await this.listSchemes({ page: 1, pageSize: 200 });
    return evaluateAllSchemes(res.items, input);
  }

  async getSession(): Promise<AuthSession | null> {
    const client = requireSupabaseClient();
    const { data: authData, error } = await client.auth.getSession();
    if (error || !authData.session) return null;

    const user = authData.session.user;
    const [{ data: profileData }, { data: roleData }, { data: prefsData }] =
      await Promise.all([
        client.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        client
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id)
          .maybeSingle(),
        client
          .from('user_preferences')
          .select('farmer_category')
          .eq('user_id', user.id)
          .maybeSingle(),
      ]);

    const role = (roleData?.role as UserRole | undefined) ?? 'farmer';
    const rawProfile = profileData as Partial<UserProfile> | null;
    const profile: UserProfile = {
      id: user.id,
      display_name:
        rawProfile?.display_name ??
        (user.user_metadata?.display_name as string | undefined) ??
        user.email ??
        user.phone ??
        'Farmer',
      email: rawProfile?.email ?? user.email ?? null,
      phone: rawProfile?.phone ?? user.phone ?? null,
      preferred_language: rawProfile?.preferred_language ?? 'te',
      state_code: rawProfile?.state_code ?? DEFAULT_STATE_CODE,
      district_code: rawProfile?.district_code ?? DEFAULT_DISTRICT_CODE,
      primary_crops: rawProfile?.primary_crops ?? [],
      landholding_category:
        rawProfile?.landholding_category ??
        (prefsData?.farmer_category as UserProfile['landholding_category']) ??
        null,
      account_status: rawProfile?.account_status ?? 'active',
      created_at: rawProfile?.created_at ?? user.created_at,
      updated_at: rawProfile?.updated_at,
    };

    return {
      userId: user.id,
      email: user.email ?? null,
      phone: user.phone ?? null,
      role,
      profile,
      expiresAt: authData.session.expires_at
        ? new Date(authData.session.expires_at * 1000).toISOString()
        : null,
      isDemoSession: false,
    };
  }

  async signIn(credentials: SignInCredentials): Promise<AuthSession> {
    const client = requireSupabaseClient();
    if ('phone' in credentials) {
      const normalizedPhone = normalizeIndianPhone(credentials.phone);
      const { error } = await client.auth.signInWithPassword({
        phone: normalizedPhone,
        password: credentials.password,
      });
      if (error) {
        if (
          error.message.toLowerCase().includes('phone') ||
          error.message.toLowerCase().includes('disabled')
        ) {
          throw new Error(
            `Phone login is not enabled in Supabase Auth settings (${error.message}). Enable Phone provider in Supabase Dashboard → Authentication → Providers → Phone, or sign in with Email below.`
          );
        }
        throw new Error(error.message);
      }
    } else {
      const { error } = await client.auth.signInWithPassword({
        email: credentials.email.trim(),
        password: credentials.password,
      });
      if (error) throw new Error(error.message);
    }

    const session = await this.getSession();
    if (!session) {
      throw new Error('Signed in, but failed to retrieve user profile.');
    }
    return session;
  }

  async requestPhoneOtp(phone: string): Promise<PhoneOtpRequestResult> {
    const client = requireSupabaseClient();
    const normalizedPhone = normalizeIndianPhone(phone);
    const { error } = await client.auth.signInWithOtp({
      phone: normalizedPhone,
    });
    if (error) {
      if (
        error.message.toLowerCase().includes('phone') ||
        error.message.toLowerCase().includes('sms') ||
        error.message.toLowerCase().includes('provider') ||
        error.message.toLowerCase().includes('twilio')
      ) {
        throw new Error(
          `SMS OTP is not currently configured on this Supabase project (${error.message}). Enable Phone + SMS Provider (or Test Phone Numbers) in Supabase Dashboard → Authentication → Providers → Phone.`
        );
      }
      throw new Error(error.message);
    }

    return {
      message: `A 6-digit verification code has been sent via SMS to ${normalizedPhone}.`,
    };
  }

  async verifyPhoneOtp(phone: string, otp: string): Promise<AuthSession> {
    const client = requireSupabaseClient();
    const normalizedPhone = normalizeIndianPhone(phone);
    const { error } = await client.auth.verifyOtp({
      phone: normalizedPhone,
      token: otp.trim(),
      type: 'sms',
    });
    if (error) throw new Error(error.message);

    const session = await this.getSession();
    if (!session) {
      throw new Error('OTP verified, but failed to load user profile.');
    }
    return session;
  }

  async signInWithGoogle(): Promise<void> {
    if (!envConfig.enableGoogleAuth) {
      throw new Error(
        'Google OAuth is disabled (VITE_ENABLE_GOOGLE_AUTH=false).'
      );
    }
    const client = requireSupabaseClient();
    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });
    if (error) throw new Error(error.message);
  }

  async signUpWithVerification(
    input: SignUpInput
  ): Promise<SignUpVerificationResult> {
    const client = requireSupabaseClient();
    const trimmedEmail = input.email?.trim() || '';
    const normalizedPhone = input.phone?.trim()
      ? normalizeIndianPhone(input.phone)
      : undefined;

    if (!trimmedEmail && !normalizedPhone) {
      throw new Error(
        'Please provide a mobile number or an email address to register.'
      );
    }

    const metadata = {
      display_name: input.display_name.trim(),
      phone: normalizedPhone ?? null,
      preferred_language: input.preferred_language ?? 'te',
      state_code: input.state_code ?? DEFAULT_STATE_CODE,
      district_code: input.district_code ?? DEFAULT_DISTRICT_CODE,
      primary_crops: input.primary_crops ?? [],
      landholding_category: input.landholding_category ?? null,
    };

    const { data, error } = normalizedPhone
      ? await client.auth.signUp({
          phone: normalizedPhone,
          password: input.password,
          options: { data: metadata },
        })
      : await client.auth.signUp({
          email: trimmedEmail,
          password: input.password,
          options: { data: metadata },
        });

    if (error) {
      if (
        normalizedPhone &&
        (error.message.toLowerCase().includes('phone') ||
          error.message.toLowerCase().includes('sms') ||
          error.message.toLowerCase().includes('provider') ||
          error.message.toLowerCase().includes('twilio'))
      ) {
        throw new Error(
          `Phone signup/SMS is not configured in Supabase Auth (${error.message}). Enable Phone provider + SMS / Test OTP in Supabase Dashboard → Authentication → Providers → Phone, or register with Email below.`
        );
      }
      throw new Error(error.message);
    }

    if (data.session) {
      const session = await this.getSession();
      if (!session) {
        throw new Error('Account created, please sign in.');
      }
      return {
        status: 'authenticated',
        session,
        phone: normalizedPhone,
      };
    }

    if (normalizedPhone) {
      return {
        status: 'otp_required',
        session: null,
        phone: normalizedPhone,
        message: `Enter the 6-digit OTP sent to ${normalizedPhone} to complete your registration.`,
      };
    }

    return {
      status: 'email_confirmation_required',
      session: null,
      message:
        'Registration succeeded! Please check your email inbox and click the confirmation link before signing in.',
    };
  }

  async signUp(input: SignUpInput): Promise<AuthSession> {
    const res = await this.signUpWithVerification(input);
    if (!res.session) {
      throw new Error(
        res.message ??
          'Verification required before signing in.'
      );
    }
    return res.session;
  }

  async signOut(): Promise<void> {
    const client = requireSupabaseClient();
    const { error } = await client.auth.signOut();
    if (error) throw new Error(error.message);
  }

  async requestPasswordReset(email: string): Promise<{ message: string }> {
    const client = requireSupabaseClient();
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/login`,
    });
    if (error) throw new Error(error.message);
    return {
      message: 'Password reset instructions have been sent to your email.',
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
    const client = requireSupabaseClient();
    const session = await this.getSession();
    if (!session) throw new Error('Authentication required.');

    const normalizedPhone =
      patch.phone !== undefined
        ? patch.phone
          ? normalizeIndianPhone(patch.phone)
          : null
        : undefined;

    const { landholding_category, ...coreFields } = patch;
    const profilePayload: Record<string, unknown> = {
      ...coreFields,
      ...(normalizedPhone !== undefined ? { phone: normalizedPhone } : {}),
    };

    if (landholding_category !== undefined) {
      profilePayload.landholding_category = landholding_category;
      await client.from('user_preferences').upsert({
        user_id: session.userId,
        farmer_category: landholding_category,
      });
    }

    let { data, error } = await client
      .from('profiles')
      .update(profilePayload)
      .eq('id', session.userId)
      .select('*')
      .single();

    // Defensive fallback if database has not yet applied 0006 landholding_category migration
    if (
      error &&
      landholding_category !== undefined &&
      error.message.toLowerCase().includes('landholding_category')
    ) {
      const { landholding_category: _omitted, ...fallbackPayload } =
        profilePayload;
      const retry = await client
        .from('profiles')
        .update(fallbackPayload)
        .eq('id', session.userId)
        .select('*')
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error) throw new Error(error.message);
    return {
      ...(data as UserProfile),
      landholding_category:
        (data as UserProfile).landholding_category ??
        landholding_category ??
        session.profile.landholding_category ??
        null,
    };
  }

  async getUserPreferences(): Promise<UserPreferences | null> {
    const client = requireSupabaseClient();
    const session = await this.getSession();
    if (!session) return null;

    const { data, error } = await client
      .from('user_preferences')
      .select('*')
      .eq('user_id', session.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as UserPreferences | null) ?? null;
  }

  async updateUserPreferences(
    patch: Partial<Omit<UserPreferences, 'user_id' | 'updated_at'>>
  ): Promise<UserPreferences> {
    const client = requireSupabaseClient();
    const session = await this.getSession();
    if (!session) throw new Error('Authentication required.');

    const { data, error } = await client
      .from('user_preferences')
      .upsert({
        user_id: session.userId,
        ...patch,
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as UserPreferences;
  }

  async recordRecentlyViewed(schemeId: string): Promise<void> {
    const prefs = await this.getUserPreferences();
    if (!prefs || !prefs.track_recently_viewed) return;
    const nextIds = [
      schemeId,
      ...(prefs.recently_viewed_scheme_ids ?? []).filter(
        (id) => id !== schemeId
      ),
    ].slice(0, 10);
    await this.updateUserPreferences({ recently_viewed_scheme_ids: nextIds });
  }

  async getSavedSchemes(): Promise<SavedSchemeRecord[]> {
    const client = requireSupabaseClient();
    const session = await this.getSession();
    if (!session) return [];
    const { data, error } = await client
      .from('saved_schemes')
      .select('*')
      .eq('user_id', session.userId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as SavedSchemeRecord[];
  }

  async getSavedSchemesWithDetails(): Promise<
    Array<{ record: SavedSchemeRecord; scheme: Scheme }>
  > {
    const records = await this.getSavedSchemes();
    const resolved = await Promise.all(
      records.map(async (record) => {
        const scheme = await this.getSchemeById(record.scheme_id);
        return scheme ? { record, scheme } : null;
      })
    );
    return resolved.filter(
      (item): item is { record: SavedSchemeRecord; scheme: Scheme } =>
        item !== null
    );
  }

  async saveScheme(
    schemeId: string,
    notes?: string
  ): Promise<SavedSchemeRecord> {
    const client = requireSupabaseClient();
    const session = await this.getSession();
    if (!session) throw new Error('Authentication required.');

    const { data, error } = await client
      .from('saved_schemes')
      .upsert(
        {
          user_id: session.userId,
          scheme_id: schemeId,
          notes: notes ?? null,
        },
        { onConflict: 'user_id,scheme_id' }
      )
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as SavedSchemeRecord;
  }

  async unsaveScheme(schemeId: string): Promise<void> {
    const client = requireSupabaseClient();
    const session = await this.getSession();
    if (!session) throw new Error('Authentication required.');

    const { error } = await client
      .from('saved_schemes')
      .delete()
      .eq('user_id', session.userId)
      .eq('scheme_id', schemeId);
    if (error) throw new Error(error.message);
  }

  async requestAccountDeletion(): Promise<{
    status: 'pending_deletion' | 'deleted';
    message: string;
  }> {
    const client = requireSupabaseClient();
    const { data, error } = await client.functions.invoke('delete-account', {
      body: { confirm: true },
    });
    if (error) throw new Error(error.message);
    return (
      (data as { status: 'pending_deletion' | 'deleted'; message: string }) ?? {
        status: 'deleted',
        message: 'Account deletion processed.',
      }
    );
  }

  async getAdminDashboardStats(): Promise<AdminDashboardStats> {
    const client = requireSupabaseClient();
    const { data, error } = await client.rpc('admin_dashboard_stats');
    if (error) throw new Error(error.message);

    const raw = (data ?? {}) as {
      published_schemes?: number;
      draft_schemes?: number;
      archived_schemes?: number;
      pending_updates_count?: number;
      translations_awaiting_review?: number;
      enabled_sources_count?: number;
      failing_sources_count?: number;
      total_users_count?: number | null;
      recent_job_runs?: Array<{
        status?: SystemJobLog['status'];
        started_at?: string;
        finished_at?: string | null;
      }>;
    };

    const latestJob = raw.recent_job_runs?.[0];

    return {
      totalPublishedSchemes: raw.published_schemes ?? 0,
      totalDraftSchemes: raw.draft_schemes ?? 0,
      totalArchivedSchemes: raw.archived_schemes ?? 0,
      pendingUpdateCount: raw.pending_updates_count ?? 0,
      unverifiedTranslationsCount: raw.translations_awaiting_review ?? 0,
      activeSourcesCount: raw.enabled_sources_count ?? 0,
      failingSourcesCount: raw.failing_sources_count ?? 0,
      registeredFarmersCount: raw.total_users_count ?? 0,
      lastSyncJobAt: latestJob?.finished_at ?? latestJob?.started_at ?? null,
      lastSyncStatus: latestJob?.status ?? null,
    };
  }

  async upsertScheme(payload: SchemeUpsertPayload): Promise<Scheme> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('schemes')
      .upsert({
        id: payload.id,
        slug: payload.slug,
        official_name: payload.official_name,
        display_name: payload.display_name,
        government_type: payload.government_type,
        implementing_department: payload.implementing_department,
        country: payload.country ?? 'India',
        is_featured: payload.is_featured ?? false,
        is_demo_sample: payload.is_demo_sample ?? false,
        crop_applicability: payload.crop_applicability ?? [],
        application_method: payload.application_method ?? 'online',
        application_url: payload.application_url ?? null,
        guidelines_url: payload.guidelines_url ?? null,
        application_start_date: payload.application_start_date ?? null,
        application_deadline: payload.application_deadline ?? null,
        application_status:
          payload.application_status ?? 'verification_required',
        verification_status: payload.verification_status ?? 'pending_review',
        publication_status: payload.publication_status ?? 'draft',
        effective_date: payload.effective_date ?? null,
      })
      .select('id')
      .single();

    if (error) throw new Error(error.message);
    const schemeId = (data as { id: string }).id;

    if (payload.categories && payload.categories.length > 0) {
      const { data: catRows } = await client
        .from('scheme_categories')
        .select('id, code')
        .in('code', payload.categories);
      if (catRows && catRows.length > 0) {
        await client
          .from('scheme_category_links')
          .delete()
          .eq('scheme_id', schemeId);
        await client.from('scheme_category_links').insert(
          catRows.map((c: { id: string }) => ({
            scheme_id: schemeId,
            category_id: c.id,
          }))
        );
      }
    }

    if (payload.state_codes && payload.state_codes.length > 0) {
      const { data: stateRows } = await client
        .from('scheme_states')
        .select('id, code')
        .in('code', payload.state_codes);
      if (stateRows && stateRows.length > 0) {
        await client
          .from('scheme_state_links')
          .delete()
          .eq('scheme_id', schemeId);
        await client.from('scheme_state_links').insert(
          stateRows.map((st: { id: string }) => ({
            scheme_id: schemeId,
            state_id: st.id,
          }))
        );
      }
    }

    if (payload.benefits) {
      await client.from('scheme_benefits').delete().eq('scheme_id', schemeId);
      if (payload.benefits.length > 0) {
        await client.from('scheme_benefits').insert(
          payload.benefits.map((item) => ({ ...item, scheme_id: schemeId }))
        );
      }
    }

    if (payload.eligibility_rules) {
      await client
        .from('scheme_eligibility_rules')
        .delete()
        .eq('scheme_id', schemeId);
      if (payload.eligibility_rules.length > 0) {
        await client.from('scheme_eligibility_rules').insert(
          payload.eligibility_rules.map((item) => ({
            ...item,
            scheme_id: schemeId,
          }))
        );
      }
    }

    if (payload.documents) {
      await client.from('scheme_documents').delete().eq('scheme_id', schemeId);
      if (payload.documents.length > 0) {
        await client.from('scheme_documents').insert(
          payload.documents.map((item) => ({ ...item, scheme_id: schemeId }))
        );
      }
    }

    if (payload.application_steps) {
      await client
        .from('scheme_application_steps')
        .delete()
        .eq('scheme_id', schemeId);
      if (payload.application_steps.length > 0) {
        await client.from('scheme_application_steps').insert(
          payload.application_steps.map((item) => ({
            ...item,
            scheme_id: schemeId,
          }))
        );
      }
    }

    if (payload.faqs) {
      await client.from('scheme_faqs').delete().eq('scheme_id', schemeId);
      if (payload.faqs.length > 0) {
        await client.from('scheme_faqs').insert(
          payload.faqs.map((item) => ({ ...item, scheme_id: schemeId }))
        );
      }
    }

    if (payload.source_evidence && payload.source_evidence.length > 0) {
      await client
        .from('scheme_source_evidence')
        .delete()
        .eq('scheme_id', schemeId);
      await client.from('scheme_source_evidence').insert(
        payload.source_evidence.map((item) => ({
          ...item,
          scheme_id: schemeId,
        }))
      );
    }

    this.invalidatePublishedCache();
    const updated = await this.getSchemeById(schemeId);
    if (!updated) throw new Error('Failed to load updated scheme.');
    return updated;
  }

  async publishSchemeWithValidation(schemeId: string): Promise<Scheme> {
    const client = requireSupabaseClient();
    const existing = await this.getSchemeById(schemeId);
    if (!existing) throw new Error(`Scheme not found: ${schemeId}`);

    const hasTitle = Boolean(
      existing.display_name.trim() || existing.official_name.trim()
    );
    const hasDepartment = Boolean(existing.implementing_department.trim());
    const hasOfficialReference = Boolean(
      existing.guidelines_url?.trim() ||
        existing.application_url?.trim() ||
        (existing.source_evidence && existing.source_evidence.length > 0)
    );

    if (!hasTitle || !hasDepartment || !hasOfficialReference) {
      throw new Error(
        'Cannot publish scheme: title, implementing department, and an official URL or source evidence are required.'
      );
    }

    const { error } = await client.rpc('publish_scheme_with_validation', {
      p_scheme_id: schemeId,
      p_change_summary: 'Published after editorial verification',
    });
    if (error) throw new Error(error.message);
    this.invalidatePublishedCache();

    const published = await this.getSchemeById(schemeId);
    if (!published) throw new Error('Failed to load published scheme.');
    return published;
  }

  async archiveScheme(schemeId: string): Promise<Scheme> {
    const client = requireSupabaseClient();
    const { error } = await client
      .from('schemes')
      .update({
        publication_status: 'archived',
        archived_at: new Date().toISOString(),
      })
      .eq('id', schemeId);
    if (error) throw new Error(error.message);

    await client.rpc('log_admin_action', {
      p_action_type: 'archive_scheme',
      p_target_table: 'schemes',
      p_target_id: schemeId,
      p_summary: `Archived scheme ${schemeId}`,
    });

    const archived = await this.getSchemeById(schemeId);
    this.invalidatePublishedCache();
    if (!archived) throw new Error('Failed to load archived scheme.');
    return archived;
  }

  async listSchemeVersions(schemeId?: string): Promise<SchemeVersion[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client.rpc('list_scheme_versions', {
      p_scheme_id: schemeId ?? null,
    });
    if (error) throw new Error(error.message);
    return (data ?? []) as SchemeVersion[];
  }

  async updateSchemeTranslation(
    schemeId: string,
    translation: Omit<SchemeTranslation, 'id' | 'scheme_id'>
  ): Promise<SchemeTranslation> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('scheme_translations')
      .upsert(
        {
          scheme_id: schemeId,
          ...translation,
        },
        { onConflict: 'scheme_id,language' }
      )
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    this.invalidatePublishedCache();
    return data as SchemeTranslation;
  }

  async listPendingUpdates(
    statusFilter: UpdateReviewStatus | 'all' = 'all'
  ): Promise<PendingUpdate[]> {
    const client = requireSupabaseClient();
    let req = client
      .from('pending_updates')
      .select('*, detected_update:detected_updates(*)')
      .order('created_at', { ascending: false });
    if (statusFilter !== 'all') {
      req = req.eq('status', statusFilter);
    }
    const { data, error } = await req;
    if (error) throw new Error(error.message);
    return (data ?? []) as PendingUpdate[];
  }

  async reviewPendingUpdate(
    pendingUpdateId: string,
    decision: 'approved' | 'rejected' | 'needs_verification',
    notes?: string
  ): Promise<PendingUpdate> {
    const client = requireSupabaseClient();
    if (decision === 'approved') {
      const { error } = await client.rpc('approve_pending_update', {
        p_pending_update_id: pendingUpdateId,
        p_reviewer_notes: notes ?? null,
        p_apply_to_scheme: true,
      });
      if (error) throw new Error(error.message);
    } else {
      const effectiveNotes =
        notes?.trim() || `Marked as ${decision} via admin review.`;
      const { error } = await client.rpc('reject_pending_update', {
        p_pending_update_id: pendingUpdateId,
        p_reviewer_notes: effectiveNotes,
        p_needs_verification: decision === 'needs_verification',
      });
      if (error) throw new Error(error.message);
    }

    const { data, error: fetchError } = await client
      .from('pending_updates')
      .select('*, detected_update:detected_updates(*)')
      .eq('id', pendingUpdateId)
      .single();
    if (fetchError) throw new Error(fetchError.message);
    this.invalidatePublishedCache();
    return data as PendingUpdate;
  }

  async listPendingTranslations(): Promise<
    Array<{ scheme: Scheme; translation: SchemeTranslation }>
  > {
    const res = await this.listSchemes({
      includeDrafts: true,
      page: 1,
      pageSize: 200,
    });
    const list: Array<{ scheme: Scheme; translation: SchemeTranslation }> = [];
    for (const scheme of res.items) {
      for (const tr of Object.values(scheme.translations ?? {})) {
        if (tr && tr.translation_status !== 'verified') {
          list.push({ scheme, translation: tr });
        }
      }
    }
    return list;
  }

  async verifyTranslation(
    schemeId: string,
    language: LanguageCode,
    status: TranslationStatus
  ): Promise<SchemeTranslation> {
    const client = requireSupabaseClient();
    const session = await this.getSession();
    const { data, error } = await client
      .from('scheme_translations')
      .update({
        translation_status: status,
        reviewed_by: session?.userId ?? null,
        reviewed_at: new Date().toISOString(),
      })
      .eq('scheme_id', schemeId)
      .eq('language', language)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    this.invalidatePublishedCache();
    return data as SchemeTranslation;
  }

  async listAdminActivityLogs(limit = 50): Promise<AdminActivityLog[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('admin_activity_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminActivityLog[];
  }

  async listSystemJobLogs(limit = 30): Promise<SystemJobLog[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('system_job_logs')
      .select('*')
      .order('started_at', { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data ?? []) as SystemJobLog[];
  }

  async listUsers(): Promise<AdminUserSummary[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('profiles')
      .select('*, user_roles(role)');
    if (error) throw new Error(error.message);

    return (
      (data ?? []) as Array<
        UserProfile & {
          user_roles?: Array<{ role: UserRole }> | { role: UserRole };
        }
      >
    ).map((row) => {
      const roleValue = Array.isArray(row.user_roles)
        ? row.user_roles[0]?.role
        : row.user_roles?.role;
      return {
        profile: row,
        role: roleValue ?? 'farmer',
        account_status: row.account_status,
      };
    });
  }

  async assignUserRole(userId: string, role: UserRole): Promise<void> {
    if (role === 'guest') {
      throw new Error('Cannot assign guest as a persisted user role.');
    }
    const client = requireSupabaseClient();
    const { error } = await client.rpc('assign_user_role', {
      p_target_user_id: userId,
      p_new_role: role,
      p_reason: 'Updated via Rythu Sahayam Admin Portal',
    });
    if (error) throw new Error(error.message);
  }

  async setUserAccountStatus(
    userId: string,
    status: AccountStatus
  ): Promise<void> {
    const client = requireSupabaseClient();
    const { error } = await client.rpc('set_user_account_status', {
      p_target_user_id: userId,
      p_new_status: status,
      p_reason: 'Updated via Rythu Sahayam Admin Portal',
    });
    if (error) throw new Error(error.message);
  }

  async initiateUserDeletion(userId: string): Promise<void> {
    const client = requireSupabaseClient();
    const session = await this.getSession();
    if (!session || session.role !== 'super_admin') {
      throw new Error('Only Super Admins may initiate user account deletion.');
    }

    const { error } = await client.functions.invoke('admin-user-action', {
      body: {
        action: 'initiate_deletion',
        targetUserId: userId,
        reason: 'Initiated by Super Admin via Admin Portal',
      },
    });
    if (error) throw new Error(error.message);
  }

  async upsertGovernmentSource(
    source: Omit<GovernmentSource, 'id'> & { id?: string }
  ): Promise<GovernmentSource> {
    const client = requireSupabaseClient();
    const { data, error } = await client.rpc('admin_upsert_government_source', {
      p_id: source.id ?? null,
      p_name: source.name,
      p_domain: source.domain,
      p_base_url: source.base_url,
      p_source_type: source.source_type,
      p_categories: source.categories,
      p_connector_key: source.connector_key,
      p_reliability_tier: toDbReliabilityTier(source.reliability_tier),
      p_fetch_frequency_hours: source.fetch_frequency_hours,
      p_api_config_ref: null,
      p_is_enabled: source.is_enabled,
    });
    if (error) throw new Error(error.message);
    return hydrateGovernmentSourceRow(data as Record<string, unknown>);
  }

  async toggleSourceEnabled(
    sourceId: string,
    isEnabled: boolean
  ): Promise<GovernmentSource> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('government_sources')
      .update({ is_enabled: isEnabled })
      .eq('id', sourceId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return hydrateGovernmentSourceRow(data as Record<string, unknown>);
  }

  async triggerManualSync(sourceId?: string): Promise<SystemJobLog> {
    const client = requireSupabaseClient();
    let sourceKeys: string[] = [];
    if (sourceId) {
      const { data: srcRow } = await client
        .from('government_sources')
        .select('connector_key')
        .eq('id', sourceId)
        .maybeSingle();
      if (srcRow?.connector_key) {
        sourceKeys = [String(srcRow.connector_key)];
      }
    }

    const { data, error } = await client.functions.invoke('trigger-sync', {
      body: {
        sourceKeys: sourceKeys.length > 0 ? sourceKeys : undefined,
        mode: 'check_sources',
      },
    });
    if (error) throw new Error(error.message);

    const jobs = await this.listSystemJobLogs(1);
    if (jobs.length > 0) return jobs[0];

    const now = new Date().toISOString();
    const payload = (data ?? {}) as {
      job_id?: string;
      status?: SystemJobLog['status'];
      checked_sources_count?: number;
    };
    return {
      id: payload.job_id ?? `job-${Date.now()}`,
      job_name: 'admin_triggered_scheme_sync',
      status: payload.status ?? 'succeeded',
      started_at: now,
      finished_at: now,
      records_checked: payload.checked_sources_count ?? 0,
      updates_detected: 0,
      details: (data as Record<string, unknown>) ?? {},
    };
  }

  async upsertGlossaryTerm(
    entry: Omit<TerminologyGlossaryEntry, 'id'> & { id?: string }
  ): Promise<TerminologyGlossaryEntry> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('terminology_glossary')
      .upsert(entry, { onConflict: 'term_key' })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as TerminologyGlossaryEntry;
  }
}

export const supabaseDataProvider = new SupabaseDataProvider();
