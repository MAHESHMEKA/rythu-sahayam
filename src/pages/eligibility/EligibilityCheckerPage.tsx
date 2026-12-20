import { Clock, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { EligibilityWizard } from '../../features/eligibility/EligibilityWizard';
import { useTranslation } from '../../localization';

export function EligibilityCheckerPage() {
  const { t } = useTranslation();

  return (
    <section className="rs-container py-8 sm:py-10 max-w-6xl">
      <div className="mb-6 rounded-[16px] border border-[#E5E0D5] bg-white p-5 sm:p-7 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] border border-[#BBF7D0] px-3 py-1 text-xs font-bold text-[#14532D]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('nav.checkEligibility')}</span>
            </span>
            <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold text-[#161E18] font-display">
              {t('eligibility.pageTitle')}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#434E46] leading-relaxed">
              {t('eligibility.pageSubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5 shrink-0">
            <div className="inline-flex items-center gap-2 rounded-[10px] bg-[#EEFBF3] border border-[#BBF7D0] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#14532D]">
              <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('eligibility.trustItems.noLoginNeeded')}</span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-[10px] bg-[#FDF6D3] border border-[#E6C775] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#5C2D04]">
              <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('eligibility.trustItems.quickCheck')}</span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-[10px] bg-[#FBF9F5] border border-[#E5E0D5] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#161E18]">
              <Sparkles className="h-4 w-4 text-[#0E4D24] shrink-0" aria-hidden="true" />
              <span>{t('eligibility.trustItems.schemesCovered')}</span>
            </div>
          </div>
        </div>
      </div>

      <EligibilityWizard />
    </section>
  );
}

export default EligibilityCheckerPage;
