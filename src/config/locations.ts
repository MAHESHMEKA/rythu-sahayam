// =============================================================================
// Rythu Sahayam (రైతు సహాయం) — Extensible Indian States & Districts Catalog
// Includes all 26 reorganized Andhra Pradesh districts + scalable structure
// for other Indian states without requiring UI rebuilds.
// =============================================================================

import type { LanguageCode } from '../types';

export interface DistrictOption {
  code: string;
  stateCode: string;
  name: Record<LanguageCode, string>;
}

export interface StateOption {
  code: string;
  name: Record<LanguageCode, string>;
  isDefault?: boolean;
  districts: DistrictOption[];
}

export const AP_DISTRICTS: DistrictOption[] = [
  {
    code: 'ASR',
    stateCode: 'AP',
    name: {
      en: 'Alluri Sitharama Raju',
      te: 'అల్లూరి సీతారామరాజు',
      hi: 'अल्लूरी सीताराम राजू',
    },
  },
  {
    code: 'ANP',
    stateCode: 'AP',
    name: { en: 'Anakapalli', te: 'అనకాపల్లి', hi: 'अनकापल्ली' },
  },
  {
    code: 'ATP',
    stateCode: 'AP',
    name: { en: 'Anantapuramu', te: 'అనంతపురం', hi: 'अनंतपुरम' },
  },
  {
    code: 'ANY',
    stateCode: 'AP',
    name: { en: 'Annamayya', te: 'అన్నమయ్య', hi: 'अन्नमय्या' },
  },
  {
    code: 'BPT',
    stateCode: 'AP',
    name: { en: 'Bapatla', te: 'బాపట్ల', hi: 'बापटला' },
  },
  {
    code: 'CTR',
    stateCode: 'AP',
    name: { en: 'Chittoor', te: 'చిత్తూరు', hi: 'चित्तूर' },
  },
  {
    code: 'KNS',
    stateCode: 'AP',
    name: {
      en: 'Dr. B. R. Ambedkar Konaseema',
      te: 'డా. బి.ఆర్. అంబేద్కర్ కోనసీమ',
      hi: 'डॉ. बी. आर. अम्बेडकर कोनसीमा',
    },
  },
  {
    code: 'EG',
    stateCode: 'AP',
    name: { en: 'East Godavari', te: 'తూర్పు గోదావరి', hi: 'पूर्वी गोदावरी' },
  },
  {
    code: 'ELR',
    stateCode: 'AP',
    name: { en: 'Eluru', te: 'ఏలూరు', hi: 'एलुरु' },
  },
  {
    code: 'GNT',
    stateCode: 'AP',
    name: { en: 'Guntur', te: 'గుంటూరు', hi: 'गुंटूर' },
  },
  {
    code: 'KKD',
    stateCode: 'AP',
    name: { en: 'Kakinada', te: 'కాకినాడ', hi: 'काकीनाडा' },
  },
  {
    code: 'KRS',
    stateCode: 'AP',
    name: { en: 'Krishna', te: 'కృష్ణా', hi: 'कृष्णा' },
  },
  {
    code: 'KNL',
    stateCode: 'AP',
    name: { en: 'Kurnool', te: 'కర్నూలు', hi: 'कुरनूल' },
  },
  {
    code: 'NDL',
    stateCode: 'AP',
    name: { en: 'Nandyal', te: 'నంద్యాల', hi: 'नंद्याल' },
  },
  {
    code: 'NTR',
    stateCode: 'AP',
    name: { en: 'NTR', te: 'ఎన్టీఆర్', hi: 'एनटीआर' },
  },
  {
    code: 'PLN',
    stateCode: 'AP',
    name: { en: 'Palnadu', te: 'పల్నాడు', hi: 'पलनाडु' },
  },
  {
    code: 'PMM',
    stateCode: 'AP',
    name: {
      en: 'Parvathipuram Manyam',
      te: 'పార్వతీపురం మన్యం',
      hi: 'पार्वतीपुरम मान्यम',
    },
  },
  {
    code: 'PKM',
    stateCode: 'AP',
    name: { en: 'Prakasam', te: 'ప్రకాశం', hi: 'प्रकाशम' },
  },
  {
    code: 'NLR',
    stateCode: 'AP',
    name: {
      en: 'Sri Potti Sriramulu Nellore',
      te: 'శ్రీ పొట్టి శ్రీరాములు నెల్లూరు',
      hi: 'श्री पोट्टी श्रीरामुलु नेल्लोर',
    },
  },
  {
    code: 'SSS',
    stateCode: 'AP',
    name: { en: 'Sri Sathya Sai', te: 'శ్రీ సత్యసాయి', hi: 'श्री सत्य साईं' },
  },
  {
    code: 'SKL',
    stateCode: 'AP',
    name: { en: 'Srikakulam', te: 'శ్రీకాకుళం', hi: 'श्रीकाकुलम' },
  },
  {
    code: 'TPT',
    stateCode: 'AP',
    name: { en: 'Tirupati', te: 'తిరుపతి', hi: 'तिरुपति' },
  },
  {
    code: 'VSP',
    stateCode: 'AP',
    name: { en: 'Visakhapatnam', te: 'విశాఖపట్నం', hi: 'विशाखापत्तनम' },
  },
  {
    code: 'VZM',
    stateCode: 'AP',
    name: { en: 'Vizianagaram', te: 'విజయనగరం', hi: 'विजयनगरम' },
  },
  {
    code: 'WG',
    stateCode: 'AP',
    name: { en: 'West Godavari', te: 'పశ్చిమ గోదావరి', hi: 'पश्चिम गोदावरी' },
  },
  {
    code: 'KDP',
    stateCode: 'AP',
    name: { en: 'YSR Kadapa', te: 'వైఎస్ఆర్ కడప', hi: 'वाईएसआर कडप्पा' },
  },
];

export const INDIAN_STATES: StateOption[] = [
  {
    code: 'AP',
    isDefault: true,
    name: {
      en: 'Andhra Pradesh',
      te: 'ఆంధ్రప్రదేశ్',
      hi: 'आंध्र प्रदेश',
    },
    districts: AP_DISTRICTS,
  },
  {
    code: 'TG',
    name: {
      en: 'Telangana',
      te: 'తెలంగాణ',
      hi: 'तेलंगाना',
    },
    districts: [
      {
        code: 'HYD',
        stateCode: 'TG',
        name: { en: 'Hyderabad', te: 'హైదరాబాద్', hi: 'हैदराबाद' },
      },
      {
        code: 'KHM',
        stateCode: 'TG',
        name: { en: 'Khammam', te: 'ఖమ్మం', hi: 'खम्मम' },
      },
      {
        code: 'NLG',
        stateCode: 'TG',
        name: { en: 'Nalgonda', te: 'నల్గొండ', hi: 'नलगोंडा' },
      },
      {
        code: 'WGL',
        stateCode: 'TG',
        name: { en: 'Warangal', te: 'వరంగల్', hi: 'वारंगल' },
      },
      {
        code: 'NZB',
        stateCode: 'TG',
        name: { en: 'Nizamabad', te: 'నిజామాబాద్', hi: 'निजामाबाद' },
      },
    ],
  },
  {
    code: 'KA',
    name: {
      en: 'Karnataka',
      te: 'కర్ణాటక',
      hi: 'कर्नाटक',
    },
    districts: [
      {
        code: 'BLR',
        stateCode: 'KA',
        name: { en: 'Bengaluru Rural', te: 'బెంగళూరు గ్రామీణ', hi: 'बेंगलुरु ग्रामीण' },
      },
      {
        code: 'MYS',
        stateCode: 'KA',
        name: { en: 'Mysuru', te: 'మైసూరు', hi: 'मैसूर' },
      },
      {
        code: 'BLY',
        stateCode: 'KA',
        name: { en: 'Ballari', te: 'బళ్లారి', hi: 'बल्लारी' },
      },
    ],
  },
  {
    code: 'TN',
    name: {
      en: 'Tamil Nadu',
      te: 'తమిళనాడు',
      hi: 'तमिलनाडु',
    },
    districts: [
      {
        code: 'TNJ',
        stateCode: 'TN',
        name: { en: 'Thanjavur', te: 'తంజావూరు', hi: 'तंजावुर' },
      },
      {
        code: 'CBE',
        stateCode: 'TN',
        name: { en: 'Coimbatore', te: 'కోయంబత్తూరు', hi: 'कोयंबटूर' },
      },
      {
        code: 'MDU',
        stateCode: 'TN',
        name: { en: 'Madurai', te: 'మధురై', hi: 'मदुरै' },
      },
    ],
  },
  {
    code: 'OD',
    name: {
      en: 'Odisha',
      te: 'ఒడిశా',
      hi: 'ओडिशा',
    },
    districts: [
      {
        code: 'CTC',
        stateCode: 'OD',
        name: { en: 'Cuttack', te: 'కటక్', hi: 'कटक' },
      },
      {
        code: 'PRI',
        stateCode: 'OD',
        name: { en: 'Puri', te: 'పూరి', hi: 'पुरी' },
      },
    ],
  },
  {
    code: 'ALL',
    name: {
      en: 'All India (Central Schemes)',
      te: 'భారతదేశం అంతటా (కేంద్ర పథకాలు)',
      hi: 'संपूर्ण भारत (केंद्रीय योजनाएं)',
    },
    districts: [],
  },
];

export const DEFAULT_STATE_CODE = 'AP';
export const DEFAULT_DISTRICT_CODE = 'KKD';

export function getStateByCode(stateCode: string): StateOption | undefined {
  return INDIAN_STATES.find((s) => s.code === stateCode);
}

export function getDistrictsForState(stateCode: string): DistrictOption[] {
  const state = getStateByCode(stateCode);
  return state ? state.districts : [];
}

export function getLocationLabel(
  stateCode: string,
  districtCode: string | null | undefined,
  lang: LanguageCode
): string {
  const state = getStateByCode(stateCode);
  const stateName = state ? state.name[lang] || state.name.en : stateCode;
  if (!districtCode) return stateName;
  const district = state?.districts.find((d) => d.code === districtCode);
  if (!district) return stateName;
  return `${stateName} • ${district.name[lang] || district.name.en}`;
}
