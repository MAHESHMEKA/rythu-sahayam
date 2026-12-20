import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  FileCheck2,
  Globe,
  Landmark,
  ShieldAlert,
} from 'lucide-react';
import { AlertBanner, Card } from '../../components/ui';
import { useTranslation } from '../../localization';

const CHANNELS = [
  { key: 'rbk', Icon: Landmark },
  { key: 'csc', Icon: Building2 },
  { key: 'onlinePortal', Icon: Globe },
] as const;

const DOCUMENT_KEYS = ['doc1', 'doc2', 'doc3', 'doc4', 'doc5'] as const;
const SAFETY_TIP_KEYS = ['tip1', 'tip2', 'tip3', 'tip4'] as const;

export function HowToApplyPage() {
  const { t } = useTranslation();

  return (
    <section className="rs-container py-8 sm:py-12 space-y-10">
      <div className="max-w-3xl">
        <h1 className="text-2xl sm:text-4xl font-extrabold text-[#161E18] font-display">
          {t('howToApply.pageTitle')}
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-[#434E46] leading-relaxed">
          {t('howToApply.pageSubtitle')}
        </p>
      </div>

      {/* Three Trusted Channels */}
      <div>
        <h2 className="text-2xl font-bold text-[#161E18] font-display">
          {t('howToApply.channelsHeading')}
        </h2>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {CHANNELS.map(({ key, Icon }) => (
            <Card key={key} padding="lg" className="flex flex-col">
              <div className="flex items-start gap-3">
                <span className="h-11 w-11 rounded-[10px] bg-[#EEFBF3] text-[#0E4D24] flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-[#161E18] font-display leading-snug">
                    {t(`howToApply.${key}.title`)}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-[#434E46]">
                    {t(`howToApply.${key}.subtitle`)}
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[#EFEAE0] flex-1">
                <p className="text-xs font-bold uppercase tracking-wide text-[#0E4D24] mb-3">
                  {t(`howToApply.${key}.stepsTitle`)}
                </p>
                <ol className="space-y-2.5 text-sm text-[#161E18]">
                  {(['step1', 'step2', 'step3', 'step4'] as const).map(
                    (stepKey, index) => (
                      <li key={stepKey} className="flex items-start gap-2.5">
                        <span className="h-6 w-6 rounded-full bg-[#EFEAE0] text-[#161E18] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {index + 1}
                        </span>
                        <span className="leading-relaxed">
                          {t(`howToApply.${key}.${stepKey}`)}
                        </span>
                      </li>
                    )
                  )}
                </ol>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Common Documents + Anti-Scam Safety Tips */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card padding="lg" className="lg:col-span-6">
          <h2 className="text-xl font-bold text-[#161E18] font-display flex items-center gap-2">
            <FileCheck2
              className="h-5 w-5 text-[#0E4D24]"
              aria-hidden="true"
            />
            <span>{t('howToApply.documentsBeforeVisitHeading')}</span>
          </h2>

          <ul className="mt-4 space-y-3">
            {DOCUMENT_KEYS.map((docKey) => (
              <li
                key={docKey}
                className="rounded-[10px] border border-[#EFEAE0] bg-[#FBF9F5] p-3.5 text-sm sm:text-base text-[#161E18]"
              >
                {t(`howToApply.documentsBeforeVisitList.${docKey}`)}
              </li>
            ))}
          </ul>
        </Card>

        <Card padding="lg" variant="emergency" className="lg:col-span-6">
          <h2 className="text-xl font-bold text-[#161E18] font-display flex items-center gap-2">
            <ShieldAlert
              className="h-5 w-5 text-[#9A4D06]"
              aria-hidden="true"
            />
            <span>{t('howToApply.safetyTipsHeading')}</span>
          </h2>

          <ul className="mt-4 space-y-3">
            {SAFETY_TIP_KEYS.map((tipKey) => (
              <li key={tipKey}>
                <AlertBanner variant="warning">
                  {t(`howToApply.safetyTips.${tipKey}`)}
                </AlertBanner>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Bottom Next Steps */}
      <div className="flex flex-wrap gap-3">
        <Link
          to="/schemes"
          className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#0E4D24] hover:bg-[#092E16] text-white text-sm sm:text-base font-semibold inline-flex items-center gap-2 transition-colors"
        >
          <span>{t('nav.exploreSchemes')}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>

        <Link
          to="/eligibility"
          className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#E6A817] hover:bg-[#D4980E] text-[#161E18] text-sm sm:text-base font-bold inline-flex items-center gap-2 transition-colors"
        >
          <span>{t('nav.checkEligibility')}</span>
        </Link>
      </div>
    </section>
  );
}

export default HowToApplyPage;
