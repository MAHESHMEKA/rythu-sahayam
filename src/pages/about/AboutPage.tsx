import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Lock,
  MessageSquareHeart,
  ShieldCheck,
} from 'lucide-react';
import {
  AlertBanner,
  Card,
  Spinner,
  StatusBadge,
} from '../../components/ui';
import { envConfig } from '../../config/env';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';
import type { GovernmentSource } from '../../types';

export function AboutPage() {
  const { t, formatDate } = useTranslation();
  const [sources, setSources] = useState<GovernmentSource[]>([]);
  const [isLoadingSources, setIsLoadingSources] = useState(true);

  useEffect(() => {
    let active = true;
    dataProvider
      .getGovernmentSources()
      .then((items) => {
        if (active) setSources(items);
      })
      .catch(() => {
        // Keep page resilient if source registry call fails
      })
      .finally(() => {
        if (active) setIsLoadingSources(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="rs-container py-8 sm:py-12 space-y-10">
      {/* Header */}
      <section className="max-w-3xl">
        <h1 className="text-2xl sm:text-4xl font-extrabold text-[#161E18] font-display">
          {t('about.pageTitle')}
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-[#434E46] leading-relaxed">
          {t('about.pageSubtitle')}
        </p>
      </section>

      {/* Mission & Transparency */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card padding="lg">
          <h2 className="text-xl font-bold text-[#161E18] font-display">
            {t('about.missionHeading')}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#434E46] leading-relaxed">
            {t('about.missionText')}
          </p>
        </Card>

        <Card padding="lg">
          <h2 className="text-xl font-bold text-[#161E18] font-display">
            {t('about.transparencyHeading')}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#434E46] leading-relaxed">
            {t('about.transparencyText')}
          </p>
        </Card>
      </section>

      {/* Demo vs Live Mode */}
      <section>
        <Card padding="lg" variant="subtle">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-[#161E18] font-display">
              {t('about.demoVsLiveHeading')}
            </h2>
            <StatusBadge tone={envConfig.isDemoMode ? 'amber' : 'open'}>
              {envConfig.isDemoMode
                ? t('common.demoBannerTitle')
                : t('common.liveModeLabel')}
            </StatusBadge>
          </div>
          <p className="mt-3 text-sm sm:text-base text-[#434E46] leading-relaxed">
            {t('about.demoVsLiveText')}
          </p>
        </Card>
      </section>

      {/* Official Government Websites Directory */}
      <section id="sources">
        <h2 className="text-2xl font-bold text-[#161E18] font-display flex items-center gap-2">
          <Globe className="h-5 w-5 text-[#0E4D24]" aria-hidden="true" />
          <span>{t('about.officialDirectoryHeading')}</span>
        </h2>
        <p className="mt-1.5 text-sm sm:text-base text-[#434E46]">
          {t('about.officialDirectorySubtitle')}
        </p>

        {isLoadingSources ? (
          <div className="py-10 flex justify-center">
            <Spinner size="md" label={t('common.loading')} />
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {sources.map((src) => (
              <Card
                key={src.id}
                padding="md"
                className="flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <StatusBadge tone="neutral">
                      {t('about.reliabilityLabel')} {src.reliability_tier}
                    </StatusBadge>
                    <span className="text-xs font-medium text-[#59645C] uppercase">
                      {src.source_type.replace('_', ' ')}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base sm:text-lg font-bold text-[#161E18] font-display">
                    {src.name}
                  </h3>
                  <p className="mt-1 text-xs font-mono text-[#0E4D24]">
                    {src.domain}
                  </p>
                  {src.last_checked_at && (
                    <p className="mt-2 text-xs text-[#59645C]">
                      {t('about.lastCheckedLabel')}:{' '}
                      {formatDate(src.last_checked_at)}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-[#EFEAE0]">
                  <a
                    href={src.base_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] w-full px-4 py-2 rounded-[10px] border border-[#CFC8B8] bg-white hover:bg-[#F5F1E8] text-sm font-semibold text-[#161E18] inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>{t('about.visitPortal')}</span>
                    <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Privacy Commitment */}
      <section id="privacy" className="scroll-mt-24 space-y-5">
        <div>
          <h2 className="text-2xl font-bold text-[#161E18] font-display flex items-center gap-2">
            <Lock className="h-5 w-5 text-[#0E4D24]" aria-hidden="true" />
            <span>{t('about.privacyHeading')}</span>
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-[#434E46]">
            {t('about.privacyIntro')}
          </p>
        </div>

        <AlertBanner
          variant="success"
          title={t('about.noSensitiveDataTitle')}
        >
          {t('about.noSensitiveDataText')}
        </AlertBanner>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card padding="lg">
            <h3 className="text-lg font-bold text-[#161E18] flex items-center gap-2">
              <ShieldCheck
                className="h-5 w-5 text-[#0E4D24]"
                aria-hidden="true"
              />
              <span>{t('about.dataCollectedTitle')}</span>
            </h3>
            <p className="mt-2.5 text-sm sm:text-base text-[#434E46] leading-relaxed">
              {t('about.dataCollectedText')}
            </p>
          </Card>

          <Card padding="lg">
            <h3 className="text-lg font-bold text-[#161E18] flex items-center gap-2">
              <CheckCircle2
                className="h-5 w-5 text-[#0E4D24]"
                aria-hidden="true"
              />
              <span>{t('about.userRightsTitle')}</span>
            </h3>
            <p className="mt-2.5 text-sm sm:text-base text-[#434E46] leading-relaxed">
              {t('about.userRightsText')}
            </p>
          </Card>
        </div>
      </section>

      {/* Contact & Local Farmer Support */}
      <section id="contact" className="scroll-mt-24">
        <Card padding="lg">
          <h2 className="text-xl font-bold text-[#161E18] font-display flex items-center gap-2">
            <MessageSquareHeart
              className="h-5 w-5 text-[#0E4D24]"
              aria-hidden="true"
            />
            <span>{t('about.contactHeading')}</span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#434E46] leading-relaxed">
            {t('about.contactText')}
          </p>
          <p className="mt-2 text-xs sm:text-sm text-[#59645C]">
            {t('about.supportChannelsNote')}
          </p>
        </Card>
      </section>
    </div>
  );
}

export default AboutPage;
