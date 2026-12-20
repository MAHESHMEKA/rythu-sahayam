// =============================================================================
// Rythu Sahayam (రైతు సహాయం) — Core Domain Types
// Strict TypeScript contracts (zero `any`) aligned with Supabase schema &
// government synchronization pipeline.
// =============================================================================

export type LanguageCode = 'en' | 'te' | 'hi';

export type TranslationStatus =
  | 'draft'
  | 'awaiting_review'
  | 'reviewed'
  | 'verified';

export type GovernmentType = 'central' | 'state' | 'joint';

export type ApplicationStatus =
  | 'applications_open'
  | 'upcoming'
  | 'applications_closed'
  | 'continuous'
  | 'temporarily_suspended'
  | 'availability_unknown'
  | 'verification_required';

export type VerificationStatus =
  | 'unverified'
  | 'pending_review'
  | 'verified'
  | 'outdated';

export type PublicationStatus = 'draft' | 'published' | 'archived';

export type SchemeCategory =
  | 'financial_assistance'
  | 'crop_insurance'
  | 'crop_development'
  | 'irrigation_water'
  | 'seeds_fertilizers'
  | 'agricultural_equipment'
  | 'loans_subsidies'
  | 'disaster_relief'
  | 'soil_health'
  | 'market_procurement'
  | 'farmer_training'
  | 'farmer_welfare';

export type ApplicationMethod =
  | 'online'
  | 'offline'
  | 'csc_rythu_bharosa_kendra'
  | 'hybrid';

export type RuleOperator =
  | 'eq'
  | 'neq'
  | 'in'
  | 'not_in'
  | 'gte'
  | 'lte'
  | 'between'
  | 'contains'
  | 'boolean';

export type UpdateReviewStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'needs_verification';

export interface SchemeTranslation {
  id: string;
  scheme_id: string;
  language: LanguageCode;
  title: string;
  short_description: string;
  detailed_description: string;
  benefits_summary: string;
  eligibility_summary: string;
  documents_summary: string;
  application_steps_summary: string;
  translation_status: TranslationStatus;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface SchemeBenefit {
  id: string;
  scheme_id: string;
  benefit_type: 'cash_transfer' | 'subsidy' | 'insurance_cover' | 'interest_subvention' | 'input_kit' | 'training' | 'other';
  amount_min?: number | null;
  amount_max?: number | null;
  currency: string;
  frequency?: string | null;
  description_en: string;
  description_te?: string | null;
  description_hi?: string | null;
  sort_order: number;
}

export type EligibilityExpectedValue =
  | string
  | number
  | boolean
  | string[]
  | { min?: number; max?: number };

export interface SchemeEligibilityRule {
  id: string;
  scheme_id: string;
  rule_key: string;
  operator: RuleOperator;
  expected_value: EligibilityExpectedValue;
  is_mandatory: boolean;
  description_en: string;
  description_te?: string | null;
  description_hi?: string | null;
  sort_order: number;
}

export interface SchemeDocument {
  id: string;
  scheme_id: string;
  doc_code: string;
  is_mandatory: boolean;
  name_en: string;
  name_te?: string | null;
  name_hi?: string | null;
  note_en?: string | null;
  note_te?: string | null;
  note_hi?: string | null;
  sort_order: number;
}

export interface SchemeApplicationStep {
  id: string;
  scheme_id: string;
  step_number: number;
  title_en: string;
  title_te?: string | null;
  title_hi?: string | null;
  instruction_en: string;
  instruction_te?: string | null;
  instruction_hi?: string | null;
}

export interface SchemeFaq {
  id: string;
  scheme_id: string;
  question_en: string;
  question_te?: string | null;
  question_hi?: string | null;
  answer_en: string;
  answer_te?: string | null;
  answer_hi?: string | null;
  sort_order: number;
}

export interface GovernmentSource {
  id: string;
  name: string;
  domain: string;
  base_url: string;
  source_type: 'api' | 'html_portal' | 'gazette' | 'press_release' | 'pdf_circular';
  categories: string[];
  connector_key: string;
  reliability_tier: 1 | 2 | 3;
  fetch_frequency_hours: number;
  is_enabled: boolean;
  last_checked_at?: string | null;
  last_succeeded_at?: string | null;
  last_failed_at?: string | null;
  last_error?: string | null;
}

export interface SourceEvidence {
  id: string;
  scheme_id: string;
  source_id?: string | null;
  source_name?: string | null;
  source_url: string;
  document_title: string;
  storage_path?: string | null;
  content_hash: string;
  published_at?: string | null;
  fetched_at: string;
  verified_at?: string | null;
  excerpt?: string | null;
}

export interface SchemeVersion {
  id: string;
  scheme_id: string;
  version_number: number;
  snapshot: Record<string, unknown>;
  change_summary: string;
  changed_by?: string | null;
  source_evidence_id?: string | null;
  created_at: string;
}

export interface DetectedUpdate {
  id: string;
  scheme_id?: string | null;
  scheme_title?: string | null;
  source_id?: string | null;
  source_name?: string | null;
  source_snapshot_id?: string | null;
  source_url: string;
  source_published_at?: string | null;
  detected_at: string;
  field_name: string;
  previous_value: unknown;
  new_value: unknown;
  diff_summary: string;
  confidence_score: number;
  is_material_change: boolean;
  recommendation: 'auto_publish_eligible' | 'admin_review_required';
  review_status: UpdateReviewStatus;
}

export interface PendingUpdate {
  id: string;
  detected_update_id: string;
  detected_update?: DetectedUpdate;
  assigned_to?: string | null;
  priority: 'low' | 'medium' | 'high' | 'critical';
  reviewer_notes?: string | null;
  status: UpdateReviewStatus;
  decision_by?: string | null;
  decided_at?: string | null;
  created_at?: string;
}

export interface Scheme {
  id: string;
  slug: string;
  official_name: string;
  display_name: string;
  government_type: GovernmentType;
  implementing_department: string;
  country: string;
  is_featured: boolean;
  is_demo_sample: boolean;
  categories: SchemeCategory[];
  state_codes: string[];
  district_codes: string[];
  crop_applicability: string[];
  application_method: ApplicationMethod;
  application_url?: string | null;
  guidelines_url?: string | null;
  application_start_date?: string | null;
  application_deadline?: string | null;
  application_status: ApplicationStatus;
  source_publication_date?: string | null;
  effective_date?: string | null;
  last_checked_at?: string | null;
  last_fetched_at?: string | null;
  last_verified_at?: string | null;
  last_content_updated_at?: string | null;
  verification_status: VerificationStatus;
  publication_status: PublicationStatus;
  current_version: number;
  archived_at?: string | null;
  created_at?: string;
  updated_at?: string;

  // Hydrated localized & structural details
  translations?: Partial<Record<LanguageCode, SchemeTranslation>>;
  benefits?: SchemeBenefit[];
  eligibility_rules?: SchemeEligibilityRule[];
  documents?: SchemeDocument[];
  application_steps?: SchemeApplicationStep[];
  faqs?: SchemeFaq[];
  source_evidence?: SourceEvidence[];
  versions?: SchemeVersion[];
}

export interface SchemeFilterParams {
  query?: string;
  category?: SchemeCategory | 'all';
  governmentType?: GovernmentType | 'all';
  applicationStatus?: ApplicationStatus | 'all';
  stateCode?: string;
  districtCode?: string;
  crop?: string;
  disasterOnly?: boolean;
  featuredOnly?: boolean;
  includeDrafts?: boolean;
  page?: number;
  pageSize?: number;
  sortBy?: 'featured' | 'recently_updated' | 'deadline' | 'title';
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface EligibilityProfileInput {
  state_code: string;
  district_code?: string;
  farmer_category?:
    | 'marginal'
    | 'small'
    | 'medium'
    | 'large'
    | 'tenant'
    | 'sharecropper'
    | 'landless_laborer';
  landholding_acres?: number;
  primary_crops?: string[];
  irrigation_type?:
    | 'rainfed'
    | 'canal'
    | 'borewell'
    | 'drip_sprinkler'
    | 'none';
  crop_loss_affected?: boolean;
  disaster_type?:
    | 'flood'
    | 'cyclone'
    | 'drought'
    | 'pest'
    | 'hailstorm'
    | 'none';
  has_bank_account?: boolean;
  has_pm_kisan_registration?: boolean;
  has_land_record?: boolean;
  assistance_needed?: SchemeCategory[];
  allied_activities?: Array<
    | 'dairy_cattle'
    | 'goat_sheep_poultry'
    | 'fisheries'
    | 'beekeeping'
    | 'horticulture'
  >;
  has_kcc_card?: boolean;
  has_soil_health_card?: boolean;
  is_fpo_or_shg_member?: boolean;
  has_agri_electricity?: boolean;
  social_category?: 'general' | 'obc' | 'sc' | 'st';
  gender?: 'male' | 'female' | 'other';
  age_group?: '18_35' | '36_60' | '60_plus';
}

export interface EligibilityCriterionMatch {
  rule_key: string;
  label: string;
  status: 'matched' | 'unmatched' | 'unverified' | 'missing_info';
  reason: string;
}

export interface EligibilityEvaluationResult {
  scheme: Scheme;
  overallStatus:
    | 'likely_eligible'
    | 'possibly_eligible'
    | 'not_eligible'
    | 'verification_required';
  matchScore: number;
  matchedCriteria: EligibilityCriterionMatch[];
  unmatchedCriteria: EligibilityCriterionMatch[];
  unverifiedCriteria: EligibilityCriterionMatch[];
  missingInfo: string[];
  confidence: 'high' | 'medium' | 'low';
  disclaimer: string;
}
