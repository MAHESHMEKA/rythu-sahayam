import type { ReactNode } from 'react';
import { envConfig } from '../../config/env';
import { useTranslation } from '../../localization';
import { ErrorBoundary } from '../ui';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

export interface MainLayoutProps {
  children: ReactNode;
  hideDemoBanner?: boolean;
}

export function MainLayout({
  children,
  hideDemoBanner = false,
}: MainLayoutProps) {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#161E18]">
      <a href="#main-content" className="skip-to-content">
        {t('common.skipToContent')}
      </a>

      <Navbar />

      {!hideDemoBanner && envConfig.isDemoMode && (
        <div
          role="note"
          className="bg-[#FDF6D3] border-b border-[#E6C775] text-[#5C2D04] text-xs sm:text-sm py-2 px-4"
        >
          <div className="rs-container flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center">
            <span className="font-bold">{t('common.demoBannerTitle')}:</span>
            <span>
              {envConfig.isProductionMisconfigured
                ? t('common.productionMisconfiguredText')
                : t('common.demoBannerText')}
            </span>
          </div>
        </div>
      )}

      <main id="main-content" className="flex-1 w-full">
        <ErrorBoundary
          fallbackTitle={t('errors.boundaryTitle')}
          fallbackMessage={t('errors.boundaryMessage')}
        >
          {children}
        </ErrorBoundary>
      </main>

      <Footer />
    </div>
  );
}
