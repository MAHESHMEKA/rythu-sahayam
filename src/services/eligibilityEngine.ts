// =============================================================================
// Rythu Sahayam (రైతు సహాయం) — Shared Deterministic Eligibility Evaluator
// Used consistently by both DemoProvider and SupabaseProvider.
// =============================================================================

import type {
  EligibilityCriterionMatch,
  EligibilityEvaluationResult,
  EligibilityExpectedValue,
  EligibilityProfileInput,
  Scheme,
  SchemeEligibilityRule,
} from '../types';

const ELIGIBILITY_DISCLAIMER =
  'Indicative assessment only. Final eligibility and benefit disbursal depend on official verification of land, crop, and KYC records by the implementing government department.';

function getProfileFieldValue(
  input: EligibilityProfileInput,
  ruleKey: string
): unknown {
  switch (ruleKey) {
    case 'state_code':
      return input.state_code;
    case 'district_code':
      return input.district_code;
    case 'farmer_category':
      return input.farmer_category;
    case 'landholding_acres':
      return input.landholding_acres;
    case 'primary_crops':
      return input.primary_crops;
    case 'irrigation_type':
      return input.irrigation_type;
    case 'crop_loss_affected':
      return input.crop_loss_affected;
    case 'disaster_type':
      return input.disaster_type;
    case 'has_bank_account':
      return input.has_bank_account;
    case 'has_pm_kisan_registration':
      return input.has_pm_kisan_registration;
    case 'has_land_record':
      return input.has_land_record;
    case 'has_kcc_card':
      return input.has_kcc_card;
    case 'has_soil_health_card':
      return input.has_soil_health_card;
    case 'is_fpo_or_shg_member':
      return input.is_fpo_or_shg_member;
    case 'has_agri_electricity':
      return input.has_agri_electricity;
    case 'assistance_needed':
      return input.assistance_needed;
    case 'allied_activities':
      return input.allied_activities;
    case 'social_category':
      return input.social_category;
    case 'gender':
      return input.gender;
    case 'age_group':
      return input.age_group;
    default:
      return undefined;
  }
}

function formatRuleLabel(ruleKey: string): string {
  return ruleKey
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function evaluateRuleOperator(
  actual: unknown,
  operator: SchemeEligibilityRule['operator'],
  expected: EligibilityExpectedValue
): boolean | null {
  switch (operator) {
    case 'eq':
      return actual === expected;
    case 'neq':
      return actual !== expected;
    case 'boolean':
      return Boolean(actual) === Boolean(expected);
    case 'in': {
      if (!Array.isArray(expected)) return null;
      if (Array.isArray(actual)) {
        return actual.some((item) => expected.includes(String(item)));
      }
      return expected.includes(String(actual));
    }
    case 'not_in': {
      if (!Array.isArray(expected)) return null;
      return !expected.includes(String(actual));
    }
    case 'gte': {
      if (typeof actual !== 'number' || typeof expected !== 'number') return null;
      return actual >= expected;
    }
    case 'lte': {
      if (typeof actual !== 'number' || typeof expected !== 'number') return null;
      return actual <= expected;
    }
    case 'between': {
      if (
        typeof actual !== 'number' ||
        typeof expected !== 'object' ||
        expected === null ||
        Array.isArray(expected)
      ) {
        return null;
      }
      const minOk = expected.min === undefined || actual >= expected.min;
      const maxOk = expected.max === undefined || actual <= expected.max;
      return minOk && maxOk;
    }
    case 'contains': {
      if (Array.isArray(actual)) {
        return actual.some(
          (item) =>
            String(item).toLowerCase() === String(expected).toLowerCase()
        );
      }
      if (typeof actual === 'string') {
        return actual.toLowerCase().includes(String(expected).toLowerCase());
      }
      return null;
    }
    default:
      return null;
  }
}

export function evaluateSchemeEligibility(
  scheme: Scheme,
  input: EligibilityProfileInput
): EligibilityEvaluationResult {
  const matchedCriteria: EligibilityCriterionMatch[] = [];
  const unmatchedCriteria: EligibilityCriterionMatch[] = [];
  const unverifiedCriteria: EligibilityCriterionMatch[] = [];
  const missingInfo: string[] = [];

  // 1. State applicability check
  const appliesToAllStates = scheme.state_codes.includes('ALL');
  const stateMatches =
    appliesToAllStates ||
    scheme.state_codes.length === 0 ||
    scheme.state_codes.includes(input.state_code);

  if (stateMatches) {
    matchedCriteria.push({
      rule_key: 'state_applicability',
      label: 'State Applicability',
      status: 'matched',
      reason: appliesToAllStates
        ? 'Available across India (Central scheme).'
        : `Applicable in ${input.state_code}.`,
    });
  } else {
    unmatchedCriteria.push({
      rule_key: 'state_applicability',
      label: 'State Applicability',
      status: 'unmatched',
      reason: `Restricted to: ${scheme.state_codes.join(', ')}.`,
    });
  }

  // 2. District applicability check (if scheme restricts districts)
  if (scheme.district_codes.length > 0) {
    if (!input.district_code) {
      missingInfo.push('District');
      unverifiedCriteria.push({
        rule_key: 'district_applicability',
        label: 'District Applicability',
        status: 'missing_info',
        reason: 'Select your district to confirm local coverage.',
      });
    } else if (scheme.district_codes.includes(input.district_code)) {
      matchedCriteria.push({
        rule_key: 'district_applicability',
        label: 'District Applicability',
        status: 'matched',
        reason: `Active in district ${input.district_code}.`,
      });
    } else {
      unmatchedCriteria.push({
        rule_key: 'district_applicability',
        label: 'District Applicability',
        status: 'unmatched',
        reason: `Not listed for district ${input.district_code} in current records.`,
      });
    }
  }

  // 3. Evaluate structured eligibility rules
  const rules = scheme.eligibility_rules ?? [];
  let hasMandatoryMismatch = !stateMatches;

  for (const rule of rules) {
    const label = formatRuleLabel(rule.rule_key);
    const actual = getProfileFieldValue(input, rule.rule_key);

    if (
      actual === undefined ||
      actual === null ||
      (Array.isArray(actual) && actual.length === 0)
    ) {
      missingInfo.push(label);
      unverifiedCriteria.push({
        rule_key: rule.rule_key,
        label,
        status: 'missing_info',
        reason: rule.description_en,
      });
      continue;
    }

    const result = evaluateRuleOperator(
      actual,
      rule.operator,
      rule.expected_value
    );

    if (result === null) {
      unverifiedCriteria.push({
        rule_key: rule.rule_key,
        label,
        status: 'unverified',
        reason: rule.description_en,
      });
    } else if (result) {
      matchedCriteria.push({
        rule_key: rule.rule_key,
        label,
        status: 'matched',
        reason: rule.description_en,
      });
    } else {
      if (rule.is_mandatory) {
        hasMandatoryMismatch = true;
      }
      unmatchedCriteria.push({
        rule_key: rule.rule_key,
        label,
        status: 'unmatched',
        reason: rule.description_en,
      });
    }
  }

  // 4. Disaster relevance check if disaster category
  if (
    scheme.categories.includes('disaster_relief') &&
    input.crop_loss_affected === true
  ) {
    matchedCriteria.push({
      rule_key: 'crop_loss_relief',
      label: 'Crop Loss / Disaster Relief Relevance',
      status: 'matched',
      reason: 'Matches reported crop loss or natural disaster situation.',
    });
  }

  // 5. Optional assistance need, crop, allied activity & farmer card matching
  const schemeTextBlob = `${scheme.slug} ${scheme.display_name} ${scheme.official_name} ${scheme.crop_applicability.join(' ')}`.toLowerCase();

  if (input.assistance_needed && input.assistance_needed.length > 0) {
    const matchedNeeds = input.assistance_needed.filter((cat) =>
      scheme.categories.includes(cat)
    );
    if (matchedNeeds.length > 0) {
      matchedCriteria.push({
        rule_key: 'assistance_needed_match',
        label: 'Selected Support Need',
        status: 'matched',
        reason: `Matches your requested support area (${matchedNeeds.map((c) => c.replace(/_/g, ' ')).join(', ')}).`,
      });
    }
  }

  if (
    input.primary_crops &&
    input.primary_crops.length > 0 &&
    scheme.crop_applicability.length > 0 &&
    !scheme.crop_applicability.includes('All Crops')
  ) {
    const selectedLower = input.primary_crops.map((c) => c.toLowerCase());
    const cropHits = scheme.crop_applicability.filter((cropName) =>
      selectedLower.some(
        (sel) =>
          cropName.toLowerCase().includes(sel) ||
          sel.includes(cropName.toLowerCase())
      )
    );
    if (cropHits.length > 0) {
      matchedCriteria.push({
        rule_key: 'primary_crop_match',
        label: 'Crop Applicability',
        status: 'matched',
        reason: `Covers your selected crop(s): ${cropHits.join(', ')}.`,
      });
    }
  }

  if (input.allied_activities && input.allied_activities.length > 0) {
    const activityKeywords: Record<string, RegExp> = {
      dairy_cattle: /dairy|gokul|cattle|livestock|ahidf|milk/,
      goat_sheep_poultry: /livestock|goat|sheep|poultry|nlm/,
      fisheries: /fish|matsya|pmmsy|aquaculture/,
      beekeeping: /bee|honey|nbhm/,
      horticulture: /horticulture|fruit|vegetable|mango|banana|oil palm|nhb|midh|bamboo|spices|coconut/,
    };
    const matchedAllied = input.allied_activities.filter((act) =>
      activityKeywords[act]?.test(schemeTextBlob)
    );
    if (matchedAllied.length > 0) {
      matchedCriteria.push({
        rule_key: 'allied_activity_match',
        label: 'Allied Activity Match',
        status: 'matched',
        reason: 'Matches your selected allied farming / livestock / horticulture activity.',
      });
    }
  }

  if (
    input.is_fpo_or_shg_member &&
    /fpo|shg|drone didi|self-help|cooperative/.test(schemeTextBlob)
  ) {
    matchedCriteria.push({
      rule_key: 'fpo_shg_relevance',
      label: 'SHG / FPO Membership',
      status: 'matched',
      reason: 'Aligns with Women SHG / Farmer Producer Organization benefits.',
    });
  }

  if (
    input.has_agri_electricity &&
    /power|electric|kusum|solar/.test(schemeTextBlob)
  ) {
    matchedCriteria.push({
      rule_key: 'agri_electricity_relevance',
      label: 'Farm Power / Solar Pump',
      status: 'matched',
      reason: 'Relevant to your agricultural borewell / power connection.',
    });
  }

  if (
    input.has_kcc_card &&
    /kcc|credit|loan|rin|interest subvention|pmfby/.test(schemeTextBlob)
  ) {
    matchedCriteria.push({
      rule_key: 'kcc_relevance',
      label: 'Kisan Credit Card Linkage',
      status: 'matched',
      reason: 'Connects directly with your existing Kisan Credit Card (KCC).',
    });
  }

  const totalEvaluated =
    matchedCriteria.length +
    unmatchedCriteria.length +
    unverifiedCriteria.length;
  const matchScore =
    totalEvaluated === 0
      ? 50
      : Math.round((matchedCriteria.length / totalEvaluated) * 100);

  let overallStatus: EligibilityEvaluationResult['overallStatus'];
  if (hasMandatoryMismatch || unmatchedCriteria.length > 0 && unmatchedCriteria.some((c) => c.rule_key === 'district_applicability')) {
    overallStatus = 'not_eligible';
  } else if (
    scheme.verification_status !== 'verified' ||
    scheme.application_status === 'verification_required'
  ) {
    overallStatus = 'verification_required';
  } else if (missingInfo.length > 0 || unverifiedCriteria.length > 0) {
    overallStatus = 'possibly_eligible';
  } else {
    overallStatus = 'likely_eligible';
  }

  const confidence: EligibilityEvaluationResult['confidence'] =
    scheme.verification_status === 'verified' &&
    missingInfo.length === 0 &&
    unverifiedCriteria.length === 0
      ? 'high'
      : missingInfo.length <= 1 && scheme.verification_status === 'verified'
        ? 'medium'
        : 'low';

  return {
    scheme,
    overallStatus,
    matchScore,
    matchedCriteria,
    unmatchedCriteria,
    unverifiedCriteria,
    missingInfo: Array.from(new Set(missingInfo)),
    confidence,
    disclaimer: ELIGIBILITY_DISCLAIMER,
  };
}

function getPersonalRelevanceBoost(res: EligibilityEvaluationResult): number {
  const boostKeys = new Set([
    'assistance_needed_match',
    'primary_crop_match',
    'allied_activity_match',
    'fpo_shg_relevance',
    'agri_electricity_relevance',
    'kcc_relevance',
    'crop_loss_relief',
  ]);
  return res.matchedCriteria.filter((c) => boostKeys.has(c.rule_key)).length;
}

export function evaluateAllSchemes(
  schemes: Scheme[],
  input: EligibilityProfileInput
): EligibilityEvaluationResult[] {
  const rankOrder: Record<EligibilityEvaluationResult['overallStatus'], number> = {
    likely_eligible: 0,
    possibly_eligible: 1,
    verification_required: 2,
    not_eligible: 3,
  };

  return schemes
    .filter((s) => s.publication_status === 'published')
    .map((scheme) => evaluateSchemeEligibility(scheme, input))
    .sort((a, b) => {
      const rankDiff = rankOrder[a.overallStatus] - rankOrder[b.overallStatus];
      if (rankDiff !== 0) return rankDiff;
      const boostDiff =
        getPersonalRelevanceBoost(b) - getPersonalRelevanceBoost(a);
      if (boostDiff !== 0) return boostDiff;
      return b.matchScore - a.matchScore;
    });
}
