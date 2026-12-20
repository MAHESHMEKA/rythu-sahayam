import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUp,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Filter,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { CROP_CATALOG, SchemeCard } from '../../components/schemes';
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Pagination,
  Select,
  Spinner,
  VoiceSearchButton,
  VoiceSearchStatus,
} from '../../components/ui';
import { useVoiceSearch } from '../../hooks/useVoiceSearch';
import { FARMER_NEED_CATEGORIES, WELFARE_CATEGORY_META } from '../../config/categories';
import {
  DEFAULT_STATE_CODE,
  INDIAN_STATES,
  getDistrictsForState,
  getLocationLabel,
} from '../../config/locations';
import { SHOW_AUTH_AND_ADMIN_PORTALS } from '../../config/env';
import { useAuth } from '../../context';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';
import { extractSearchIntents } from '../../services/schemeSearch';
import type {
  ApplicationStatus,
  GovernmentType,
  Scheme,
  SchemeCategory,
} from '../../types';

const PAGE_SIZE = 12;

export function ExploreSchemesPage() {
  const { lang, t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = (searchParams.get('category') || 'all') as
    | SchemeCategory
    | 'all';
  const initialGovt = (searchParams.get('govt') || 'all') as
    | GovernmentType
    | 'all';
  const initialStatus = (searchParams.get('status') || 'all') as
    | ApplicationStatus
    | 'all';
  const initialSort = (searchParams.get('sort') || 'featured') as
    | 'featured'
    | 'recently_updated'
    | 'deadline'
    | 'title';

  const [queryInput, setQueryInput] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState<SchemeCategory | 'all'>(
    initialCategory
  );
  const [governmentType, setGovernmentType] = useState<GovernmentType | 'all'>(
    initialGovt
  );
  const [applicationStatus, setApplicationStatus] = useState<
    ApplicationStatus | 'all'
  >(initialStatus);
  const [stateCode, setStateCode] = useState(
    searchParams.get('state') || DEFAULT_STATE_CODE
  );
  const [districtCode, setDistrictCode] = useState(
    searchParams.get('district') || ''
  );
  const [crop, setCrop] = useState(searchParams.get('crop') || '');
  const [disasterOnly, setDisasterOnly] = useState(
    searchParams.get('disaster') === 'true'
  );
  const [featuredOnly, setFeaturedOnly] = useState(
    searchParams.get('featured') === 'true'
  );
  const [sortBy, setSortBy] = useState<
    'featured' | 'recently_updated' | 'deadline' | 'title'
  >(initialSort);
  const [page, setPage] = useState(
    Math.max(1, Number(searchParams.get('page') || 1) || 1)
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [savingId, setSavingId] = useState<string | null>(null);
  const [guestSavePrompt, setGuestSavePrompt] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const effectiveSavedIds = useMemo(
    () => (isAuthenticated ? savedIds : new Set<string>()),
    [isAuthenticated, savedIds]
  );

  const allCategoryOptions = useMemo(
    () => [...FARMER_NEED_CATEGORIES, WELFARE_CATEGORY_META],
    []
  );

  // Sync URL query params when filters change
  useEffect(() => {
    const next = new URLSearchParams();
    if (queryInput.trim()) next.set('q', queryInput.trim());
    if (category !== 'all') next.set('category', category);
    if (governmentType !== 'all') next.set('govt', governmentType);
    if (applicationStatus !== 'all') next.set('status', applicationStatus);
    if (stateCode && stateCode !== DEFAULT_STATE_CODE)
      next.set('state', stateCode);
    else if (stateCode === DEFAULT_STATE_CODE && districtCode)
      next.set('state', stateCode);
    if (districtCode) next.set('district', districtCode);
    if (crop) next.set('crop', crop);
    if (disasterOnly) next.set('disaster', 'true');
    if (featuredOnly) next.set('featured', 'true');
    if (sortBy !== 'featured') next.set('sort', sortBy);
    if (page > 1) next.set('page', String(page));
    setSearchParams(next, { replace: true });
  }, [
    queryInput,
    category,
    governmentType,
    applicationStatus,
    stateCode,
    districtCode,
    crop,
    disasterOnly,
    featuredOnly,
    sortBy,
    page,
    setSearchParams,
  ]);

  // Load saved scheme IDs when signed in
  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    dataProvider
      .getSavedSchemes()
      .then((records) => {
        if (active) {
          setSavedIds(new Set(records.map((r) => r.scheme_id)));
        }
      })
      .catch(() => {
        // Non-blocking
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const hasLoadedOnceRef = useRef(false);
  const resultsTopRef = useRef<HTMLDivElement | null>(null);

  const handlePageChange = useCallback((nextPage: number, scrollToResults = false) => {
    setPage(nextPage);
    if (scrollToResults && resultsTopRef.current) {
      const top =
        resultsTopRef.current.getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(async () => {
        if (!active) return;
        if (!hasLoadedOnceRef.current) {
          setIsLoading(true);
        }
        setError(null);

        const trimmedQuery = queryInput.trim();
        const res = await dataProvider.listSchemes({
          query: trimmedQuery || undefined,
          category,
          governmentType,
          applicationStatus,
          stateCode: stateCode || undefined,
          districtCode: districtCode || undefined,
          crop: crop || undefined,
          disasterOnly,
          featuredOnly,
          sortBy,
          page,
          pageSize: PAGE_SIZE,
        });
        if (!active) return;
        hasLoadedOnceRef.current = true;
        setSchemes(res.items);
        setTotalCount(res.total);
        setTotalPages(res.totalPages);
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
  }, [
    queryInput,
    category,
    governmentType,
    applicationStatus,
    stateCode,
    districtCode,
    crop,
    disasterOnly,
    featuredOnly,
    sortBy,
    page,
    reloadNonce,
    t,
  ]);

  const districts = getDistrictsForState(stateCode);

  const handleStateChange = (nextState: string) => {
    setStateCode(nextState);
    setDistrictCode('');
    setPage(1);
  };

  const handleClearFilters = () => {
    setQueryInput('');
    setCategory('all');
    setGovernmentType('all');
    setApplicationStatus('all');
    setStateCode(DEFAULT_STATE_CODE);
    setDistrictCode('');
    setCrop('');
    setDisasterOnly(false);
    setFeaturedOnly(false);
    setSortBy('featured');
    setPage(1);
  };

  const handleToggleSave = async (schemeId: string) => {
    if (!isAuthenticated) {
      setGuestSavePrompt(true);
      return;
    }
    setSavingId(schemeId);
    try {
      if (savedIds.has(schemeId)) {
        await dataProvider.unsaveScheme(schemeId);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(schemeId);
          return next;
        });
      } else {
        await dataProvider.saveScheme(schemeId);
        setSavedIds((prev) => new Set(prev).add(schemeId));
      }
    } finally {
      setSavingId(null);
    }
  };

  const activeFiltersCount = [
    category !== 'all',
    governmentType !== 'all',
    applicationStatus !== 'all',
    districtCode !== '',
    crop !== '',
    disasterOnly,
    featuredOnly,
    stateCode !== DEFAULT_STATE_CODE,
  ].filter(Boolean).length;

  const quickKeywords =
    lang === 'te'
      ? ['వరి', 'పత్తి', 'బీమా', 'బిందు', 'రుణం', 'విత్తనం']
      : lang === 'hi'
        ? ['धान', 'कपास', 'बीमा', 'सिंचाई', 'ऋण', 'बीज']
        : ['Paddy', 'Cotton', 'Insurance', 'Drip', 'Loan', 'Seeds'];

  const exploreVoice = useVoiceSearch({
    onTranscript: (transcript) => {
      setQueryInput(transcript);
      setPage(1);
    },
  });

  const extractedTopics = useMemo(() => {
    const words = queryInput.trim().split(/\s+/).filter(Boolean);
    if (words.length < 3) return [];
    return extractSearchIntents(queryInput).meaningfulTokens.slice(0, 6);
  }, [queryInput]);

  return (
    <section className="rs-container py-8 sm:py-12">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#E5E0D5]">
        <div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-[#161E18] font-display">
            {t('schemes.pageTitle')}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#434E46] max-w-3xl">
            {t('schemes.pageSubtitle')}
          </p>
        </div>

        <Link
          to="/eligibility"
          className="min-h-[44px] px-4 py-2.5 rounded-[10px] bg-[#E6A817] hover:bg-[#D4980E] text-[#161E18] text-sm font-bold inline-flex items-center justify-center self-start lg:self-auto transition-colors shadow-xs"
        >
          {t('home.heroEligibilityCta')}
        </Link>
      </div>

      {/* Search Bar & Quick Multilingual Keyword Chips */}
      <Card padding="md" className="mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-8">
            <Input
              label={t('schemes.searchLabel')}
              value={queryInput}
              onChange={(e) => {
                setQueryInput(e.target.value);
                setPage(1);
              }}
              placeholder={t('schemes.searchPlaceholder')}
              className={queryInput ? 'pr-24' : 'pr-14'}
              leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              rightSlot={
                <div className="inline-flex items-center gap-1">
                  {queryInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setQueryInput('');
                        setPage(1);
                      }}
                      aria-label={t('common.clearFilters')}
                      className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center text-[#59645C] hover:text-[#161E18] cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                  <VoiceSearchButton
                    isSupported={exploreVoice.isSupported}
                    isListening={exploreVoice.isListening}
                    onClick={exploreVoice.toggleListening}
                  />
                </div>
              }
            />
          </div>

          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3">
            <div className="flex-1">
              <Select
                label={t('schemes.sortLabel')}
                value={sortBy}
                onChange={(e) => {
                  setSortBy(
                    e.target.value as
                      | 'featured'
                      | 'recently_updated'
                      | 'deadline'
                      | 'title'
                  );
                  setPage(1);
                }}
                options={[
                  { value: 'featured', label: t('schemes.sortFeatured') },
                  {
                    value: 'recently_updated',
                    label: t('schemes.sortRecentlyUpdated'),
                  },
                  { value: 'deadline', label: t('schemes.sortDeadline') },
                  { value: 'title', label: t('schemes.sortTitle') },
                ]}
              />
            </div>

            <div className="lg:hidden flex items-end">
              <Button
                variant="outline"
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                leftIcon={
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                }
                fullWidth
              >
                {mobileFiltersOpen
                  ? t('schemes.hideFilters')
                  : `${t('schemes.showFilters')}${activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}`}
              </Button>
            </div>
          </div>
        </div>

        <VoiceSearchStatus
          isListening={exploreVoice.isListening}
          voiceLang={exploreVoice.voiceLang}
          interimText={exploreVoice.interimText}
          errorMessage={exploreVoice.errorMessage}
          canRequestPermission={exploreVoice.canRequestPermission}
          onSwitchVoiceLang={exploreVoice.switchVoiceLang}
          onStop={exploreVoice.stopListening}
          onRetryPermission={exploreVoice.requestAndRetry}
          onDismissError={exploreVoice.clearError}
        />

        {extractedTopics.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-semibold text-[#14532D]">
              {t('common.voiceSearch.understoodKeywords')}
            </span>
            {extractedTopics.map((tok) => (
              <span
                key={tok}
                className="inline-flex items-center rounded-full bg-[#EEFBF3] border border-[#BBF7D0] px-2.5 py-0.5 font-semibold text-[#14532D]"
              >
                {tok}
              </span>
            ))}
          </div>
        )}

        <div className="mt-3 pt-3 border-t border-[#EFEAE0] flex flex-wrap items-center gap-2 text-xs text-[#59645C]">
          <span className="font-semibold text-[#161E18]">
            {t('schemes.searchHintTitle')}
          </span>
          {quickKeywords.map((kw) => (
            <button
              key={kw}
              type="button"
              onClick={() => {
                setQueryInput(kw);
                setPage(1);
              }}
              className="min-h-[36px] px-3 py-1 rounded-full bg-[#F5F1E8] hover:bg-[#DCFCE7] text-[#161E18] hover:text-[#14532D] font-medium transition-colors cursor-pointer"
            >
              {kw}
            </button>
          ))}
          <span className="hidden sm:inline text-[#59645C]">
            — {t('schemes.searchHintExamples')}
          </span>
        </div>
      </Card>

      {guestSavePrompt && !isAuthenticated && (
        <div className="mt-4">
          <AlertBanner
            variant="info"
            onDismiss={() => setGuestSavePrompt(false)}
            action={
              <Link
                to="/login"
                state={{ from: '/schemes' }}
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

      {/* Main Content Grid: Filter Sidebar + Results */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Filters Panel (Always visible & sticky on lg+, toggleable on mobile) */}
        <aside
          aria-label={t('schemes.filtersHeading')}
          className={`lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24 ${
            mobileFiltersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <Card
            padding="md"
            className="space-y-4 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EFEAE0]">
              <h2 className="text-base font-bold text-[#161E18] flex items-center gap-2">
                <Filter className="h-4 w-4 text-[#0E4D24]" aria-hidden="true" />
                <span>{t('schemes.filtersHeading')}</span>
              </h2>

              {(activeFiltersCount > 0 || queryInput.trim().length > 0) && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="min-h-[44px] px-2 text-xs font-semibold text-[#0E4D24] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('schemes.clearFilters')}</span>
                </button>
              )}
            </div>

            <Select
              label={t('schemes.categoryLabel')}
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as SchemeCategory | 'all');
                setPage(1);
              }}
              options={[
                { value: 'all', label: t('schemes.allCategories') },
                ...allCategoryOptions.map((cat) => ({
                  value: cat.key,
                  label: t(`categories.${cat.key}.title`),
                })),
              ]}
            />

            <Select
              label={t('schemes.govtTypeLabel')}
              value={governmentType}
              onChange={(e) => {
                setGovernmentType(e.target.value as GovernmentType | 'all');
                setPage(1);
              }}
              options={[
                { value: 'all', label: t('schemes.allGovtTypes') },
                { value: 'central', label: t('status.central') },
                { value: 'state', label: t('status.state') },
                { value: 'joint', label: t('status.joint') },
              ]}
            />

            <Select
              label={t('schemes.statusLabel')}
              value={applicationStatus}
              onChange={(e) => {
                setApplicationStatus(
                  e.target.value as ApplicationStatus | 'all'
                );
                setPage(1);
              }}
              options={[
                { value: 'all', label: t('schemes.allStatuses') },
                {
                  value: 'applications_open',
                  label: t('status.applications_open'),
                },
                { value: 'continuous', label: t('status.continuous') },
                { value: 'upcoming', label: t('status.upcoming') },
                {
                  value: 'verification_required',
                  label: t('status.verification_required'),
                },
                {
                  value: 'applications_closed',
                  label: t('status.applications_closed'),
                },
                {
                  value: 'temporarily_suspended',
                  label: t('status.temporarily_suspended'),
                },
              ]}
            />

            <Select
              label={t('schemes.stateLabel')}
              value={stateCode}
              onChange={(e) => handleStateChange(e.target.value)}
              options={INDIAN_STATES.map((st) => ({
                value: st.code,
                label: st.name[lang] || st.name.en,
              }))}
            />

            <Select
              label={t('schemes.districtLabel')}
              value={districtCode}
              disabled={districts.length === 0}
              onChange={(e) => {
                setDistrictCode(e.target.value);
                setPage(1);
              }}
              placeholderOption={t('schemes.allDistricts')}
              options={districts.map((dist) => ({
                value: dist.code,
                label: dist.name[lang] || dist.name.en,
              }))}
            />

            <Select
              label={t('schemes.cropLabel')}
              value={crop}
              onChange={(e) => {
                setCrop(e.target.value);
                setPage(1);
              }}
              placeholderOption={t('schemes.allCrops')}
              options={CROP_CATALOG.map((item) => ({
                value: item.value,
                label: t(item.labelKey),
              }))}
            />

            <div className="pt-2 space-y-2.5 border-t border-[#EFEAE0]">
              <label className="min-h-[44px] flex items-center gap-3 cursor-pointer text-sm font-medium text-[#161E18]">
                <input
                  type="checkbox"
                  checked={disasterOnly}
                  onChange={(e) => {
                    setDisasterOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="h-5 w-5 rounded border-[#CFC8B8] accent-[#0E4D24]"
                />
                <span>{t('schemes.disasterOnlyLabel')}</span>
              </label>

              <label className="min-h-[44px] flex items-center gap-3 cursor-pointer text-sm font-medium text-[#161E18]">
                <input
                  type="checkbox"
                  checked={featuredOnly}
                  onChange={(e) => {
                    setFeaturedOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="h-5 w-5 rounded border-[#CFC8B8] accent-[#0E4D24]"
                />
                <span>{t('schemes.featuredOnlyLabel')}</span>
              </label>
            </div>

            <Button
              variant="outline"
              size="sm"
              fullWidth
              onClick={handleClearFilters}
              leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            >
              {t('schemes.clearFilters')}
            </Button>
          </Card>
        </aside>

        {/* Results Column */}
        <div ref={resultsTopRef} className="lg:col-span-8 xl:col-span-9">
          <div className="mb-4 rounded-[12px] border border-[#E5E0D5] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="text-sm font-semibold text-[#161E18]">
                {t('schemes.resultsCount', {
                  count: schemes.length,
                  total: totalCount,
                })}
              </p>

              {totalCount > 0 && (
                <span className="inline-flex items-center rounded-full bg-[#F5F1E8] px-2.5 py-0.5 text-xs font-semibold text-[#434E46]">
                  {(page - 1) * PAGE_SIZE + 1}–
                  {Math.min(page * PAGE_SIZE, totalCount)}
                </span>
              )}

              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEFBF3] border border-[#BBF7D0] px-3 py-1 text-xs font-semibold text-[#14532D]">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {getLocationLabel(stateCode, districtCode || null, lang)}
                </span>
              </span>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#59645C] mr-1">
                  {t('common.pageOf', { page, totalPages })}
                </span>
                <button
                  type="button"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  aria-label={t('common.previous')}
                  className="min-h-[40px] min-w-[40px] px-2.5 inline-flex items-center justify-center rounded-[8px] border border-[#CFC8B8] bg-white text-[#161E18] hover:bg-[#F5F1E8] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages}
                  aria-label={t('common.next')}
                  className="min-h-[40px] min-w-[40px] px-2.5 inline-flex items-center justify-center rounded-[8px] border border-[#CFC8B8] bg-white text-[#161E18] hover:bg-[#F5F1E8] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {isLoading ? (
            <div className="py-16 flex justify-center">
              <Spinner size="lg" label={t('common.loading')} />
            </div>
          ) : error ? (
            <ErrorState
              title={t('common.errorTitle')}
              message={error}
              onRetry={handleRetry}
              retryLabel={t('common.retry')}
            />
          ) : schemes.length === 0 ? (
            <EmptyState
              title={t('schemes.emptyTitle')}
              description={t('schemes.emptyDescription')}
              action={
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleClearFilters}
                >
                  {t('schemes.clearFilters')}
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {schemes.map((scheme) => (
                  <div key={scheme.id} className="flex flex-col">
                    <SchemeCard
                      scheme={scheme}
                      variant="featured"
                      showSaveButton={SHOW_AUTH_AND_ADMIN_PORTALS}
                      isSaved={effectiveSavedIds.has(scheme.id)}
                      isSaving={savingId === scheme.id}
                      onToggleSave={handleToggleSave}
                      className="flex-1"
                    />
                    <div className="mt-1.5 px-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#59645C]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>
                          {t('schemes.deadlineLabel')}{' '}
                          {scheme.application_deadline
                            ? scheme.application_deadline
                            : t('schemes.noDeadline')}
                        </span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-8 rounded-[14px] border border-[#E5E0D5] bg-white px-4 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs">
                  <p className="text-xs sm:text-sm font-semibold text-[#434E46]">
                    {t('common.pageOf', { page, totalPages })}
                    {totalCount > 0
                      ? ` (${(page - 1) * PAGE_SIZE + 1}–${Math.min(
                          page * PAGE_SIZE,
                          totalCount
                        )} / ${totalCount})`
                      : ''}
                  </p>

                  <Pagination
                    page={page}
                    totalPages={totalPages}
                    onPageChange={(nextPage) => handlePageChange(nextPage, true)}
                    previousLabel={t('common.previous')}
                    nextLabel={t('common.next')}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }
                    aria-label="Scroll to top"
                    className="min-h-[40px] min-w-[40px] px-3 rounded-[8px] border border-[#CFC8B8] bg-[#FBF9F5] hover:bg-[#F5F1E8] text-xs font-semibold text-[#161E18] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default ExploreSchemesPage;
