// =============================================================================
// Rythu Sahayam (రైతు సహాయం) — 11 Stitch Farmer Need Categories
// =============================================================================

import type { LanguageCode, SchemeCategory } from '../types';

export type CategoryIconName =
  | 'Wallet'
  | 'ShieldCheck'
  | 'Sprout'
  | 'Droplets'
  | 'Wheat'
  | 'Tractor'
  | 'Landmark'
  | 'TriangleAlert'
  | 'Leaf'
  | 'Store'
  | 'GraduationCap'
  | 'HeartHandshake';

export interface CategoryMeta {
  key: SchemeCategory;
  icon: CategoryIconName;
  accentStyle: 'green' | 'teal' | 'amber' | 'emergency';
  isDisaster?: boolean;
  sortOrder: number;
  label: Record<LanguageCode, string>;
  subtitle: Record<LanguageCode, string>;
}

export const FARMER_NEED_CATEGORIES: CategoryMeta[] = [
  {
    key: 'financial_assistance',
    icon: 'Wallet',
    accentStyle: 'green',
    sortOrder: 1,
    label: {
      en: 'Financial Assistance',
      te: 'ఆర్థిక సహాయం',
      hi: 'वित्तीय सहायता',
    },
    subtitle: {
      en: 'Direct seasonal income & input support',
      te: 'సీజనల్ ఆదాయం & పెట్టుబడి సహాయం',
      hi: 'प्रत्यक्ष मौसमी आय व इनपुट सहायता',
    },
  },
  {
    key: 'crop_insurance',
    icon: 'ShieldCheck',
    accentStyle: 'green',
    sortOrder: 2,
    label: {
      en: 'Crop Insurance',
      te: 'పంట బీమా',
      hi: 'फसल बीमा',
    },
    subtitle: {
      en: 'Protection against weather & yield loss',
      te: 'వాతావరణం & దిగుబడి నష్టాల నుండి రక్షణ',
      hi: 'मौसम व उपज नुकसान से सुरक्षा',
    },
  },
  {
    key: 'crop_development',
    icon: 'Sprout',
    accentStyle: 'green',
    sortOrder: 3,
    label: {
      en: 'Crop Development',
      te: 'పంట అభివృద్ధి',
      hi: 'फसल विकास',
    },
    subtitle: {
      en: 'Horticulture, pulses & yield programs',
      te: 'ఉద్యానవన, పప్పుధాన్యాలు & దిగుబడి పథకాలు',
      hi: 'बागवानी, दलहन और उपज कार्यक्रम',
    },
  },
  {
    key: 'irrigation_water',
    icon: 'Droplets',
    accentStyle: 'teal',
    sortOrder: 4,
    label: {
      en: 'Irrigation & Water',
      te: 'నీటిపారుదల & నీరు',
      hi: 'सिंचाई और जल',
    },
    subtitle: {
      en: 'Drip, sprinkler & farm pond subsidies',
      te: 'డ్రిప్, స్ప్రింక్లర్ & ఫామ్ పాండ్ సబ్సిడీలు',
      hi: 'ड्रिप, स्प्रिंकलर और खेत तालाब सब्सिडी',
    },
  },
  {
    key: 'seeds_fertilizers',
    icon: 'Wheat',
    accentStyle: 'green',
    sortOrder: 5,
    label: {
      en: 'Seeds & Fertilizers',
      te: 'విత్తనాలు & ఎరువులు',
      hi: 'बीज और उर्वरक',
    },
    subtitle: {
      en: 'Subsidized certified seeds & nutrients',
      te: 'సబ్సిడీపై నాణ్యమైన విత్తనాలు & ఎరువులు',
      hi: 'सब्सिडी वाले प्रमाणित बीज और पोषक तत्व',
    },
  },
  {
    key: 'agricultural_equipment',
    icon: 'Tractor',
    accentStyle: 'amber',
    sortOrder: 6,
    label: {
      en: 'Agricultural Equipment',
      te: 'వ్యవసాయ యంత్రాలు',
      hi: 'कृषि उपकरण',
    },
    subtitle: {
      en: 'Tractors, sprayers & custom hiring',
      te: 'ట్రాక్టర్లు, స్ప్రేయర్లు & కస్టమ్ హైరింగ్',
      hi: 'ट्रैक्टर, स्प्रेयर और कस्टम हायरिंग',
    },
  },
  {
    key: 'loans_subsidies',
    icon: 'Landmark',
    accentStyle: 'green',
    sortOrder: 7,
    label: {
      en: 'Loans & Subsidies',
      te: 'రుణాలు & సబ్సిడీలు',
      hi: 'ऋण और सब्सिडी',
    },
    subtitle: {
      en: 'Low-interest crop credit & interest relief',
      te: 'తక్కువ వడ్డీ పంట రుణాలు & వడ్డీ రాయితీ',
      hi: 'कम ब्याज फसल ऋण और ब्याज राहत',
    },
  },
  {
    key: 'disaster_relief',
    icon: 'TriangleAlert',
    accentStyle: 'emergency',
    isDisaster: true,
    sortOrder: 8,
    label: {
      en: 'Disaster Relief',
      te: 'విపత్తు సహాయం',
      hi: 'आपदा राहत',
    },
    subtitle: {
      en: 'Flood, cyclone & drought crop aid',
      te: 'వరద, తుఫాను & కరువు పంట నష్ట పరిహారం',
      hi: 'बाढ़, चक्रवात और सूखा फसल सहायता',
    },
  },
  {
    key: 'soil_health',
    icon: 'Leaf',
    accentStyle: 'green',
    sortOrder: 9,
    label: {
      en: 'Soil Health',
      te: 'నేల ఆరోగ్యం',
      hi: 'मृदा स्वास्थ्य',
    },
    subtitle: {
      en: 'Soil testing & organic farming support',
      te: 'భూసార పరీక్షలు & సేంద్రియ వ్యవసాయ సహాయం',
      hi: 'मृदा परीक्षण व जैविक खेती सहायता',
    },
  },
  {
    key: 'market_procurement',
    icon: 'Store',
    accentStyle: 'amber',
    sortOrder: 10,
    label: {
      en: 'Market & Procurement',
      te: 'మార్కెట్ & కొనుగోలు',
      hi: 'बाजार और खरीद',
    },
    subtitle: {
      en: 'MSP centers, storage & fair selling',
      te: 'MSP కేంద్రాలు, గిడ్డంగులు & గిట్టుబాటు ధర',
      hi: 'MSP केंद्र, भंडारण और उचित बिक्री',
    },
  },
  {
    key: 'farmer_training',
    icon: 'GraduationCap',
    accentStyle: 'green',
    sortOrder: 11,
    label: {
      en: 'Farmer Training',
      te: 'రైతు శిక్షణ',
      hi: 'किसान प्रशिक्षण',
    },
    subtitle: {
      en: 'Field workshops & modern methods',
      te: 'క్షేత్రస్థాయి శిక్షణ & ఆధునిక పద్ధతులు',
      hi: 'क्षेत्रीय कार्यशालाएं व आधुनिक तरीके',
    },
  },
];

export const WELFARE_CATEGORY_META: CategoryMeta = {
  key: 'farmer_welfare',
  icon: 'HeartHandshake',
  accentStyle: 'green',
  sortOrder: 12,
  label: {
    en: 'Farmer Welfare',
    te: 'రైతు సంక్షేమం',
    hi: 'किसान कल्याण',
  },
  subtitle: {
    en: 'Pension, family security & allied welfare',
    te: 'పెన్షన్, కుటుంబ భద్రత & సంక్షేమ పథకాలు',
    hi: 'पेंशन, पारिवारिक सुरक्षा और कल्याण',
  },
};

export function getCategoryMeta(key: SchemeCategory): CategoryMeta {
  return (
    FARMER_NEED_CATEGORIES.find((cat) => cat.key === key) ??
    (key === 'farmer_welfare' ? WELFARE_CATEGORY_META : FARMER_NEED_CATEGORIES[0])
  );
}
