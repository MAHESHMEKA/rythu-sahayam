import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  FileCheck2,
  FileText,
  Globe,
  HelpCircle,
  Printer,
  Share2,
  ShieldCheck,
  Square,
} from 'lucide-react';
import { CategoryIcon, CATEGORY_ACCENT_STYLES } from '../../components/schemes';
import {
  AlertBanner,
  Button,
  Card,
  ErrorState,
  Spinner,
  StatusBadge,
} from '../../components/ui';
import { getCategoryMeta } from '../../config/categories';
import { SHOW_AUTH_AND_ADMIN_PORTALS } from '../../config/env';
import { getLocationLabel } from '../../config/locations';
import { useAuth } from '../../context';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';
import type { LanguageCode, Scheme } from '../../types';

function pickLocalizedText(
  lang: LanguageCode,
  en: string,
  te?: string | null,
  hi?: string | null
): string {
  if (lang === 'te' && te) return te;
  if (lang === 'hi' && hi) return hi;
  return en;
}

export function SchemeDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const {
    lang,
    t,
    formatDate,
    formatCurrency,
    getSchemeText,
    getTranslationNoticeMessage,
  } = useTranslation();
  const { isAuthenticated } = useAuth();

  const [scheme, setScheme] = useState<Scheme | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [guestSaveHint, setGuestSaveHint] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [checkedDocIds, setCheckedDocIds] = useState<Set<string>>(new Set());
  const [openFaqIds, setOpenFaqIds] = useState<Set<string>>(new Set());

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(async () => {
        if (!slug) {
          if (active) {
            setScheme(null);
            setIsLoading(false);
          }
          return;
        }
        if (active) {
          setIsLoading(true);
          setError(null);
        }
        const found = await dataProvider.getSchemeBySlug(slug);
        if (!active) return;
        setScheme(found);
        if (found?.faqs && found.faqs.length > 0) {
          setOpenFaqIds(new Set([found.faqs[0].id]));
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : t('errors.networkError')
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, reloadNonce, t]);

  // Check saved status & record recently viewed when signed in
  useEffect(() => {
    if (!scheme || !isAuthenticated) return;
    let active = true;
    dataProvider
      .getSavedSchemes()
      .then((records) => {
        if (active) {
          setIsSaved(records.some((r) => r.scheme_id === scheme.id));
        }
      })
      .catch(() => {
        // Non-blocking
      });

    void dataProvider.recordRecentlyViewed(scheme.id).catch(() => {
      // Non-blocking
    });

    return () => {
      active = false;
    };
  }, [scheme, isAuthenticated]);

  const effectiveIsSaved = isAuthenticated && isSaved;

  const handleToggleSave = async () => {
    if (!scheme) return;
    if (!isAuthenticated) {
      setGuestSaveHint(true);
      return;
    }
    setIsSaving(true);
    try {
      if (effectiveIsSaved) {
        await dataProvider.unsaveScheme(scheme.id);
        setIsSaved(false);
      } else {
        await dataProvider.saveScheme(scheme.id);
        setIsSaved(true);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 2500);
      }
    } catch {
      // Ignore clipboard failures
    }
  };

  const toggleDoc = (docId: string) => {
    setCheckedDocIds((prev) => {
      const next = new Set(prev);
      if (next.has(docId)) next.delete(docId);
      else next.add(docId);
      return next;
    });
  };

  const toggleFaq = (faqId: string) => {
    setOpenFaqIds((prev) => {
      const next = new Set(prev);
      if (next.has(faqId)) next.delete(faqId);
      else next.add(faqId);
      return next;
    });
  };

  if (isLoading) {
    return (
      <div className="rs-container py-20 flex justify-center">
        <Spinner size="lg" label={t('common.loading')} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rs-container py-12">
        <ErrorState
          title={t('common.errorTitle')}
          message={error}
          onRetry={handleRetry}
          retryLabel={t('common.retry')}
        />
      </div>
    );
  }

  if (!scheme) {
    return (
      <section className="rs-container py-12">
        <Card padding="lg" className="max-w-xl mx-auto text-center">
          <h1 className="text-2xl font-bold text-[#161E18]">
            {t('schemeDetail.schemeNotFoundTitle')}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#434E46]">
            {t('schemeDetail.schemeNotFoundMessage')}
          </p>
          <div className="mt-6">
            <Link
              to="/schemes"
              className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#0E4D24] text-white font-semibold inline-flex items-center gap-2 hover:bg-[#092E16]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t('schemeDetail.backToSchemes')}</span>
            </Link>
          </div>
        </Card>
      </section>
    );
  }

  const resolved = getSchemeText(scheme);
  const translationNotice = getTranslationNoticeMessage(scheme);
  const translationStatus =
    resolved.translation?.translation_status ?? 'draft';

  const regionText = scheme.state_codes
    .map((code) => getLocationLabel(code, null, lang))
    .join(', ');

  const docs = scheme.documents ?? [];
  const checkedDocsCount = docs.filter((d) => checkedDocIds.has(d.id)).length;

  return (
    <article className="rs-container py-8 sm:py-12">
      {/* Top Back Navigation */}
      <div className="mb-5">
        <Link
          to="/schemes"
          className="min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-[#0E4D24] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t('schemeDetail.backToSchemes')}</span>
        </Link>
      </div>

      {/* Hero / Summary Card */}
      <Card padding="lg" className="mb-6">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge governmentType={scheme.government_type}>
            {t(`status.${scheme.government_type}`)}
          </StatusBadge>
          <StatusBadge applicationStatus={scheme.application_status}>
            {t(`status.${scheme.application_status}`)}
          </StatusBadge>
          <StatusBadge verificationStatus={scheme.verification_status}>
            {t(`status.${scheme.verification_status}`)}
          </StatusBadge>
          {scheme.is_demo_sample && (
            <StatusBadge tone="amber">{t('status.demoSample')}</StatusBadge>
          )}
        </div>

        <h1 className="mt-4 text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#161E18] font-display leading-tight">
          {resolved.title}
        </h1>

        {scheme.official_name !== resolved.title && (
          <p className="mt-1.5 text-sm font-medium text-[#59645C]">
            {scheme.official_name}
          </p>
        )}

        <p className="mt-3 text-base sm:text-lg text-[#434E46] leading-relaxed">
          {resolved.shortDescription}
        </p>

        {/* Action Toolbar */}
        <div className="mt-6 pt-5 border-t border-[#EFEAE0] flex flex-wrap items-center gap-3">
          {SHOW_AUTH_AND_ADMIN_PORTALS && (
            <Button
              variant={effectiveIsSaved ? 'primary' : 'outline'}
              size="sm"
              isLoading={isSaving}
              onClick={() => void handleToggleSave()}
              leftIcon={
                <Bookmark
                  className={`h-4 w-4 ${effectiveIsSaved ? 'fill-white' : ''}`}
                  aria-hidden="true"
                />
              }
            >
              {effectiveIsSaved
                ? t('schemeDetail.savedBookmarkLabel')
                : t('schemeDetail.saveBookmarkLabel')}
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            leftIcon={<Printer className="h-4 w-4" aria-hidden="true" />}
          >
            {t('schemeDetail.printSummary')}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleShare()}
            leftIcon={<Share2 className="h-4 w-4" aria-hidden="true" />}
          >
            {copiedLink ? t('common.copied') : t('schemeDetail.shareScheme')}
          </Button>

          <Link
            to="/eligibility"
            className="min-h-[44px] w-full sm:w-auto sm:ml-auto px-4 py-2 rounded-[8px] bg-[#E6A817] hover:bg-[#D4980E] text-[#161E18] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>{t('schemeDetail.checkMyEligibilityCta')}</span>
          </Link>
        </div>

        {guestSaveHint && !isAuthenticated && (
          <div className="mt-4">
            <AlertBanner
              variant="info"
              onDismiss={() => setGuestSaveHint(false)}
              action={
                <Link
                  to="/login"
                  state={{ from: `/schemes/${scheme.slug}` }}
                  className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#0E4D24] px-4 text-xs sm:text-sm font-semibold text-white hover:bg-[#092E16]"
                >
                  {t('nav.signIn')}
                </Link>
              }
            >
              {t('schemes.signInToSaveHint')}
            </AlertBanner>
          </div>
        )}
      </Card>

      {/* Explicit Translation Status Notice Banner */}
      {translationNotice && (
        <div className="mb-6">
          <AlertBanner
            variant="warning"
            title={t('schemeDetail.translationStatusLabel')}
          >
            {translationNotice}
          </AlertBanner>
        </div>
      )}

      {/* 12 Structured Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Overview */}
          <Card padding="lg">
            <h2 className="text-xl font-bold text-[#161E18] font-display">
              {t('schemeDetail.overviewHeading')}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#434E46] leading-relaxed whitespace-pre-line">
              {resolved.translation?.detailed_description ||
                resolved.shortDescription}
            </p>

            <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-[#EFEAE0] text-sm">
              <div>
                <dt className="font-semibold text-[#59645C]">
                  {t('schemeDetail.governmentLevelLabel')}
                </dt>
                <dd className="mt-0.5 font-bold text-[#161E18]">
                  {t(`status.${scheme.government_type}`)}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#59645C]">
                  {t('schemeDetail.departmentLabel')}
                </dt>
                <dd className="mt-0.5 font-bold text-[#161E18]">
                  {scheme.implementing_department}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#59645C]">
                  {t('schemeDetail.regionLabel')}
                </dt>
                <dd className="mt-0.5 font-bold text-[#161E18]">
                  {regionText || t('common.allIndia')}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#59645C]">
                  {t('schemeDetail.cropsLabel')}
                </dt>
                <dd className="mt-0.5 font-bold text-[#161E18]">
                  {scheme.crop_applicability.length > 0
                    ? scheme.crop_applicability.join(', ')
                    : t('crops.allCrops')}
                </dd>
              </div>
            </dl>

            {scheme.categories.length > 0 && (
              <div className="mt-4 pt-4 border-t border-[#EFEAE0]">
                <p className="text-xs font-semibold text-[#59645C] mb-2">
                  {t('schemeDetail.categoriesLabel')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {scheme.categories.map((catKey) => {
                    const meta = getCategoryMeta(catKey);
                    const accent = CATEGORY_ACCENT_STYLES[meta.accentStyle];
                    return (
                      <Link
                        key={catKey}
                        to={`/schemes?category=${catKey}`}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${accent.pill}`}
                      >
                        <CategoryIcon name={meta.icon} className="h-3.5 w-3.5" />
                        <span>{t(`categories.${catKey}.title`)}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </Card>

          {/* 2. Benefits */}
          <Card padding="lg">
            <h2 className="text-xl font-bold text-[#161E18] font-display">
              {t('schemeDetail.benefitsHeading')}
            </h2>

            {resolved.translation?.benefits_summary && (
              <p className="mt-3 text-sm sm:text-base font-medium text-[#14532D] bg-[#EEFBF3] border border-[#BBF7D0] rounded-[10px] p-3.5">
                {resolved.translation.benefits_summary}
              </p>
            )}

            {scheme.benefits && scheme.benefits.length > 0 ? (
              <ul className="mt-4 space-y-3">
                {scheme.benefits.map((benefit) => {
                  const hasAmount =
                    benefit.amount_min !== null &&
                    benefit.amount_min !== undefined;
                  return (
                    <li
                      key={benefit.id}
                      className="rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F5] p-4"
                    >
                      <p className="text-sm sm:text-base font-semibold text-[#161E18]">
                        {pickLocalizedText(
                          lang,
                          benefit.description_en,
                          benefit.description_te,
                          benefit.description_hi
                        )}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-4 text-xs sm:text-sm text-[#434E46]">
                        {hasAmount && (
                          <span>
                            <strong>
                              {t('schemeDetail.benefitAmountLabel')}:{' '}
                            </strong>
                            {formatCurrency(benefit.amount_min!)}
                            {benefit.amount_max &&
                            benefit.amount_max !== benefit.amount_min
                              ? ` – ${formatCurrency(benefit.amount_max)}`
                              : ''}
                          </span>
                        )}
                        {benefit.frequency && (
                          <span>
                            <strong>
                              {t('schemeDetail.benefitFrequencyLabel')}:{' '}
                            </strong>
                            {benefit.frequency}
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-[#59645C]">
                {t('schemeDetail.noBenefitsListed')}
              </p>
            )}
          </Card>

          {/* 3. Eligibility Criteria */}
          <Card padding="lg">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-[#161E18] font-display">
                {t('schemeDetail.eligibilityHeading')}
              </h2>
              <Link
                to="/eligibility"
                className="text-sm font-semibold text-[#0E4D24] hover:underline"
              >
                {t('schemeDetail.checkMyEligibilityCta')} →
              </Link>
            </div>

            {resolved.translation?.eligibility_summary && (
              <p className="mt-3 text-sm sm:text-base text-[#434E46]">
                {resolved.translation.eligibility_summary}
              </p>
            )}

            {scheme.eligibility_rules && scheme.eligibility_rules.length > 0 && (
              <ul className="mt-4 space-y-2.5">
                {scheme.eligibility_rules.map((rule) => (
                  <li
                    key={rule.id}
                    className="flex items-start gap-3 rounded-[10px] border border-[#EFEAE0] bg-white p-3.5"
                  >
                    <CheckCircle2
                      className="h-5 w-5 text-[#0E4D24] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm sm:text-base text-[#161E18] font-medium">
                        {pickLocalizedText(
                          lang,
                          rule.description_en,
                          rule.description_te,
                          rule.description_hi
                        )}
                      </p>
                      <span
                        className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          rule.is_mandatory
                            ? 'bg-[#DCFCE7] text-[#14532D]'
                            : 'bg-[#EFEAE0] text-[#434E46]'
                        }`}
                      >
                        {rule.is_mandatory
                          ? t('schemeDetail.mandatoryLabel')
                          : t('schemeDetail.optionalLabel')}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* 4. Interactive Document Readiness Checklist */}
          <Card padding="lg">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold text-[#161E18] font-display flex items-center gap-2">
                <FileCheck2
                  className="h-5 w-5 text-[#0E4D24]"
                  aria-hidden="true"
                />
                <span>{t('schemeDetail.documentsHeading')}</span>
              </h2>
              {docs.length > 0 && (
                <span className="text-xs font-bold rounded-full bg-[#EEFBF3] text-[#14532D] px-3 py-1 border border-[#BBF7D0]">
                  {checkedDocsCount} / {docs.length}
                </span>
              )}
            </div>

            <p className="mt-2 text-sm text-[#434E46]">
              {t('schemeDetail.documentChecklistHint')}
            </p>

            {docs.length > 0 ? (
              <ul className="mt-4 space-y-2.5">
                {docs.map((doc) => {
                  const checked = checkedDocIds.has(doc.id);
                  const note = pickLocalizedText(
                    lang,
                    doc.note_en ?? '',
                    doc.note_te,
                    doc.note_hi
                  );
                  return (
                    <li key={doc.id}>
                      <button
                        type="button"
                        onClick={() => toggleDoc(doc.id)}
                        aria-pressed={checked}
                        className={[
                          'w-full min-h-[52px] text-left rounded-[12px] border p-3.5 flex items-start gap-3 transition-colors cursor-pointer',
                          checked
                            ? 'bg-[#EEFBF3] border-[#0E4D24]'
                            : 'bg-white border-[#E5E0D5] hover:bg-[#FBF9F5]',
                        ].join(' ')}
                      >
                        {checked ? (
                          <CheckSquare
                            className="h-5 w-5 text-[#0E4D24] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <Square
                            className="h-5 w-5 text-[#59645C] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-sm sm:text-base font-semibold ${
                                checked
                                  ? 'text-[#0E4D24] line-through'
                                  : 'text-[#161E18]'
                              }`}
                            >
                              {pickLocalizedText(
                                lang,
                                doc.name_en,
                                doc.name_te,
                                doc.name_hi
                              )}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                doc.is_mandatory
                                  ? 'bg-[#FEF3C7] text-[#854D0E]'
                                  : 'bg-[#EFEAE0] text-[#434E46]'
                              }`}
                            >
                              {doc.is_mandatory
                                ? t('schemeDetail.mandatoryDocTag')
                                : t('schemeDetail.optionalDocTag')}
                            </span>
                          </div>
                          {note && (
                            <p className="mt-1 text-xs sm:text-sm text-[#59645C]">
                              {note}
                            </p>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-[#59645C]">
                {resolved.translation?.documents_summary ||
                  t('schemeDetail.noDocumentsListed')}
              </p>
            )}
          </Card>

          {/* 5. Application Steps */}
          <Card padding="lg">
            <h2 className="text-xl font-bold text-[#161E18] font-display">
              {t('schemeDetail.stepsHeading')}
            </h2>
            <p className="mt-2 text-sm text-[#59645C]">
              <strong>{t('schemeDetail.applicationMethodLabel')}: </strong>
              {t(`status.${scheme.application_method}`)}
            </p>

            {resolved.translation?.application_steps_summary && (
              <p className="mt-2 text-sm sm:text-base text-[#434E46]">
                {resolved.translation.application_steps_summary}
              </p>
            )}

            {scheme.application_steps && scheme.application_steps.length > 0 ? (
              <ol className="mt-4 space-y-3">
                {scheme.application_steps.map((step) => (
                  <li
                    key={step.id}
                    className="rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F5] p-4 flex items-start gap-3.5"
                  >
                    <span className="h-8 w-8 rounded-full bg-[#0E4D24] text-white text-sm font-bold flex items-center justify-center shrink-0">
                      {step.step_number}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-bold text-[#161E18]">
                        {pickLocalizedText(
                          lang,
                          step.title_en,
                          step.title_te,
                          step.title_hi
                        )}
                      </h3>
                      <p className="mt-1 text-sm text-[#434E46] leading-relaxed">
                        {pickLocalizedText(
                          lang,
                          step.instruction_en,
                          step.instruction_te,
                          step.instruction_hi
                        )}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-3 text-sm text-[#59645C]">
                {t('schemeDetail.noStepsListed')}
              </p>
            )}
          </Card>

          {/* 9. Official Source Evidence & Circulars */}
          <Card padding="lg">
            <h2 className="text-xl font-bold text-[#161E18] font-display flex items-center gap-2">
              <FileText
                className="h-5 w-5 text-[#0E4D24]"
                aria-hidden="true"
              />
              <span>{t('schemeDetail.sourceEvidenceHeading')}</span>
            </h2>

            {scheme.source_evidence && scheme.source_evidence.length > 0 ? (
              <ul className="mt-4 space-y-3">
                {scheme.source_evidence.map((ev) => (
                  <li
                    key={ev.id}
                    className="rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F5] p-4 space-y-2 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-[#161E18]">
                        {ev.document_title}
                      </p>
                      <a
                        href={ev.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#0E4D24] hover:underline"
                      >
                        <span>{t('schemeDetail.sourceUrlLabel')}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                    <div className="flex flex-wrap gap-4 text-xs text-[#59645C]">
                      {ev.published_at && (
                        <span>
                          {t('schemeDetail.publishedOnLabel')}:{' '}
                          {formatDate(ev.published_at)}
                        </span>
                      )}
                      <span>
                        {t('schemeDetail.fetchedOnLabel')}:{' '}
                        {formatDate(ev.fetched_at)}
                      </span>
                    </div>
                    {ev.excerpt && (
                      <blockquote className="border-l-2 border-[#0E4D24] pl-3 text-xs sm:text-sm text-[#434E46] italic">
                        {ev.excerpt}
                      </blockquote>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-[#59645C]">
                {t('schemeDetail.noSourceEvidence')}
              </p>
            )}
          </Card>

          {/* 10. FAQs */}
          <Card padding="lg">
            <h2 className="text-xl font-bold text-[#161E18] font-display flex items-center gap-2">
              <HelpCircle
                className="h-5 w-5 text-[#0E4D24]"
                aria-hidden="true"
              />
              <span>{t('schemeDetail.faqsHeading')}</span>
            </h2>

            {scheme.faqs && scheme.faqs.length > 0 ? (
              <div className="mt-4 space-y-2.5">
                {scheme.faqs.map((faq) => {
                  const isOpen = openFaqIds.has(faq.id);
                  return (
                    <div
                      key={faq.id}
                      className="rounded-[12px] border border-[#E5E0D5] bg-white overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => toggleFaq(faq.id)}
                        aria-expanded={isOpen}
                        className="w-full min-h-[48px] px-4 py-3 text-left flex items-center justify-between gap-3 font-semibold text-sm sm:text-base text-[#161E18] hover:bg-[#FBF9F5] cursor-pointer"
                      >
                        <span>
                          {pickLocalizedText(
                            lang,
                            faq.question_en,
                            faq.question_te,
                            faq.question_hi
                          )}
                        </span>
                        {isOpen ? (
                          <ChevronUp
                            className="h-4 w-4 text-[#59645C] shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <ChevronDown
                            className="h-4 w-4 text-[#59645C] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-4 pt-1 text-sm text-[#434E46] leading-relaxed border-t border-[#EFEAE0]">
                          {pickLocalizedText(
                            lang,
                            faq.answer_en,
                            faq.answer_te,
                            faq.answer_hi
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-3 text-sm text-[#59645C]">
                {t('schemeDetail.noFaqsListed')}
              </p>
            )}
          </Card>
        </div>

        {/* Right Sidebar Sections (6, 7, 8, 11, 12) */}
        <aside className="lg:col-span-4 space-y-6">
          {/* 8. Official Portal CTA & Guidelines */}
          <Card padding="lg" className="border-[#BBF7D0] bg-[#EEFBF3]/60">
            <h2 className="text-lg font-bold text-[#161E18] font-display flex items-center gap-2">
              <Globe className="h-5 w-5 text-[#0E4D24]" aria-hidden="true" />
              <span>{t('schemeDetail.applySectionHeading')}</span>
            </h2>

            <AlertBanner variant="warning" className="mt-3">
              <span className="text-xs leading-relaxed">
                {t('schemeDetail.externalPortalDisclaimer')}
              </span>
            </AlertBanner>

            <div className="mt-4 flex flex-col gap-2.5">
              {scheme.application_url ? (
                <a
                  href={scheme.application_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[46px] px-4 py-2.5 rounded-[10px] bg-[#0E4D24] hover:bg-[#092E16] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-xs"
                >
                  <span>{t('schemeDetail.applyOnOfficialPortal')}</span>
                  <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              ) : (
                <p className="text-xs sm:text-sm text-[#434E46]">
                  {t('schemeDetail.officialLinkUnavailable')}
                </p>
              )}

              {scheme.guidelines_url && (
                <a
                  href={scheme.guidelines_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#CFC8B8] bg-white hover:bg-[#F5F1E8] text-[#161E18] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <span>{t('schemeDetail.viewGuidelinesPdf')}</span>
                  <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              )}
            </div>
          </Card>

          {/* 6. Important Dates & Window */}
          <Card padding="md">
            <h2 className="text-lg font-bold text-[#161E18] font-display flex items-center gap-2">
              <Calendar
                className="h-5 w-5 text-[#0E4D24]"
                aria-hidden="true"
              />
              <span>{t('schemeDetail.datesHeading')}</span>
            </h2>
            <dl className="mt-3 space-y-2.5 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-[#59645C]">
                  {t('schemeDetail.startDateLabel')}
                </dt>
                <dd className="font-semibold text-[#161E18]">
                  {scheme.application_start_date
                    ? formatDate(scheme.application_start_date)
                    : t('common.notAvailable')}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#59645C]">
                  {t('schemeDetail.deadlineLabel')}
                </dt>
                <dd className="font-semibold text-[#161E18]">
                  {scheme.application_deadline
                    ? formatDate(scheme.application_deadline)
                    : t('schemes.noDeadline')}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#59645C]">
                  {t('schemeDetail.effectiveDateLabel')}
                </dt>
                <dd className="font-semibold text-[#161E18]">
                  {scheme.effective_date
                    ? formatDate(scheme.effective_date)
                    : t('common.notAvailable')}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#59645C]">
                  {t('schemeDetail.sourcePublishedLabel')}
                </dt>
                <dd className="font-semibold text-[#161E18]">
                  {scheme.source_publication_date
                    ? formatDate(scheme.source_publication_date)
                    : t('common.notAvailable')}
                </dd>
              </div>
            </dl>
            {scheme.application_status === 'continuous' && (
              <p className="mt-3 text-xs text-[#434E46] bg-[#FBF9F5] rounded-[8px] p-2.5 border border-[#EFEAE0]">
                {t('schemeDetail.continuousWindowNote')}
              </p>
            )}
          </Card>

          {/* 7. Application Status & Verification Caveats */}
          <Card padding="md">
            <h2 className="text-lg font-bold text-[#161E18] font-display flex items-center gap-2">
              <AlertTriangle
                className="h-5 w-5 text-[#9A4D06]"
                aria-hidden="true"
              />
              <span>{t('schemeDetail.statusCaveatHeading')}</span>
            </h2>
            <div className="mt-3 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#59645C]">
                  {t('schemeDetail.applicationStatusLabel')}
                </span>
                <StatusBadge applicationStatus={scheme.application_status}>
                  {t(`status.${scheme.application_status}`)}
                </StatusBadge>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#59645C]">
                  {t('schemeDetail.verificationStatusLabel')}
                </span>
                <StatusBadge verificationStatus={scheme.verification_status}>
                  {t(`status.${scheme.verification_status}`)}
                </StatusBadge>
              </div>
            </div>
            <p className="mt-3 text-xs sm:text-sm text-[#434E46] leading-relaxed">
              {t('schemeDetail.statusCaveatNote')}
            </p>
            {(scheme.verification_status !== 'verified' ||
              scheme.application_status === 'verification_required') && (
              <AlertBanner variant="warning" className="mt-3">
                <span className="text-xs">
                  {t('schemeDetail.verificationRequiredCaveat')}
                </span>
              </AlertBanner>
            )}
            {scheme.is_demo_sample && (
              <AlertBanner variant="info" className="mt-3">
                <span className="text-xs">
                  {t('schemeDetail.demoSampleCaveat')}
                </span>
              </AlertBanner>
            )}
          </Card>

          {/* 11. Freshness & Audit Metadata */}
          <Card padding="md">
            <h2 className="text-lg font-bold text-[#161E18] font-display flex items-center gap-2">
              <Clock className="h-5 w-5 text-[#0E4D24]" aria-hidden="true" />
              <span>{t('schemeDetail.freshnessHeading')}</span>
            </h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-[#59645C]">
                  {t('schemeDetail.lastCheckedLabel')}
                </dt>
                <dd className="font-semibold text-[#161E18]">
                  {formatDate(scheme.last_checked_at)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#59645C]">
                  {t('schemeDetail.lastVerifiedLabel')}
                </dt>
                <dd className="font-semibold text-[#161E18]">
                  {formatDate(scheme.last_verified_at)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#59645C]">
                  {t('schemeDetail.lastUpdatedLabel')}
                </dt>
                <dd className="font-semibold text-[#161E18]">
                  {formatDate(
                    scheme.last_content_updated_at ?? scheme.updated_at
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#59645C]">
                  {t('schemeDetail.versionLabel')}
                </dt>
                <dd className="font-semibold text-[#161E18]">
                  v{scheme.current_version}
                </dd>
              </div>
            </dl>
          </Card>

          {/* 12. Language & Translation Verification */}
          <Card padding="md">
            <h2 className="text-lg font-bold text-[#161E18] font-display">
              {t('schemeDetail.translationSectionHeading')}
            </h2>
            <div className="mt-3 flex items-center justify-between gap-2 text-sm">
              <span className="text-[#59645C]">
                {t('schemeDetail.translationStatusLabel')}
              </span>
              <StatusBadge translationStatus={translationStatus}>
                {t(`schemeDetail.translationPills.${translationStatus}`)}
              </StatusBadge>
            </div>
            {translationNotice && (
              <p className="mt-2.5 text-xs text-[#854D0E] bg-[#FFFBEB] border border-[#FDE68A] rounded-[8px] p-2.5">
                {translationNotice}
              </p>
            )}
          </Card>
        </aside>
      </div>
    </article>
  );
}

export default SchemeDetailPage;
