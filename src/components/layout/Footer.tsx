import { Link } from 'react-router-dom';
import { envConfig, SHOW_AUTH_AND_ADMIN_PORTALS } from '../../config/env';
import { useTranslation } from '../../localization';

export function Footer() {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#1C241E] text-[#D5DCD7] mt-auto">
      <div className="rs-container py-12 sm:py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10">
          {/* Column 1: Brand & Tagline */}
          <div>
            <h2 className="text-base font-bold text-white font-display">
              {t('brand.name')} ({t('brand.teluguName')})
            </h2>
            <p className="mt-3 text-sm text-[#A3AFA7] leading-relaxed">
              {t('brand.tagline')}
            </p>
          </div>

          {/* Column 2: Platform Links */}
          <div>
            <h3 className="text-sm font-bold text-white mb-3">
              {t('footer.platformHeading')}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  to="/schemes"
                  className="text-[#D5DCD7] hover:text-[#F2B705] transition-colors inline-flex items-center min-h-[32px]"
                >
                  {t('nav.exploreSchemes')}
                </Link>
              </li>
              <li>
                <Link
                  to="/eligibility"
                  className="text-[#D5DCD7] hover:text-[#F2B705] transition-colors inline-flex items-center min-h-[32px]"
                >
                  {t('nav.checkEligibility')}
                </Link>
              </li>
              <li>
                <Link
                  to="/disaster"
                  className="text-[#D5DCD7] hover:text-[#F2B705] transition-colors inline-flex items-center min-h-[32px]"
                >
                  {t('nav.disasterAssistance')}
                </Link>
              </li>
              <li>
                <Link
                  to="/how-to-apply"
                  className="text-[#D5DCD7] hover:text-[#F2B705] transition-colors inline-flex items-center min-h-[32px]"
                >
                  {t('nav.howToApply')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Resources */}
          <div>
            <h3 className="text-sm font-bold text-white mb-3">
              {t('footer.resourcesHeading')}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  to="/about"
                  className="text-[#D5DCD7] hover:text-[#F2B705] transition-colors inline-flex items-center min-h-[32px]"
                >
                  {t('footer.officialWebsites')}
                </Link>
              </li>
              <li>
                <Link
                  to="/about#contact"
                  className="text-[#D5DCD7] hover:text-[#F2B705] transition-colors inline-flex items-center min-h-[32px]"
                >
                  {t('footer.contactInfo')}
                </Link>
              </li>
              <li>
                <Link
                  to="/about#privacy"
                  className="text-[#D5DCD7] hover:text-[#F2B705] transition-colors inline-flex items-center min-h-[32px]"
                >
                  {t('footer.privacyPolicy')}
                </Link>
              </li>
              {SHOW_AUTH_AND_ADMIN_PORTALS && (
                <li>
                  <Link
                    to="/admin/login"
                    className="text-[#A3AFA7] hover:text-[#F2B705] transition-colors inline-flex items-center min-h-[32px]"
                  >
                    {t('nav.adminPortal')}
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Column 4: Dynamic Demo vs Production Disclaimer */}
          <div>
            <h3 className="text-sm font-bold text-white mb-3">
              {t('footer.disclaimerHeading')}
            </h3>
            <p className="text-xs sm:text-sm text-[#A3AFA7] leading-relaxed">
              {envConfig.isDemoMode
                ? t('footer.demoDisclaimer')
                : t('footer.productionDisclaimer')}
            </p>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#A3AFA7]">
          <p>{t('footer.copyright', { year: currentYear })}</p>
          <span className="inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-[11px] font-medium text-[#D5DCD7]">
            <span
              className={`h-2 w-2 rounded-full ${
                envConfig.isDemoMode ? 'bg-[#F2B705]' : 'bg-[#22C55E]'
              }`}
              aria-hidden="true"
            />
            {envConfig.isDemoMode ? t('common.demoBannerTitle') : 'Live Supabase'}
          </span>
        </div>
      </div>
    </footer>
  );
}
