import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Archive,
  ArrowLeft,
  CheckCircle2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import {
  AdminLayout,
  AdminTable,
  getPublicationTone,
  getVerificationTone,
  slugifySchemeName,
  type AdminTableColumn,
} from '../../components/admin';
import {
  AlertBanner,
  Button,
  Card,
  ConfirmDialog,
  ErrorState,
  Input,
  Select,
  StatusBadge,
} from '../../components/ui';
import {
  FARMER_NEED_CATEGORIES,
  WELFARE_CATEGORY_META,
} from '../../config/categories';
import { AP_DISTRICTS, INDIAN_STATES } from '../../config/locations';
import { useTranslation } from '../../localization';
import { dataProvider, type SchemeUpsertPayload } from '../../services';
import type {
  ApplicationMethod,
  ApplicationStatus,
  GovernmentType,
  PublicationStatus,
  RuleOperator,
  Scheme,
  SchemeApplicationStep,
  SchemeBenefit,
  SchemeCategory,
  SchemeDocument,
  SchemeEligibilityRule,
  SchemeFaq,
  SourceEvidence,
  VerificationStatus,
} from '../../types';

const PAGE_SIZE = 12;

const ALL_CATEGORIES = [...FARMER_NEED_CATEGORIES, WELFARE_CATEGORY_META];

const APPLICATION_STATUSES: ApplicationStatus[] = [
  'applications_open',
  'continuous',
  'upcoming',
  'verification_required',
  'availability_unknown',
  'temporarily_suspended',
  'applications_closed',
];

const VERIFICATION_STATUSES: VerificationStatus[] = [
  'verified',
  'pending_review',
  'unverified',
  'outdated',
];

const PUBLICATION_STATUSES: PublicationStatus[] = [
  'draft',
  'published',
  'archived',
];

const RULE_OPERATORS: RuleOperator[] = [
  'eq',
  'neq',
  'in',
  'not_in',
  'gte',
  'lte',
  'between',
  'contains',
  'boolean',
];

interface RuleDraftRow {
  id?: string;
  rule_key: string;
  operator: RuleOperator;
  expected_value_text: string;
  is_mandatory: boolean;
  description_en: string;
  description_te: string;
  description_hi: string;
  sort_order: number;
}

interface BenefitDraftRow {
  id?: string;
  benefit_type: SchemeBenefit['benefit_type'];
  amount_min: string;
  amount_max: string;
  currency: string;
  frequency: string;
  description_en: string;
  description_te: string;
  description_hi: string;
  sort_order: number;
}

interface DocumentDraftRow {
  id?: string;
  doc_code: string;
  is_mandatory: boolean;
  name_en: string;
  name_te: string;
  name_hi: string;
  note_en: string;
  sort_order: number;
}

interface StepDraftRow {
  id?: string;
  step_number: number;
  title_en: string;
  title_te: string;
  instruction_en: string;
  instruction_te: string;
}

interface FaqDraftRow {
  id?: string;
  question_en: string;
  question_te: string;
  answer_en: string;
  answer_te: string;
  sort_order: number;
}

interface EvidenceDraftRow {
  id?: string;
  source_name: string;
  source_url: string;
  document_title: string;
  published_at: string;
  excerpt: string;
  content_hash: string;
  fetched_at: string;
}

interface SchemeFormState {
  id?: string;
  slug: string;
  official_name: string;
  display_name: string;
  government_type: GovernmentType;
  implementing_department: string;
  is_featured: boolean;
  is_demo_sample: boolean;
  categories: SchemeCategory[];
  state_codes: string[];
  district_codes_text: string;
  crop_applicability_text: string;
  application_method: ApplicationMethod;
  application_url: string;
  guidelines_url: string;
  application_start_date: string;
  application_deadline: string;
  effective_date: string;
  application_status: ApplicationStatus;
  verification_status: VerificationStatus;
  publication_status: PublicationStatus;
  change_summary: string;
  benefits: BenefitDraftRow[];
  eligibility_rules: RuleDraftRow[];
  documents: DocumentDraftRow[];
  application_steps: StepDraftRow[];
  faqs: FaqDraftRow[];
  source_evidence: EvidenceDraftRow[];
}

function serializeExpectedValue(val: SchemeEligibilityRule['expected_value']): string {
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

function parseExpectedValue(
  raw: string,
  operator: RuleOperator
): SchemeEligibilityRule['expected_value'] {
  const trimmed = raw.trim();
  if (operator === 'boolean') {
    return trimmed.toLowerCase() !== 'false';
  }
  if (operator === 'gte' || operator === 'lte') {
    const num = Number(trimmed);
    return Number.isFinite(num) ? num : trimmed;
  }
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      return JSON.parse(trimmed) as SchemeEligibilityRule['expected_value'];
    } catch {
      return trimmed;
    }
  }
  if (operator === 'in' || operator === 'not_in' || operator === 'contains') {
    return trimmed
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return trimmed;
}

function createFormState(scheme?: Scheme | null): SchemeFormState {
  if (!scheme) {
    return {
      slug: '',
      official_name: '',
      display_name: '',
      government_type: 'state',
      implementing_department: '',
      is_featured: false,
      is_demo_sample: false,
      categories: ['financial_assistance'],
      state_codes: ['AP'],
      district_codes_text: '',
      crop_applicability_text: 'All Crops',
      application_method: 'online',
      application_url: '',
      guidelines_url: '',
      application_start_date: '',
      application_deadline: '',
      effective_date: '',
      application_status: 'verification_required',
      verification_status: 'pending_review',
      publication_status: 'draft',
      change_summary: 'Initial draft created in Admin Portal.',
      benefits: [],
      eligibility_rules: [],
      documents: [],
      application_steps: [],
      faqs: [],
      source_evidence: [],
    };
  }

  return {
    id: scheme.id,
    slug: scheme.slug,
    official_name: scheme.official_name,
    display_name: scheme.display_name,
    government_type: scheme.government_type,
    implementing_department: scheme.implementing_department,
    is_featured: scheme.is_featured,
    is_demo_sample: scheme.is_demo_sample,
    categories: scheme.categories,
    state_codes: scheme.state_codes,
    district_codes_text: scheme.district_codes.join(', '),
    crop_applicability_text: scheme.crop_applicability.join(', '),
    application_method: scheme.application_method,
    application_url: scheme.application_url ?? '',
    guidelines_url: scheme.guidelines_url ?? '',
    application_start_date: scheme.application_start_date?.slice(0, 10) ?? '',
    application_deadline: scheme.application_deadline?.slice(0, 10) ?? '',
    effective_date: scheme.effective_date?.slice(0, 10) ?? '',
    application_status: scheme.application_status,
    verification_status: scheme.verification_status,
    publication_status: scheme.publication_status,
    change_summary: '',
    benefits: (scheme.benefits ?? []).map((b) => ({
      id: b.id,
      benefit_type: b.benefit_type,
      amount_min: b.amount_min != null ? String(b.amount_min) : '',
      amount_max: b.amount_max != null ? String(b.amount_max) : '',
      currency: b.currency || 'INR',
      frequency: b.frequency ?? '',
      description_en: b.description_en,
      description_te: b.description_te ?? '',
      description_hi: b.description_hi ?? '',
      sort_order: b.sort_order,
    })),
    eligibility_rules: (scheme.eligibility_rules ?? []).map((r) => ({
      id: r.id,
      rule_key: r.rule_key,
      operator: r.operator,
      expected_value_text: serializeExpectedValue(r.expected_value),
      is_mandatory: r.is_mandatory,
      description_en: r.description_en,
      description_te: r.description_te ?? '',
      description_hi: r.description_hi ?? '',
      sort_order: r.sort_order,
    })),
    documents: (scheme.documents ?? []).map((d) => ({
      id: d.id,
      doc_code: d.doc_code,
      is_mandatory: d.is_mandatory,
      name_en: d.name_en,
      name_te: d.name_te ?? '',
      name_hi: d.name_hi ?? '',
      note_en: d.note_en ?? '',
      sort_order: d.sort_order,
    })),
    application_steps: (scheme.application_steps ?? []).map((st) => ({
      id: st.id,
      step_number: st.step_number,
      title_en: st.title_en,
      title_te: st.title_te ?? '',
      instruction_en: st.instruction_en,
      instruction_te: st.instruction_te ?? '',
    })),
    faqs: (scheme.faqs ?? []).map((f) => ({
      id: f.id,
      question_en: f.question_en,
      question_te: f.question_te ?? '',
      answer_en: f.answer_en,
      answer_te: f.answer_te ?? '',
      sort_order: f.sort_order,
    })),
    source_evidence: (scheme.source_evidence ?? []).map((ev) => ({
      id: ev.id,
      source_name: ev.source_name ?? '',
      source_url: ev.source_url,
      document_title: ev.document_title,
      published_at: ev.published_at?.slice(0, 10) ?? '',
      excerpt: ev.excerpt ?? '',
      content_hash: ev.content_hash,
      fetched_at: ev.fetched_at,
    })),
  };
}

interface SchemeEditorProps {
  initialScheme: Scheme | null;
  onCancel: () => void;
  onSaved: (message: string) => Promise<void>;
}

function SchemeEditorPanel({
  initialScheme,
  onCancel,
  onSaved,
}: SchemeEditorProps) {
  const { t } = useTranslation();
  const [form, setForm] = useState<SchemeFormState>(() =>
    createFormState(initialScheme)
  );
  const [slugTouched, setSlugTouched] = useState(Boolean(initialScheme));
  const [editorSection, setEditorSection] = useState<
    'core' | 'scope' | 'benefits' | 'rules' | 'docs' | 'steps' | 'faqs' | 'evidence'
  >('core');
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const buildPayload = (): SchemeUpsertPayload => {
    const benefits: Array<Omit<SchemeBenefit, 'id' | 'scheme_id'> & { id?: string }> =
      form.benefits.map((b, idx) => ({
        id: b.id,
        benefit_type: b.benefit_type,
        amount_min: b.amount_min.trim() ? Number(b.amount_min) : null,
        amount_max: b.amount_max.trim() ? Number(b.amount_max) : null,
        currency: b.currency.trim() || 'INR',
        frequency: b.frequency.trim() || null,
        description_en: b.description_en.trim(),
        description_te: b.description_te.trim() || null,
        description_hi: b.description_hi.trim() || null,
        sort_order: b.sort_order || idx + 1,
      }));

    const eligibility_rules: Array<
      Omit<SchemeEligibilityRule, 'id' | 'scheme_id'> & { id?: string }
    > = form.eligibility_rules.map((r, idx) => ({
      id: r.id,
      rule_key: r.rule_key.trim(),
      operator: r.operator,
      expected_value: parseExpectedValue(r.expected_value_text, r.operator),
      is_mandatory: r.is_mandatory,
      description_en: r.description_en.trim(),
      description_te: r.description_te.trim() || null,
      description_hi: r.description_hi.trim() || null,
      sort_order: r.sort_order || idx + 1,
    }));

    const documents: Array<Omit<SchemeDocument, 'id' | 'scheme_id'> & { id?: string }> =
      form.documents.map((d, idx) => ({
        id: d.id,
        doc_code: d.doc_code.trim() || `doc_${idx + 1}`,
        is_mandatory: d.is_mandatory,
        name_en: d.name_en.trim(),
        name_te: d.name_te.trim() || null,
        name_hi: d.name_hi.trim() || null,
        note_en: d.note_en.trim() || null,
        sort_order: d.sort_order || idx + 1,
      }));

    const application_steps: Array<
      Omit<SchemeApplicationStep, 'id' | 'scheme_id'> & { id?: string }
    > = form.application_steps.map((st, idx) => ({
      id: st.id,
      step_number: st.step_number || idx + 1,
      title_en: st.title_en.trim(),
      title_te: st.title_te.trim() || null,
      instruction_en: st.instruction_en.trim(),
      instruction_te: st.instruction_te.trim() || null,
    }));

    const faqs: Array<Omit<SchemeFaq, 'id' | 'scheme_id'> & { id?: string }> =
      form.faqs.map((f, idx) => ({
        id: f.id,
        question_en: f.question_en.trim(),
        question_te: f.question_te.trim() || null,
        answer_en: f.answer_en.trim(),
        answer_te: f.answer_te.trim() || null,
        sort_order: f.sort_order || idx + 1,
      }));

    const source_evidence: Array<
      Omit<SourceEvidence, 'id' | 'scheme_id'> & { id?: string }
    > = form.source_evidence.map((ev) => ({
      id: ev.id,
      source_name: ev.source_name.trim() || null,
      source_url: ev.source_url.trim(),
      document_title: ev.document_title.trim(),
      published_at: ev.published_at.trim() || null,
      fetched_at: ev.fetched_at || new Date().toISOString(),
      content_hash:
        ev.content_hash.trim() ||
        `manual-${ev.source_url.trim().length}-${Date.now()}`,
      excerpt: ev.excerpt.trim() || null,
    }));

    return {
      id: form.id,
      slug: form.slug.trim(),
      official_name: form.official_name.trim(),
      display_name: form.display_name.trim(),
      government_type: form.government_type,
      implementing_department: form.implementing_department.trim(),
      is_featured: form.is_featured,
      is_demo_sample: form.is_demo_sample,
      categories: form.categories,
      state_codes: form.state_codes,
      district_codes: form.district_codes_text
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean),
      crop_applicability: form.crop_applicability_text
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      application_method: form.application_method,
      application_url: form.application_url.trim() || null,
      guidelines_url: form.guidelines_url.trim() || null,
      application_start_date: form.application_start_date.trim() || null,
      application_deadline: form.application_deadline.trim() || null,
      effective_date: form.effective_date.trim() || null,
      application_status: form.application_status,
      verification_status: form.verification_status,
      publication_status: form.publication_status,
      change_summary: form.change_summary.trim() || undefined,
      benefits,
      eligibility_rules,
      documents,
      application_steps,
      faqs,
      source_evidence,
    };
  };

  const validateRequiredFields = (): boolean => {
    if (
      !form.slug.trim() ||
      !form.display_name.trim() ||
      !form.official_name.trim() ||
      !form.implementing_department.trim()
    ) {
      setFormError(t('validation.fixErrorsBeforeSubmit'));
      return false;
    }
    return true;
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!validateRequiredFields()) return;

    setSaving(true);
    try {
      const saved = await dataProvider.upsertScheme(buildPayload());
      await onSaved(
        `Saved scheme "${saved.display_name}" (v${saved.current_version}).`
      );
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : t('errors.unauthorized')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAndPublish = async () => {
    setFormError(null);
    if (!validateRequiredFields()) return;

    setPublishing(true);
    try {
      const saved = await dataProvider.upsertScheme(buildPayload());
      setForm((prev) => ({ ...prev, id: saved.id }));
      const published = await dataProvider.publishSchemeWithValidation(saved.id);
      await onSaved(
        `Published "${published.display_name}" (v${published.current_version}).`
      );
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : t('admin.schemes.validationErrorMissingSource')
      );
    } finally {
      setPublishing(false);
    }
  };

  const toggleCategory = (cat: SchemeCategory) => {
    setForm((prev) => ({
      ...prev,
      categories: prev.categories.includes(cat)
        ? prev.categories.filter((c) => c !== cat)
        : [...prev.categories, cat],
    }));
  };

  const toggleState = (code: string) => {
    setForm((prev) => ({
      ...prev,
      state_codes: prev.state_codes.includes(code)
        ? prev.state_codes.filter((s) => s !== code)
        : [...prev.state_codes, code],
    }));
  };

  const sections: Array<{ id: typeof editorSection; label: string }> = [
    { id: 'core', label: 'Core & Status' },
    { id: 'scope', label: 'Categories & Regions' },
    { id: 'benefits', label: `Benefits (${form.benefits.length})` },
    { id: 'rules', label: `Eligibility (${form.eligibility_rules.length})` },
    { id: 'docs', label: `Documents (${form.documents.length})` },
    { id: 'steps', label: `Steps (${form.application_steps.length})` },
    { id: 'faqs', label: `FAQs (${form.faqs.length})` },
    { id: 'evidence', label: `Evidence (${form.source_evidence.length})` },
  ];

  return (
    <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-5">
      <Card padding="md" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="outline"
            leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            onClick={onCancel}
          >
            {t('common.back')}
          </Button>
          <div>
            <h2 className="text-lg font-bold text-[#161E18]">
              {initialScheme
                ? `${t('admin.schemes.editScheme')}: ${initialScheme.display_name}`
                : t('admin.schemes.createNew')}
            </h2>
            {initialScheme && (
              <p className="text-xs text-[#59645C]">
                {t('admin.schemes.versionBadge', {
                  version: initialScheme.current_version,
                })}{' '}
                • {t(`status.${initialScheme.publication_status}`)}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            size="sm"
            variant="outline"
            isLoading={saving}
            disabled={publishing}
            leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
          >
            {t('admin.schemes.saveDraftButton')}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="primary"
            isLoading={publishing}
            disabled={saving}
            leftIcon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
            onClick={() => void handleSaveAndPublish()}
          >
            {t('admin.schemes.publishButton')}
          </Button>
        </div>
      </Card>

      {formError && (
        <AlertBanner
          variant="error"
          title={t('common.errorTitle')}
          onDismiss={() => setFormError(null)}
        >
          {formError}
        </AlertBanner>
      )}

      {/* Editor Section Tabs */}
      <div className="flex flex-wrap gap-2">
        {sections.map((sec) => (
          <Button
            key={sec.id}
            size="sm"
            variant={editorSection === sec.id ? 'primary' : 'outline'}
            onClick={() => setEditorSection(sec.id)}
          >
            {sec.label}
          </Button>
        ))}
      </div>

      {/* SECTION 1: CORE & STATUS */}
      {editorSection === 'core' && (
        <Card padding="md" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label={t('admin.schemes.fields.displayName')}
            required
            value={form.display_name}
            onChange={(e) => {
              const val = e.target.value;
              setForm((prev) => ({
                ...prev,
                display_name: val,
                slug: slugTouched ? prev.slug : slugifySchemeName(val),
              }));
            }}
          />
          <Input
            label={t('admin.schemes.fields.officialName')}
            required
            value={form.official_name}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, official_name: e.target.value }))
            }
          />
          <Input
            label={t('admin.schemes.fields.slug')}
            required
            value={form.slug}
            onChange={(e) => {
              setSlugTouched(true);
              setForm((prev) => ({ ...prev, slug: e.target.value }));
            }}
          />
          <Input
            label={t('admin.schemes.fields.department')}
            required
            value={form.implementing_department}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                implementing_department: e.target.value,
              }))
            }
          />

          <Select
            label={t('admin.schemes.fields.govtType')}
            value={form.government_type}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                government_type: e.target.value as GovernmentType,
              }))
            }
            options={[
              { value: 'state', label: t('status.state') },
              { value: 'central', label: t('status.central') },
              { value: 'joint', label: t('status.joint') },
            ]}
          />

          <Select
            label={t('admin.schemes.fields.appMethod')}
            value={form.application_method}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                application_method: e.target.value as ApplicationMethod,
              }))
            }
            options={[
              { value: 'online', label: t('status.online') },
              { value: 'offline', label: t('status.offline') },
              {
                value: 'csc_rythu_bharosa_kendra',
                label: t('status.csc_rythu_bharosa_kendra'),
              },
              { value: 'hybrid', label: t('status.hybrid') },
            ]}
          />

          <Input
            label={t('admin.schemes.fields.appUrl')}
            type="url"
            value={form.application_url}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, application_url: e.target.value }))
            }
            placeholder="https://example.gov.in/"
          />

          <Input
            label={t('admin.schemes.fields.guidelinesUrl')}
            type="url"
            value={form.guidelines_url}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, guidelines_url: e.target.value }))
            }
            placeholder="https://example.gov.in/guidelines.pdf"
          />

          <Select
            label={t('admin.schemes.fields.appStatus')}
            value={form.application_status}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                application_status: e.target.value as ApplicationStatus,
              }))
            }
            options={APPLICATION_STATUSES.map((st) => ({
              value: st,
              label: t(`status.${st}`),
            }))}
          />

          <Select
            label={t('admin.schemes.fields.verificationStatus')}
            value={form.verification_status}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                verification_status: e.target.value as VerificationStatus,
              }))
            }
            options={VERIFICATION_STATUSES.map((st) => ({
              value: st,
              label: t(`status.${st}`),
            }))}
          />

          <Select
            label={t('admin.schemes.fields.pubStatus')}
            value={form.publication_status}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                publication_status: e.target.value as PublicationStatus,
              }))
            }
            options={PUBLICATION_STATUSES.map((st) => ({
              value: st,
              label: t(`status.${st}`),
            }))}
          />

          <Input
            label={t('admin.schemes.fields.effectiveDate')}
            type="date"
            value={form.effective_date}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, effective_date: e.target.value }))
            }
          />

          <Input
            label={t('admin.schemes.fields.startDate')}
            type="date"
            value={form.application_start_date}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                application_start_date: e.target.value,
              }))
            }
          />

          <Input
            label={t('admin.schemes.fields.deadline')}
            type="date"
            value={form.application_deadline}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                application_deadline: e.target.value,
              }))
            }
          />

          <div className="md:col-span-2 flex flex-col gap-3">
            <Input
              label={t('admin.schemes.fields.changeSummary')}
              value={form.change_summary}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, change_summary: e.target.value }))
              }
              placeholder="Summarize what changed for the immutable version history..."
            />

            <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#161E18] cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, is_featured: e.target.checked }))
                }
                className="h-4 w-4 accent-[#0E4D24]"
              />
              <span>{t('admin.schemes.fields.featured')}</span>
            </label>
          </div>
        </Card>
      )}

      {/* SECTION 2: CATEGORIES, STATES, DISTRICTS, CROPS */}
      {editorSection === 'scope' && (
        <Card padding="md" className="flex flex-col gap-5">
          <div>
            <p className="text-sm font-bold text-[#161E18] mb-2">
              {t('admin.schemes.fields.categories')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {ALL_CATEGORIES.map((cat) => (
                <label
                  key={cat.key}
                  className="min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E5E0D5] bg-[#FBF9F5] flex items-center gap-2.5 text-sm cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={form.categories.includes(cat.key)}
                    onChange={() => toggleCategory(cat.key)}
                    className="h-4 w-4 accent-[#0E4D24]"
                  />
                  <span>{cat.label.en}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-bold text-[#161E18] mb-2">
              {t('admin.schemes.fields.states')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {INDIAN_STATES.map((st) => (
                <label
                  key={st.code}
                  className="min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E5E0D5] bg-[#FBF9F5] flex items-center gap-2.5 text-sm cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={form.state_codes.includes(st.code)}
                    onChange={() => toggleState(st.code)}
                    className="h-4 w-4 accent-[#0E4D24]"
                  />
                  <span>
                    {st.name.en} ({st.code})
                  </span>
                </label>
              ))}
            </div>
          </div>

          <Input
            label={t('admin.schemes.fields.districts')}
            value={form.district_codes_text}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                district_codes_text: e.target.value,
              }))
            }
            helperText={`Comma-separated district codes (leave empty for state-wide). AP codes sample: ${AP_DISTRICTS.slice(0, 6)
              .map((d) => d.code)
              .join(', ')}...`}
          />

          <Input
            label={t('admin.schemes.fields.crops')}
            value={form.crop_applicability_text}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                crop_applicability_text: e.target.value,
              }))
            }
            helperText="Comma-separated crop names (e.g. Paddy, Cotton, Groundnut, All Crops)"
          />
        </Card>
      )}

      {/* SECTION 3: BENEFITS */}
      {editorSection === 'benefits' && (
        <Card padding="md" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#161E18]">
              {t('schemeDetail.benefitsHeading')}
            </h3>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  benefits: [
                    ...prev.benefits,
                    {
                      benefit_type: 'cash_transfer',
                      amount_min: '',
                      amount_max: '',
                      currency: 'INR',
                      frequency: 'Annual',
                      description_en: '',
                      description_te: '',
                      description_hi: '',
                      sort_order: prev.benefits.length + 1,
                    },
                  ],
                }))
              }
            >
              Add Benefit
            </Button>
          </div>
          {form.benefits.map((b, idx) => (
            <div
              key={b.id ?? `new-b-${idx}`}
              className="p-4 rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F5] flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-[#59645C]">
                  Benefit #{idx + 1}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<Trash2 className="h-4 w-4 text-[#991B1B]" />}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      benefits: prev.benefits.filter((_, i) => i !== idx),
                    }))
                  }
                >
                  {t('common.delete')}
                </Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <Select
                  label="Benefit Type"
                  value={b.benefit_type}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      benefits: prev.benefits.map((item, i) =>
                        i === idx
                          ? {
                              ...item,
                              benefit_type: e.target
                                .value as SchemeBenefit['benefit_type'],
                            }
                          : item
                      ),
                    }))
                  }
                  options={[
                    { value: 'cash_transfer', label: 'Cash Transfer' },
                    { value: 'subsidy', label: 'Subsidy' },
                    { value: 'insurance_cover', label: 'Insurance Cover' },
                    { value: 'interest_subvention', label: 'Interest Relief' },
                    { value: 'input_kit', label: 'Input Kit' },
                    { value: 'training', label: 'Training' },
                    { value: 'other', label: 'Other' },
                  ]}
                />
                <Input
                  label="Min Amount"
                  type="number"
                  value={b.amount_min}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      benefits: prev.benefits.map((item, i) =>
                        i === idx ? { ...item, amount_min: e.target.value } : item
                      ),
                    }))
                  }
                />
                <Input
                  label="Max Amount"
                  type="number"
                  value={b.amount_max}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      benefits: prev.benefits.map((item, i) =>
                        i === idx ? { ...item, amount_max: e.target.value } : item
                      ),
                    }))
                  }
                />
                <Input
                  label={t('schemeDetail.benefitFrequencyLabel')}
                  value={b.frequency}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      benefits: prev.benefits.map((item, i) =>
                        i === idx ? { ...item, frequency: e.target.value } : item
                      ),
                    }))
                  }
                />
              </div>
              <Input
                label="Description (English)"
                value={b.description_en}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    benefits: prev.benefits.map((item, i) =>
                      i === idx
                        ? { ...item, description_en: e.target.value }
                        : item
                    ),
                  }))
                }
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Description (Telugu)"
                  value={b.description_te}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      benefits: prev.benefits.map((item, i) =>
                        i === idx
                          ? { ...item, description_te: e.target.value }
                          : item
                      ),
                    }))
                  }
                />
                <Input
                  label="Description (Hindi)"
                  value={b.description_hi}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      benefits: prev.benefits.map((item, i) =>
                        i === idx
                          ? { ...item, description_hi: e.target.value }
                          : item
                      ),
                    }))
                  }
                />
              </div>
            </div>
          ))}
        </Card>
      )}

      {/* SECTION 4: ELIGIBILITY RULES */}
      {editorSection === 'rules' && (
        <Card padding="md" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#161E18]">
              {t('schemeDetail.eligibilityHeading')}
            </h3>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  eligibility_rules: [
                    ...prev.eligibility_rules,
                    {
                      rule_key: 'farmer_category',
                      operator: 'in',
                      expected_value_text: 'marginal, small',
                      is_mandatory: true,
                      description_en: '',
                      description_te: '',
                      description_hi: '',
                      sort_order: prev.eligibility_rules.length + 1,
                    },
                  ],
                }))
              }
            >
              Add Rule
            </Button>
          </div>
          {form.eligibility_rules.map((r, idx) => (
            <div
              key={r.id ?? `new-r-${idx}`}
              className="p-4 rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F5] flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-[#59645C]">
                  Rule #{idx + 1}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<Trash2 className="h-4 w-4 text-[#991B1B]" />}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      eligibility_rules: prev.eligibility_rules.filter(
                        (_, i) => i !== idx
                      ),
                    }))
                  }
                >
                  {t('common.delete')}
                </Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="Rule Key"
                  value={r.rule_key}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      eligibility_rules: prev.eligibility_rules.map((item, i) =>
                        i === idx ? { ...item, rule_key: e.target.value } : item
                      ),
                    }))
                  }
                />
                <Select
                  label="Operator"
                  value={r.operator}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      eligibility_rules: prev.eligibility_rules.map((item, i) =>
                        i === idx
                          ? { ...item, operator: e.target.value as RuleOperator }
                          : item
                      ),
                    }))
                  }
                  options={RULE_OPERATORS.map((op) => ({
                    value: op,
                    label: op,
                  }))}
                />
                <Input
                  label="Expected Value"
                  value={r.expected_value_text}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      eligibility_rules: prev.eligibility_rules.map((item, i) =>
                        i === idx
                          ? { ...item, expected_value_text: e.target.value }
                          : item
                      ),
                    }))
                  }
                />
              </div>
              <Input
                label="Description (English)"
                value={r.description_en}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    eligibility_rules: prev.eligibility_rules.map((item, i) =>
                      i === idx
                        ? { ...item, description_en: e.target.value }
                        : item
                    ),
                  }))
                }
              />
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-[#161E18] cursor-pointer">
                <input
                  type="checkbox"
                  checked={r.is_mandatory}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      eligibility_rules: prev.eligibility_rules.map((item, i) =>
                        i === idx
                          ? { ...item, is_mandatory: e.target.checked }
                          : item
                      ),
                    }))
                  }
                  className="h-4 w-4 accent-[#0E4D24]"
                />
                <span>{t('schemeDetail.mandatoryLabel')}</span>
              </label>
            </div>
          ))}
        </Card>
      )}

      {/* SECTION 5: DOCUMENTS */}
      {editorSection === 'docs' && (
        <Card padding="md" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#161E18]">
              {t('schemeDetail.documentsHeading')}
            </h3>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  documents: [
                    ...prev.documents,
                    {
                      doc_code: `doc_${prev.documents.length + 1}`,
                      is_mandatory: true,
                      name_en: '',
                      name_te: '',
                      name_hi: '',
                      note_en: '',
                      sort_order: prev.documents.length + 1,
                    },
                  ],
                }))
              }
            >
              Add Document
            </Button>
          </div>
          {form.documents.map((d, idx) => (
            <div
              key={d.id ?? `new-d-${idx}`}
              className="p-4 rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F5] flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-[#59645C]">
                  Document #{idx + 1}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<Trash2 className="h-4 w-4 text-[#991B1B]" />}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      documents: prev.documents.filter((_, i) => i !== idx),
                    }))
                  }
                >
                  {t('common.delete')}
                </Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Document Code"
                  value={d.doc_code}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      documents: prev.documents.map((item, i) =>
                        i === idx ? { ...item, doc_code: e.target.value } : item
                      ),
                    }))
                  }
                />
                <Input
                  label="Name (English)"
                  value={d.name_en}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      documents: prev.documents.map((item, i) =>
                        i === idx ? { ...item, name_en: e.target.value } : item
                      ),
                    }))
                  }
                />
                <Input
                  label="Name (Telugu)"
                  value={d.name_te}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      documents: prev.documents.map((item, i) =>
                        i === idx ? { ...item, name_te: e.target.value } : item
                      ),
                    }))
                  }
                />
                <Input
                  label="Note (English)"
                  value={d.note_en}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      documents: prev.documents.map((item, i) =>
                        i === idx ? { ...item, note_en: e.target.value } : item
                      ),
                    }))
                  }
                />
              </div>
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-[#161E18] cursor-pointer">
                <input
                  type="checkbox"
                  checked={d.is_mandatory}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      documents: prev.documents.map((item, i) =>
                        i === idx
                          ? { ...item, is_mandatory: e.target.checked }
                          : item
                      ),
                    }))
                  }
                  className="h-4 w-4 accent-[#0E4D24]"
                />
                <span>{t('schemeDetail.mandatoryLabel')}</span>
              </label>
            </div>
          ))}
        </Card>
      )}

      {/* SECTION 6: APPLICATION STEPS */}
      {editorSection === 'steps' && (
        <Card padding="md" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#161E18]">
              {t('schemeDetail.stepsHeading')}
            </h3>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  application_steps: [
                    ...prev.application_steps,
                    {
                      step_number: prev.application_steps.length + 1,
                      title_en: '',
                      title_te: '',
                      instruction_en: '',
                      instruction_te: '',
                    },
                  ],
                }))
              }
            >
              Add Step
            </Button>
          </div>
          {form.application_steps.map((st, idx) => (
            <div
              key={st.id ?? `new-st-${idx}`}
              className="p-4 rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F5] flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-[#59645C]">
                  Step #{idx + 1}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<Trash2 className="h-4 w-4 text-[#991B1B]" />}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      application_steps: prev.application_steps.filter(
                        (_, i) => i !== idx
                      ),
                    }))
                  }
                >
                  {t('common.delete')}
                </Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Step Title (English)"
                  value={st.title_en}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      application_steps: prev.application_steps.map((item, i) =>
                        i === idx ? { ...item, title_en: e.target.value } : item
                      ),
                    }))
                  }
                />
                <Input
                  label="Step Title (Telugu)"
                  value={st.title_te}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      application_steps: prev.application_steps.map((item, i) =>
                        i === idx ? { ...item, title_te: e.target.value } : item
                      ),
                    }))
                  }
                />
              </div>
              <Input
                label="Instruction (English)"
                value={st.instruction_en}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    application_steps: prev.application_steps.map((item, i) =>
                      i === idx
                        ? { ...item, instruction_en: e.target.value }
                        : item
                    ),
                  }))
                }
              />
              <Input
                label="Instruction (Telugu)"
                value={st.instruction_te}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    application_steps: prev.application_steps.map((item, i) =>
                      i === idx
                        ? { ...item, instruction_te: e.target.value }
                        : item
                    ),
                  }))
                }
              />
            </div>
          ))}
        </Card>
      )}

      {/* SECTION 7: FAQS */}
      {editorSection === 'faqs' && (
        <Card padding="md" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#161E18]">
              {t('schemeDetail.faqsHeading')}
            </h3>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  faqs: [
                    ...prev.faqs,
                    {
                      question_en: '',
                      question_te: '',
                      answer_en: '',
                      answer_te: '',
                      sort_order: prev.faqs.length + 1,
                    },
                  ],
                }))
              }
            >
              Add FAQ
            </Button>
          </div>
          {form.faqs.map((faq, idx) => (
            <div
              key={faq.id ?? `new-faq-${idx}`}
              className="p-4 rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F5] flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-[#59645C]">
                  FAQ #{idx + 1}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<Trash2 className="h-4 w-4 text-[#991B1B]" />}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      faqs: prev.faqs.filter((_, i) => i !== idx),
                    }))
                  }
                >
                  {t('common.delete')}
                </Button>
              </div>
              <Input
                label="Question (English)"
                value={faq.question_en}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    faqs: prev.faqs.map((item, i) =>
                      i === idx ? { ...item, question_en: e.target.value } : item
                    ),
                  }))
                }
              />
              <Input
                label="Answer (English)"
                value={faq.answer_en}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    faqs: prev.faqs.map((item, i) =>
                      i === idx ? { ...item, answer_en: e.target.value } : item
                    ),
                  }))
                }
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Question (Telugu)"
                  value={faq.question_te}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      faqs: prev.faqs.map((item, i) =>
                        i === idx
                          ? { ...item, question_te: e.target.value }
                          : item
                      ),
                    }))
                  }
                />
                <Input
                  label="Answer (Telugu)"
                  value={faq.answer_te}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      faqs: prev.faqs.map((item, i) =>
                        i === idx ? { ...item, answer_te: e.target.value } : item
                      ),
                    }))
                  }
                />
              </div>
            </div>
          ))}
        </Card>
      )}

      {/* SECTION 8: SOURCE EVIDENCE */}
      {editorSection === 'evidence' && (
        <Card padding="md" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#161E18]">
                {t('schemeDetail.sourceEvidenceHeading')}
              </h3>
              <p className="text-xs text-[#59645C]">
                {t('admin.schemes.validationErrorMissingSource')}
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  source_evidence: [
                    ...prev.source_evidence,
                    {
                      source_name: '',
                      source_url: '',
                      document_title: '',
                      published_at: '',
                      excerpt: '',
                      content_hash: '',
                      fetched_at: new Date().toISOString(),
                    },
                  ],
                }))
              }
            >
              Add Source Evidence
            </Button>
          </div>
          {form.source_evidence.map((ev, idx) => (
            <div
              key={ev.id ?? `new-ev-${idx}`}
              className="p-4 rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F5] flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-[#59645C]">
                  Evidence #{idx + 1}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<Trash2 className="h-4 w-4 text-[#991B1B]" />}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      source_evidence: prev.source_evidence.filter(
                        (_, i) => i !== idx
                      ),
                    }))
                  }
                >
                  {t('common.delete')}
                </Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Source Name"
                  value={ev.source_name}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      source_evidence: prev.source_evidence.map((item, i) =>
                        i === idx
                          ? { ...item, source_name: e.target.value }
                          : item
                      ),
                    }))
                  }
                />
                <Input
                  label="Document Title"
                  value={ev.document_title}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      source_evidence: prev.source_evidence.map((item, i) =>
                        i === idx
                          ? { ...item, document_title: e.target.value }
                          : item
                      ),
                    }))
                  }
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label={t('schemeDetail.sourceUrlLabel')}
                  type="url"
                  value={ev.source_url}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      source_evidence: prev.source_evidence.map((item, i) =>
                        i === idx
                          ? { ...item, source_url: e.target.value }
                          : item
                      ),
                    }))
                  }
                />
                <Input
                  label={t('schemeDetail.publishedOnLabel')}
                  type="date"
                  value={ev.published_at}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      source_evidence: prev.source_evidence.map((item, i) =>
                        i === idx
                          ? { ...item, published_at: e.target.value }
                          : item
                      ),
                    }))
                  }
                />
              </div>
              <Input
                label={t('schemeDetail.excerptLabel')}
                value={ev.excerpt}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    source_evidence: prev.source_evidence.map((item, i) =>
                      i === idx ? { ...item, excerpt: e.target.value } : item
                    ),
                  }))
                }
              />
            </div>
          ))}
        </Card>
      )}
    </form>
  );
}

export function AdminSchemesPage() {
  const { t, formatDate } = useTranslation();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const isCreateRoute =
    searchParams.get('create') === '1' ||
    location.pathname.endsWith('/schemes/new');

  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [pubFilter, setPubFilter] = useState<PublicationStatus | 'all'>('all');
  const [govtFilter, setGovtFilter] = useState<GovernmentType | 'all'>('all');
  const [page, setPage] = useState(1);

  const [editingScheme, setEditingScheme] = useState<Scheme | null>(null);
  const [busySchemeId, setBusySchemeId] = useState<string | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Scheme | null>(null);
  const [archiving, setArchiving] = useState(false);

  const loadSchemes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await dataProvider.listSchemes({
        includeDrafts: true,
        page: 1,
        pageSize: 200,
      });
      setSchemes(res.items);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('errors.networkError')
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    let active = true;
    dataProvider
      .listSchemes({
        includeDrafts: true,
        page: 1,
        pageSize: 200,
      })
      .then((res) => {
        if (!active) return;
        setSchemes(res.items);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : t('errors.networkError')
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t]);

  const filteredSchemes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return schemes.filter((s) => {
      if (pubFilter !== 'all' && s.publication_status !== pubFilter) {
        return false;
      }
      if (govtFilter !== 'all' && s.government_type !== govtFilter) {
        return false;
      }
      if (!q) return true;
      return (
        s.display_name.toLowerCase().includes(q) ||
        s.official_name.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        s.implementing_department.toLowerCase().includes(q)
      );
    });
  }, [schemes, searchQuery, pubFilter, govtFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredSchemes.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedSchemes = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredSchemes.slice(start, start + PAGE_SIZE);
  }, [filteredSchemes, safePage]);

  const handlePublish = async (scheme: Scheme) => {
    setBusySchemeId(scheme.id);
    setFeedback(null);
    try {
      const published = await dataProvider.publishSchemeWithValidation(scheme.id);
      setFeedback({
        type: 'success',
        message: `Published "${published.display_name}" (v${published.current_version}).`,
      });
      await loadSchemes();
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : t('admin.schemes.validationErrorMissingSource'),
      });
    } finally {
      setBusySchemeId(null);
    }
  };

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    setFeedback(null);
    try {
      const archived = await dataProvider.archiveScheme(archiveTarget.id);
      setFeedback({
        type: 'success',
        message: `Archived "${archived.display_name}".`,
      });
      setArchiveTarget(null);
      await loadSchemes();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t('errors.unauthorized'),
      });
      setArchiveTarget(null);
    } finally {
      setArchiving(false);
    }
  };

  const columns: AdminTableColumn<Scheme>[] = [
    {
      key: 'scheme',
      header: t('admin.schemes.fields.displayName'),
      render: (row) => (
        <div className="min-w-[200px]">
          <p className="font-semibold text-[#161E18]">{row.display_name}</p>
          <p className="text-xs text-[#59645C] truncate max-w-[260px]">
            {row.implementing_department}
          </p>
          <p className="text-[11px] font-mono text-[#59645C]">{row.slug}</p>
        </div>
      ),
    },
    {
      key: 'govt',
      header: t('admin.schemes.fields.govtType'),
      render: (row) => (
        <StatusBadge tone="neutral">
          {t(`status.${row.government_type}`)}
        </StatusBadge>
      ),
    },
    {
      key: 'pub',
      header: t('admin.schemes.fields.pubStatus'),
      render: (row) => (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge tone={getPublicationTone(row.publication_status)}>
            {t(`status.${row.publication_status}`)}
          </StatusBadge>
          <StatusBadge tone={getVerificationTone(row.verification_status)}>
            {t(`status.${row.verification_status}`)}
          </StatusBadge>
        </div>
      ),
    },
    {
      key: 'version',
      header: t('admin.versions.versionNumber'),
      render: (row) => (
        <div className="text-xs">
          <p className="font-mono font-bold text-[#161E18]">
            {t('admin.schemes.versionBadge', { version: row.current_version })}
          </p>
          <p className="text-[#59645C]">
            {formatDate(row.last_verified_at)}
          </p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: t('admin.logs.action'),
      align: 'right',
      render: (row) => (
        <div className="flex flex-wrap justify-end gap-2 min-w-[230px]">
          <Button
            size="sm"
            variant="outline"
            leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={() => {
              setFeedback(null);
              if (isCreateRoute) navigate('/admin/schemes', { replace: true });
              setEditingScheme(row);
            }}
          >
            {t('common.edit')}
          </Button>
          {row.publication_status !== 'published' && (
            <Button
              size="sm"
              variant="primary"
              isLoading={busySchemeId === row.id}
              leftIcon={
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              }
              onClick={() => void handlePublish(row)}
            >
              {t('admin.schemes.publishButton')}
            </Button>
          )}
          {row.publication_status !== 'archived' && (
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Archive className="h-3.5 w-3.5 text-[#991B1B]" aria-hidden="true" />}
              onClick={() => setArchiveTarget(row)}
            >
              {t('admin.schemes.archiveButton')}
            </Button>
          )}
        </div>
      ),
    },
  ];

  const isEditorOpen = editingScheme !== null || isCreateRoute;

  const closeEditor = () => {
    setEditingScheme(null);
    if (isCreateRoute) {
      navigate('/admin/schemes', { replace: true });
    }
  };

  return (
    <AdminLayout
      title={t('admin.schemes.title')}
      subtitle={t('admin.schemes.subtitle')}
      actions={
        !isEditorOpen ? (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadSchemes()}
              isLoading={loading}
              leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
            >
              {t('common.retry')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              onClick={() => {
                setEditingScheme(null);
                setFeedback(null);
                navigate('/admin/schemes?create=1');
              }}
            >
              {t('admin.schemes.createNew')}
            </Button>
          </>
        ) : undefined
      }
    >
      {error ? (
        <ErrorState
          title={t('common.errorTitle')}
          message={error}
          onRetry={() => void loadSchemes()}
          retryLabel={t('common.retry')}
        />
      ) : isEditorOpen ? (
        <SchemeEditorPanel
          key={editingScheme?.id ?? 'create-new'}
          initialScheme={editingScheme}
          onCancel={closeEditor}
          onSaved={async (msg) => {
            setFeedback({ type: 'success', message: msg });
            closeEditor();
            await loadSchemes();
          }}
        />
      ) : (
        <div className="flex flex-col gap-5">
          {feedback && (
            <AlertBanner
              variant={feedback.type}
              onDismiss={() => setFeedback(null)}
            >
              {feedback.message}
            </AlertBanner>
          )}

          <Card padding="md">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input
                label={t('common.search')}
                placeholder={t('admin.schemes.searchPlaceholder')}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              />

              <Select
                label={t('admin.schemes.fields.pubStatus')}
                value={pubFilter}
                onChange={(e) => {
                  setPubFilter(e.target.value as PublicationStatus | 'all');
                  setPage(1);
                }}
                options={[
                  { value: 'all', label: t('common.all') },
                  { value: 'published', label: t('status.published') },
                  { value: 'draft', label: t('status.draft') },
                  { value: 'archived', label: t('status.archived') },
                ]}
              />

              <Select
                label={t('admin.schemes.fields.govtType')}
                value={govtFilter}
                onChange={(e) => {
                  setGovtFilter(e.target.value as GovernmentType | 'all');
                  setPage(1);
                }}
                options={[
                  { value: 'all', label: t('common.all') },
                  { value: 'state', label: t('status.state') },
                  { value: 'central', label: t('status.central') },
                  { value: 'joint', label: t('status.joint') },
                ]}
              />
            </div>
          </Card>

          <AdminTable
            columns={columns}
            data={pagedSchemes}
            getRowKey={(row) => row.id}
            caption={t('admin.schemes.title')}
            isLoading={loading}
            loadingLabel={t('common.loading')}
            emptyTitle={t('common.emptyTitle')}
            emptyDescription={t('common.emptyDescription')}
            page={safePage}
            totalPages={totalPages}
            totalItems={filteredSchemes.length}
            previousLabel={t('common.previous')}
            nextLabel={t('common.next')}
            onPageChange={setPage}
          />

          <ConfirmDialog
            isOpen={archiveTarget !== null}
            onClose={() => setArchiveTarget(null)}
            onConfirm={handleConfirmArchive}
            isConfirming={archiving}
            variant="danger"
            title={t('admin.schemes.archiveButton')}
            message={
              archiveTarget
                ? `Archive "${archiveTarget.display_name}"? Archived schemes are hidden from public farmer discovery while preserving version history.`
                : ''
            }
            confirmLabel={t('admin.schemes.archiveButton')}
            cancelLabel={t('common.cancel')}
          />
        </div>
      )}
    </AdminLayout>
  );
}

export default AdminSchemesPage;
