import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  CheckSquare,
  Clock,
  CloudLightning,
  CloudRain,
  ExternalLink,
  FileText,
  Landmark,
  MapPin,
  Phone,
  PhoneCall,
  ShieldAlert,
  Square,
  Sun,
  Wind,
} from 'lucide-react';
import { SchemeCard } from '../../components/schemes';
import {
  AlertBanner,
  AudioGuideBar,
  Card,
  EmptyState,
  ErrorState,
  Select,
  Spinner,
} from '../../components/ui';
import {
  DEFAULT_STATE_CODE,
  INDIAN_STATES,
  getDistrictsForState,
} from '../../config/locations';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';
import type { LanguageCode, Scheme } from '../../types';

type DisasterSituationKey =
  | 'floods'
  | 'drought'
  | 'cyclones'
  | 'heavyRainfall'
  | 'cropDamage';

const DISASTER_SITUATIONS: Array<{
  key: DisasterSituationKey;
  id: string;
  Icon: typeof CloudRain;
}> = [
  { key: 'floods', id: 'floods', Icon: CloudRain },
  { key: 'drought', id: 'drought', Icon: Sun },
  { key: 'cyclones', id: 'cyclones', Icon: Wind },
  { key: 'heavyRainfall', id: 'heavy-rainfall', Icon: CloudLightning },
  { key: 'cropDamage', id: 'crop-damage', Icon: ShieldAlert },
];

const HELPLINE_KEYS = [
  { key: 'pmfby', tel: '14447', highlight: true },
  { key: 'kisan', tel: '18001801551', highlight: false },
  { key: 'stateDisaster', tel: '1070', highlight: false },
  { key: 'emergency', tel: '112', highlight: false },
] as const;

const OFFICIAL_PORTALS = [
  {
    key: 'pmfby',
    url: 'https://pmfby.gov.in/',
    accent: 'bg-[#EEFBF3] text-[#14532D] border-[#BBF7D0]',
  },
  {
    key: 'apAgri',
    url: 'https://apagrisnet.gov.in/',
    accent: 'bg-[#FDF6D3] text-[#5C2D04] border-[#E6C775]',
  },
  {
    key: 'apsdma',
    url: 'https://apsdma.ap.gov.in/',
    accent: 'bg-[#EFF6FF] text-[#1E3A8A] border-[#BFDBFE]',
  },
  {
    key: 'centralAgri',
    url: 'https://agriwelfare.gov.in/',
    accent: 'bg-[#F5F1E8] text-[#161E18] border-[#CFC8B8]',
  },
] as const;

const OFFLINE_HELP_CENTERS = [
  { key: 'rsk', Icon: MapPin },
  { key: 'vro', Icon: Building2 },
  { key: 'bankCsc', Icon: Landmark },
] as const;

const CHECKLIST_KEYS = [
  'item1',
  'item2',
  'item3',
  'item4',
  'item5',
] as const;

const DISASTER_AUDIO_FILES: Record<LanguageCode, string> = {
  en: '/audio/disaster-en.mp3',
  te: '/audio/disaster-te.mp3',
  hi: '/audio/disaster-hi.mp3',
};

export function DisasterAssistancePage() {
  const { lang, t } = useTranslation();

  const [stateCode, setStateCode] = useState(DEFAULT_STATE_CODE);
  const [districtCode, setDistrictCode] = useState('');
  const [selectedSituation, setSelectedSituation] =
    useState<DisasterSituationKey>('floods');
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkedItems, setCheckedItems] = useState<Set<string>>(new Set());
  const [reloadNonce, setReloadNonce] = useState(0);

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setIsLoading(true);
          setError(null);
        }
        return dataProvider.getDisasterSchemes(
          stateCode || undefined,
          districtCode || undefined
        );
      })
      .then((items) => {
        if (active) setSchemes(items);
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
  }, [stateCode, districtCode, reloadNonce, t]);

  const districts = getDistrictsForState(stateCode);

  const toggleChecklistItem = (key: string) => {
    setCheckedItems((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const activeSituationMeta =
    DISASTER_SITUATIONS.find((s) => s.key === selectedSituation) ??
    DISASTER_SITUATIONS[0];
  const ActiveSituationIcon = activeSituationMeta.Icon;

  return (
    <div className="flex flex-col">
      {/* 1. Emergency Banner Header + Audio Read-Aloud + Quick-Dial Toll-Free Bar */}
      <section className="bg-[#FCEFB4] border-b border-[#E6C775] py-8 sm:py-11">
        <div className="rs-container">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#9A4D06] text-white px-3.5 py-1 text-xs font-bold">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('home.disasterBannerBadge')}</span>
              </span>

              <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold text-[#161E18] font-display">
                {t('disaster.pageTitle')}
              </h1>
              <p className="mt-2 text-sm sm:text-base text-[#434E46] leading-relaxed">
                {t('disaster.pageSubtitle')}
              </p>
            </div>

            <AudioGuideBar
              audioSrcs={DISASTER_AUDIO_FILES}
              listenLabel={t('disaster.listenGuideButton')}
              stopLabel={t('disaster.stopListeningButton')}
            />
          </div>

          {/* Emergency Toll-Free Quick-Dial Strip */}
          <div className="mt-6">
            <p className="text-xs sm:text-sm font-bold text-[#5C2D04] uppercase tracking-wide mb-2.5">
              {t('disaster.quickDialHeading')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {HELPLINE_KEYS.map((item) => (
                <a
                  key={item.key}
                  href={`tel:${item.tel}`}
                  className={[
                    'rounded-[12px] border p-3.5 flex items-center justify-between gap-3 transition-transform hover:-translate-y-0.5 shadow-2xs no-underline',
                    item.highlight
                      ? 'bg-[#9A4D06] border-[#7C3D04] text-white'
                      : 'bg-white border-[#E6C775] text-[#161E18] hover:bg-[#FBF9F5]',
                  ].join(' ')}
                >
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-semibold ${
                        item.highlight ? 'text-[#FCEFB4]' : 'text-[#59645C]'
                      }`}
                    >
                      {t(`disaster.helplines.${item.key}.title`)}
                    </p>
                    <p className="text-xl font-extrabold tracking-tight mt-0.5">
                      {t(`disaster.helplines.${item.key}.number`)}
                    </p>
                    <p
                      className={`text-[11px] mt-0.5 leading-snug ${
                        item.highlight ? 'text-white/90' : 'text-[#434E46]'
                      }`}
                    >
                      {t(`disaster.helplines.${item.key}.desc`)}
                    </p>
                  </div>
                  <span
                    className={[
                      'h-11 w-11 rounded-full flex items-center justify-center shrink-0',
                      item.highlight
                        ? 'bg-white text-[#9A4D06]'
                        : 'bg-[#EEFBF3] text-[#0E4D24]',
                    ].join(' ')}
                  >
                    <Phone className="h-5 w-5" aria-hidden="true" />
                  </span>
                </a>
              ))}
            </div>
          </div>

          {/* 72-Hour Alert & Fraud Warning */}
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
            <AlertBanner
              variant="emergency"
              title={t('disaster.urgentBannerTitle')}
            >
              {t('disaster.urgentBannerText')}
            </AlertBanner>

            <AlertBanner
              variant="warning"
              title={t('disaster.zeroFabricatedWarningTitle')}
            >
              {t('disaster.zeroFabricatedWarningText')}
            </AlertBanner>
          </div>
        </div>
      </section>

      <div className="rs-container py-8 sm:py-12 space-y-12">
        {/* 2. Interactive "What Happened on Your Farm?" Selector */}
        <section>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#161E18] font-display">
            {t('disaster.categoriesHeading')}
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-[#434E46]">
            {t('disaster.selectSituationHint')}
          </p>

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {DISASTER_SITUATIONS.map(({ key, id, Icon }) => {
              const isSelected = selectedSituation === key;
              return (
                <button
                  key={key}
                  id={id}
                  type="button"
                  onClick={() => setSelectedSituation(key)}
                  aria-pressed={isSelected}
                  className={[
                    'min-h-[88px] rounded-[14px] border p-3.5 text-left flex flex-col justify-between gap-2.5 transition-all cursor-pointer',
                    isSelected
                      ? 'border-[#0E4D24] bg-[#EEFBF3] text-[#0E4D24] shadow-xs ring-2 ring-[#0E4D24]/20'
                      : 'border-[#E5E0D5] bg-white text-[#161E18] hover:bg-[#FBF9F5]',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'h-10 w-10 rounded-[10px] flex items-center justify-center shrink-0',
                      isSelected
                        ? 'bg-[#0E4D24] text-white'
                        : 'bg-[#FDF6D3] text-[#9A4D06]',
                    ].join(' ')}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs sm:text-sm font-bold leading-snug">
                    {t(`disaster.categories.${key}.title`)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Focused Action Box for Selected Situation + 72h Rule */}
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card padding="lg" className="lg:col-span-8 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <span className="h-11 w-11 rounded-[10px] bg-[#0E4D24] text-white flex items-center justify-center shrink-0">
                    <ActiveSituationIcon
                      className="h-5 w-5"
                      aria-hidden="true"
                    />
                  </span>
                  <h3 className="text-xl font-bold text-[#161E18] font-display">
                    {t(`disaster.categories.${selectedSituation}.title`)}
                  </h3>
                </div>
                <p className="mt-3 text-sm sm:text-base text-[#434E46] leading-relaxed">
                  {t(`disaster.categories.${selectedSituation}.description`)}
                </p>
                <div className="mt-4 rounded-[12px] bg-[#EEFBF3] border border-[#BBF7D0] p-4 text-sm sm:text-base font-semibold text-[#14532D] leading-relaxed">
                  {t(`disaster.categories.${selectedSituation}.immediateAction`)}
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href="https://pmfby.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#0E4D24] hover:bg-[#092E16] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <span>{t('disaster.portals.pmfby.title')}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="tel:14447"
                  className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#CFC8B8] bg-white hover:bg-[#F5F1E8] text-[#161E18] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <Phone className="h-4 w-4 text-[#0E4D24]" aria-hidden="true" />
                  <span>{t('disaster.callNowLabel')}: 14447</span>
                </a>
              </div>
            </Card>

            <Card
              id="insurance-72h"
              variant="emergency"
              padding="lg"
              className="lg:col-span-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3">
                  <span className="h-11 w-11 rounded-[10px] bg-[#9A4D06] text-white flex items-center justify-center shrink-0">
                    <Clock className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-lg font-bold text-[#161E18] font-display">
                    {t('disaster.insurance72hTitle')}
                  </h3>
                </div>
                <p className="mt-3 text-sm text-[#434E46] leading-relaxed">
                  {t('disaster.insurance72hDescription')}
                </p>
              </div>
              <p className="mt-4 pt-3 border-t border-[#E6C775] text-xs sm:text-sm font-bold text-[#5C2D04]">
                {t('disaster.insurance72hHelplineNote')}
              </p>
            </Card>
          </div>
        </section>

        {/* 3. Simple 4-Step Action Guide */}
        <section>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#161E18] font-display">
            {t('disaster.stepsHeading')}
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-[#434E46]">
            {t('disaster.stepsSubtitle')}
          </p>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                titleKey: 's1Title',
                descKey: 's1Desc',
                Icon: Camera,
              },
              {
                titleKey: 's2Title',
                descKey: 's2Desc',
                Icon: PhoneCall,
              },
              {
                titleKey: 's3Title',
                descKey: 's3Desc',
                Icon: FileText,
              },
              {
                titleKey: 's4Title',
                descKey: 's4Desc',
                Icon: CheckCircle2,
              },
            ].map((step) => {
              const StepIcon = step.Icon;
              return (
                <Card key={step.titleKey} padding="md" className="h-full">
                  <span className="h-11 w-11 rounded-[10px] bg-[#EEFBF3] text-[#0E4D24] flex items-center justify-center">
                    <StepIcon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-3 text-base sm:text-lg font-bold text-[#161E18] font-display">
                    {t(`disaster.steps.${step.titleKey}`)}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#434E46] leading-relaxed">
                    {t(`disaster.steps.${step.descKey}`)}
                  </p>
                </Card>
              );
            })}
          </div>
        </section>

        {/* 4. Official Government Filing Portals & Offline In-Person Help */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div>
              <h2 className="text-2xl font-bold text-[#161E18] font-display">
                {t('disaster.portalsHeading')}
              </h2>
              <p className="mt-1 text-sm sm:text-base text-[#434E46]">
                {t('disaster.portalsSubtitle')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {OFFICIAL_PORTALS.map((portal) => (
                <Card
                  key={portal.key}
                  padding="md"
                  className="flex flex-col justify-between gap-4"
                >
                  <div>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${portal.accent}`}
                    >
                      {t(`disaster.portals.${portal.key}.tag`)}
                    </span>
                    <h3 className="mt-2.5 text-base font-bold text-[#161E18] font-display">
                      {t(`disaster.portals.${portal.key}.title`)}
                    </h3>
                    <p className="mt-1.5 text-xs sm:text-sm text-[#434E46] leading-relaxed">
                      {t(`disaster.portals.${portal.key}.desc`)}
                    </p>
                  </div>

                  <a
                    href={portal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#0E4D24] hover:bg-[#092E16] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>{t('disaster.openPortalButton')}</span>
                    <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>
                </Card>
              ))}
            </div>
          </div>

          <Card padding="lg" variant="subtle" className="lg:col-span-5 space-y-4">
            <div>
              <h2 className="text-xl font-bold text-[#161E18] font-display">
                {t('disaster.offlineHelpHeading')}
              </h2>
              <p className="mt-1 text-sm text-[#434E46]">
                {t('disaster.offlineHelpSubtitle')}
              </p>
            </div>

            <div className="space-y-3">
              {OFFLINE_HELP_CENTERS.map(({ key, Icon }) => (
                <div
                  key={key}
                  className="rounded-[12px] border border-[#E5E0D5] bg-white p-3.5 flex items-start gap-3"
                >
                  <span className="h-9 w-9 rounded-[8px] bg-[#EEFBF3] text-[#0E4D24] flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[#161E18]">
                      {t(`disaster.offlinePlaces.${key}.title`)}
                    </h3>
                    <p className="mt-0.5 text-xs sm:text-sm text-[#434E46] leading-relaxed">
                      {t(`disaster.offlinePlaces.${key}.desc`)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </section>

        {/* 5. Document Checklist & Eligibility Link */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Card padding="lg" className="lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold text-[#161E18] font-display">
                {t('disaster.checklistHeading')}
              </h2>
              <span className="inline-flex items-center rounded-full bg-[#EEFBF3] border border-[#BBF7D0] px-3 py-1 text-xs font-bold text-[#14532D]">
                {t('disaster.checklistProgressLabel', {
                  done: checkedItems.size,
                  total: CHECKLIST_KEYS.length,
                })}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-[#434E46]">
              {t('disaster.checklistSubtitle')}
            </p>

            <ul className="mt-4 space-y-2.5">
              {CHECKLIST_KEYS.map((itemKey) => {
                const checked = checkedItems.has(itemKey);
                return (
                  <li key={itemKey}>
                    <button
                      type="button"
                      onClick={() => toggleChecklistItem(itemKey)}
                      aria-pressed={checked}
                      className={[
                        'w-full min-h-[48px] rounded-[12px] border p-3.5 text-left flex items-start gap-3 transition-colors cursor-pointer',
                        checked
                          ? 'bg-[#EEFBF3] border-[#0E4D24] text-[#0E4D24]'
                          : 'bg-[#FBF9F5] border-[#E5E0D5] text-[#161E18] hover:bg-white',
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
                      <span
                        className={`text-sm sm:text-base ${
                          checked ? 'line-through font-medium' : 'font-medium'
                        }`}
                      >
                        {t(`disaster.checklistItems.${itemKey}`)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card padding="lg" variant="subtle" className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <span className="h-10 w-10 rounded-[10px] bg-[#0E4D24] text-white flex items-center justify-center shrink-0">
                <PhoneCall className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="text-xl font-bold text-[#161E18] font-display">
                {t('disaster.officialHelplinesTitle')}
              </h2>
            </div>

            <p className="text-sm sm:text-base text-[#434E46] leading-relaxed">
              {t('disaster.officialHelplinesNote')}
            </p>

            <div className="pt-2">
              <Link
                to="/eligibility"
                className="w-full min-h-[46px] px-5 py-2.5 rounded-[10px] bg-[#E6A817] hover:bg-[#D4980E] text-[#161E18] text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-xs"
              >
                <span>{t('disaster.checkEligibilityForDisasterCta')}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </Card>
        </section>

        {/* 6. Active Disaster & Crop Insurance Relief Schemes */}
        <section>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-[#161E18] font-display">
                {t('disaster.activeDisasterSchemesTitle')}
              </h2>
              <p className="mt-1 text-sm sm:text-base text-[#434E46]">
                {t('disaster.activeDisasterSchemesSubtitle')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full md:w-auto md:min-w-[360px]">
              <Select
                label={t('common.state')}
                value={stateCode}
                onChange={(e) => {
                  setStateCode(e.target.value);
                  setDistrictCode('');
                }}
                options={INDIAN_STATES.map((st) => ({
                  value: st.code,
                  label: st.name[lang] || st.name.en,
                }))}
              />

              <Select
                label={t('common.district')}
                value={districtCode}
                disabled={districts.length === 0}
                onChange={(e) => setDistrictCode(e.target.value)}
                placeholderOption={t('schemes.allDistricts')}
                options={districts.map((d) => ({
                  value: d.code,
                  label: d.name[lang] || d.name.en,
                }))}
              />
            </div>
          </div>

          <div className="mt-6">
            {isLoading ? (
              <div className="py-12 flex justify-center">
                <Spinner size="md" label={t('common.loading')} />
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
                title={t('common.emptyTitle')}
                description={t('disaster.noDisasterSchemes')}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {schemes.map((scheme) => (
                  <SchemeCard
                    key={scheme.id}
                    scheme={scheme}
                    variant="featured"
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default DisasterAssistancePage;
