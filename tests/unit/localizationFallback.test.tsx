import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  I18nProvider,
  resolveSchemeTranslation,
  useTranslation,
} from '../../src/localization';
import type { Scheme } from '../../src/types';

function makeMultilingualScheme(overrides: Partial<Scheme> = {}): Scheme {
  return {
    id: 'sch-loc-1',
    slug: 'sample-localized-scheme',
    official_name: 'Official English Title',
    display_name: 'Display English Title',
    government_type: 'central',
    implementing_department: 'Ministry of Agriculture',
    country: 'IN',
    is_featured: false,
    is_demo_sample: true,
    categories: ['crop_insurance'],
    state_codes: ['ALL'],
    district_codes: [],
    crop_applicability: ['All Crops'],
    application_method: 'online',
    application_status: 'applications_open',
    verification_status: 'verified',
    publication_status: 'published',
    current_version: 1,
    translations: {
      en: {
        id: 'tr-en',
        scheme_id: 'sch-loc-1',
        language: 'en',
        title: 'Crop Insurance English',
        short_description: 'Short description in English.',
        detailed_description: 'Detailed English description.',
        benefits_summary: 'Insurance cover.',
        eligibility_summary: 'All farmers.',
        documents_summary: 'Land record.',
        application_steps_summary: 'Apply online.',
        translation_status: 'verified',
      },
      te: {
        id: 'tr-te',
        scheme_id: 'sch-loc-1',
        language: 'te',
        title: 'పంట బీమా తెలుగు',
        short_description: 'తెలుగు వివరణ.',
        detailed_description: 'వివరణాత్మక తెలుగు సమాచారం.',
        benefits_summary: 'బీమా రక్షణ.',
        eligibility_summary: 'అందరు రైతులు.',
        documents_summary: 'భూమి పత్రాలు.',
        application_steps_summary: 'ఆన్‌లైన్‌లో దరఖాస్తు చేయండి.',
        translation_status: 'awaiting_review',
      },
    },
    ...overrides,
  };
}

function ProbeComponent() {
  const { lang, setLang, formatCurrency, getTranslationNoticeMessage } =
    useTranslation();
  const sampleScheme = makeMultilingualScheme();
  const notice = getTranslationNoticeMessage(sampleScheme);

  return (
    <div>
      <span data-testid="lang">{lang}</span>
      <span data-testid="currency">{formatCurrency(6000)}</span>
      <span data-testid="notice">{notice ?? 'NONE'}</span>
      <button type="button" onClick={() => setLang('te')}>
        Set TE
      </button>
      <button type="button" onClick={() => setLang('hi')}>
        Set HI
      </button>
    </div>
  );
}

describe('Anti-Silent-Fallback Localization Guarantees (Unit)', () => {
  it('returns exact_verified for verified English, exact_unverified for awaiting_review Telugu, and fallback_to_english for missing Hindi', () => {
    const scheme = makeMultilingualScheme();

    const enRes = resolveSchemeTranslation(scheme, 'en');
    expect(enRes.noticeType).toBe('exact_verified');
    expect(enRes.isFallback).toBe(false);
    expect(enRes.isUnverified).toBe(false);

    const teRes = resolveSchemeTranslation(scheme, 'te');
    expect(teRes.noticeType).toBe('exact_unverified');
    expect(teRes.isFallback).toBe(false);
    expect(teRes.isUnverified).toBe(true);
    expect(teRes.title).toBe('పంట బీమా తెలుగు');

    const hiRes = resolveSchemeTranslation(scheme, 'hi');
    expect(hiRes.noticeType).toBe('fallback_to_english');
    expect(hiRes.activeLanguage).toBe('en');
    expect(hiRes.isFallback).toBe(true);
    expect(hiRes.title).toBe('Crop Insurance English');
  });

  it('returns no_translation when scheme has no translations at all', () => {
    const bareScheme = makeMultilingualScheme({ translations: {} });
    const res = resolveSchemeTranslation(bareScheme, 'te');
    expect(res.noticeType).toBe('no_translation');
    expect(res.isFallback).toBe(true);
    expect(res.isUnverified).toBe(true);
    expect(res.title).toBe('Display English Title');
  });

  it('updates documentElement lang and surfaces explicit notices via I18nProvider', () => {
    render(
      <I18nProvider initialLang="en">
        <ProbeComponent />
      </I18nProvider>
    );

    expect(screen.getByTestId('lang')).toHaveTextContent('en');
    expect(document.documentElement.lang).toBe('en');
    expect(screen.getByTestId('notice')).toHaveTextContent('NONE');
    expect(screen.getByTestId('currency').textContent).toContain('6,000');

    fireEvent.click(screen.getByRole('button', { name: 'Set TE' }));
    expect(screen.getByTestId('lang')).toHaveTextContent('te');
    expect(document.documentElement.lang).toBe('te');
    expect(screen.getByTestId('notice').textContent).not.toBe('NONE');

    fireEvent.click(screen.getByRole('button', { name: 'Set HI' }));
    expect(screen.getByTestId('lang')).toHaveTextContent('hi');
    expect(document.documentElement.lang).toBe('hi');
    expect(screen.getByTestId('notice').textContent).not.toBe('NONE');
  });
});
