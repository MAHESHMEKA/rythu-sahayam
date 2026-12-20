import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Edit3,
  ExternalLink,
  HelpCircle,
  RefreshCw,
  RotateCcw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  Input,
  Pagination,
  Spinner,
  StatusBadge,
  type BadgeTone,
} from '../../components/ui';
import {
  ELIGIBILITY_INPUT_STORAGE_KEY,
  ELIGIBILITY_RESULTS_STORAGE_KEY,
} from '../../features/eligibility/EligibilityWizard';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';
import type {
  EligibilityEvaluationResult,
  EligibilityProfileInput,
} from '../../types';

interface LocationStateShape {
  input?: EligibilityProfileInput;
  results?: EligibilityEvaluationResult[];
}

const STATUS_BADGE_TONE: Record<
  EligibilityEvaluationResult['overallStatus'],
  BadgeTone
> = {
  likely_eligible: 'open',
  possibly_eligible: 'info',
  verification_required: 'warning',
  not_eligible: 'danger',
};

const CONFIDENCE_TONE: Record<
  EligibilityEvaluationResult['confidence'],
  BadgeTone
> = {
  high: 'green',
  medium: 'amber',
  low: 'neutral',
};

export function EligibilityResultsPage() {
  const { t, getSchemeText, getTranslationNoticeMessage } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const routeState = (location.state as LocationStateShape | null) ?? null;

  const [input, setInput] = useState<EligibilityProfileInput | null>(() => {
    if (routeState?.input) return routeState.input;
    try {
      const raw = window.sessionStorage.getItem(ELIGIBILITY_INPUT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as EligibilityProfileInput) : null;
    } catch {
      return null;
    }
  });

  const [results, setResults] = useState<EligibilityEvaluationResult[]>(() => {
    if (routeState?.results) return routeState.results;
    try {
      const raw = window.sessionStorage.getItem(
        ELIGIBILITY_RESULTS_STORAGE_KEY
      );
      return raw ? (JSON.parse(raw) as EligibilityEvaluationResult[]) : [];
    } catch {
      return [];
    }
  });

  const [isLoading, setIsLoading] = useState(() =>
    Boolean(input && results.length === 0)
  );
  const [statusFilter, setStatusFilter] = useState<
    'all' | EligibilityEvaluationResult['overallStatus']
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 12;

  useEffect(() => {
    if (!input || results.length > 0) return;
    let active = true;
    dataProvider
      .evaluateEligibility(input)
      .then((evaluated) => {
        if (!active) return;
        setResults(evaluated);
        try {
          window.sessionStorage.setItem(
            ELIGIBILITY_RESULTS_STORAGE_KEY,
            JSON.stringify(evaluated)
          );
        } catch {
          // Ignore storage errors
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [input, results.length]);

  const handleRecheck = async () => {
    if (!input) return;
    setIsLoading(true);
    try {
      const evaluated = await dataProvider.evaluateEligibility(input);
      setResults(evaluated);
      try {
        window.sessionStorage.setItem(
          ELIGIBILITY_RESULTS_STORAGE_KEY,
          JSON.stringify(evaluated)
        );
      } catch {
        // Ignore storage errors
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartOver = () => {
    try {
      window.sessionStorage.removeItem(ELIGIBILITY_INPUT_STORAGE_KEY);
      window.sessionStorage.removeItem(ELIGIBILITY_RESULTS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setInput(null);
    setResults([]);
    navigate('/eligibility');
  };

  const counts = useMemo(() => {
    const summary: Record<
      EligibilityEvaluationResult['overallStatus'],
      number
    > = {
      likely_eligible: 0,
      possibly_eligible: 0,
      verification_required: 0,
      not_eligible: 0,
    };
    for (const r of results) {
      summary[r.overallStatus] += 1;
    }
    return summary;
  }, [results]);

  const filteredResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return results.filter((r) => {
      if (statusFilter !== 'all' && r.overallStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const text = getSchemeText(r.scheme);
      const haystack = `${r.scheme.display_name} ${r.scheme.official_name} ${text.title} ${text.shortDescription} ${r.scheme.crop_applicability.join(' ')} ${r.scheme.categories.join(' ')}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [results, statusFilter, searchQuery, getSchemeText]);

  const totalPages = Math.max(1, Math.ceil(filteredResults.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedResults = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredResults.slice(start, start + PAGE_SIZE);
  }, [filteredResults, safePage]);

  if (!input && results.length === 0) {
    return (
      <section className="rs-container py-12 max-w-3xl">
        <EmptyState
          title={t('eligibility.resultsPageTitle')}
          description={t('eligibility.noResultsMessage')}
          action={
            <Link
              to="/eligibility"
              className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#0E4D24] text-white font-semibold inline-flex items-center gap-2 hover:bg-[#092E16]"
            >
              <span>{t('eligibility.evaluateButton')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />
      </section>
    );
  }

  return (
    <section className="rs-container py-8 sm:py-12">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#E5E0D5]">
        <div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-[#161E18] font-display">
            {t('eligibility.resultsPageTitle')}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#434E46]">
            {t('eligibility.resultsPageSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/eligibility"
            className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#CFC8B8] bg-white hover:bg-[#F5F1E8] text-sm font-semibold text-[#161E18] inline-flex items-center gap-2"
          >
            <Edit3 className="h-4 w-4" aria-hidden="true" />
            <span>{t('eligibility.editAnswersButton')}</span>
          </Link>

          <Button
            variant="outline"
            size="sm"
            isLoading={isLoading}
            onClick={() => void handleRecheck()}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            {t('eligibility.recheckButton')}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleStartOver}
            leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
          >
            {t('eligibility.resetWizardButton')}
          </Button>
        </div>
      </div>

      {/* Prominent Indicative Disclaimer */}
      <div className="mt-6">
        <AlertBanner variant="warning" title={t('eligibility.disclaimerTitle')}>
          {t('eligibility.disclaimerText')}
        </AlertBanner>
      </div>

      {/* Quick Search & Status Filter Pills */}
      <div className="mt-6 space-y-4">
        <div className="max-w-xl">
          <Input
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder={t('eligibility.searchResultsPlaceholder')}
            leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
            rightSlot={
              searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setPage(1);
                  }}
                  aria-label={t('common.clearFilters')}
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-[#59645C] hover:text-[#161E18] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : undefined
            }
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm font-semibold text-[#434E46]">
            {t('eligibility.allSchemesEvaluatedCount', {
              count: filteredResults.length,
            })}
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setPage(1);
              }}
              className={`min-h-[44px] px-3.5 rounded-full border text-xs sm:text-sm font-semibold cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-[#0E4D24] text-white border-[#0E4D24]'
                  : 'bg-white text-[#161E18] border-[#CFC8B8] hover:bg-[#F5F1E8]'
              }`}
            >
              {t('common.all')} ({results.length})
            </button>

            {(
              [
                'likely_eligible',
                'possibly_eligible',
                'verification_required',
                'not_eligible',
              ] as const
            ).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`min-h-[44px] px-3.5 rounded-full border text-xs sm:text-sm font-semibold cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#0E4D24] text-white border-[#0E4D24]'
                    : 'bg-white text-[#161E18] border-[#CFC8B8] hover:bg-[#F5F1E8]'
                }`}
              >
                {t(`eligibility.statuses.${st}.title`)} ({counts[st]})
              </button>
            ))}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="py-16 flex justify-center">
          <Spinner size="lg" label={t('common.loading')} />
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {pagedResults.map((res) => {
            const scheme = res.scheme;
            const text = getSchemeText(scheme);
            const translationNotice = getTranslationNoticeMessage(scheme);

            return (
              <Card key={scheme.id} padding="lg">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge
                        tone={STATUS_BADGE_TONE[res.overallStatus]}
                      >
                        {t(`eligibility.statuses.${res.overallStatus}.title`)}
                      </StatusBadge>
                      <StatusBadge tone={CONFIDENCE_TONE[res.confidence]}>
                        {t('eligibility.confidenceLabel')}:{' '}
                        {t(`eligibility.confidenceLevels.${res.confidence}`)}
                      </StatusBadge>
                      <StatusBadge governmentType={scheme.government_type}>
                        {t(`status.${scheme.government_type}`)}
                      </StatusBadge>
                    </div>

                    <h2 className="text-xl font-bold text-[#161E18] font-display pt-1">
                      <Link
                        to={`/schemes/${scheme.slug}`}
                        className="hover:text-[#0E4D24] hover:underline"
                      >
                        {text.title}
                      </Link>
                    </h2>
                    <p className="text-sm text-[#434E46]">
                      {text.shortDescription}
                    </p>
                  </div>

                  <div className="rounded-[12px] bg-[#FBF9F5] border border-[#E5E0D5] px-4 py-2.5 text-center shrink-0">
                    <p className="text-xs font-semibold text-[#59645C]">
                      {t('eligibility.matchScoreLabel')}
                    </p>
                    <p className="text-2xl font-extrabold text-[#0E4D24]">
                      {res.matchScore}%
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-xs sm:text-sm text-[#59645C]">
                  {t(`eligibility.statuses.${res.overallStatus}.description`)}
                </p>

                {translationNotice && (
                  <AlertBanner variant="warning" className="mt-3">
                    <span className="text-xs">{translationNotice}</span>
                  </AlertBanner>
                )}

                {/* Criteria Breakdown */}
                <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Matched */}
                  <div className="rounded-[12px] bg-[#EEFBF3] border border-[#BBF7D0] p-3.5">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-[#14532D] flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {t('eligibility.matchedCriteriaHeading')} (
                        {res.matchedCriteria.length})
                      </span>
                    </h3>
                    {res.matchedCriteria.length > 0 ? (
                      <ul className="mt-2 space-y-1.5 text-xs text-[#161E18]">
                        {res.matchedCriteria.map((c) => (
                          <li key={c.rule_key}>
                            <strong>{c.label}:</strong> {c.reason}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-[#59645C]">—</p>
                    )}
                  </div>

                  {/* Unmatched */}
                  <div className="rounded-[12px] bg-[#FEF2F2] border border-[#FECACA] p-3.5">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-[#991B1B] flex items-center gap-1.5">
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {t('eligibility.unmatchedCriteriaHeading')} (
                        {res.unmatchedCriteria.length})
                      </span>
                    </h3>
                    {res.unmatchedCriteria.length > 0 ? (
                      <ul className="mt-2 space-y-1.5 text-xs text-[#7F1D1D]">
                        {res.unmatchedCriteria.map((c) => (
                          <li key={c.rule_key}>
                            <strong>{c.label}:</strong> {c.reason}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-[#59645C]">—</p>
                    )}
                  </div>

                  {/* Unverified / Missing */}
                  <div className="rounded-[12px] bg-[#FFFBEB] border border-[#FDE68A] p-3.5">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-[#854D0E] flex items-center gap-1.5">
                      <HelpCircle className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {t('eligibility.unverifiedCriteriaHeading')} (
                        {res.unverifiedCriteria.length})
                      </span>
                    </h3>
                    {res.unverifiedCriteria.length > 0 ? (
                      <ul className="mt-2 space-y-1.5 text-xs text-[#78350F]">
                        {res.unverifiedCriteria.map((c) => (
                          <li key={c.rule_key}>
                            <strong>{c.label}:</strong> {c.reason}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-[#59645C]">—</p>
                    )}
                    {res.missingInfo.length > 0 && (
                      <p className="mt-2 pt-2 border-t border-[#FDE68A] text-xs font-medium text-[#854D0E] flex items-center gap-1">
                        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {t('eligibility.missingInfoHeading')}:{' '}
                          {res.missingInfo.join(', ')}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#EFEAE0] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-3">
                    <Link
                      to={`/schemes/${scheme.slug}`}
                      className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#0E4D24] hover:bg-[#092E16] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                    >
                      <span>{t('common.viewDetails')}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>

                    {scheme.application_url && (
                      <a
                        href={scheme.application_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#CFC8B8] bg-white hover:bg-[#F5F1E8] text-sm font-semibold text-[#161E18] inline-flex items-center gap-2 transition-colors"
                      >
                        <span>{t('common.officialPortal')}</span>
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}

          {totalPages > 1 && (
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs sm:text-sm font-semibold text-[#434E46]">
                {t('common.pageOf', { page: safePage, totalPages })}
              </p>
              <Pagination
                page={safePage}
                totalPages={totalPages}
                onPageChange={(next) => {
                  setPage(next);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                previousLabel={t('common.previous')}
                nextLabel={t('common.next')}
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default EligibilityResultsPage;
