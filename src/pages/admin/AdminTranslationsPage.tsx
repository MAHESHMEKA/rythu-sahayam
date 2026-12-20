import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Languages,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
} from 'lucide-react';
import {
  AdminLayout,
  AdminTable,
  getTranslationTone,
  type AdminTableColumn,
} from '../../components/admin';
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Select,
  Spinner,
  StatusBadge,
} from '../../components/ui';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';
import type {
  LanguageCode,
  Scheme,
  SchemeTranslation,
  TerminologyGlossaryEntry,
  TranslationStatus,
} from '../../types';

const LANGUAGES: LanguageCode[] = ['en', 'te', 'hi'];
const LANG_NAMES: Record<LanguageCode, string> = {
  en: 'English (EN)',
  te: 'తెలుగు (TE)',
  hi: 'हिंदी (HI)',
};

type TranslationDraftFields = Omit<
  SchemeTranslation,
  'id' | 'scheme_id' | 'reviewed_by' | 'reviewed_at' | 'created_at' | 'updated_at'
>;

function createEmptyTranslationDraft(
  language: LanguageCode,
  scheme: Scheme
): TranslationDraftFields {
  return {
    language,
    title: language === 'en' ? scheme.display_name : '',
    short_description: '',
    detailed_description: '',
    benefits_summary: '',
    eligibility_summary: '',
    documents_summary: '',
    application_steps_summary: '',
    translation_status: 'draft',
  };
}

function toDraftFields(
  language: LanguageCode,
  scheme: Scheme
): TranslationDraftFields {
  const existing = scheme.translations?.[language];
  if (!existing) return createEmptyTranslationDraft(language, scheme);
  return {
    language,
    title: existing.title,
    short_description: existing.short_description,
    detailed_description: existing.detailed_description,
    benefits_summary: existing.benefits_summary,
    eligibility_summary: existing.eligibility_summary,
    documents_summary: existing.documents_summary,
    application_steps_summary: existing.application_steps_summary,
    translation_status: existing.translation_status,
  };
}

interface GlossaryFormState {
  id?: string;
  term_key: string;
  term_en: string;
  term_te: string;
  term_hi: string;
  category: string;
  context_note: string;
  is_verified: boolean;
}

const EMPTY_GLOSSARY: GlossaryFormState = {
  term_key: '',
  term_en: '',
  term_te: '',
  term_hi: '',
  category: 'general',
  context_note: '',
  is_verified: true,
};

const GLOSSARY_PAGE_SIZE = 12;

export function AdminTranslationsPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const activeTab =
    searchParams.get('tab') === 'glossary' ||
    location.pathname.endsWith('/glossary')
      ? 'glossary'
      : 'translations';

  const [pendingQueue, setPendingQueue] = useState<
    Array<{ scheme: Scheme; translation: SchemeTranslation }>
  >([]);
  const [allSchemes, setAllSchemes] = useState<Scheme[]>([]);
  const [glossary, setGlossary] = useState<TerminologyGlossaryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Queue / List filters
  const [queueFilter, setQueueFilter] = useState<'pending' | 'all_schemes'>(
    'pending'
  );
  const [langFilter, setLangFilter] = useState<LanguageCode | 'all'>('all');

  // Side-by-side Editor state
  const [editingSchemeId, setEditingSchemeId] = useState<string | null>(null);
  const [draftsByLang, setDraftsByLang] = useState<
    Record<LanguageCode, TranslationDraftFields> | null
  >(null);
  const [savingLang, setSavingLang] = useState<LanguageCode | null>(null);
  const [verifyingLang, setVerifyingLang] = useState<LanguageCode | null>(null);

  // Glossary tab state
  const [glossarySearch, setGlossarySearch] = useState('');
  const [glossaryPage, setGlossaryPage] = useState(1);
  const [glossaryModalOpen, setGlossaryModalOpen] = useState(false);
  const [glossaryForm, setGlossaryForm] =
    useState<GlossaryFormState>(EMPTY_GLOSSARY);
  const [savingGlossary, setSavingGlossary] = useState(false);

  const fetchTranslationData = useCallback(async () => {
    const [pendingRes, schemesRes, glossaryRes] = await Promise.all([
      dataProvider.listPendingTranslations(),
      dataProvider.listSchemes({
        includeDrafts: true,
        page: 1,
        pageSize: 200,
      }),
      dataProvider.getGlossaryTerms(),
    ]);
    return { pendingRes, schemesRes, glossaryRes };
  }, []);

  const syncDraftsFromSchemes = useCallback(
    (items: Scheme[], targetId: string | null) => {
      if (!targetId) return;
      const refreshed = items.find((s) => s.id === targetId);
      if (refreshed) {
        setDraftsByLang({
          en: toDraftFields('en', refreshed),
          te: toDraftFields('te', refreshed),
          hi: toDraftFields('hi', refreshed),
        });
      }
    },
    []
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { pendingRes, schemesRes, glossaryRes } =
        await fetchTranslationData();
      setPendingQueue(pendingRes);
      setAllSchemes(schemesRes.items);
      setGlossary(glossaryRes);
      syncDraftsFromSchemes(schemesRes.items, editingSchemeId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('errors.networkError')
      );
    } finally {
      setLoading(false);
    }
  }, [editingSchemeId, fetchTranslationData, syncDraftsFromSchemes, t]);

  useEffect(() => {
    let active = true;
    fetchTranslationData()
      .then(({ pendingRes, schemesRes, glossaryRes }) => {
        if (!active) return;
        setPendingQueue(pendingRes);
        setAllSchemes(schemesRes.items);
        setGlossary(glossaryRes);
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
  }, [fetchTranslationData, t]);

  const editingScheme = useMemo(
    () => allSchemes.find((s) => s.id === editingSchemeId) ?? null,
    [allSchemes, editingSchemeId]
  );

  const openEditorForScheme = (scheme: Scheme) => {
    setEditingSchemeId(scheme.id);
    setDraftsByLang({
      en: toDraftFields('en', scheme),
      te: toDraftFields('te', scheme),
      hi: toDraftFields('hi', scheme),
    });
    setFeedback(null);
  };

  const closeEditor = () => {
    setEditingSchemeId(null);
    setDraftsByLang(null);
  };

  const handleSaveLanguage = async (language: LanguageCode) => {
    if (!editingScheme || !draftsByLang) return;
    const draft = draftsByLang[language];
    if (!draft.title.trim()) {
      setFeedback({
        type: 'error',
        message: `${LANG_NAMES[language]}: ${t('validation.requiredField')} (${t('admin.translations.fieldsTitle')})`,
      });
      return;
    }

    setSavingLang(language);
    setFeedback(null);
    try {
      await dataProvider.updateSchemeTranslation(editingScheme.id, {
        ...draft,
        title: draft.title.trim(),
      });
      setFeedback({
        type: 'success',
        message: `${LANG_NAMES[language]} saved for "${editingScheme.display_name}".`,
      });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t('errors.unauthorized'),
      });
    } finally {
      setSavingLang(null);
    }
  };

  const handleTransitionStatus = async (
    language: LanguageCode,
    nextStatus: TranslationStatus
  ) => {
    if (!editingScheme || !draftsByLang) return;
    const draft = draftsByLang[language];
    if (!draft.title.trim()) {
      setFeedback({
        type: 'error',
        message: `Please enter and save a ${LANG_NAMES[language]} title before changing verification status.`,
      });
      return;
    }

    setVerifyingLang(language);
    setFeedback(null);
    try {
      // Ensure translation row exists with latest edits before status transition
      await dataProvider.updateSchemeTranslation(editingScheme.id, {
        ...draft,
        title: draft.title.trim(),
      });
      await dataProvider.verifyTranslation(
        editingScheme.id,
        language,
        nextStatus
      );
      setFeedback({
        type: 'success',
        message: `${LANG_NAMES[language]} marked as "${t(`status.${nextStatus}`)}".`,
      });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t('errors.unauthorized'),
      });
    } finally {
      setVerifyingLang(null);
    }
  };

  const filteredPendingQueue = useMemo(() => {
    return pendingQueue.filter(
      (item) =>
        langFilter === 'all' || item.translation.language === langFilter
    );
  }, [pendingQueue, langFilter]);

  const filteredGlossary = useMemo(() => {
    const q = glossarySearch.trim().toLowerCase();
    return glossary.filter(
      (g) =>
        !q ||
        g.term_key.toLowerCase().includes(q) ||
        g.term_en.toLowerCase().includes(q) ||
        g.term_te.toLowerCase().includes(q) ||
        g.term_hi.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q)
    );
  }, [glossary, glossarySearch]);

  const glossaryTotalPages = Math.max(
    1,
    Math.ceil(filteredGlossary.length / GLOSSARY_PAGE_SIZE)
  );
  const safeGlossaryPage = Math.min(glossaryPage, glossaryTotalPages);
  const pagedGlossary = useMemo(() => {
    const start = (safeGlossaryPage - 1) * GLOSSARY_PAGE_SIZE;
    return filteredGlossary.slice(start, start + GLOSSARY_PAGE_SIZE);
  }, [filteredGlossary, safeGlossaryPage]);

  const handleSaveGlossary = async (event: FormEvent) => {
    event.preventDefault();
    if (
      !glossaryForm.term_key.trim() ||
      !glossaryForm.term_en.trim() ||
      !glossaryForm.term_te.trim() ||
      !glossaryForm.term_hi.trim()
    ) {
      setFeedback({ type: 'error', message: t('validation.requiredField') });
      return;
    }

    setSavingGlossary(true);
    setFeedback(null);
    try {
      await dataProvider.upsertGlossaryTerm({
        id: glossaryForm.id,
        term_key: glossaryForm.term_key.trim(),
        term_en: glossaryForm.term_en.trim(),
        term_te: glossaryForm.term_te.trim(),
        term_hi: glossaryForm.term_hi.trim(),
        category: glossaryForm.category.trim() || 'general',
        context_note: glossaryForm.context_note.trim() || null,
        is_verified: glossaryForm.is_verified,
      });
      setGlossaryModalOpen(false);
      setFeedback({
        type: 'success',
        message: `Glossary term "${glossaryForm.term_en.trim()}" saved.`,
      });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t('errors.unauthorized'),
      });
    } finally {
      setSavingGlossary(false);
    }
  };

  const glossaryCols: AdminTableColumn<TerminologyGlossaryEntry>[] = [
    {
      key: 'key',
      header: t('admin.glossary.termKey'),
      render: (g) => (
        <div>
          <code className="text-xs font-mono text-[#161E18]">{g.term_key}</code>
          <p className="text-[11px] text-[#59645C]">{g.category}</p>
        </div>
      ),
    },
    {
      key: 'en',
      header: t('admin.glossary.termEn'),
      render: (g) => <span className="font-semibold">{g.term_en}</span>,
    },
    {
      key: 'te',
      header: t('admin.glossary.termTe'),
      render: (g) => <span>{g.term_te}</span>,
    },
    {
      key: 'hi',
      header: t('admin.glossary.termHi'),
      render: (g) => <span>{g.term_hi}</span>,
    },
    {
      key: 'note',
      header: t('admin.glossary.contextNote'),
      render: (g) => (
        <span className="text-xs text-[#434E46]">
          {g.context_note || '—'}
        </span>
      ),
    },
    {
      key: 'verified',
      header: t('admin.translations.statusLabel'),
      render: (g) => (
        <StatusBadge tone={g.is_verified ? 'open' : 'warning'}>
          {g.is_verified ? t('status.verified') : t('status.draft')}
        </StatusBadge>
      ),
    },
    {
      key: 'edit',
      header: t('common.edit'),
      align: 'right',
      render: (g) => (
        <Button
          size="sm"
          variant="outline"
          leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
          onClick={() => {
            setGlossaryForm({
              id: g.id,
              term_key: g.term_key,
              term_en: g.term_en,
              term_te: g.term_te,
              term_hi: g.term_hi,
              category: g.category,
              context_note: g.context_note ?? '',
              is_verified: g.is_verified,
            });
            setGlossaryModalOpen(true);
          }}
        >
          {t('common.edit')}
        </Button>
      ),
    },
  ];

  const switchTopTab = (nextTab: 'translations' | 'glossary') => {
    closeEditor();
    if (location.pathname.endsWith('/glossary')) {
      navigate(
        nextTab === 'glossary'
          ? '/admin/translations?tab=glossary'
          : '/admin/translations',
        { replace: true }
      );
      return;
    }
    if (nextTab === 'glossary') {
      setSearchParams({ tab: 'glossary' });
    } else {
      setSearchParams({});
    }
  };

  return (
    <AdminLayout
      title={
        activeTab === 'glossary'
          ? t('admin.glossary.title')
          : t('admin.translations.title')
      }
      subtitle={
        activeTab === 'glossary'
          ? t('admin.glossary.subtitle')
          : t('admin.translations.subtitle')
      }
      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadData()}
            isLoading={loading}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            {t('common.retry')}
          </Button>
          {activeTab === 'glossary' && (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              onClick={() => {
                setGlossaryForm(EMPTY_GLOSSARY);
                setGlossaryModalOpen(true);
              }}
            >
              {t('admin.glossary.addTerm')}
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {/* Top Mode Tabs */}
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={activeTab === 'translations' ? 'primary' : 'outline'}
            leftIcon={<Languages className="h-4 w-4" aria-hidden="true" />}
            onClick={() => switchTopTab('translations')}
          >
            {t('admin.sidebar.translations')} ({pendingQueue.length})
          </Button>
          <Button
            size="sm"
            variant={activeTab === 'glossary' ? 'primary' : 'outline'}
            leftIcon={<BookOpen className="h-4 w-4" aria-hidden="true" />}
            onClick={() => switchTopTab('glossary')}
          >
            {t('admin.sidebar.glossary')} ({glossary.length})
          </Button>
        </div>

        {feedback && (
          <AlertBanner
            variant={feedback.type}
            onDismiss={() => setFeedback(null)}
          >
            {feedback.message}
          </AlertBanner>
        )}

        {loading && allSchemes.length === 0 ? (
          <Card padding="lg" className="flex justify-center py-16">
            <Spinner size="lg" label={t('common.loading')} />
          </Card>
        ) : error ? (
          <ErrorState
            title={t('common.errorTitle')}
            message={error}
            onRetry={() => void loadData()}
            retryLabel={t('common.retry')}
          />
        ) : activeTab === 'glossary' ? (
          /* ================= TAB 2: GLOSSARY MANAGER ================= */
          <div className="flex flex-col gap-4">
            <Card padding="md">
              <div className="max-w-md">
                <Input
                  label={t('common.search')}
                  placeholder="Search key, English, Telugu, Hindi..."
                  value={glossarySearch}
                  onChange={(e) => {
                    setGlossarySearch(e.target.value);
                    setGlossaryPage(1);
                  }}
                />
              </div>
            </Card>

            <AdminTable
              columns={glossaryCols}
              data={pagedGlossary}
              getRowKey={(row) => row.id}
              caption={t('admin.glossary.title')}
              isLoading={loading}
              page={safeGlossaryPage}
              totalPages={glossaryTotalPages}
              totalItems={filteredGlossary.length}
              previousLabel={t('common.previous')}
              nextLabel={t('common.next')}
              onPageChange={setGlossaryPage}
            />
          </div>
        ) : editingScheme && draftsByLang ? (
          /* ============ TAB 1B: SIDE-BY-SIDE EN / TE / HI EDITOR ============ */
          <div className="flex flex-col gap-5">
            <Card padding="md" className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
                  onClick={closeEditor}
                >
                  {t('common.back')}
                </Button>
                <h2 className="mt-2 text-lg font-bold text-[#161E18]">
                  {editingScheme.display_name}
                </h2>
                <p className="text-xs text-[#59645C]">
                  Workflow: Draft → Awaiting Review → Reviewed → Verified
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.map((l) => (
                  <StatusBadge
                    key={l}
                    tone={getTranslationTone(draftsByLang[l].translation_status)}
                  >
                    {l.toUpperCase()}: {t(`status.${draftsByLang[l].translation_status}`)}
                  </StatusBadge>
                ))}
              </div>
            </Card>

            {/* Side-by-side 3-language grid */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
              {LANGUAGES.map((langCode) => {
                const draft = draftsByLang[langCode];
                const status = draft.translation_status;
                const isBusy =
                  savingLang === langCode || verifyingLang === langCode;

                const updateField = (
                  field: keyof TranslationDraftFields,
                  val: string
                ) => {
                  setDraftsByLang((prev) =>
                    prev
                      ? {
                          ...prev,
                          [langCode]: {
                            ...prev[langCode],
                            [field]: val,
                          },
                        }
                      : null
                  );
                };

                return (
                  <Card key={langCode} padding="md" className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#EFEAE0]">
                      <h3 className="text-base font-bold text-[#161E18]">
                        {LANG_NAMES[langCode]}
                      </h3>
                      <StatusBadge tone={getTranslationTone(status)}>
                        {t(`status.${status}`)}
                      </StatusBadge>
                    </div>

                    <Input
                      label={t('admin.translations.fieldsTitle')}
                      value={draft.title}
                      onChange={(e) => updateField('title', e.target.value)}
                    />

                    <div>
                      <label className="block text-sm font-semibold text-[#161E18] mb-1">
                        {t('admin.translations.shortDesc')}
                      </label>
                      <textarea
                        rows={2}
                        value={draft.short_description}
                        onChange={(e) =>
                          updateField('short_description', e.target.value)
                        }
                        className="w-full rounded-[10px] border border-[#CFC8B8] bg-white px-3 py-2 text-sm text-[#161E18]"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-[#161E18] mb-1">
                        {t('admin.translations.detailedDesc')}
                      </label>
                      <textarea
                        rows={3}
                        value={draft.detailed_description}
                        onChange={(e) =>
                          updateField('detailed_description', e.target.value)
                        }
                        className="w-full rounded-[10px] border border-[#CFC8B8] bg-white px-3 py-2 text-sm text-[#161E18]"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-[#161E18] mb-1">
                        {t('admin.translations.benefitsSummary')}
                      </label>
                      <textarea
                        rows={2}
                        value={draft.benefits_summary}
                        onChange={(e) =>
                          updateField('benefits_summary', e.target.value)
                        }
                        className="w-full rounded-[10px] border border-[#CFC8B8] bg-white px-3 py-2 text-sm text-[#161E18]"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-[#161E18] mb-1">
                        {t('admin.translations.eligibilitySummary')}
                      </label>
                      <textarea
                        rows={2}
                        value={draft.eligibility_summary}
                        onChange={(e) =>
                          updateField('eligibility_summary', e.target.value)
                        }
                        className="w-full rounded-[10px] border border-[#CFC8B8] bg-white px-3 py-2 text-sm text-[#161E18]"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-[#161E18] mb-1">
                        {t('admin.translations.documentsSummary')}
                      </label>
                      <textarea
                        rows={2}
                        value={draft.documents_summary}
                        onChange={(e) =>
                          updateField('documents_summary', e.target.value)
                        }
                        className="w-full rounded-[10px] border border-[#CFC8B8] bg-white px-3 py-2 text-sm text-[#161E18]"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-[#161E18] mb-1">
                        {t('admin.translations.stepsSummary')}
                      </label>
                      <textarea
                        rows={2}
                        value={draft.application_steps_summary}
                        onChange={(e) =>
                          updateField(
                            'application_steps_summary',
                            e.target.value
                          )
                        }
                        className="w-full rounded-[10px] border border-[#CFC8B8] bg-white px-3 py-2 text-sm text-[#161E18]"
                      />
                    </div>

                    {/* Save & Explicit Workflow Transition Buttons */}
                    <div className="pt-2 border-t border-[#EFEAE0] flex flex-col gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        fullWidth
                        isLoading={savingLang === langCode}
                        disabled={isBusy}
                        leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
                        onClick={() => void handleSaveLanguage(langCode)}
                      >
                        {t('admin.translations.saveTranslation')}
                      </Button>

                      {status === 'draft' && (
                        <Button
                          size="sm"
                          variant="amber"
                          fullWidth
                          isLoading={verifyingLang === langCode}
                          disabled={isBusy}
                          leftIcon={
                            <Send className="h-4 w-4" aria-hidden="true" />
                          }
                          onClick={() =>
                            void handleTransitionStatus(
                              langCode,
                              'awaiting_review'
                            )
                          }
                        >
                          Submit for Review
                        </Button>
                      )}

                      {status === 'awaiting_review' && (
                        <>
                          <Button
                            size="sm"
                            variant="primary"
                            fullWidth
                            isLoading={verifyingLang === langCode}
                            disabled={isBusy}
                            leftIcon={
                              <CheckCircle2
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                            }
                            onClick={() =>
                              void handleTransitionStatus(langCode, 'reviewed')
                            }
                          >
                            {t('admin.translations.markReviewed')}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            fullWidth
                            disabled={isBusy}
                            leftIcon={
                              <RotateCcw
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                            }
                            onClick={() =>
                              void handleTransitionStatus(langCode, 'draft')
                            }
                          >
                            {t('admin.translations.sendBackDraft')}
                          </Button>
                        </>
                      )}

                      {status === 'reviewed' && (
                        <>
                          <Button
                            size="sm"
                            variant="primary"
                            fullWidth
                            isLoading={verifyingLang === langCode}
                            disabled={isBusy}
                            leftIcon={
                              <CheckCircle2
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                            }
                            onClick={() =>
                              void handleTransitionStatus(langCode, 'verified')
                            }
                          >
                            {t('admin.translations.markVerified')}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            fullWidth
                            disabled={isBusy}
                            leftIcon={
                              <RotateCcw
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                            }
                            onClick={() =>
                              void handleTransitionStatus(langCode, 'draft')
                            }
                          >
                            {t('admin.translations.sendBackDraft')}
                          </Button>
                        </>
                      )}

                      {status === 'verified' && (
                        <Button
                          size="sm"
                          variant="outline"
                          fullWidth
                          disabled={isBusy}
                          leftIcon={
                            <RotateCcw className="h-4 w-4" aria-hidden="true" />
                          }
                          onClick={() =>
                            void handleTransitionStatus(langCode, 'draft')
                          }
                        >
                          {t('admin.translations.sendBackDraft')}
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* Glossary Quick Reference */}
            <Card padding="md" variant="subtle">
              <h3 className="text-sm font-bold text-[#161E18] mb-2">
                {t('admin.glossary.title')} (Quick Reference)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                {glossary.slice(0, 9).map((term) => (
                  <div
                    key={term.id}
                    className="rounded-[8px] bg-white border border-[#E5E0D5] px-3 py-2"
                  >
                    <p className="font-bold text-[#161E18]">{term.term_en}</p>
                    <p className="text-[#0E4D24]">TE: {term.term_te}</p>
                    <p className="text-[#434E46]">HI: {term.term_hi}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        ) : (
          /* ================ TAB 1A: QUEUE / SCHEMES LIST ================ */
          <div className="flex flex-col gap-4">
            <Card padding="md" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label={t('common.filter')}
                value={queueFilter}
                onChange={(e) =>
                  setQueueFilter(e.target.value as 'pending' | 'all_schemes')
                }
                options={[
                  {
                    value: 'pending',
                    label: `${t('admin.translations.filterPending')} (${pendingQueue.length})`,
                  },
                  {
                    value: 'all_schemes',
                    label: `All Schemes (${allSchemes.length})`,
                  },
                ]}
              />
              {queueFilter === 'pending' && (
                <Select
                  label={t('admin.translations.languageLabel')}
                  value={langFilter}
                  onChange={(e) =>
                    setLangFilter(e.target.value as LanguageCode | 'all')
                  }
                  options={[
                    { value: 'all', label: t('common.all') },
                    { value: 'te', label: LANG_NAMES.te },
                    { value: 'hi', label: LANG_NAMES.hi },
                    { value: 'en', label: LANG_NAMES.en },
                  ]}
                />
              )}
            </Card>

            {queueFilter === 'pending' ? (
              filteredPendingQueue.length === 0 ? (
                <EmptyState
                  icon={<CheckCircle2 className="h-6 w-6" />}
                  title={t('admin.translations.allVerifiedEmpty')}
                  action={
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setQueueFilter('all_schemes')}
                    >
                      Browse All Schemes
                    </Button>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredPendingQueue.map(({ scheme, translation }) => (
                    <Card
                      key={`${scheme.id}-${translation.language}`}
                      padding="md"
                      className="flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <StatusBadge tone="neutral">
                            {LANG_NAMES[translation.language]}
                          </StatusBadge>
                          <StatusBadge
                            tone={getTranslationTone(
                              translation.translation_status
                            )}
                          >
                            {t(`status.${translation.translation_status}`)}
                          </StatusBadge>
                        </div>
                        <h3 className="text-base font-bold text-[#161E18]">
                          {scheme.display_name}
                        </h3>
                        <p className="text-sm font-medium text-[#0E4D24] mt-0.5">
                          {translation.title}
                        </p>
                        <p className="text-xs text-[#434E46] mt-1 line-clamp-2">
                          {translation.short_description}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-[#EFEAE0] flex justify-end">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => openEditorForScheme(scheme)}
                        >
                          Open Side-by-Side Editor
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {allSchemes.map((scheme) => (
                  <Card
                    key={scheme.id}
                    padding="md"
                    className="flex flex-col justify-between gap-3"
                  >
                    <div>
                      <h3 className="text-base font-bold text-[#161E18]">
                        {scheme.display_name}
                      </h3>
                      <p className="text-xs text-[#59645C] mt-0.5">
                        {scheme.official_name}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {LANGUAGES.map((l) => {
                          const tr = scheme.translations?.[l];
                          return tr ? (
                            <StatusBadge
                              key={l}
                              tone={getTranslationTone(tr.translation_status)}
                            >
                              {l.toUpperCase()}: {t(`status.${tr.translation_status}`)}
                            </StatusBadge>
                          ) : (
                            <StatusBadge key={l} tone="danger">
                              {l.toUpperCase()}: Missing
                            </StatusBadge>
                          );
                        })}
                      </div>
                    </div>
                    <div className="pt-2 border-t border-[#EFEAE0] flex justify-end">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditorForScheme(scheme)}
                      >
                        Edit EN / TE / HI
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Glossary Term Upsert Modal */}
        <Modal
          isOpen={glossaryModalOpen}
          onClose={() => setGlossaryModalOpen(false)}
          title={
            glossaryForm.id
              ? t('admin.glossary.editTerm')
              : t('admin.glossary.addTerm')
          }
          size="md"
          footer={
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setGlossaryModalOpen(false)}
                disabled={savingGlossary}
              >
                {t('common.cancel')}
              </Button>
              <Button
                type="submit"
                form="glossary-term-form"
                variant="primary"
                size="sm"
                isLoading={savingGlossary}
              >
                {t('admin.glossary.saveTerm')}
              </Button>
            </>
          }
        >
          <form
            id="glossary-term-form"
            onSubmit={(e) => void handleSaveGlossary(e)}
            className="flex flex-col gap-3.5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label={t('admin.glossary.termKey')}
                required
                value={glossaryForm.term_key}
                onChange={(e) =>
                  setGlossaryForm((prev) => ({
                    ...prev,
                    term_key: e.target.value,
                  }))
                }
                placeholder="e.g. pattadar_passbook"
              />
              <Input
                label={t('admin.glossary.category')}
                value={glossaryForm.category}
                onChange={(e) =>
                  setGlossaryForm((prev) => ({
                    ...prev,
                    category: e.target.value,
                  }))
                }
                placeholder="land_records"
              />
            </div>

            <Input
              label={t('admin.glossary.termEn')}
              required
              value={glossaryForm.term_en}
              onChange={(e) =>
                setGlossaryForm((prev) => ({
                  ...prev,
                  term_en: e.target.value,
                }))
              }
            />
            <Input
              label={t('admin.glossary.termTe')}
              required
              value={glossaryForm.term_te}
              onChange={(e) =>
                setGlossaryForm((prev) => ({
                  ...prev,
                  term_te: e.target.value,
                }))
              }
            />
            <Input
              label={t('admin.glossary.termHi')}
              required
              value={glossaryForm.term_hi}
              onChange={(e) =>
                setGlossaryForm((prev) => ({
                  ...prev,
                  term_hi: e.target.value,
                }))
              }
            />
            <Input
              label={t('admin.glossary.contextNote')}
              value={glossaryForm.context_note}
              onChange={(e) =>
                setGlossaryForm((prev) => ({
                  ...prev,
                  context_note: e.target.value,
                }))
              }
            />

            <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#161E18] cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={glossaryForm.is_verified}
                onChange={(e) =>
                  setGlossaryForm((prev) => ({
                    ...prev,
                    is_verified: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[#0E4D24]"
              />
              <span>{t('admin.glossary.verifiedToggle')}</span>
            </label>
          </form>
        </Modal>
      </div>
    </AdminLayout>
  );
}

export default AdminTranslationsPage;
