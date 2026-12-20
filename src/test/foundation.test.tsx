import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AP_DISTRICTS, getDistrictsForState } from '../config/locations';
import { FARMER_NEED_CATEGORIES } from '../config/categories';
import { envConfig } from '../config/env';
import { demoDataProvider } from '../services/demoProvider';
import { DEMO_SCHEMES_SEED } from '../data/demoSeed';
import {
  I18nProvider,
  resolveSchemeTranslation,
  useTranslation,
} from '../localization';
import { AuthProvider } from '../context';
import { MainLayout } from '../components/layout';

function LanguageProbe() {
  const { lang, t } = useTranslation();
  return (
    <div>
      <span data-testid="active-lang">{lang}</span>
      <span data-testid="nav-home-label">{t('nav.home')}</span>
    </div>
  );
}

describe('Foundation Configuration & Catalogs', () => {
  it('provides all 26 Andhra Pradesh districts including Kakinada and Visakhapatnam', () => {
    expect(AP_DISTRICTS).toHaveLength(26);
    const codes = AP_DISTRICTS.map((d) => d.code);
    expect(codes).toContain('KKD');
    expect(codes).toContain('VSP');
    expect(codes).toContain('GNT');
    expect(codes).toContain('NTR');
    expect(codes).toContain('TPT');
    expect(getDistrictsForState('AP')).toHaveLength(26);
  });

  it('provides all 11 Stitch farmer need categories', () => {
    expect(FARMER_NEED_CATEGORIES).toHaveLength(11);
    const keys = FARMER_NEED_CATEGORIES.map((c) => c.key);
    expect(keys).toContain('financial_assistance');
    expect(keys).toContain('disaster_relief');
    expect(keys).toContain('farmer_training');
  });

  it('defaults cleanly to demo mode when Supabase env vars are absent', () => {
    if (envConfig.requestedMode === 'production' && envConfig.isSupabaseConfigured) {
      expect(envConfig.isDemoMode).toBe(false);
      expect(envConfig.effectiveMode).toBe('production');
    } else {
      expect(envConfig.isDemoMode).toBe(true);
      expect(envConfig.effectiveMode).toBe('demo');
    }
  });
});

describe('Localization & Explicit Fallback Notices', () => {
  it('flags missing Telugu/Hindi translations explicitly instead of disguising fallback', () => {
    const soilScheme = DEMO_SCHEMES_SEED.find(
      (s) => s.slug === 'sample-village-soil-testing-camp'
    )!;
    const teResolved = resolveSchemeTranslation(soilScheme, 'te');
    expect(teResolved.isFallback).toBe(true);
    expect(teResolved.activeLanguage).toBe('en');
    expect(teResolved.noticeType).toBe('fallback_to_english');

    const inputScheme = DEMO_SCHEMES_SEED.find(
      (s) => s.slug === 'sample-farmer-input-assistance'
    )!;
    const hiResolved = resolveSchemeTranslation(inputScheme, 'hi');
    expect(hiResolved.isFallback).toBe(false);
    expect(hiResolved.isUnverified).toBe(true);
    expect(hiResolved.noticeType).toBe('exact_unverified');
  });

  it('switches UI language seamlessly across Telugu, English, and Hindi', async () => {
    render(
      <I18nProvider initialLang="en">
        <AuthProvider>
          <MemoryRouter>
            <MainLayout>
              <LanguageProbe />
            </MainLayout>
          </MemoryRouter>
        </AuthProvider>
      </I18nProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('active-lang')).toHaveTextContent('en');
    });
    expect(screen.getByTestId('nav-home-label')).toHaveTextContent('Home');

    fireEvent.click(screen.getAllByRole('button', { name: /Telugu/i })[0]);
    expect(screen.getByTestId('active-lang')).toHaveTextContent('te');
    expect(screen.getByTestId('nav-home-label')).toHaveTextContent('హోమ్');

    fireEvent.click(screen.getAllByRole('button', { name: /Hindi/i })[0]);
    expect(screen.getByTestId('active-lang')).toHaveTextContent('hi');
    expect(screen.getByTestId('nav-home-label')).toHaveTextContent('होम');
  });
});

describe('DemoDataProvider & Eligibility Engine', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('lists and filters schemes and evaluates eligibility with transparent criteria', async () => {
    const list = await demoDataProvider.listSchemes({
      stateCode: 'AP',
      districtCode: 'KKD',
    });
    expect(list.items.length).toBeGreaterThan(0);

    const results = await demoDataProvider.evaluateEligibility({
      state_code: 'AP',
      district_code: 'KKD',
      farmer_category: 'small',
      landholding_acres: 2,
      has_bank_account: true,
    });
    expect(results.length).toBe(DEMO_SCHEMES_SEED.length);
    const inputMatch = results.find(
      (r) => r.scheme.slug === 'sample-farmer-input-assistance'
    );
    expect(inputMatch?.overallStatus).toBe('likely_eligible');
    expect(inputMatch?.disclaimer).toContain('Indicative assessment only');
  });

  it('enforces farmer vs admin permissions on demo admin endpoints', async () => {
    await demoDataProvider.signInDemoRole('farmer');
    await expect(demoDataProvider.getAdminDashboardStats()).rejects.toThrow(
      /Permission denied/
    );

    await demoDataProvider.signInDemoRole('admin');
    const stats = await demoDataProvider.getAdminDashboardStats();
    expect(stats.totalPublishedSchemes).toBeGreaterThan(0);
  });
});
