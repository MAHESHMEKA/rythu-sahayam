import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  CloudRain,
  FileSearch,
  MapPin,
  Search,
  ShieldCheck,
  Sun,
  Wind,
} from 'lucide-react';
import {
  CategoryIcon,
  CATEGORY_ACCENT_STYLES,
  SchemeCard,
} from '../../components/schemes';
import {
  ErrorState,
  Select,
  Spinner,
  VoiceSearchButton,
  VoiceSearchStatus,
} from '../../components/ui';
import { useVoiceSearch } from '../../hooks/useVoiceSearch';
import { FARMER_NEED_CATEGORIES } from '../../config/categories';
import { envConfig } from '../../config/env';
import {
  DEFAULT_DISTRICT_CODE,
  DEFAULT_STATE_CODE,
  INDIAN_STATES,
  getDistrictsForState,
  getLocationLabel,
} from '../../config/locations';
import { useAuth } from '../../context';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';
import type { Scheme } from '../../types';

export function HomePage() {
  const { lang, t } = useTranslation();
  const { profile } = useAuth();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedState, setSelectedState] = useState(
    profile?.state_code || DEFAULT_STATE_CODE
  );
  const [selectedDistrict, setSelectedDistrict] = useState(
    profile?.district_code ?? DEFAULT_DISTRICT_CODE
  );

  const [featuredSchemes, setFeaturedSchemes] = useState<Scheme[]>([]);
  const [recentSchemes, setRecentSchemes] = useState<Scheme[]>([]);
  const [isLoadingSchemes, setIsLoadingSchemes] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const handleRetry = useCallback(() => {
    setIsLoadingSchemes(true);
    setLoadError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      dataProvider.getFeaturedSchemes(3),
      dataProvider.getRecentlyUpdatedSchemes(3),
    ])
      .then(([featured, recent]) => {
        if (!active) return;
        setFeaturedSchemes(featured);
        setRecentSchemes(recent);
        setLoadError(null);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : t('errors.networkError')
        );
      })
      .finally(() => {
        if (active) setIsLoadingSchemes(false);
      });

    return () => {
      active = false;
    };
  }, [reloadNonce, t]);

  const districts = getDistrictsForState(selectedState);

  const handleStateChange = (nextState: string) => {
    setSelectedState(nextState);
    if (nextState === DEFAULT_STATE_CODE) {
      setSelectedDistrict(DEFAULT_DISTRICT_CODE);
    } else {
      setSelectedDistrict('');
    }
  };

  const buildSchemesUrl = (extraParams: Record<string, string>) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(extraParams)) {
      if (value) params.set(key, value);
    }
    if (selectedState) params.set('state', selectedState);
    if (selectedDistrict) params.set('district', selectedDistrict);
    const qs = params.toString();
    return qs ? `/schemes?${qs}` : '/schemes';
  };

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    navigate(buildSchemesUrl({ q: searchQuery.trim() }));
  };

  const heroVoice = useVoiceSearch({
    onTranscript: (transcript, isFinal) => {
      setSearchQuery(transcript);
      if (isFinal && transcript.trim()) {
        navigate(buildSchemesUrl({ q: transcript.trim() }));
      }
    },
  });

  const locationDisplay = getLocationLabel(
    selectedState,
    selectedDistrict || null,
    lang
  );

  return (
    <div className="flex flex-col">
      {/* 1. Hero Section with /images/hero-farmer.jpg + deep forest green gradient */}
      <section className="relative overflow-hidden bg-[#092E16]">
        <img
          src="/images/hero-farmer.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(95deg, rgba(9, 46, 22, 0.94) 0%, rgba(14, 77, 36, 0.84) 48%, rgba(14, 77, 36, 0.42) 100%)',
          }}
        />

        <div className="relative rs-container pt-10 pb-10 sm:pt-14 sm:pb-12 lg:pt-16 lg:pb-14">
          <div className="max-w-2xl">
            <span className="inline-flex items-center rounded-full bg-[#E6A817] text-[#161E18] px-3.5 py-1 text-xs sm:text-sm font-bold shadow-xs">
              {t('home.heroBadge')}
            </span>

            <h1 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-[1.15] font-display">
              {t('home.heroTitle')}
            </h1>

            <p className="mt-4 text-base sm:text-lg text-[#E4EFE7] leading-relaxed max-w-xl">
              {t('home.heroSubtitle')}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/schemes"
                className="min-h-[46px] px-5 py-2.5 rounded-[10px] bg-[#E6A817] hover:bg-[#D4980E] text-[#161E18] text-sm sm:text-base font-bold inline-flex items-center gap-2 transition-colors shadow-sm"
              >
                <span>{t('home.heroExploreCta')}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>

              <Link
                to="/eligibility"
                className="min-h-[46px] px-5 py-2.5 rounded-[10px] bg-white hover:bg-[#F5F1E8] text-[#161E18] text-sm sm:text-base font-semibold inline-flex items-center gap-2 transition-colors shadow-sm"
              >
                <ShieldCheck
                  className="h-4 w-4 text-[#0E4D24] shrink-0"
                  aria-hidden="true"
                />
                <span>{t('home.heroEligibilityCta')}</span>
              </Link>
            </div>
          </div>

          {/* Floating White Search Card */}
          <form
            onSubmit={handleHeroSearch}
            className="mt-8 sm:mt-10 rounded-[16px] bg-white border border-[#E5E0D5] p-4 sm:p-5 shadow-[0_14px_32px_rgba(22,30,24,0.16)]"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-end">
              <div className="md:col-span-5 flex flex-col gap-1.5">
                <label
                  htmlFor="home-hero-search"
                  className="text-xs sm:text-sm font-semibold text-[#161E18]"
                >
                  {t('home.searchLabel')}
                </label>
                <div className="relative flex items-center">
                  <Search
                    className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#59645C]"
                    aria-hidden="true"
                  />
                  <input
                    id="home-hero-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('home.searchPlaceholder')}
                    className="w-full min-h-[44px] rounded-[10px] border border-[#CFC8B8] bg-white pl-10 pr-14 py-2.5 text-sm sm:text-base text-[#161E18] placeholder:text-[#6B7280] focus:border-[#0E4D24]"
                  />
                  <div className="absolute right-1.5 inline-flex items-center">
                    <VoiceSearchButton
                      isSupported={heroVoice.isSupported}
                      isListening={heroVoice.isListening}
                      onClick={heroVoice.toggleListening}
                    />
                  </div>
                </div>
              </div>

              <div className="md:col-span-3">
                <Select
                  label={t('home.stateLabel')}
                  value={selectedState}
                  onChange={(e) => handleStateChange(e.target.value)}
                  options={INDIAN_STATES.map((st) => ({
                    value: st.code,
                    label: st.name[lang] || st.name.en,
                  }))}
                />
              </div>

              <div className="md:col-span-2">
                <Select
                  label={t('home.districtLabel')}
                  value={selectedDistrict}
                  disabled={districts.length === 0}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                  placeholderOption={t('home.allDistricts')}
                  options={districts.map((dist) => ({
                    value: dist.code,
                    label: dist.name[lang] || dist.name.en,
                  }))}
                />
              </div>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-[10px] bg-[#0E4D24] hover:bg-[#092E16] text-white text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
                >
                  <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t('home.searchButton')}</span>
                </button>
              </div>
            </div>

            <VoiceSearchStatus
              isListening={heroVoice.isListening}
              voiceLang={heroVoice.voiceLang}
              interimText={heroVoice.interimText}
              errorMessage={heroVoice.errorMessage}
              canRequestPermission={heroVoice.canRequestPermission}
              onSwitchVoiceLang={heroVoice.switchVoiceLang}
              onStop={heroVoice.stopListening}
              onRetryPermission={heroVoice.requestAndRetry}
              onDismissError={heroVoice.clearError}
            />
          </form>
        </div>
      </section>

      {/* 2. Browse by Farmer Need (11-card grid) */}
      <section className="rs-container py-12 sm:py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#161E18] font-display">
              {t('home.browseByNeedTitle')}
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-[#434E46]">
              {t('home.browseByNeedSubtitle')}
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-full bg-[#DCFCE7] border border-[#BBF7D0] px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-[#14532D]">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{locationDisplay}</span>
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FARMER_NEED_CATEGORIES.map((category) => {
            const accent = CATEGORY_ACCENT_STYLES[category.accentStyle];
            return (
              <Link
                key={category.key}
                to={buildSchemesUrl({ category: category.key })}
                className="group rounded-[14px] border border-[#E5E0D5] bg-white p-4 shadow-[0_2px_6px_rgba(22,30,24,0.04)] hover:border-[#0E4D24]/40 hover:shadow-[0_6px_18px_rgba(22,30,24,0.08)] transition-all flex items-start gap-3.5 min-h-[84px]"
              >
                <span
                  className={`h-11 w-11 rounded-[10px] flex items-center justify-center shrink-0 ${accent.box}`}
                >
                  <CategoryIcon name={category.icon} className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-[#161E18] group-hover:text-[#0E4D24] transition-colors leading-snug">
                    {t(`categories.${category.key}.title`)}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-[#59645C] leading-snug">
                    {t(`categories.${category.key}.description`)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Important Government Schemes */}
      <section className="rs-container pb-12 sm:pb-14">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#161E18] font-display">
            {t('home.importantSchemesTitle')}
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-[#434E46]">
            {envConfig.isDemoMode
              ? t('home.importantSchemesSubtitleDemo')
              : t('home.importantSchemesSubtitleLive')}
          </p>
        </div>

        {isLoadingSchemes ? (
          <div className="py-12 flex justify-center">
            <Spinner size="md" label={t('common.loading')} />
          </div>
        ) : loadError ? (
          <div className="mt-6">
            <ErrorState
              title={t('common.errorTitle')}
              message={loadError}
              onRetry={handleRetry}
              retryLabel={t('common.retry')}
            />
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredSchemes.map((scheme) => (
              <SchemeCard key={scheme.id} scheme={scheme} variant="featured" />
            ))}
          </div>
        )}
      </section>

      {/* 4. Recently Updated Schemes */}
      <section className="rs-container pb-12 sm:pb-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#161E18] font-display">
              {t('home.recentlyUpdatedTitle')}
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-[#434E46]">
              {envConfig.isDemoMode
                ? t('home.recentlyUpdatedSubtitleDemo')
                : t('home.recentlyUpdatedSubtitleLive')}
            </p>
          </div>

          <Link
            to="/schemes?sort=recently_updated"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm sm:text-base font-semibold text-[#0E4D24] hover:text-[#092E16] hover:underline self-start sm:self-auto"
          >
            <span>{t('home.viewAllSchemes')}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>

        {!isLoadingSchemes && !loadError && (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-5">
            {recentSchemes.map((scheme) => (
              <SchemeCard key={scheme.id} scheme={scheme} variant="compact" />
            ))}
          </div>
        )}
      </section>

      {/* 5. Emergency & Crop Loss Relief Banner (#FCEFB4) */}
      <section className="bg-[#FCEFB4] border-y border-[#E6C775] py-12 sm:py-14">
        <div className="rs-container grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#9A4D06] text-white px-3 py-1 text-xs font-bold">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t('home.disasterBannerBadge')}</span>
            </span>

            <h2 className="mt-4 text-2xl sm:text-3xl font-bold text-[#161E18] font-display leading-tight">
              {t('home.disasterBannerTitle')}
            </h2>

            <p className="mt-3 text-sm sm:text-base text-[#434E46] leading-relaxed">
              {t('home.disasterBannerSubtitle')}
            </p>

            <div className="mt-6">
              <Link
                to="/disaster"
                className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#9A4D06] hover:bg-[#7C3C04] text-white text-sm sm:text-base font-semibold inline-flex items-center gap-2 transition-colors shadow-xs"
              >
                <span>{t('home.disasterBannerCta')}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link
              to="/disaster#floods"
              className="rounded-[12px] bg-white border border-[#E6C775]/80 p-4 shadow-xs hover:shadow-md transition-shadow flex items-start gap-3.5"
            >
              <span className="h-10 w-10 rounded-[10px] bg-[#FDF6D3] text-[#9A4D06] flex items-center justify-center shrink-0">
                <CloudRain className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#161E18]">
                  {t('home.disasterCards.flood.title')}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#59645C] leading-snug">
                  {t('home.disasterCards.flood.description')}
                </p>
              </div>
            </Link>

            <Link
              to="/disaster#drought"
              className="rounded-[12px] bg-white border border-[#E6C775]/80 p-4 shadow-xs hover:shadow-md transition-shadow flex items-start gap-3.5"
            >
              <span className="h-10 w-10 rounded-[10px] bg-[#FDF6D3] text-[#9A4D06] flex items-center justify-center shrink-0">
                <Sun className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#161E18]">
                  {t('home.disasterCards.drought.title')}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#59645C] leading-snug">
                  {t('home.disasterCards.drought.description')}
                </p>
              </div>
            </Link>

            <Link
              to="/disaster#cyclones"
              className="rounded-[12px] bg-white border border-[#E6C775]/80 p-4 shadow-xs hover:shadow-md transition-shadow flex items-start gap-3.5"
            >
              <span className="h-10 w-10 rounded-[10px] bg-[#FDF6D3] text-[#9A4D06] flex items-center justify-center shrink-0">
                <Wind className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#161E18]">
                  {t('home.disasterCards.cyclone.title')}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#59645C] leading-snug">
                  {t('home.disasterCards.cyclone.description')}
                </p>
              </div>
            </Link>

            <Link
              to="/disaster#insurance-72h"
              className="rounded-[12px] bg-white border border-[#E6C775]/80 p-4 shadow-xs hover:shadow-md transition-shadow flex items-start gap-3.5"
            >
              <span className="h-10 w-10 rounded-[10px] bg-[#FDF6D3] text-[#9A4D06] flex items-center justify-center shrink-0">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#161E18]">
                  {t('home.disasterCards.cropLoss72h.title')}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#59645C] leading-snug">
                  {t('home.disasterCards.cropLoss72h.description')}
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 6. How Rythu Sahayam Works (3 numbered step cards) */}
      <section className="rs-container py-12 sm:py-16">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#161E18] font-display">
            {t('home.howItWorksTitle')}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#434E46]">
            {t('home.howItWorksSubtitle')}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-[14px] border border-[#E5E0D5] bg-white p-6 shadow-[0_2px_6px_rgba(22,30,24,0.04)]">
            <span className="h-10 w-10 rounded-[10px] bg-[#EEFBF3] text-[#0E4D24] flex items-center justify-center">
              <FileSearch className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-lg font-bold text-[#161E18] font-display">
              {t('home.howItWorksSteps.step1.title')}
            </h3>
            <p className="mt-2 text-sm text-[#434E46] leading-relaxed">
              {t('home.howItWorksSteps.step1.description')}
            </p>
          </div>

          <div className="rounded-[14px] border border-[#E5E0D5] bg-white p-6 shadow-[0_2px_6px_rgba(22,30,24,0.04)]">
            <span className="h-10 w-10 rounded-[10px] bg-[#EEFBF3] text-[#0E4D24] flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-lg font-bold text-[#161E18] font-display">
              {t('home.howItWorksSteps.step2.title')}
            </h3>
            <p className="mt-2 text-sm text-[#434E46] leading-relaxed">
              {t('home.howItWorksSteps.step2.description')}
            </p>
          </div>

          <div className="rounded-[14px] border border-[#E5E0D5] bg-white p-6 shadow-[0_2px_6px_rgba(22,30,24,0.04)]">
            <span className="h-10 w-10 rounded-[10px] bg-[#EEFBF3] text-[#0E4D24] flex items-center justify-center">
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-lg font-bold text-[#161E18] font-display">
              {t('home.howItWorksSteps.step3.title')}
            </h3>
            <p className="mt-2 text-sm text-[#434E46] leading-relaxed">
              {t('home.howItWorksSteps.step3.description')}
            </p>
          </div>
        </div>
      </section>

      {/* 7. Dark Green Bottom CTA Card with /images/farmer-phone.jpg */}
      <section className="rs-container pb-14 sm:pb-16">
        <div className="rounded-[20px] bg-[#0E4D24] p-6 sm:p-10 text-white shadow-[0_14px_32px_rgba(22,30,24,0.12)] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <h2 className="text-2xl sm:text-3xl font-bold text-white font-display">
              {t('home.bottomCtaTitle')}
            </h2>
            <p className="mt-2.5 text-base text-[#D8EBDD] leading-relaxed">
              {t('home.bottomCtaSubtitle')}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/schemes"
                className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#E6A817] hover:bg-[#D4980E] text-[#161E18] text-sm sm:text-base font-bold inline-flex items-center justify-center transition-colors shadow-xs"
              >
                {t('home.bottomCtaBrowse')}
              </Link>
              <Link
                to="/how-to-apply"
                className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-white hover:bg-[#F5F1E8] text-[#161E18] text-sm sm:text-base font-semibold inline-flex items-center justify-center transition-colors shadow-xs"
              >
                {t('home.bottomCtaHowToApply')}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <img
              src="/images/farmer-phone.jpg"
              alt={t('home.bottomCtaTitle')}
              className="w-full h-52 sm:h-64 rounded-[14px] object-cover shadow-md border border-white/15"
            />
          </div>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
