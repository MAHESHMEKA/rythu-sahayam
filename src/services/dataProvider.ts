// =============================================================================
// Rythu Sahayam (రైతు సహాయం) — DataProvider Service Contract & Helpers
// =============================================================================

import { envConfig } from '../config/env';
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

export function normalizeIndianPhone(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]/g, '').trim();
  if (!cleaned) {
    throw new Error('Mobile number is required.');
  }

  if (/^\d{10}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  if (/^0\d{10}$/.test(cleaned)) {
    return `+91${cleaned.slice(1)}`;
  }
  if (/^91\d{10}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  if (/^\+91\d{10}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^\+\d{10,15}$/.test(cleaned)) {
    return cleaned;
  }

  throw new Error(
    'Please enter a valid 10-digit Indian mobile number (e.g. 9876543210 or +919876543210).'
  );
}

export interface SchemeUpsertPayload {
  id?: string;
  slug: string;
  official_name: string;
  display_name: string;
  government_type: Scheme['government_type'];
  implementing_department: string;
  country?: string;
  is_featured?: boolean;
  is_demo_sample?: boolean;
  categories?: Scheme['categories'];
  state_codes?: string[];
  district_codes?: string[];
  crop_applicability?: string[];
  application_method?: Scheme['application_method'];
  application_url?: string | null;
  guidelines_url?: string | null;
  application_start_date?: string | null;
  application_deadline?: string | null;
  application_status?: Scheme['application_status'];
  verification_status?: Scheme['verification_status'];
  publication_status?: Scheme['publication_status'];
  effective_date?: string | null;
  benefits?: Array<Omit<SchemeBenefit, 'id' | 'scheme_id'> & { id?: string }>;
  eligibility_rules?: Array<
    Omit<SchemeEligibilityRule, 'id' | 'scheme_id'> & { id?: string }
  >;
  documents?: Array<Omit<SchemeDocument, 'id' | 'scheme_id'> & { id?: string }>;
  application_steps?: Array<
    Omit<SchemeApplicationStep, 'id' | 'scheme_id'> & { id?: string }
  >;
  faqs?: Array<Omit<SchemeFaq, 'id' | 'scheme_id'> & { id?: string }>;
  source_evidence?: Array<
    Omit<SourceEvidence, 'id' | 'scheme_id'> & { id?: string }
  >;
  change_summary?: string;
}

export interface PhoneOtpRequestResult {
  message: string;
  devOtpPreview?: string;
}

export interface SignUpVerificationResult {
  status: 'authenticated' | 'otp_required' | 'email_confirmation_required';
  session: AuthSession | null;
  phone?: string;
  devOtpPreview?: string;
  message?: string;
}

export interface DataProvider {
  readonly mode: 'demo' | 'production';

  // Health & Reference Data
  getHealthSummary(): Promise<DatabaseHealthSummary>;
  getGlossaryTerms(): Promise<TerminologyGlossaryEntry[]>;
  getGovernmentSources(): Promise<GovernmentSource[]>;

  // Public Scheme Discovery & Eligibility
  listSchemes(params?: SchemeFilterParams): Promise<PaginatedResult<Scheme>>;
  getFeaturedSchemes(limit?: number): Promise<Scheme[]>;
  getRecentlyUpdatedSchemes(limit?: number): Promise<Scheme[]>;
  getDisasterSchemes(stateCode?: string, districtCode?: string): Promise<Scheme[]>;
  getSchemeBySlug(slug: string, includeDrafts?: boolean): Promise<Scheme | null>;
  getSchemeById(id: string): Promise<Scheme | null>;
  evaluateEligibility(
    input: EligibilityProfileInput
  ): Promise<EligibilityEvaluationResult[]>;

  // Authentication & Farmer Account
  getSession(): Promise<AuthSession | null>;
  signIn(credentials: SignInCredentials): Promise<AuthSession>;
  signInDemoRole?(role: UserRole): Promise<AuthSession>;
  requestPhoneOtp(phone: string): Promise<PhoneOtpRequestResult>;
  verifyPhoneOtp(phone: string, otp: string): Promise<AuthSession>;
  signInWithGoogle(): Promise<void>;
  signUp(input: SignUpInput): Promise<AuthSession>;
  signUpWithVerification?(input: SignUpInput): Promise<SignUpVerificationResult>;
  signOut(): Promise<void>;
  requestPasswordReset(email: string): Promise<{ message: string }>;
  updateProfile(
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
  ): Promise<UserProfile>;
  getUserPreferences(): Promise<UserPreferences | null>;
  updateUserPreferences(
    patch: Partial<Omit<UserPreferences, 'user_id' | 'updated_at'>>
  ): Promise<UserPreferences>;
  recordRecentlyViewed(schemeId: string): Promise<void>;
  getSavedSchemes(): Promise<SavedSchemeRecord[]>;
  getSavedSchemesWithDetails(): Promise<
    Array<{ record: SavedSchemeRecord; scheme: Scheme }>
  >;
  saveScheme(schemeId: string, notes?: string): Promise<SavedSchemeRecord>;
  unsaveScheme(schemeId: string): Promise<void>;
  requestAccountDeletion(): Promise<{
    status: 'pending_deletion' | 'deleted';
    message: string;
  }>;

  // Admin & Editorial Operations
  getAdminDashboardStats(): Promise<AdminDashboardStats>;
  upsertScheme(payload: SchemeUpsertPayload): Promise<Scheme>;
  publishSchemeWithValidation(schemeId: string): Promise<Scheme>;
  archiveScheme(schemeId: string): Promise<Scheme>;
  listSchemeVersions(schemeId?: string): Promise<SchemeVersion[]>;
  updateSchemeTranslation(
    schemeId: string,
    translation: Omit<SchemeTranslation, 'id' | 'scheme_id'>
  ): Promise<SchemeTranslation>;
  listPendingUpdates(
    statusFilter?: UpdateReviewStatus | 'all'
  ): Promise<PendingUpdate[]>;
  reviewPendingUpdate(
    pendingUpdateId: string,
    decision: 'approved' | 'rejected' | 'needs_verification',
    notes?: string
  ): Promise<PendingUpdate>;
  listPendingTranslations(): Promise<
    Array<{ scheme: Scheme; translation: SchemeTranslation }>
  >;
  verifyTranslation(
    schemeId: string,
    language: LanguageCode,
    status: TranslationStatus
  ): Promise<SchemeTranslation>;
  listAdminActivityLogs(limit?: number): Promise<AdminActivityLog[]>;
  listSystemJobLogs(limit?: number): Promise<SystemJobLog[]>;
  listUsers(): Promise<AdminUserSummary[]>;
  assignUserRole(userId: string, role: UserRole): Promise<void>;
  setUserAccountStatus(userId: string, status: AccountStatus): Promise<void>;
  initiateUserDeletion(userId: string): Promise<void>;
  upsertGovernmentSource(
    source: Omit<GovernmentSource, 'id'> & { id?: string }
  ): Promise<GovernmentSource>;
  toggleSourceEnabled(
    sourceId: string,
    isEnabled: boolean
  ): Promise<GovernmentSource>;
  triggerManualSync(sourceId?: string): Promise<SystemJobLog>;
  upsertGlossaryTerm(
    entry: Omit<TerminologyGlossaryEntry, 'id'> & { id?: string }
  ): Promise<TerminologyGlossaryEntry>;
}

let providerOverride: DataProvider | null = null;

export function setDataProvider(provider: DataProvider): void {
  providerOverride = provider;
}

export function resetDataProvider(): void {
  providerOverride = null;
}

export function getDataProviderOverride(): DataProvider | null {
  return providerOverride;
}

export function resolveProviderMode(): 'demo' | 'production' {
  return envConfig.isDemoMode ? 'demo' : 'production';
}
