-- 0002_core_tables.sql
-- Rythu Sahayam (రైతు సహాయం) — Core Normalized Schema (24 Domain, Intelligence, Governance & User Tables + Storage Bucket)
-- Privacy-by-design: profiles & user_preferences NEVER store Aadhaar, bank account numbers, IFSC codes, or credentials.

-- Reusable trigger function to automatically maintain updated_at timestamps.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Helper trigger for schemes: automatically populate archived_at when publication_status becomes 'archived',
-- and clear archived_at if restored from archived status.
CREATE OR REPLACE FUNCTION public.sync_scheme_archived_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.publication_status = 'archived' AND NEW.archived_at IS NULL THEN
    NEW.archived_at = now();
  ELSIF NEW.publication_status <> 'archived' THEN
    NEW.archived_at = NULL;
  END IF;
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 1. schemes
-- ============================================================================
CREATE TABLE public.schemes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  official_name text NOT NULL CHECK (char_length(trim(official_name)) > 0),
  display_name text NOT NULL CHECK (char_length(trim(display_name)) > 0),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  government_type public.government_type NOT NULL,
  implementing_department text NOT NULL CHECK (char_length(trim(implementing_department)) > 0),
  country text NOT NULL DEFAULT 'IN' CHECK (char_length(trim(country)) >= 2),
  is_featured boolean NOT NULL DEFAULT false,
  crop_applicability text[] NOT NULL DEFAULT '{}',
  application_method text,
  application_url text CHECK (application_url IS NULL OR application_url ~* '^https?://'),
  guidelines_url text CHECK (guidelines_url IS NULL OR guidelines_url ~* '^https?://'),
  application_start_date date,
  application_deadline date,
  application_status public.application_status NOT NULL DEFAULT 'verification_required',
  source_publication_date date,
  effective_date date,
  last_checked_at timestamptz,
  last_fetched_at timestamptz,
  last_verified_at timestamptz,
  last_content_updated_at timestamptz,
  verification_status public.verification_status NOT NULL DEFAULT 'unverified',
  publication_status public.publication_status NOT NULL DEFAULT 'draft',
  current_version integer NOT NULL DEFAULT 1 CHECK (current_version >= 1),
  is_demo_sample boolean NOT NULL DEFAULT false,
  archived_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_schemes_date_order CHECK (
    application_deadline IS NULL
    OR application_start_date IS NULL
    OR application_deadline >= application_start_date
  )
);

CREATE INDEX idx_schemes_publication_status ON public.schemes(publication_status);
CREATE INDEX idx_schemes_government_type ON public.schemes(government_type);
CREATE INDEX idx_schemes_application_status ON public.schemes(application_status);
CREATE INDEX idx_schemes_verification_status ON public.schemes(verification_status);
CREATE INDEX idx_schemes_is_featured ON public.schemes(is_featured) WHERE is_featured = true;
CREATE INDEX idx_schemes_is_demo_sample ON public.schemes(is_demo_sample);
CREATE INDEX idx_schemes_crops_gin ON public.schemes USING gin(crop_applicability);
CREATE INDEX idx_schemes_last_content_updated ON public.schemes(last_content_updated_at DESC NULLS LAST);

CREATE TRIGGER trg_schemes_updated_at
  BEFORE UPDATE ON public.schemes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_schemes_archived_at
  BEFORE INSERT OR UPDATE ON public.schemes
  FOR EACH ROW EXECUTE FUNCTION public.sync_scheme_archived_at();

-- ============================================================================
-- 2. scheme_translations
-- ============================================================================
CREATE TABLE public.scheme_translations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id uuid NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  language public.language_code NOT NULL,
  title text NOT NULL CHECK (char_length(trim(title)) > 0),
  short_description text NOT NULL CHECK (char_length(trim(short_description)) > 0),
  detailed_description text,
  benefits_summary text,
  eligibility_summary text,
  documents_summary text,
  application_steps_summary text,
  translation_status public.translation_status NOT NULL DEFAULT 'draft',
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_scheme_translations_scheme_lang UNIQUE (scheme_id, language)
);

CREATE INDEX idx_scheme_translations_scheme_id ON public.scheme_translations(scheme_id);
CREATE INDEX idx_scheme_translations_lang_status ON public.scheme_translations(language, translation_status);

CREATE TRIGGER trg_scheme_translations_updated_at
  BEFORE UPDATE ON public.scheme_translations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 3. scheme_categories & scheme_category_links
-- ============================================================================
CREATE TABLE public.scheme_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code ~ '^[a-z0-9_]+$'),
  icon text NOT NULL DEFAULT 'Sprout',
  sort_order integer NOT NULL DEFAULT 0,
  name_en text NOT NULL,
  name_te text NOT NULL,
  name_hi text NOT NULL,
  desc_en text NOT NULL,
  desc_te text NOT NULL,
  desc_hi text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_scheme_categories_sort ON public.scheme_categories(sort_order ASC);

CREATE TRIGGER trg_scheme_categories_updated_at
  BEFORE UPDATE ON public.scheme_categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.scheme_category_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id uuid NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.scheme_categories(id) ON DELETE CASCADE,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_scheme_category_links UNIQUE (scheme_id, category_id)
);

CREATE INDEX idx_scheme_category_links_scheme ON public.scheme_category_links(scheme_id);
CREATE INDEX idx_scheme_category_links_category ON public.scheme_category_links(category_id);

-- ============================================================================
-- 4. scheme_states & scheme_state_links
-- ============================================================================
CREATE TABLE public.scheme_states (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z]{2,5}$'),
  name_en text NOT NULL,
  name_te text NOT NULL,
  name_hi text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_scheme_states_active ON public.scheme_states(is_active);

CREATE TRIGGER trg_scheme_states_updated_at
  BEFORE UPDATE ON public.scheme_states
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.scheme_state_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id uuid NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  state_id uuid NOT NULL REFERENCES public.scheme_states(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_scheme_state_links UNIQUE (scheme_id, state_id)
);

CREATE INDEX idx_scheme_state_links_scheme ON public.scheme_state_links(scheme_id);
CREATE INDEX idx_scheme_state_links_state ON public.scheme_state_links(state_id);

-- ============================================================================
-- 5. scheme_districts & scheme_district_links
-- ============================================================================
CREATE TABLE public.scheme_districts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  state_id uuid NOT NULL REFERENCES public.scheme_states(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9_-]+$'),
  name_en text NOT NULL,
  name_te text NOT NULL,
  name_hi text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_scheme_districts_state_name UNIQUE (state_id, name_en)
);

CREATE INDEX idx_scheme_districts_state ON public.scheme_districts(state_id);
CREATE INDEX idx_scheme_districts_active ON public.scheme_districts(is_active);

CREATE TRIGGER trg_scheme_districts_updated_at
  BEFORE UPDATE ON public.scheme_districts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.scheme_district_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id uuid NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  district_id uuid NOT NULL REFERENCES public.scheme_districts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_scheme_district_links UNIQUE (scheme_id, district_id)
);

CREATE INDEX idx_scheme_district_links_scheme ON public.scheme_district_links(scheme_id);
CREATE INDEX idx_scheme_district_links_district ON public.scheme_district_links(district_id);

-- ============================================================================
-- 6. scheme_eligibility_rules
-- ============================================================================
CREATE TABLE public.scheme_eligibility_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id uuid NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  rule_key text NOT NULL CHECK (char_length(trim(rule_key)) > 0),
  operator text NOT NULL CHECK (
    operator IN ('eq', 'neq', 'in', 'not_in', 'gt', 'gte', 'lt', 'lte', 'between', 'contains', 'exists', 'boolean')
  ),
  expected_value jsonb NOT NULL,
  is_mandatory boolean NOT NULL DEFAULT true,
  description_en text NOT NULL,
  description_te text,
  description_hi text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_scheme_eligibility_rules_scheme ON public.scheme_eligibility_rules(scheme_id, sort_order);

CREATE TRIGGER trg_scheme_eligibility_rules_updated_at
  BEFORE UPDATE ON public.scheme_eligibility_rules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 7. scheme_documents
-- ============================================================================
CREATE TABLE public.scheme_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id uuid NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  doc_code text NOT NULL CHECK (char_length(trim(doc_code)) > 0),
  is_mandatory boolean NOT NULL DEFAULT true,
  name_en text NOT NULL,
  name_te text,
  name_hi text,
  note_en text,
  note_te text,
  note_hi text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_scheme_documents_scheme_code UNIQUE (scheme_id, doc_code)
);

CREATE INDEX idx_scheme_documents_scheme ON public.scheme_documents(scheme_id, sort_order);

CREATE TRIGGER trg_scheme_documents_updated_at
  BEFORE UPDATE ON public.scheme_documents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 8. scheme_benefits
-- ============================================================================
CREATE TABLE public.scheme_benefits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id uuid NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  benefit_type text NOT NULL CHECK (
    benefit_type IN (
      'cash_transfer',
      'subsidy',
      'subsidy_percentage',
      'input_support',
      'input_kit',
      'insurance_cover',
      'interest_subvention',
      'equipment_grant',
      'service',
      'training',
      'other'
    )
  ),
  amount_min numeric(14,2) CHECK (amount_min IS NULL OR amount_min >= 0),
  amount_max numeric(14,2) CHECK (amount_max IS NULL OR amount_max >= 0),
  currency text NOT NULL DEFAULT 'INR',
  frequency text,
  description_en text NOT NULL,
  description_te text,
  description_hi text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_scheme_benefits_range CHECK (
    amount_max IS NULL OR amount_min IS NULL OR amount_max >= amount_min
  )
);

CREATE INDEX idx_scheme_benefits_scheme ON public.scheme_benefits(scheme_id, sort_order);

CREATE TRIGGER trg_scheme_benefits_updated_at
  BEFORE UPDATE ON public.scheme_benefits
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 9. scheme_application_steps
-- ============================================================================
CREATE TABLE public.scheme_application_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id uuid NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  step_number integer NOT NULL CHECK (step_number >= 1),
  title_en text NOT NULL,
  title_te text,
  title_hi text,
  instruction_en text NOT NULL,
  instruction_te text,
  instruction_hi text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_scheme_application_steps UNIQUE (scheme_id, step_number)
);

CREATE INDEX idx_scheme_application_steps_scheme ON public.scheme_application_steps(scheme_id, step_number);

CREATE TRIGGER trg_scheme_application_steps_updated_at
  BEFORE UPDATE ON public.scheme_application_steps
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 10. scheme_faqs
-- ============================================================================
CREATE TABLE public.scheme_faqs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id uuid NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  question_en text NOT NULL,
  question_te text,
  question_hi text,
  answer_en text NOT NULL,
  answer_te text,
  answer_hi text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_scheme_faqs_scheme ON public.scheme_faqs(scheme_id, sort_order);

CREATE TRIGGER trg_scheme_faqs_updated_at
  BEFORE UPDATE ON public.scheme_faqs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 11. government_sources
-- ============================================================================
CREATE TABLE public.government_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  domain text NOT NULL,
  base_url text NOT NULL CHECK (base_url ~* '^https?://'),
  source_type text NOT NULL CHECK (
    source_type IN ('portal', 'html_portal', 'api', 'gazette', 'press_release', 'department_circular', 'pdf_circular', 'pdf_repository')
  ),
  categories text[] NOT NULL DEFAULT '{}',
  connector_key text NOT NULL UNIQUE,
  reliability_tier text NOT NULL DEFAULT 'tier_1_official' CHECK (
    reliability_tier IN ('tier_1_official', 'tier_2_aggregator', 'tier_3_advisory')
  ),
  fetch_frequency_hours integer NOT NULL DEFAULT 24 CHECK (fetch_frequency_hours >= 1),
  -- Non-secret env variable key reference only (e.g., 'API_SETU_API_KEY'); NEVER store secrets in DB.
  api_config_ref text,
  is_enabled boolean NOT NULL DEFAULT true,
  last_checked_at timestamptz,
  last_succeeded_at timestamptz,
  last_failed_at timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_government_sources_enabled ON public.government_sources(is_enabled);
CREATE INDEX idx_government_sources_categories_gin ON public.government_sources USING gin(categories);

CREATE TRIGGER trg_government_sources_updated_at
  BEFORE UPDATE ON public.government_sources
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 12. scheme_source_evidence
-- ============================================================================
CREATE TABLE public.scheme_source_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id uuid NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  source_id uuid REFERENCES public.government_sources(id) ON DELETE SET NULL,
  source_url text NOT NULL CHECK (source_url ~* '^https?://'),
  document_title text NOT NULL,
  storage_path text,
  content_hash text,
  published_at timestamptz,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  verified_at timestamptz,
  excerpt text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_scheme_source_evidence_scheme ON public.scheme_source_evidence(scheme_id);
CREATE INDEX idx_scheme_source_evidence_source ON public.scheme_source_evidence(source_id);
CREATE INDEX idx_scheme_source_evidence_storage ON public.scheme_source_evidence(storage_path) WHERE storage_path IS NOT NULL;

CREATE TRIGGER trg_scheme_source_evidence_updated_at
  BEFORE UPDATE ON public.scheme_source_evidence
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 13. scheme_versions
-- ============================================================================
CREATE TABLE public.scheme_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id uuid NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  version_number integer NOT NULL CHECK (version_number >= 1),
  snapshot jsonb NOT NULL,
  change_summary text NOT NULL,
  changed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  source_evidence_id uuid REFERENCES public.scheme_source_evidence(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_scheme_versions UNIQUE (scheme_id, version_number)
);

CREATE INDEX idx_scheme_versions_scheme ON public.scheme_versions(scheme_id, version_number DESC);

-- ============================================================================
-- 14. source_snapshots
-- ============================================================================
CREATE TABLE public.source_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid NOT NULL REFERENCES public.government_sources(id) ON DELETE CASCADE,
  external_id text,
  url text NOT NULL CHECK (url ~* '^https?://'),
  content_hash text NOT NULL,
  raw_storage_path text,
  extracted_text_excerpt text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_source_snapshots_source ON public.source_snapshots(source_id, fetched_at DESC);
CREATE INDEX idx_source_snapshots_hash ON public.source_snapshots(content_hash);

-- ============================================================================
-- 15. detected_updates
-- ============================================================================
CREATE TABLE public.detected_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id uuid REFERENCES public.schemes(id) ON DELETE SET NULL,
  source_id uuid NOT NULL REFERENCES public.government_sources(id) ON DELETE CASCADE,
  source_snapshot_id uuid REFERENCES public.source_snapshots(id) ON DELETE SET NULL,
  source_url text NOT NULL CHECK (source_url ~* '^https?://'),
  source_published_at timestamptz,
  detected_at timestamptz NOT NULL DEFAULT now(),
  field_name text NOT NULL,
  previous_value jsonb,
  new_value jsonb NOT NULL,
  diff_summary text NOT NULL,
  confidence_score numeric(4,3) NOT NULL DEFAULT 0.500 CHECK (confidence_score >= 0 AND confidence_score <= 1),
  is_material_change boolean NOT NULL DEFAULT true,
  recommendation text NOT NULL DEFAULT 'admin_review_required' CHECK (
    recommendation IN ('auto_publish_eligible', 'admin_review_required', 'ignore_noise')
  ),
  review_status public.update_review_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_detected_updates_scheme ON public.detected_updates(scheme_id);
CREATE INDEX idx_detected_updates_source ON public.detected_updates(source_id);
CREATE INDEX idx_detected_updates_review_status ON public.detected_updates(review_status, detected_at DESC);

CREATE TRIGGER trg_detected_updates_updated_at
  BEFORE UPDATE ON public.detected_updates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 16. pending_updates
-- ============================================================================
CREATE TABLE public.pending_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  detected_update_id uuid NOT NULL UNIQUE REFERENCES public.detected_updates(id) ON DELETE CASCADE,
  assigned_to uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'medium', 'high', 'urgent', 'critical')),
  reviewer_notes text,
  status public.update_review_status NOT NULL DEFAULT 'pending',
  decision_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_pending_updates_status ON public.pending_updates(status, priority, created_at DESC);
CREATE INDEX idx_pending_updates_assigned ON public.pending_updates(assigned_to) WHERE assigned_to IS NOT NULL;

CREATE TRIGGER trg_pending_updates_updated_at
  BEFORE UPDATE ON public.pending_updates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 17. system_job_logs (created before update_logs for FK reference)
-- ============================================================================
CREATE TABLE public.system_job_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_name text NOT NULL,
  triggered_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status public.job_status NOT NULL DEFAULT 'running',
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  records_checked integer NOT NULL DEFAULT 0 CHECK (records_checked >= 0),
  updates_detected integer NOT NULL DEFAULT 0 CHECK (updates_detected >= 0),
  error_message text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_system_job_logs_started ON public.system_job_logs(started_at DESC);
CREATE INDEX idx_system_job_logs_status ON public.system_job_logs(status);

CREATE TRIGGER trg_system_job_logs_updated_at
  BEFORE UPDATE ON public.system_job_logs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 18. update_logs
-- ============================================================================
CREATE TABLE public.update_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_run_id uuid REFERENCES public.system_job_logs(id) ON DELETE SET NULL,
  source_id uuid REFERENCES public.government_sources(id) ON DELETE SET NULL,
  detected_update_id uuid REFERENCES public.detected_updates(id) ON DELETE SET NULL,
  action text NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('succeeded', 'skipped', 'blocked', 'failed')),
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_update_logs_job_run ON public.update_logs(job_run_id);
CREATE INDEX idx_update_logs_source ON public.update_logs(source_id, created_at DESC);

-- ============================================================================
-- 19. profiles (strict privacy: ZERO Aadhaar, bank account, IFSC, or password fields)
-- ============================================================================
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  phone text,
  email text,
  account_status public.account_status NOT NULL DEFAULT 'active',
  state_code text,
  district_code text,
  preferred_language public.language_code NOT NULL DEFAULT 'te',
  primary_crops text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_profiles_account_status ON public.profiles(account_status);
CREATE INDEX idx_profiles_state_district ON public.profiles(state_code, district_code);
CREATE INDEX idx_profiles_email ON public.profiles(email) WHERE email IS NOT NULL;
CREATE INDEX idx_profiles_phone ON public.profiles(phone) WHERE phone IS NOT NULL;

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 20. user_roles (database-backed RBAC; isolated from client metadata)
-- ============================================================================
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.user_role NOT NULL DEFAULT 'farmer',
  assigned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_user_roles_role ON public.user_roles(role);

CREATE TRIGGER trg_user_roles_updated_at
  BEFORE UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 21. saved_schemes
-- ============================================================================
CREATE TABLE public.saved_schemes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scheme_id uuid NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_saved_schemes_user_scheme UNIQUE (user_id, scheme_id)
);

CREATE INDEX idx_saved_schemes_user ON public.saved_schemes(user_id, created_at DESC);
CREATE INDEX idx_saved_schemes_scheme ON public.saved_schemes(scheme_id);

-- ============================================================================
-- 22. user_preferences
-- ============================================================================
CREATE TABLE public.user_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  preferred_language public.language_code NOT NULL DEFAULT 'te',
  default_state_code text DEFAULT 'AP',
  default_district_code text,
  track_recently_viewed boolean NOT NULL DEFAULT true,
  recently_viewed_scheme_ids uuid[] NOT NULL DEFAULT '{}',
  farmer_category text CHECK (
    farmer_category IS NULL
    OR farmer_category IN (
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
  ),
  irrigation_type text CHECK (
    irrigation_type IS NULL
    OR irrigation_type IN ('rainfed', 'canal', 'borewell', 'drip', 'sprinkler', 'drip_sprinkler', 'tank', 'mixed', 'none')
  ),
  landholding_acres numeric(10,2) CHECK (landholding_acres IS NULL OR landholding_acres >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 23. admin_activity_logs (append-only immutable audit trail)
-- ============================================================================
CREATE TABLE public.admin_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role public.user_role,
  action_type text NOT NULL CHECK (char_length(trim(action_type)) > 0),
  target_table text NOT NULL CHECK (char_length(trim(target_table)) > 0),
  target_id text,
  summary text NOT NULL CHECK (char_length(trim(summary)) > 0),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_admin_activity_logs_actor ON public.admin_activity_logs(actor_user_id, created_at DESC);
CREATE INDEX idx_admin_activity_logs_target ON public.admin_activity_logs(target_table, target_id);
CREATE INDEX idx_admin_activity_logs_created ON public.admin_activity_logs(created_at DESC);

-- ============================================================================
-- 24. terminology_glossary
-- ============================================================================
CREATE TABLE public.terminology_glossary (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  term_key text NOT NULL UNIQUE CHECK (term_key ~ '^[a-z0-9_.-]+$'),
  term_en text NOT NULL,
  term_te text NOT NULL,
  term_hi text NOT NULL,
  context_note text,
  category text NOT NULL DEFAULT 'general',
  is_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_terminology_glossary_category ON public.terminology_glossary(category);
CREATE INDEX idx_terminology_glossary_verified ON public.terminology_glossary(is_verified);

CREATE TRIGGER trg_terminology_glossary_updated_at
  BEFORE UPDATE ON public.terminology_glossary
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- Storage bucket: scheme-evidence (private bucket for official PDFs & documents)
-- ============================================================================
DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'scheme-evidence',
      'scheme-evidence',
      false,
      26214400,
      ARRAY['application/pdf', 'text/html', 'text/plain', 'image/png', 'image/jpeg']
    )
    ON CONFLICT (id) DO UPDATE SET
      public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;
  END IF;
END $$;
