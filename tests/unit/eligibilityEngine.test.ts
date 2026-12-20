import { describe, expect, it } from 'vitest';
import {
  evaluateAllSchemes,
  evaluateSchemeEligibility,
} from '../../src/services/eligibilityEngine';
import type { Scheme } from '../../src/types';

function makeScheme(overrides: Partial<Scheme> = {}): Scheme {
  return {
    id: 'sch-test-1',
    slug: 'test-farmer-grant',
    official_name: 'Test Farmer Input Grant',
    display_name: 'Test Farmer Input Grant',
    government_type: 'state',
    implementing_department: 'Department of Agriculture, AP',
    country: 'IN',
    is_featured: true,
    is_demo_sample: true,
    categories: ['financial_assistance'],
    state_codes: ['AP'],
    district_codes: [],
    crop_applicability: ['Paddy', 'Cotton'],
    application_method: 'csc_rythu_bharosa_kendra',
    application_status: 'applications_open',
    verification_status: 'verified',
    publication_status: 'published',
    current_version: 1,
    eligibility_rules: [
      {
        id: 'rule-1',
        scheme_id: 'sch-test-1',
        rule_key: 'farmer_category',
        operator: 'in',
        expected_value: ['marginal', 'small', 'tenant'],
        is_mandatory: true,
        description_en: 'Must be a marginal, small, or tenant farmer.',
        sort_order: 1,
      },
      {
        id: 'rule-2',
        scheme_id: 'sch-test-1',
        rule_key: 'landholding_acres',
        operator: 'lte',
        expected_value: 5,
        is_mandatory: true,
        description_en: 'Cultivable landholding up to 5 acres.',
        sort_order: 2,
      },
    ],
    ...overrides,
  };
}

describe('Eligibility Evaluation Engine (Unit)', () => {
  it('returns likely_eligible with high confidence when all mandatory rules and location match', () => {
    const scheme = makeScheme();
    const res = evaluateSchemeEligibility(scheme, {
      state_code: 'AP',
      district_code: 'KKD',
      farmer_category: 'small',
      landholding_acres: 2.5,
    });

    expect(res.overallStatus).toBe('likely_eligible');
    expect(res.confidence).toBe('high');
    expect(res.unmatchedCriteria).toHaveLength(0);
    expect(res.missingInfo).toHaveLength(0);
    expect(res.disclaimer).toContain('Indicative assessment only');
  });

  it('returns not_eligible when state mismatches or mandatory numerical rule fails', () => {
    const scheme = makeScheme();

    const wrongState = evaluateSchemeEligibility(scheme, {
      state_code: 'TG',
      farmer_category: 'small',
      landholding_acres: 2,
    });
    expect(wrongState.overallStatus).toBe('not_eligible');
    expect(wrongState.unmatchedCriteria.some((c) => c.rule_key === 'state_applicability')).toBe(
      true
    );

    const overAcreage = evaluateSchemeEligibility(scheme, {
      state_code: 'AP',
      farmer_category: 'large',
      landholding_acres: 12,
    });
    expect(overAcreage.overallStatus).toBe('not_eligible');
    expect(overAcreage.unmatchedCriteria.length).toBeGreaterThanOrEqual(2);
  });

  it('returns possibly_eligible and populates missingInfo when optional/rule profile fields are omitted', () => {
    const scheme = makeScheme({ district_codes: ['KKD', 'GNT'] });
    const res = evaluateSchemeEligibility(scheme, {
      state_code: 'AP',
    });

    expect(res.overallStatus).toBe('possibly_eligible');
    expect(res.missingInfo).toContain('District');
    expect(res.missingInfo).toContain('Farmer Category');
    expect(res.missingInfo).toContain('Landholding Acres');
  });

  it('returns verification_required when scheme verification_status is unverified or pending_review', () => {
    const scheme = makeScheme({
      verification_status: 'pending_review',
      application_status: 'verification_required',
    });
    const res = evaluateSchemeEligibility(scheme, {
      state_code: 'AP',
      farmer_category: 'small',
      landholding_acres: 2,
    });

    expect(res.overallStatus).toBe('verification_required');
  });

  it('filters out draft schemes and sorts published results from likely_eligible to not_eligible', () => {
    const eligibleScheme = makeScheme({ id: 's1', slug: 'eligible-scheme' });
    const draftScheme = makeScheme({
      id: 's2',
      slug: 'draft-scheme',
      publication_status: 'draft',
    });
    const wrongStateScheme = makeScheme({
      id: 's3',
      slug: 'other-state',
      state_codes: ['KA'],
    });
    const disasterScheme = makeScheme({
      id: 's4',
      slug: 'disaster-aid',
      categories: ['disaster_relief'],
      state_codes: ['ALL'],
      eligibility_rules: [],
    });

    const ranked = evaluateAllSchemes(
      [wrongStateScheme, draftScheme, disasterScheme, eligibleScheme],
      {
        state_code: 'AP',
        farmer_category: 'small',
        landholding_acres: 2,
        crop_loss_affected: true,
      }
    );

    expect(ranked.map((r) => r.scheme.slug)).not.toContain('draft-scheme');
    expect(ranked[0].overallStatus).toBe('likely_eligible');
    expect(ranked[ranked.length - 1].overallStatus).toBe('not_eligible');
    const disasterResult = ranked.find((r) => r.scheme.slug === 'disaster-aid');
    expect(
      disasterResult?.matchedCriteria.some((c) => c.rule_key === 'crop_loss_relief')
    ).toBe(true);
  });
});
