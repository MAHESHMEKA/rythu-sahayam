// =============================================================================
// Rythu Sahayam (రైతు సహాయం) — Comprehensive Multilingual Demonstration Seed
// Covers all 11 Stitch farmer need categories + farmer_welfare, all 7 official
// sources, 18 agricultural glossary terms, and 4 pending update review items.
// Strictly marked is_demo_sample: true on every sample scheme entry.
// =============================================================================

import type {
  GovernmentSource,
  PendingUpdate,
  Scheme,
  TerminologyGlossaryEntry,
} from '../types';

export const DEMO_SCHEMES_SEED: Scheme[] = [
  // 1. Financial Assistance + Farmer Welfare (Stitch Featured Card #1)
  {
    id: 'demo-scheme-input-assistance',
    slug: 'sample-farmer-input-assistance',
    official_name: 'Sample Farmer Input Assistance (Demo)',
    display_name: 'Sample Farmer Input Assistance',
    government_type: 'state',
    implementing_department:
      'Department of Agriculture, Govt. of Andhra Pradesh (Sample)',
    country: 'India',
    is_featured: true,
    is_demo_sample: true,
    categories: ['financial_assistance', 'farmer_welfare'],
    state_codes: ['AP'],
    district_codes: ['KKD', 'EG', 'WG', 'GNT', 'KRS', 'NLR', 'VSP', 'CTR'],
    crop_applicability: ['Paddy', 'Cotton', 'Maize', 'Groundnut'],
    application_method: 'csc_rythu_bharosa_kendra',
    application_url: 'https://apagrisnet.gov.in/',
    guidelines_url: 'https://apagriculture.vassarlabs.com/',
    application_start_date: '2026-06-01',
    application_deadline: '2026-12-31',
    application_status: 'applications_open',
    source_publication_date: '2026-05-15',
    effective_date: '2026-06-01',
    last_checked_at: '2026-12-12T08:00:00Z',
    last_fetched_at: '2026-12-12T08:00:00Z',
    last_verified_at: '2026-12-12T08:00:00Z',
    last_content_updated_at: '2026-12-11T08:00:00Z',
    verification_status: 'verified',
    publication_status: 'published',
    current_version: 1,
    translations: {
      en: {
        id: 'tr-1-en',
        scheme_id: 'demo-scheme-input-assistance',
        language: 'en',
        title: 'Sample Farmer Input Assistance',
        short_description:
          'Seasonal financial support before Kharif and Rabi sowing for registered cultivators.',
        detailed_description:
          'Demonstration entry illustrating seasonal Direct Benefit Transfer (DBT) input assistance to help small, marginal, and eligible tenant farmers purchase seeds, fertilizers, and farm inputs prior to Kharif and Rabi sowing.',
        benefits_summary:
          'Demonstration seasonal cash transfer directly to farmer bank account.',
        eligibility_summary:
          'Small & marginal landholders or eligible tenant farmers (sample).',
        documents_summary:
          'Pattadar Passbook / CCRC tenant card, DBT-linked bank passbook, e-KYC confirmation.',
        application_steps_summary:
          'Visit local Rythu Bharosa Kendra (RBK) with land records and bank details for seasonal verification.',
        translation_status: 'verified',
      },
      te: {
        id: 'tr-1-te',
        scheme_id: 'demo-scheme-input-assistance',
        language: 'te',
        title: 'నమూనా రైతు పెట్టుబడి సహాయం',
        short_description:
          'ఖరీఫ్ మరియు రబీ విత్తనాలకు ముందు నమోదిత రైతులకు సీజనల్ ఆర్థిక సహాయం.',
        detailed_description:
          'విత్తనాలు, ఎరువులు మరియు సాగు పెట్టుబడి అవసరాల కోసం ఖరీఫ్, రబీ పంటలకు ముందు చిన్న, సన్నకారు మరియు అర్హత గల కౌలు రైతుల బ్యాంకు ఖాతాలోకి నేరుగా (DBT) ఆర్థిక సహాయం అందించే నమూనా పథకం.',
        benefits_summary:
          'రైతు బ్యాంకు ఖాతాలోకి నేరుగా సీజనల్ నగదు బదిలీ (నమూనా).',
        eligibility_summary:
          'చిన్న & సన్నకారు రైతులు లేదా అర్హత గల కౌలు రైతులు (నమూనా).',
        documents_summary:
          'పట్టాదార్ పాస్‌బుక్ / CCRC కౌలు కార్డు, బ్యాంకు పాస్‌బుక్, ఈ-కేవైసీ.',
        application_steps_summary:
          'సమీప రైతు భరోసా కేంద్రం (RBK) లో భూమి పత్రాలు మరియు బ్యాంకు వివరాలతో నమోదు చేసుకోండి.',
        translation_status: 'verified',
      },
      hi: {
        id: 'tr-1-hi',
        scheme_id: 'demo-scheme-input-assistance',
        language: 'hi',
        title: 'नमूना किसान इनपुट सहायता',
        short_description:
          'खरीफ और रबी बुवाई से पहले पंजीकृत किसानों के लिए मौसमी वित्तीय सहायता।',
        detailed_description:
          'खरीफ और रबी की बुवाई से पहले खाद, बीज और खेती के खर्च के लिए छोटे, सीमांत और पात्र बटाईदार किसानों के बैंक खाते में सीधे वित्तीय मदद का उदाहरण।',
        benefits_summary: 'किसान के बैंक खाते में मौसमी नकद सहायता (नमूना)।',
        eligibility_summary:
          'छोटे व सीमांत भूमिधारक या पात्र बटाईदार किसान (नमूना)।',
        documents_summary: 'भूमि पासबुक / बटाईदार कार्ड, बैंक पासबुक, ई-केवाईसी।',
        application_steps_summary:
          'नजदीकी कृषि सेवा केंद्र (RBK) पर भूमि कागजात व बैंक विवरण के साथ पंजीकरण कराएं।',
        translation_status: 'awaiting_review',
      },
    },
    benefits: [
      {
        id: 'ben-1',
        scheme_id: 'demo-scheme-input-assistance',
        benefit_type: 'cash_transfer',
        amount_min: 4000,
        amount_max: 13500,
        currency: 'INR',
        frequency: 'Annual (seasonal installments)',
        description_en:
          'Demonstration seasonal cash transfer to farmer DBT bank account.',
        description_te:
          'రైతు బ్యాంకు ఖాతాలోకి సీజనల్ నగదు బదిలీ (నమూనా).',
        description_hi:
          'किसान के डीबीटी बैंक खाते में मौसमी नकद सहायता (नमूना)।',
        sort_order: 1,
      },
      {
        id: 'ben-1-2',
        scheme_id: 'demo-scheme-input-assistance',
        benefit_type: 'input_kit',
        amount_min: null,
        amount_max: null,
        currency: 'INR',
        frequency: 'Pre-sowing Kharif & Rabi',
        description_en:
          'Priority advisory and e-Crop linkage at village Rythu Bharosa Kendra.',
        description_te:
          'గ్రామ రైతు భరోసా కేంద్రంలో ఈ-క్రాప్ నమోదు మరియు సాగు సలహాలు.',
        description_hi:
          'ग्राम कृषि सेवा केंद्र पर ई-फसल पंजीकरण व खेती मार्गदर्शन।',
        sort_order: 2,
      },
    ],
    eligibility_rules: [
      {
        id: 'rule-1',
        scheme_id: 'demo-scheme-input-assistance',
        rule_key: 'state_code',
        operator: 'in',
        expected_value: ['AP'],
        is_mandatory: true,
        description_en: 'Resident cultivator in Andhra Pradesh.',
        description_te: 'ఆంధ్రప్రదేశ్‌లో సాగు చేసే రైతు అయి ఉండాలి.',
        description_hi: 'आंध्र प्रदेश के निवासी किसान होने चाहिए।',
        sort_order: 1,
      },
      {
        id: 'rule-2',
        scheme_id: 'demo-scheme-input-assistance',
        rule_key: 'farmer_category',
        operator: 'in',
        expected_value: ['marginal', 'small', 'tenant'],
        is_mandatory: true,
        description_en: 'Small, marginal, or registered tenant cultivator.',
        description_te: 'చిన్న, సన్నకారు లేదా నమోదిత కౌలు రైతు.',
        description_hi: 'छोटे, सीमांत या पंजीकृत बटाईदार किसान।',
        sort_order: 2,
      },
      {
        id: 'rule-3',
        scheme_id: 'demo-scheme-input-assistance',
        rule_key: 'has_bank_account',
        operator: 'boolean',
        expected_value: true,
        is_mandatory: true,
        description_en: 'Active bank account linked for Direct Benefit Transfer.',
        description_te: 'నేరుగా నగదు బదిలీకి యాక్టివ్ బ్యాంకు ఖాతా ఉండాలి.',
        description_hi: 'सीधे लाभ अंतरण (DBT) के लिए सक्रिय बैंक खाता।',
        sort_order: 3,
      },
    ],
    documents: [
      {
        id: 'doc-1',
        scheme_id: 'demo-scheme-input-assistance',
        doc_code: 'LAND_RECORD',
        is_mandatory: true,
        name_en: 'Pattadar Passbook / Cultivating Tenant Card (CCRC)',
        name_te: 'పట్టాదార్ పాస్‌బుక్ / కౌలు రైతు కార్డు (CCRC)',
        name_hi: 'भूमि स्वामित्व पासबुक / बटाईदार कार्ड (CCRC)',
        note_en: 'Updated survey number details matching Webland / revenue record.',
        note_te: 'వెబ్‌ల్యాండ్ రికార్డులతో సరిపోయే సర్వే నంబర్ వివరాలు.',
        note_hi: 'राजस्व रिकॉर्ड से मेल खाते खसरा/सर्वे नंबर विवरण।',
        sort_order: 1,
      },
      {
        id: 'doc-2',
        scheme_id: 'demo-scheme-input-assistance',
        doc_code: 'BANK_PASSBOOK',
        is_mandatory: true,
        name_en: 'Active Bank Account Linked for DBT',
        name_te: 'DBT లింక్ చేయబడిన యాక్టివ్ బ్యాంకు ఖాతా',
        name_hi: 'डीबीटी से जुड़ा सक्रिय बैंक खाता',
        sort_order: 2,
      },
      {
        id: 'doc-3',
        scheme_id: 'demo-scheme-input-assistance',
        doc_code: 'ECROP_RECEIPT',
        is_mandatory: false,
        name_en: 'Season e-Crop Booking Acknowledgment',
        name_te: 'ప్రస్తుత సీజన్ ఈ-క్రాప్ నమోదు రశీదు',
        name_hi: 'मौसमी ई-फसल पंजीकरण रसीद',
        sort_order: 3,
      },
    ],
    application_steps: [
      {
        id: 'step-1',
        scheme_id: 'demo-scheme-input-assistance',
        step_number: 1,
        title_en: 'Verify Land & Crop Entry at RBK',
        title_te: 'RBK లో భూమి మరియు ఈ-క్రాప్ వివరాల పరిశీలన',
        title_hi: 'सेवा केंद्र पर भूमि और ई-फसल विवरण जांचें',
        instruction_en:
          'Confirm land survey details and current season e-Crop registration at your Village Rythu Bharosa Kendra (RBK).',
        instruction_te:
          'మీ గ్రామ రైతు భరోసా కేంద్రంలో భూమి సర్వే నంబరు మరియు ఈ-క్రాప్ నమోదు వివరాలను సరిచూసుకోండి.',
        instruction_hi:
          'अपने ग्राम कृषि सेवा केंद्र पर भूमि सर्वे नंबर और ई-फसल पंजीकरण की पुष्टि करें।',
      },
      {
        id: 'step-1-2',
        scheme_id: 'demo-scheme-input-assistance',
        step_number: 2,
        title_en: 'Complete e-KYC & Bank DBT Check',
        title_te: 'ఈ-కేవైసీ & బ్యాంకు DBT తనిఖీ పూర్తి చేయండి',
        title_hi: 'ई-केवाईसी और बैंक DBT जांच पूरी करें',
        instruction_en:
          'Verify biometric e-KYC and confirm your active DBT-seeded bank account with the Village Agriculture Assistant.',
        instruction_te:
          'గ్రామ వ్యవసాయ సహాయకుడి వద్ద ఈ-కేవైసీ మరియు మీ బ్యాంకు ఖాతా DBT లింక్ స్థితిని నిర్ధారించుకోండి.',
        instruction_hi:
          'ग्राम कृषि सहायक के साथ बायोमेट्रिक ई-केवाईसी और सक्रिय DBT बैंक खाता सत्यापित करें।',
      },
      {
        id: 'step-1-3',
        scheme_id: 'demo-scheme-input-assistance',
        step_number: 3,
        title_en: 'Collect Printed Status Receipt',
        title_te: 'నమోదు రశీదును తీసుకోండి',
        title_hi: 'पंजीकरण रसीद प्राप्त करें',
        instruction_en:
          'Keep the acknowledgment receipt and check beneficiary status in the social audit list displayed at the Grama Sachivalayam.',
        instruction_te:
          'నమోదు రశీదును భద్రపరచుకుని, గ్రామ సచివాలయంలో ప్రదర్శించే జాబితాలో మీ పేరును సరిచూసుకోండి.',
        instruction_hi:
          'पंजीकरण की रसीद संभाल कर रखें और ग्राम पंचायत की लाभार्थी सूची में अपना नाम देखें।',
      },
    ],
    faqs: [
      {
        id: 'faq-1',
        scheme_id: 'demo-scheme-input-assistance',
        question_en: 'Can tenant farmers apply under this demonstration entry?',
        question_te: 'కౌలు రైతులు ఈ నమూనా పథకానికి దరఖాస్తు చేయవచ్చా?',
        question_hi: 'क्या बटाईदार किसान इस नमूना योजना के लिए आवेदन कर सकते हैं?',
        answer_en:
          'Yes, cultivating tenants holding a valid Crop Cultivator Rights Card (CCRC) are included in the sample criteria.',
        answer_te:
          'అవును, చెల్లుబాటు అయ్యే సీసీఆర్సీ (CCRC) కార్డు ఉన్న కౌలు రైతులు అర్హులు.',
        answer_hi:
          'हां, वैध खेती अधिकार कार्ड (CCRC) वाले बटाईदार किसान पात्र हैं।',
        sort_order: 1,
      },
      {
        id: 'faq-1-2',
        scheme_id: 'demo-scheme-input-assistance',
        question_en: 'Do I need to pay any fee at the Rythu Bharosa Kendra?',
        question_te: 'రైతు భరోసా కేంద్రంలో ఏదైనా ఫీజు కట్టాలా?',
        question_hi: 'क्या कृषि सेवा केंद्र पर कोई शुल्क देना होता है?',
        answer_en:
          'No. e-Crop booking and RBK verification services are provided free of charge.',
        answer_te: 'లేదు. ఈ-క్రాప్ నమోదు మరియు RBK ధృవీకరణ సేవలు పూర్తిగా ఉచితం.',
        answer_hi: 'नहीं, सेवा केंद्र पर ई-फसल पंजीकरण और सत्यापन पूरी तरह मुफ्त है।',
        sort_order: 2,
      },
    ],
    source_evidence: [
      {
        id: 'ev-1',
        scheme_id: 'demo-scheme-input-assistance',
        source_name: 'AP Agriculture Portal (Demo Reference)',
        source_url: 'https://apagriculture.vassarlabs.com/',
        document_title: 'Sample Kharif Input Subsidy Guidelines',
        content_hash: 'demo-sha256-sample-1',
        published_at: '2026-05-15T00:00:00Z',
        fetched_at: '2026-12-12T08:00:00Z',
        verified_at: '2026-12-12T08:00:00Z',
        excerpt: 'Demonstration record reflecting Stitch UI sample card.',
      },
    ],
  },

  // 2. Crop Insurance + Disaster Relief (Stitch Featured Card #2)
  {
    id: 'demo-scheme-crop-insurance',
    slug: 'sample-crop-insurance-shield',
    official_name: 'Sample Crop Insurance Shield (Demo)',
    display_name: 'Sample Crop Insurance Shield',
    government_type: 'central',
    implementing_department:
      'Ministry of Agriculture & Farmers Welfare (Sample)',
    country: 'India',
    is_featured: true,
    is_demo_sample: true,
    categories: ['crop_insurance', 'disaster_relief'],
    state_codes: ['ALL', 'AP', 'TG'],
    district_codes: [],
    crop_applicability: ['Paddy', 'Maize', 'Pulses', 'Chilli', 'Groundnut'],
    application_method: 'hybrid',
    application_url: 'https://pmfby.gov.in/',
    guidelines_url: 'https://agriwelfare.gov.in/',
    application_start_date: '2026-06-15',
    application_deadline: '2026-12-31',
    application_status: 'applications_open',
    source_publication_date: '2026-06-01',
    effective_date: '2026-06-15',
    last_checked_at: '2026-12-12T08:00:00Z',
    last_fetched_at: '2026-12-12T08:00:00Z',
    last_verified_at: '2026-12-12T08:00:00Z',
    last_content_updated_at: '2026-12-10T08:00:00Z',
    verification_status: 'verified',
    publication_status: 'published',
    current_version: 1,
    translations: {
      en: {
        id: 'tr-2-en',
        scheme_id: 'demo-scheme-crop-insurance',
        language: 'en',
        title: 'Sample Crop Insurance Shield',
        short_description:
          'Covers notified crops against unseasonal rain, pests, and post-harvest losses.',
        detailed_description:
          'Demonstration subsidized crop insurance scheme protecting farmers against natural calamities, drought, flood, cyclone, localized hailstorm, and post-harvest yield loss.',
        benefits_summary:
          'Demonstration subsidized crop insurance coverage per acre.',
        eligibility_summary:
          'Farmers growing notified crops in enrolled districts (sample).',
        documents_summary:
          'Sowing certificate / e-Crop record, bank passbook, land details.',
        application_steps_summary:
          'Enroll through official portal, bank branch, or CSC before season cutoff; report crop loss within 72 hours.',
        translation_status: 'verified',
      },
      te: {
        id: 'tr-2-te',
        scheme_id: 'demo-scheme-crop-insurance',
        language: 'te',
        title: 'నమూనా పంట బీమా రక్షణ',
        short_description:
          'అకాల వర్షాలు, చీడపీడలు మరియు కోత తర్వాత నష్టాల నుండి నోటిఫైడ్ పంటలకు రక్షణ.',
        detailed_description:
          'ప్రకృతి వైపరీత్యాలు, కరువు, వరదలు, తుఫాన్లు మరియు కోత తర్వాత నష్టాల నుండి రైతులను ఆదుకునే నమూనా సబ్సిడీ పంట బీమా పథకం.',
        benefits_summary: 'ఎకరాకు సబ్సిడీ పంట బీమా కవరేజ్ (నమూనా).',
        eligibility_summary:
          'నోటిఫైడ్ జిల్లాల్లో పంటలు సాగు చేసే రైతులు (నమూనా).',
        documents_summary:
          'విత్తన ధృవీకరణ / ఈ-క్రాప్ పత్రం, బ్యాంకు ఖాతా, భూమి వివరాలు.',
        application_steps_summary:
          'గడువుకు ముందు నమోదు చేసుకోండి; నష్టం జరిగితే 72 గంటల్లో నివేదించండి.',
        translation_status: 'verified',
      },
      hi: {
        id: 'tr-2-hi',
        scheme_id: 'demo-scheme-crop-insurance',
        language: 'hi',
        title: 'नमूना फसल बीमा सुरक्षा',
        short_description:
          'बेमौसम बारिश, कीट प्रकोप और कटाई के बाद नुकसान से अधिसूचित फसलों को सुरक्षा।',
        detailed_description:
          'बाढ़, सूखा, चक्रवात, ओलावृष्टि और कटाई के बाद होने वाले फसल नुकसान से किसानों को बचाने वाली सब्सिडी आधारित नमूना फसल बीमा योजना।',
        benefits_summary: 'प्रति एकड़ सब्सिडी आधारित फसल बीमा कवरेज (नमूना)।',
        eligibility_summary:
          'अधिसूचित जिलों में फसल उगाने वाले सभी पात्र किसान (नमूना)।',
        documents_summary:
          'बुवाई प्रमाणपत्र / ई-फसल रिकॉर्ड, बैंक पासबुक, भूमि कागजात।',
        application_steps_summary:
          'अंतिम तिथि से पहले पोर्टल, बैंक या CSC से जुड़ें; नुकसान होने पर 72 घंटे में सूचना दें।',
        translation_status: 'verified',
      },
    },
    benefits: [
      {
        id: 'ben-2',
        scheme_id: 'demo-scheme-crop-insurance',
        benefit_type: 'insurance_cover',
        amount_min: 15000,
        amount_max: 60000,
        currency: 'INR',
        frequency: 'Per crop season',
        description_en:
          'Demonstration subsidized crop insurance coverage per acre.',
        description_te: 'ఎకరాకు సబ్సిడీ పంట బీమా కవరేజ్ (నమూనా).',
        description_hi: 'प्रति एकड़ सब्सिडी आधारित फसल बीमा कवरेज (नमूना)।',
        sort_order: 1,
      },
    ],
    eligibility_rules: [
      {
        id: 'rule-2-1',
        scheme_id: 'demo-scheme-crop-insurance',
        rule_key: 'has_bank_account',
        operator: 'boolean',
        expected_value: true,
        is_mandatory: true,
        description_en: 'Active bank account for claim settlement.',
        description_te: 'బీమా క్లెయిమ్ జమ కావడానికి యాక్టివ్ బ్యాంకు ఖాతా ఉండాలి.',
        description_hi: 'बीमा दावा राशि प्राप्त करने के लिए सक्रिय बैंक खाता।',
        sort_order: 1,
      },
      {
        id: 'rule-2-2',
        scheme_id: 'demo-scheme-crop-insurance',
        rule_key: 'has_land_record',
        operator: 'boolean',
        expected_value: true,
        is_mandatory: false,
        description_en:
          'Land passbook or registered tenant lease agreement for enrolled plot.',
        description_te: 'సాగు చేసే భూమికి పట్టాదార్ పాస్‌బుక్ లేదా కౌలు పత్రం.',
        description_hi: 'खेत की भूमि पासबुक या पंजीकृत बटाईदारी प्रमाण।',
        sort_order: 2,
      },
    ],
    documents: [
      {
        id: 'doc-2-1',
        scheme_id: 'demo-scheme-crop-insurance',
        doc_code: 'SOWING_CERT',
        is_mandatory: true,
        name_en: 'Crop Sowing Certificate / e-Crop Entry',
        name_te: 'పంట విత్తిన ధృవీకరణ పత్రం / ఈ-క్రాప్ నమోదు',
        name_hi: 'फसल बुवाई प्रमाणपत्र / ई-फसल रिकॉर्ड',
        sort_order: 1,
      },
      {
        id: 'doc-2-2',
        scheme_id: 'demo-scheme-crop-insurance',
        doc_code: 'BANK_PASSBOOK',
        is_mandatory: true,
        name_en: 'Bank Passbook Copy',
        name_te: 'బ్యాంకు పాస్‌బుక్ కాపీ',
        name_hi: 'बैंक पासबुक की प्रति',
        sort_order: 2,
      },
    ],
    application_steps: [
      {
        id: 'step-2-1',
        scheme_id: 'demo-scheme-crop-insurance',
        step_number: 1,
        title_en: 'Enroll Before Seasonal Cut-Off',
        title_te: 'సీజన్ గడువుకు ముందే బీమాలో నమోదు చేసుకోండి',
        title_hi: 'मौसमी अंतिम तिथि से पहले नामांकन करें',
        instruction_en:
          'Register your notified crop through the official PMFBY portal, CSC center, or crop-loan bank branch before the seasonal deadline.',
        instruction_te:
          'సీజన్ గడువుకు ముందే PMFBY పోర్టల్, CSC లేదా మీ పంట రుణ బ్యాంకు శాఖ ద్వారా నమోదు చేసుకోండి.',
        instruction_hi:
          'अंतिम तिथि से पहले PMFBY पोर्टल, CSC या अपनी बैंक शाखा से अपनी फसल का बीमा कराएं।',
      },
      {
        id: 'step-2-2',
        scheme_id: 'demo-scheme-crop-insurance',
        step_number: 2,
        title_en: 'Report Crop Damage Within 72 Hours',
        title_te: 'పంట నష్టం జరిగితే 72 గంటల్లో నివేదించండి',
        title_hi: 'फसल नुकसान की सूचना 72 घंटे में दें',
        instruction_en:
          'In case of flood, cyclone, or hailstorm, submit claim intimation within 72 hours via the portal, helpline, or RBK and save the ticket ID.',
        instruction_te:
          'వరదలు, తుఫాను లేదా వడగళ్ల వల్ల నష్టం జరిగితే 72 గంటల్లో పోర్టల్, హెల్ప్‌లైన్ లేదా RBK ద్వారా తెలియజేసి టికెట్ నంబర్ భద్రపరచుకోండి.',
        instruction_hi:
          'बाढ़, चक्रवात या ओलावृष्टि से नुकसान होने पर 72 घंटे में पोर्टल, हेल्पलाइन या सेवा केंद्र पर सूचना दें और टिकट नंबर सुरक्षित रखें।',
      },
    ],
    faqs: [
      {
        id: 'faq-2-1',
        scheme_id: 'demo-scheme-crop-insurance',
        question_en:
          'Are non-loanee farmers also eligible to enroll for crop insurance?',
        question_te: 'పంట రుణం తీసుకోని రైతులు కూడా పంట బీమా చేసుకోవచ్చా?',
        question_hi: 'क्या बिना फसल कर्ज वाले किसान भी बीमा करा सकते हैं?',
        answer_en:
          'Yes. Both loanee and non-loanee farmers growing notified crops can enroll voluntarily before the cutoff date.',
        answer_te:
          'అవును. పంట రుణం ఉన్న రైతులతో పాటు రుణం లేని రైతులు కూడా గడువులోపు స్వచ్ఛందంగా నమోదు చేసుకోవచ్చు.',
        answer_hi:
          'हां, कर्जदार और गैर-कर्जदार दोनों तरह के किसान अंतिम तिथि से पहले फसल बीमा करा सकते हैं।',
        sort_order: 1,
      },
    ],
    source_evidence: [
      {
        id: 'ev-2',
        scheme_id: 'demo-scheme-crop-insurance',
        source_name: 'Central Agriculture Portal (Demo Reference)',
        source_url: 'https://agriwelfare.gov.in/',
        document_title: 'Sample Crop Insurance Operational Guidelines',
        content_hash: 'demo-sha256-sample-2',
        published_at: '2026-06-01T00:00:00Z',
        fetched_at: '2026-12-12T08:00:00Z',
        verified_at: '2026-12-12T08:00:00Z',
        excerpt: '72-hour localized calamity reporting guideline summary.',
      },
    ],
  },

  // 3. Irrigation & Water + Agricultural Equipment (Stitch Featured Card #3)
  {
    id: 'demo-scheme-micro-irrigation',
    slug: 'sample-micro-irrigation-subsidy',
    official_name: 'Sample Micro-Irrigation Subsidy (Demo)',
    display_name: 'Sample Micro-Irrigation Subsidy',
    government_type: 'state',
    implementing_department: 'AP Micro Irrigation Project (Sample)',
    country: 'India',
    is_featured: true,
    is_demo_sample: true,
    categories: ['irrigation_water', 'agricultural_equipment'],
    state_codes: ['AP'],
    district_codes: ['ATP', 'KNL', 'NDL', 'PKM', 'CTR', 'KKD', 'KDP'],
    crop_applicability: ['Horticulture', 'Vegetables', 'Cotton', 'Groundnut'],
    application_method: 'online',
    application_url: 'https://apmip.ap.gov.in/',
    guidelines_url: 'https://apagriculture.vassarlabs.com/',
    application_start_date: '2026-05-01',
    application_deadline: null,
    application_status: 'verification_required',
    source_publication_date: '2026-04-20',
    effective_date: '2026-05-01',
    last_checked_at: '2026-12-12T08:00:00Z',
    last_fetched_at: '2026-12-12T08:00:00Z',
    last_verified_at: '2026-12-01T08:00:00Z',
    last_content_updated_at: '2026-12-03T08:00:00Z',
    verification_status: 'pending_review',
    publication_status: 'published',
    current_version: 1,
    translations: {
      en: {
        id: 'tr-3-en',
        scheme_id: 'demo-scheme-micro-irrigation',
        language: 'en',
        title: 'Sample Micro-Irrigation Subsidy',
        short_description:
          'Financial support to install drip and sprinkler irrigation systems on farmland.',
        detailed_description:
          'Demonstration water-conservation subsidy supporting drip and sprinkler hardware installation for eligible small and marginal farmers.',
        benefits_summary:
          'Demonstration equipment subsidy for water-saving irrigation.',
        eligibility_summary:
          'Small & marginal farmers with valid land & water source records (sample).',
        documents_summary:
          'Land ownership record, borewell/water source declaration, vendor quotation.',
        application_steps_summary:
          'Apply online or via horticulture officer; verify district budget window availability.',
        translation_status: 'verified',
      },
      te: {
        id: 'tr-3-te',
        scheme_id: 'demo-scheme-micro-irrigation',
        language: 'te',
        title: 'నమూనా బిందు & తుంపర సేద్యం సబ్సిడీ',
        short_description:
          'వ్యవసాయ భూముల్లో బిందు సేద్యం (డ్రిప్) మరియు తుంపర సేద్యం (స్ప్రింక్లర్) ఏర్పాటుకు ఆర్థిక సాయం.',
        detailed_description:
          'చిన్న మరియు సన్నకారు రైతుల కోసం నీటిని ఆదా చేసే బిందు సేద్యం, తుంపర సేద్యం పరికరాల ఏర్పాటుకు నమూనా రాయితీ పథకం.',
        benefits_summary:
          'నీటి ఆదా చేసే బిందు/తుంపర సేద్యం పరికరాలపై సబ్సిడీ (నమూనా).',
        eligibility_summary:
          'భూమి రికార్డు మరియు నీటి వనరు ఉన్న చిన్న & సన్నకారు రైతులు (నమూనా).',
        documents_summary:
          'భూమి పాస్‌బుక్, బోరు/నీటి వనరు ధృవీకరణ, ఆమోదిత డీలర్ కొటేషన్.',
        application_steps_summary:
          'ఆన్‌లైన్ లేదా ఉద్యానవన అధికారి ద్వారా దరఖాస్తు చేసి జిల్లా కోటా లభ్యతను నిర్ధారించుకోండి.',
        translation_status: 'reviewed',
      },
      hi: {
        id: 'tr-3-hi',
        scheme_id: 'demo-scheme-micro-irrigation',
        language: 'hi',
        title: 'नमूना सूक्ष्म सिंचाई (ड्रिप व स्प्रिंकलर) सब्सिडी',
        short_description:
          'खेत में ड्रिप और स्प्रिंकलर सिंचाई सिस्टम लगाने के लिए सरकारी सब्सिडी सहायता।',
        detailed_description:
          'छोटे और सीमांत किसानों के लिए पानी बचाने वाली ड्रिप और स्प्रिंकलर सिंचाई प्रणाली लगवाने पर सहायता का नमूना।',
        benefits_summary: 'सिंचाई उपकरण पर सरकारी सब्सिडी सहायता (नमूना)।',
        eligibility_summary:
          'वैध भूमि रिकॉर्ड और सिंचाई जल स्रोत वाले छोटे व सीमांत किसान (नमूना)।',
        documents_summary:
          'भूमि रिकॉर्ड, बोरवेल/जल स्रोत घोषणा पत्र, विक्रेता कोटेशन।',
        application_steps_summary:
          'ऑनलाइन पोर्टल या बागवानी अधिकारी से आवेदन करें और जिले के बजट कोटे की पुष्टि करें।',
        translation_status: 'awaiting_review',
      },
    },
    benefits: [
      {
        id: 'ben-3',
        scheme_id: 'demo-scheme-micro-irrigation',
        benefit_type: 'subsidy',
        amount_min: 20000,
        amount_max: 90000,
        currency: 'INR',
        frequency: 'One-time per 5 years',
        description_en:
          'Demonstration equipment subsidy for water-saving irrigation.',
        description_te:
          'నీటి ఆదా బిందు/తుంపర సేద్య పరికరాలపై రాయితీ (నమూనా).',
        description_hi: 'जल-बचत सिंचाई उपकरण के लिए सब्सिडी (नमूना)।',
        sort_order: 1,
      },
    ],
    eligibility_rules: [
      {
        id: 'rule-3-1',
        scheme_id: 'demo-scheme-micro-irrigation',
        rule_key: 'landholding_acres',
        operator: 'lte',
        expected_value: 5,
        is_mandatory: false,
        description_en: 'Higher subsidy tier for landholdings up to 5 acres.',
        description_te: '5 ఎకరాల లోపు భూమి ఉన్న రైతులకు అధిక రాయితీ శ్రేణి.',
        description_hi: '5 एकड़ तक की भूमि वाले किसानों के लिए उच्च सब्सिडी वर्ग।',
        sort_order: 1,
      },
      {
        id: 'rule-3-2',
        scheme_id: 'demo-scheme-micro-irrigation',
        rule_key: 'irrigation_type',
        operator: 'in',
        expected_value: ['borewell', 'canal', 'drip_sprinkler'],
        is_mandatory: false,
        description_en: 'Existing water source (borewell, open well, or pond) on plot.',
        description_te: 'పొలంలో బోరు బావి లేదా శాశ్వత నీటి వనరు ఉండాలి.',
        description_hi: 'खेत में बोरवेल, कुआं या अन्य पानी का स्रोत उपलब्ध हो।',
        sort_order: 2,
      },
    ],
    documents: [
      {
        id: 'doc-3-1',
        scheme_id: 'demo-scheme-micro-irrigation',
        doc_code: 'LAND_RECORD',
        is_mandatory: true,
        name_en: 'Pattadar Passbook / ROR-1B Copy',
        name_te: 'పట్టాదార్ పాస్‌బుక్ / 1-బి కాపీ',
        name_hi: 'भूमि पासबुक / खतौनी की प्रति',
        sort_order: 1,
      },
      {
        id: 'doc-3-2',
        scheme_id: 'demo-scheme-micro-irrigation',
        doc_code: 'WATER_SOURCE_DECL',
        is_mandatory: true,
        name_en: 'Water Source / Borewell Declaration & Vendor Quote',
        name_te: 'నీటి వనరు / బోరు బావి ధృవీకరణ & డీలర్ కొటేషన్',
        name_hi: 'बोरवेल / जल स्रोत प्रमाण और विक्रेता कोटेशन',
        sort_order: 2,
      },
    ],
    application_steps: [
      {
        id: 'step-3-1',
        scheme_id: 'demo-scheme-micro-irrigation',
        step_number: 1,
        title_en: 'Check District Allocation & Register',
        title_te: 'జిల్లా కోటాను తనిఖీ చేసి దరఖాస్తు నమోదు చేయండి',
        title_hi: 'जिले का कोटा जांचें और आवेदन पंजीकृत करें',
        instruction_en:
          'Confirm current district subsidy targets at your RBK or Horticulture Office before submitting the online application.',
        instruction_te:
          'ఆన్‌లైన్ దరఖాస్తుకు ముందు మీ RBK లేదా ఉద్యానవన కార్యాలయంలో జిల్లా లక్ష్యాలు తెరిచి ఉన్నాయో లేదో నిర్ధారించుకోండి.',
        instruction_hi:
          'ऑनलाइन आवेदन से पहले सेवा केंद्र या बागवानी कार्यालय में जिले का बजट लक्ष्य खुला होने की पुष्टि करें।',
      },
    ],
    faqs: [
      {
        id: 'faq-3-1',
        scheme_id: 'demo-scheme-micro-irrigation',
        question_en: 'Why is the status marked "Verify Availability"?',
        question_te: '"లభ్యతను నిర్ధారించుకోండి" అని ఎందుకు చూపిస్తోంది?',
        question_hi: 'योजना की स्थिति "उपलब्धता सत्यापित करें" क्यों दिख रही है?',
        answer_en:
          'A recent district circular updated micro-irrigation targets, so local horticulture office confirmation is recommended.',
        answer_te:
          'ఇటీవల జిల్లా స్థాయి మార్గదర్శకాలు అప్‌డేట్ అయినందున స్థానిక ఉద్యానవన అధికారి వద్ద నిర్ధారించుకోవాలని సూచిస్తున్నాము.',
        answer_hi:
          'हाल ही में जिले के लक्ष्य अपडेट होने से स्थानीय बागवानी अधिकारी से पुष्टि करना उचित है।',
        sort_order: 1,
      },
    ],
    source_evidence: [
      {
        id: 'ev-3',
        scheme_id: 'demo-scheme-micro-irrigation',
        source_name: 'AP e-Gazette (Demo Reference)',
        source_url: 'https://apegazette.cgg.gov.in/',
        document_title: 'Sample District Micro-Irrigation Subsidy Notification',
        content_hash: 'demo-sha256-sample-3',
        published_at: '2026-04-20T00:00:00Z',
        fetched_at: '2026-12-12T08:00:00Z',
        verified_at: '2026-12-01T08:00:00Z',
        excerpt: 'District-wise priority allocation for small and marginal farmers.',
      },
    ],
  },

  // 4. Seeds & Fertilizers (Recently Updated Card #1)
  {
    id: 'demo-scheme-rabi-seeds',
    slug: 'sample-rabi-certified-seed-distribution',
    official_name: 'Sample Rabi Certified Seed Distribution (Demo)',
    display_name: 'Sample Rabi Certified Seed Distribution',
    government_type: 'state',
    implementing_department: 'AP Seeds Development Corporation (Sample)',
    country: 'India',
    is_featured: false,
    is_demo_sample: true,
    categories: ['seeds_fertilizers'],
    state_codes: ['AP'],
    district_codes: ['KKD', 'GNT', 'KRS', 'EG', 'BPT', 'ELR'],
    crop_applicability: ['Pulses', 'Groundnut', 'Paddy'],
    application_method: 'csc_rythu_bharosa_kendra',
    application_url: 'https://apagrisnet.gov.in/',
    guidelines_url: 'https://apagriculture.vassarlabs.com/',
    application_start_date: '2026-10-15',
    application_deadline: '2026-12-31',
    application_status: 'applications_open',
    source_publication_date: '2026-10-01',
    effective_date: '2026-10-15',
    last_checked_at: '2026-12-12T10:00:00Z',
    last_fetched_at: '2026-12-12T10:00:00Z',
    last_verified_at: '2026-12-12T10:00:00Z',
    last_content_updated_at: '2026-12-12T10:00:00Z',
    verification_status: 'verified',
    publication_status: 'published',
    current_version: 1,
    translations: {
      en: {
        id: 'tr-4-en',
        scheme_id: 'demo-scheme-rabi-seeds',
        language: 'en',
        title: 'Sample Rabi Certified Seed Distribution',
        short_description:
          'Subsidized certified Rabi pulse and oilseed distribution at local centers.',
        detailed_description:
          'Demonstration entry for seasonal subsidized certified seed supply at village Rythu Bharosa Kendras to improve germination quality and lower input costs.',
        benefits_summary: 'Subsidized certified seed pricing (sample).',
        eligibility_summary:
          'Cultivating farmers registered with local agriculture center.',
        documents_summary: 'Farmer land passbook / CCRC card and mobile number.',
        application_steps_summary:
          'Indent seed requirement at RBK before seasonal deadline.',
        translation_status: 'verified',
      },
      te: {
        id: 'tr-4-te',
        scheme_id: 'demo-scheme-rabi-seeds',
        language: 'te',
        title: 'నమూనా రబీ ధృవీకరించిన విత్తనాల పంపిణీ',
        short_description:
          'స్థానిక రైతు భరోసా కేంద్రాల ద్వారా సబ్సిడీపై నాణ్యమైన రబీ పప్పుధాన్యాలు, నూనెగింజల విత్తనాలు.',
        detailed_description:
          'రబీ సీజన్‌లో నాణ్యమైన విత్తనాలను తక్కువ ఖర్చుతో రైతులకు అందించేందుకు గ్రామ రైతు భరోసా కేంద్రాల వద్ద సబ్సిడీపై విత్తనాలు పంపిణీ చేసే నమూనా పథకం.',
        benefits_summary: 'విత్తనాలపై రాయితీ ధర (నమూనా).',
        eligibility_summary:
          'స్థానిక వ్యవసాయ కేంద్రంలో నమోదైన సాగు రైతులు.',
        documents_summary: 'పట్టాదార్ పాస్‌బుక్ / కౌలు కార్డు మరియు మొబైల్ నంబర్.',
        application_steps_summary:
          'గడువుకు ముందే RBK లో మీ విత్తన అవసరాన్ని నమోదు చేసుకోండి.',
        translation_status: 'verified',
      },
      hi: {
        id: 'tr-4-hi',
        scheme_id: 'demo-scheme-rabi-seeds',
        language: 'hi',
        title: 'नमूना रबी प्रमाणित बीज वितरण',
        short_description:
          'स्थानीय कृषि केंद्रों पर सब्सिडी वाले प्रमाणित रबी दलहन और तिलहन बीज वितरण।',
        detailed_description:
          'रबी बुवाई के समय अच्छी उपज वाले प्रमाणित बीज कम कीमत पर उपलब्ध कराने के लिए ग्राम कृषि सेवा केंद्रों पर बीज वितरण का उदाहरण।',
        benefits_summary: 'सब्सिडी दरों पर प्रमाणित बीज (नमूना)।',
        eligibility_summary: 'स्थानीय कृषि केंद्र में पंजीकृत खेती करने वाले किसान।',
        documents_summary: 'किसान भूमि पासबुक / बटाईदार कार्ड और मोबाइल नंबर।',
        application_steps_summary:
          'मौसमी अंतिम तिथि से पहले सेवा केंद्र पर अपनी बीज मांग दर्ज कराएं।',
        translation_status: 'reviewed',
      },
    },
    benefits: [
      {
        id: 'ben-4-1',
        scheme_id: 'demo-scheme-rabi-seeds',
        benefit_type: 'subsidy',
        amount_min: 1000,
        amount_max: 6000,
        currency: 'INR',
        frequency: 'Per Rabi season',
        description_en:
          'Subsidized certified seed bags allotted proportionally to cultivated area.',
        description_te: 'సాగు విస్తీర్ణం ఆధారంగా సబ్సిడీపై ధృవీకరించిన విత్తనాల సంచులు.',
        description_hi: 'बुवाई क्षेत्र के अनुसार सब्सिडी वाले प्रमाणित बीज बैग।',
        sort_order: 1,
      },
    ],
    eligibility_rules: [
      {
        id: 'rule-4-1',
        scheme_id: 'demo-scheme-rabi-seeds',
        rule_key: 'state_code',
        operator: 'in',
        expected_value: ['AP'],
        is_mandatory: true,
        description_en: 'Cultivating farmer in Andhra Pradesh.',
        description_te: 'ఆంధ్రప్రదేశ్‌లో సాగు చేసే రైతు.',
        description_hi: 'आंध्र प्रदेश के खेती करने वाले किसान।',
        sort_order: 1,
      },
      {
        id: 'rule-4-2',
        scheme_id: 'demo-scheme-rabi-seeds',
        rule_key: 'has_land_record',
        operator: 'boolean',
        expected_value: true,
        is_mandatory: true,
        description_en: 'Valid land passbook or tenant CCRC card for seed indent.',
        description_te: 'విత్తనాల బుకింగ్ కోసం పట్టాదార్ పాస్‌బుక్ లేదా CCRC కార్డు.',
        description_hi: 'बीज मांग के लिए भूमि पासबुक या बटाईदार कार्ड।',
        sort_order: 2,
      },
    ],
    documents: [
      {
        id: 'doc-4-1',
        scheme_id: 'demo-scheme-rabi-seeds',
        doc_code: 'LAND_RECORD',
        is_mandatory: true,
        name_en: 'Land Passbook or CCRC Card',
        name_te: 'భూమి పాస్‌బుక్ లేదా CCRC కార్డు',
        name_hi: 'भूमि पासबुक या CCRC कार्ड',
        sort_order: 1,
      },
    ],
    application_steps: [
      {
        id: 'step-4-1',
        scheme_id: 'demo-scheme-rabi-seeds',
        step_number: 1,
        title_en: 'Indent Seed Requirement at RBK',
        title_te: 'RBK లో విత్తనాల ఇండెంట్ నమోదు చేయండి',
        title_hi: 'सेवा केंद्र पर बीज की मांग दर्ज कराएं',
        instruction_en:
          'Visit your RBK with land details to place a seasonal seed indent and collect the allotted seed bags after biometric confirmation.',
        instruction_te:
          'భూమి వివరాలతో RBK కు వెళ్లి విత్తనాల ఇండెంట్ నమోదు చేసి, బయోమెట్రిక్ తర్వాత సబ్సిడీ విత్తనాలు పొందండి.',
        instruction_hi:
          'भूमि विवरण के साथ सेवा केंद्र जाकर बीज की मांग दर्ज करें और सत्यापन के बाद बीज प्राप्त करें।',
      },
    ],
    faqs: [],
    source_evidence: [
      {
        id: 'ev-4',
        scheme_id: 'demo-scheme-rabi-seeds',
        source_name: 'AP Agriculture Portal (Demo Reference)',
        source_url: 'https://apagriculture.vassarlabs.com/',
        document_title: 'Rabi Certified Seed Allocation Notice',
        content_hash: 'demo-sha256-sample-4',
        published_at: '2026-10-01T00:00:00Z',
        fetched_at: '2026-12-12T10:00:00Z',
        verified_at: '2026-12-12T10:00:00Z',
      },
    ],
  },

  // 5. Soil Health (Recently Updated Card #2)
  // CRITICAL TEST INVARIANT: Must intentionally OMIT `te` translation so fallback warning test passes!
  {
    id: 'demo-scheme-soil-testing',
    slug: 'sample-village-soil-testing-camp',
    official_name: 'Sample Village Soil Testing Camp (Demo)',
    display_name: 'Sample Village Soil Testing Camp',
    government_type: 'central',
    implementing_department: 'Soil Health Card Program (Sample)',
    country: 'India',
    is_featured: false,
    is_demo_sample: true,
    categories: ['soil_health'],
    state_codes: ['ALL', 'AP'],
    district_codes: [],
    crop_applicability: ['All Crops'],
    application_method: 'offline',
    application_url: 'https://soilhealth.dac.gov.in/',
    guidelines_url: 'https://agriwelfare.gov.in/',
    application_status: 'continuous',
    source_publication_date: '2026-01-15',
    effective_date: '2026-02-01',
    last_checked_at: '2026-12-08T08:00:00Z',
    last_fetched_at: '2026-12-08T08:00:00Z',
    last_verified_at: '2026-12-08T08:00:00Z',
    last_content_updated_at: '2026-12-08T08:00:00Z',
    verification_status: 'verified',
    publication_status: 'published',
    current_version: 1,
    translations: {
      en: {
        id: 'tr-5-en',
        scheme_id: 'demo-scheme-soil-testing',
        language: 'en',
        title: 'Sample Village Soil Testing Camp',
        short_description:
          'Free soil sample nutrient analysis and crop-wise fertilizer dosage card.',
        detailed_description:
          'Demonstration entry for periodic Soil Health Card nutrient testing and balanced fertilizer advisory to reduce input waste and improve yield.',
        benefits_summary:
          'Free soil nutrient testing and crop-wise fertilizer advisory.',
        eligibility_summary: 'All cultivating farmers across India.',
        documents_summary: 'Plot survey number and farmer mobile number.',
        application_steps_summary:
          'Submit soil sample collected from 6 inches depth at village testing camp.',
        translation_status: 'verified',
      },
      // NOTE: `te` is intentionally omitted here to verify explicit fallback warning in tests.
      hi: {
        id: 'tr-5-hi',
        scheme_id: 'demo-scheme-soil-testing',
        language: 'hi',
        title: 'नमूना ग्राम मिट्टी जांच शिविर',
        short_description:
          'मुफ्त मिट्टी के नमूने की जांच और फसल के अनुसार खाद की मात्रा का कार्ड।',
        detailed_description:
          'खेत की मिट्टी की उपजाऊ शक्ति जांचने और अनावश्यक खाद का खर्च बचाने के लिए मृदा स्वास्थ्य कार्ड का उदाहरण।',
        benefits_summary: 'मुफ्त मिट्टी जांच और फसलवार खाद सलाह।',
        eligibility_summary: 'सभी खेती करने वाले किसान।',
        documents_summary: 'खेत का खसरा/सर्वे नंबर और मोबाइल नंबर।',
        application_steps_summary:
          'ग्राम मिट्टी जांच शिविर या कृषि केंद्र पर खेत की मिट्टी का नमूना जमा करें।',
        translation_status: 'draft',
      },
    },
    benefits: [
      {
        id: 'ben-5-1',
        scheme_id: 'demo-scheme-soil-testing',
        benefit_type: 'other',
        amount_min: null,
        amount_max: null,
        currency: 'INR',
        frequency: 'Every 2 years per plot',
        description_en:
          'Free laboratory analysis of NPK, pH, organic carbon, and micronutrients with Soil Health Card.',
        description_te:
          'భూసార పరీక్ష కార్డు ద్వారా నత్రజని, భాస్వరం, పొటాష్ మరియు సూక్ష్మ పోషకాల ఉచిత విశ్లేషణ.',
        description_hi:
          'मृदा स्वास्थ्य कार्ड के तहत मिट्टी के पोषक तत्वों और पीएच की मुफ्त प्रयोगशाला जांच।',
        sort_order: 1,
      },
    ],
    eligibility_rules: [
      {
        id: 'rule-5-1',
        scheme_id: 'demo-scheme-soil-testing',
        rule_key: 'state_code',
        operator: 'in',
        expected_value: ['ALL', 'AP', 'TG', 'KA', 'TN', 'OD'],
        is_mandatory: false,
        description_en: 'Open to cultivators in all participating districts.',
        description_te: 'అన్ని జిల్లాల రైతులకు అందుబాటులో ఉంది.',
        description_hi: 'सभी भाग लेने वाले जिलों के किसानों के लिए उपलब्ध।',
        sort_order: 1,
      },
    ],
    documents: [
      {
        id: 'doc-5-1',
        scheme_id: 'demo-scheme-soil-testing',
        doc_code: 'SURVEY_NUMBER',
        is_mandatory: true,
        name_en: 'Plot Survey / Khata Number & Contact Mobile',
        name_te: 'పొలం సర్వే నంబర్ & ఫోన్ నంబర్',
        name_hi: 'खेत का सर्वे / खाता नंबर और मोबाइल नंबर',
        sort_order: 1,
      },
    ],
    application_steps: [
      {
        id: 'step-5-1',
        scheme_id: 'demo-scheme-soil-testing',
        step_number: 1,
        title_en: 'Collect Composite Soil Sample',
        title_te: 'పొలం నుండి మట్టి నమూనా సేకరించండి',
        title_hi: 'खेत से मिट्टी का नमूना लें',
        instruction_en:
          'Collect soil from 4–6 spots across your field (about 15 cm deep), mix well, and submit 500g at your RBK or soil camp.',
        instruction_te:
          'పొలంలోని 4–6 చోట్ల నుండి 15 సెం.మీ. లోతు మట్టిని సేకరించి కలిపి 500 గ్రాముల నమూనాను RBK లో ఇవ్వండి.',
        instruction_hi:
          'खेत में 4–6 जगह से करीब 15 सेमी गहराई की मिट्टी मिलाकर 500 ग्राम नमूना शिविर या केंद्र में जमा करें।',
      },
    ],
    faqs: [],
    source_evidence: [
      {
        id: 'ev-5',
        scheme_id: 'demo-scheme-soil-testing',
        source_name: 'Ministry of Agriculture & Farmers Welfare',
        source_url: 'https://agriwelfare.gov.in/',
        document_title: 'Soil Health & Fertility Advisory Program',
        content_hash: 'demo-sha256-sample-5',
        published_at: '2026-01-15T00:00:00Z',
        fetched_at: '2026-12-08T08:00:00Z',
        verified_at: '2026-12-08T08:00:00Z',
      },
    ],
  },

  // 6. Agricultural Equipment (Recently Updated Card #3)
  {
    id: 'demo-scheme-mechanization',
    slug: 'sample-farm-mechanization-hub-support',
    official_name: 'Sample Farm Mechanization Hub Support (Demo)',
    display_name: 'Sample Farm Mechanization Hub Support',
    government_type: 'state',
    implementing_department: 'AP Farm Mechanization Wing (Sample)',
    country: 'India',
    is_featured: false,
    is_demo_sample: true,
    categories: ['agricultural_equipment'],
    state_codes: ['AP'],
    district_codes: ['KKD', 'EG', 'WG', 'VSP', 'SKL', 'VZM'],
    crop_applicability: ['Paddy', 'Maize', 'Sugarcane'],
    application_method: 'csc_rythu_bharosa_kendra',
    application_url: 'https://apagrisnet.gov.in/',
    guidelines_url: 'https://apagriculture.vassarlabs.com/',
    application_status: 'upcoming',
    source_publication_date: '2026-12-01',
    effective_date: '2027-01-01',
    last_checked_at: '2026-12-05T08:00:00Z',
    last_fetched_at: '2026-12-05T08:00:00Z',
    last_verified_at: '2026-12-05T08:00:00Z',
    last_content_updated_at: '2026-12-05T08:00:00Z',
    verification_status: 'verified',
    publication_status: 'published',
    current_version: 1,
    translations: {
      en: {
        id: 'tr-6-en',
        scheme_id: 'demo-scheme-mechanization',
        language: 'en',
        title: 'Sample Farm Mechanization Hub Support',
        short_description:
          'Custom hiring center equipment access and subsidy for farmer groups.',
        detailed_description:
          'Demonstration entry for subsidized tractors, combine harvesters, rotavators, and battery sprayers through Custom Hiring Centers and FPOs.',
        benefits_summary:
          'Subsidized equipment rental & FPO machinery purchase support.',
        eligibility_summary:
          'Registered farmer groups (FPOs) and eligible individual farmers.',
        documents_summary: 'FPO registration or landholding proof.',
        application_steps_summary:
          'Submit equipment request through local RBK and district agriculture office.',
        translation_status: 'verified',
      },
      te: {
        id: 'tr-6-te',
        scheme_id: 'demo-scheme-mechanization',
        language: 'te',
        title: 'నమూనా వ్యవసాయ యంత్ర పరికరాల సహాయం',
        short_description:
          'రైతు సంఘాలకు అద్దె యంత్ర కేంద్రాలు మరియు ట్రాక్టర్లు, స్ప్రేయర్లపై సబ్సిడీ సహాయం.',
        detailed_description:
          'కస్టమ్ హైరింగ్ సెంటర్లు మరియు రైతు ఉత్పత్తిదారుల సంఘాల (FPO) ద్వారా ట్రాక్టర్లు, హార్వెస్టర్లు, రోటావేటర్లు మరియు స్ప్రేయర్లపై సబ్సిడీ అందించే నమూనా పథకం.',
        benefits_summary:
          'తక్కువ అద్దెకు యంత్రాలు & రైతు సంఘాలకు కొనుగోలు సబ్సిడీ (నమూనా).',
        eligibility_summary: 'నమోదిత రైతు సంఘాలు మరియు అర్హత గల వ్యక్తిగత రైతులు.',
        documents_summary: 'రైతు సంఘం రిజిస్ట్రేషన్ లేదా పట్టాదార్ పాస్‌బుక్.',
        application_steps_summary:
          'స్థానిక RBK మరియు జిల్లా వ్యవసాయ కార్యాలయం ద్వారా దరఖాస్తు సమర్పించండి.',
        translation_status: 'verified',
      },
      hi: {
        id: 'tr-6-hi',
        scheme_id: 'demo-scheme-mechanization',
        language: 'hi',
        title: 'नमूना कृषि यंत्रीकरण केंद्र सहायता',
        short_description:
          'किसान समूहों के लिए कस्टम हायरिंग मशीन किराया केंद्र और कृषि उपकरण पर सब्सिडी।',
        detailed_description:
          'कस्टम हायरिंग सेंटर और किसान उत्पादक संगठनों (FPO) के माध्यम से ट्रैक्टर, हार्वेस्टर और स्प्रेयर सब्सिडी का उदाहरण।',
        benefits_summary: 'कम किराए पर मशीनें व उपकरण खरीद पर सब्सिडी (नमूना)।',
        eligibility_summary: 'पंजीकृत किसान समूह (FPO) व पात्र किसान।',
        documents_summary: 'FPO पंजीकरण या भूमि स्वामित्व प्रमाण।',
        application_steps_summary:
          'जिला कृषि कार्यालय या सेवा केंद्र के जरिए उपकरण आवेदन जमा करें।',
        translation_status: 'awaiting_review',
      },
    },
    benefits: [
      {
        id: 'ben-6-1',
        scheme_id: 'demo-scheme-mechanization',
        benefit_type: 'subsidy',
        amount_min: 15000,
        amount_max: 250000,
        currency: 'INR',
        frequency: 'Per approved machinery unit',
        description_en:
          'Capital subsidy for farmer groups establishing custom hiring centers plus subsidized rental rates.',
        description_te:
          'అద్దె యంత్ర కేంద్రాల ఏర్పాటుకు మరియు వ్యక్తిగత పరికరాలపై రాయితీ.',
        description_hi:
          'कस्टम हायरिंग केंद्र स्थापना और कृषि यंत्र खरीद पर पूंजीगत सब्सिडी।',
        sort_order: 1,
      },
    ],
    eligibility_rules: [
      {
        id: 'rule-6-1',
        scheme_id: 'demo-scheme-mechanization',
        rule_key: 'state_code',
        operator: 'in',
        expected_value: ['AP'],
        is_mandatory: true,
        description_en: 'Farmer group or cultivator located in Andhra Pradesh.',
        description_te: 'ఆంధ్రప్రదేశ్‌లో ఉన్న రైతు లేదా రైతు సంఘం.',
        description_hi: 'आंध्र प्रदेश के किसान या किसान समूह।',
        sort_order: 1,
      },
    ],
    documents: [
      {
        id: 'doc-6-1',
        scheme_id: 'demo-scheme-mechanization',
        doc_code: 'LAND_OR_FPO',
        is_mandatory: true,
        name_en: 'FPO Registration / Farmer Land Passbook',
        name_te: 'FPO రిజిస్ట్రేషన్ పత్రం / భూమి పాస్‌బుక్',
        name_hi: 'FPO पंजीकरण प्रमाण / भूमि पासबुक',
        sort_order: 1,
      },
    ],
    application_steps: [
      {
        id: 'step-6-1',
        scheme_id: 'demo-scheme-mechanization',
        step_number: 1,
        title_en: 'Prepare Group Indent Before Window Opens',
        title_te: 'దరఖాస్తు విండో తెరిచే ముందు అభ్యర్థన సిద్ధం చేయండి',
        title_hi: 'आवेदन खुलने से पहले मांग तैयार रखें',
        instruction_en:
          'Contact your Mandal Agriculture Officer to check upcoming machinery allocation guidelines before applying.',
        instruction_te:
          'యంత్రాల కేటాయింపు మార్గదర్శకాల కోసం మీ మండల వ్యవసాయ అధికారిని సంప్రదించండి.',
        instruction_hi:
          'आवेदन से पहले आगामी मशीन आवंटन नियम जानने के लिए मंडल कृषि अधिकारी से संपर्क करें।',
      },
    ],
    faqs: [],
    source_evidence: [],
  },

  // 7. Crop Development (New Scheme #7)
  {
    id: 'demo-scheme-pulse-horticulture',
    slug: 'sample-pulse-horticulture-crop-development',
    official_name: 'Sample Pulse & Horticulture Crop Development Mission (Demo)',
    display_name: 'Sample Pulse & Horticulture Crop Development',
    government_type: 'joint',
    implementing_department:
      'Department of Horticulture & National Food Security Mission (Sample)',
    country: 'India',
    is_featured: false,
    is_demo_sample: true,
    categories: ['crop_development'],
    state_codes: ['AP', 'TG', 'KA'],
    district_codes: [],
    crop_applicability: ['Pulses', 'Horticulture', 'Mango', 'Banana', 'Chilli'],
    application_method: 'hybrid',
    application_url: 'https://midh.gov.in/',
    guidelines_url: 'https://agriwelfare.gov.in/',
    application_start_date: '2026-07-01',
    application_deadline: '2027-02-28',
    application_status: 'applications_open',
    source_publication_date: '2026-06-20',
    effective_date: '2026-07-01',
    last_checked_at: '2026-12-01T08:00:00Z',
    last_fetched_at: '2026-12-01T08:00:00Z',
    last_verified_at: '2026-12-01T08:00:00Z',
    last_content_updated_at: '2026-12-01T08:00:00Z',
    verification_status: 'verified',
    publication_status: 'published',
    current_version: 1,
    translations: {
      en: {
        id: 'tr-7-en',
        scheme_id: 'demo-scheme-pulse-horticulture',
        language: 'en',
        title: 'Sample Pulse & Horticulture Crop Development',
        short_description:
          'Area expansion assistance, quality saplings, and integrated pest kits for pulses and fruit orchards.',
        detailed_description:
          'Joint Central-State demonstration program encouraging farmers to diversify into high-value mango, banana, chilli, and pulse varieties with planting material support and demonstration kits.',
        benefits_summary:
          'Per-hectare planting material subsidy and demonstration crop kits.',
        eligibility_summary:
          'Farmers cultivating or expanding pulses and horticulture crops (sample).',
        documents_summary:
          'Land ownership / lease proof, bank passbook, nursery sapling invoice.',
        application_steps_summary:
          'Submit crop expansion plan via Horticulture Officer or state horticulture portal.',
        translation_status: 'verified',
      },
      te: {
        id: 'tr-7-te',
        scheme_id: 'demo-scheme-pulse-horticulture',
        language: 'te',
        title: 'నమూనా పప్పుధాన్యాలు & ఉద్యానవన పంట అభివృద్ధి పథకం',
        short_description:
          'పప్పుధాన్యాలు, మామిడి, అరటి మరియు మిరప సాగు విస్తరణకు నాణ్యమైన మొక్కలు & సహాయం.',
        detailed_description:
          'రైతులు అధిక ఆదాయం వచ్చే పప్పుధాన్యాలు మరియు ఉద్యాన తోటల సాగు వైపు మళ్లేలా మొక్కల రాయితీ, ప్రదర్శన కిట్లు మరియు సస్యరక్షణ సాయం అందించే కేంద్ర-రాష్ట్ర సంయుక్త నమూనా పథకం.',
        benefits_summary:
          'హెక్టారుకు నాటు మొక్కల రాయితీ మరియు సాగు కిట్లు (నమూనా).',
        eligibility_summary:
          'పప్పుధాన్యాలు లేదా ఉద్యాన పంటలు కొత్తగా సాగు చేసే రైతులు (నమూనా).',
        documents_summary: 'భూమి పాస్‌బుక్, బ్యాంకు ఖాతా, నర్సరీ బిల్లు.',
        application_steps_summary:
          'మండల ఉద్యానవన అధికారి లేదా పోర్టల్ ద్వారా సాగు ప్రణాళికను సమర్పించండి.',
        translation_status: 'verified',
      },
      hi: {
        id: 'tr-7-hi',
        scheme_id: 'demo-scheme-pulse-horticulture',
        language: 'hi',
        title: 'नमूना दलहन एवं बागवानी फसल विकास',
        short_description:
          'दलहन और फल-सब्जी बागवानी बढ़ाने के लिए उन्नत पौधे व फसल किट सहायता।',
        detailed_description:
          'आम, केला, मिर्च और दलहन जैसी अधिक मुनाफे वाली फसलों की खेती के लिए केंद्र व राज्य की संयुक्त पौध सामग्री व प्रशिक्षण सहायता का नमूना।',
        benefits_summary: 'प्रति हेक्टेयर पौध सामग्री सब्सिडी व फसल किट (नमूना)।',
        eligibility_summary: 'दलहन या बागवानी फसल लगाने वाले किसान (नमूना)।',
        documents_summary: 'भूमि रिकॉर्ड, बैंक पासबुक, नर्सरी रसीद।',
        application_steps_summary:
          'बागवानी अधिकारी या पोर्टल के माध्यम से फसल विस्तार योजना जमा करें।',
        translation_status: 'verified',
      },
    },
    benefits: [
      {
        id: 'ben-7-1',
        scheme_id: 'demo-scheme-pulse-horticulture',
        benefit_type: 'subsidy',
        amount_min: 12000,
        amount_max: 45000,
        currency: 'INR',
        frequency: 'Phased over 3 planting years',
        description_en:
          'Subsidy towards certified saplings, trellising, and integrated nutrient kits.',
        description_te:
          'నాణ్యమైన మొక్కలు మరియు సమగ్ర పోషక కిట్లపై దశలవారీ రాయితీ.',
        description_hi:
          'प्रमाणित पौधों और एकीकृत पोषण किट पर चरणबद्ध सब्सिडी।',
        sort_order: 1,
      },
    ],
    eligibility_rules: [
      {
        id: 'rule-7-1',
        scheme_id: 'demo-scheme-pulse-horticulture',
        rule_key: 'primary_crops',
        operator: 'in',
        expected_value: ['Pulses', 'Horticulture', 'Mango', 'Banana', 'Chilli'],
        is_mandatory: false,
        description_en: 'Cultivating pulses, chilli, or horticulture crops.',
        description_te: 'పప్పుధాన్యాలు, మిరప లేదా ఉద్యాన పంటల సాగు.',
        description_hi: 'दलहन, मिर्च या बागवानी फसलों की खेती।',
        sort_order: 1,
      },
      {
        id: 'rule-7-2',
        scheme_id: 'demo-scheme-pulse-horticulture',
        rule_key: 'has_land_record',
        operator: 'boolean',
        expected_value: true,
        is_mandatory: true,
        description_en: 'Valid land passbook or long-term horticulture lease.',
        description_te: 'భూమి పాస్‌బుక్ లేదా ఉద్యాన సాగు లీజు పత్రం.',
        description_hi: 'वैध भूमि पासबुक या दीर्घकालिक पट्टा प्रमाण।',
        sort_order: 2,
      },
    ],
    documents: [
      {
        id: 'doc-7-1',
        scheme_id: 'demo-scheme-pulse-horticulture',
        doc_code: 'LAND_RECORD',
        is_mandatory: true,
        name_en: 'Land Ownership Record / ROR-1B',
        name_te: 'భూమి యాజమాన్య పత్రం / 1-బి',
        name_hi: 'भूमि स्वामित्व प्रमाण / खतौनी',
        sort_order: 1,
      },
    ],
    application_steps: [
      {
        id: 'step-7-1',
        scheme_id: 'demo-scheme-pulse-horticulture',
        step_number: 1,
        title_en: 'Field Inspection by Horticulture Officer',
        title_te: 'ఉద్యానవన అధికారి పొలం పరిశీలన',
        title_hi: 'बागवानी अधिकारी द्वारा खेत निरीक्षण',
        instruction_en:
          'Submit crop expansion request with survey number so the officer can verify soil suitability before planting.',
        instruction_te:
          'సర్వే నంబర్‌తో దరఖాస్తు ఇచ్చి, నాటుకు ముందు అధికారి ద్వారా పొలం పరిశీలన పూర్తి చేయించుకోండి.',
        instruction_hi:
          'खसरा नंबर सहित आवेदन दें ताकि रोपण से पहले अधिकारी खेत का निरीक्षण कर सकें।',
      },
    ],
    faqs: [],
    source_evidence: [
      {
        id: 'ev-7',
        scheme_id: 'demo-scheme-pulse-horticulture',
        source_name: 'MyScheme National Portal (Demo Reference)',
        source_url: 'https://www.myscheme.gov.in/',
        document_title: 'Sample Horticulture & Pulses Development Guidelines',
        content_hash: 'demo-sha256-sample-7',
        published_at: '2026-06-20T00:00:00Z',
        fetched_at: '2026-12-01T08:00:00Z',
        verified_at: '2026-12-01T08:00:00Z',
      },
    ],
  },

  // 8. Loans & Subsidies (New Scheme #8)
  {
    id: 'demo-scheme-kcc-interest-relief',
    slug: 'sample-crop-loan-interest-subvention',
    official_name: 'Sample Kisan Credit Card & Interest Subvention (Demo)',
    display_name: 'Sample Crop Loan Interest Subvention',
    government_type: 'central',
    implementing_department:
      'Department of Agriculture & Cooperative Credit (Sample)',
    country: 'India',
    is_featured: false,
    is_demo_sample: true,
    categories: ['loans_subsidies'],
    state_codes: ['ALL', 'AP', 'TG'],
    district_codes: [],
    crop_applicability: ['All Crops'],
    application_method: 'offline',
    application_url: 'https://www.myscheme.gov.in/',
    guidelines_url: 'https://egazette.gov.in/',
    application_status: 'continuous',
    source_publication_date: '2026-04-01',
    effective_date: '2026-04-01',
    last_checked_at: '2026-11-28T08:00:00Z',
    last_fetched_at: '2026-11-28T08:00:00Z',
    last_verified_at: '2026-11-28T08:00:00Z',
    last_content_updated_at: '2026-11-28T08:00:00Z',
    verification_status: 'verified',
    publication_status: 'published',
    current_version: 1,
    translations: {
      en: {
        id: 'tr-8-en',
        scheme_id: 'demo-scheme-kcc-interest-relief',
        language: 'en',
        title: 'Sample Crop Loan Interest Subvention',
        short_description:
          'Concessional short-term crop credit and prompt-repayment interest relief through Kisan Credit Card.',
        detailed_description:
          'Demonstration Central scheme offering affordable working capital credit through banks and PACS cooperatives with additional interest subvention for timely repayment.',
        benefits_summary:
          'Low-interest short-term crop credit with prompt repayment rebate (sample).',
        eligibility_summary:
          'Individual cultivators, tenant farmers, and SHG/JLG farm groups.',
        documents_summary:
          'KCC application, land/CCRC record, passport photo, bank KYC.',
        application_steps_summary:
          'Apply at nearest cooperative society (PACS) or nationalized bank branch.',
        translation_status: 'verified',
      },
      te: {
        id: 'tr-8-te',
        scheme_id: 'demo-scheme-kcc-interest-relief',
        language: 'te',
        title: 'నమూనా పంట రుణ వడ్డీ రాయితీ (KCC)',
        short_description:
          'కిసాన్ క్రెడిట్ కార్డ్ ద్వారా తక్కువ వడ్డీకి పంట రుణం మరియు సకాలంలో చెల్లిస్తే అదనపు వడ్డీ రాయితీ.',
        detailed_description:
          'సహకార సంఘాలు (PACS) మరియు బ్యాంకుల ద్వారా రైతులకు తక్కువ వడ్డీకే సాగు రుణాలు అందించి, సకాలంలో తిరిగి చెల్లించే వారికి వడ్డీ రాయితీ ఇచ్చే నమూనా కేంద్ర పథకం.',
        benefits_summary:
          'తక్కువ వడ్డీ పంట రుణం & సకాల చెల్లింపుపై వడ్డీ రాయితీ (నమూనా).',
        eligibility_summary:
          'వ్యక్తిగత రైతులు, కౌలు రైతులు మరియు రైతు మిత్ర బృందాలు.',
        documents_summary:
          'KCC దరఖాస్తు, భూమి/CCRC కార్డు, ఫోటో, బ్యాంకు కేవైసీ.',
        application_steps_summary:
          'సమీప ప్రాథమిక వ్యవసాయ సహకార సంఘం (PACS) లేదా బ్యాంకు శాఖలో దరఖాస్తు చేయండి.',
        translation_status: 'verified',
      },
      hi: {
        id: 'tr-8-hi',
        scheme_id: 'demo-scheme-kcc-interest-relief',
        language: 'hi',
        title: 'नमूना फसल ऋण ब्याज छूट (KCC)',
        short_description:
          'किसान क्रेडिट कार्ड के जरिए कम ब्याज पर फसल कर्ज और समय पर चुकाने पर अतिरिक्त ब्याज राहत।',
        detailed_description:
          'सहकारी समितियों और बैंकों के माध्यम से सस्ते ब्याज पर खेती के लिए कर्ज तथा समय पर भुगतान करने वाले किसानों को ब्याज छूट का नमूना।',
        benefits_summary:
          'कम ब्याज पर फसल ऋण और समय पर चुकाने पर ब्याज राहत (नमूना)।',
        eligibility_summary: 'व्यक्तिगत किसान, बटाईदार और किसान समूह।',
        documents_summary: 'KCC फॉर्म, भूमि/बटाईदार रिकॉर्ड, फोटो, बैंक केवाईसी।',
        application_steps_summary:
          'नजदीकी सहकारी समिति (PACS) या बैंक शाखा में आवेदन करें।',
        translation_status: 'verified',
      },
    },
    benefits: [
      {
        id: 'ben-8-1',
        scheme_id: 'demo-scheme-kcc-interest-relief',
        benefit_type: 'interest_subvention',
        amount_min: 10000,
        amount_max: 300000,
        currency: 'INR',
        frequency: 'Annual seasonal crop credit limit',
        description_en:
          'Concessional interest rate on short-term crop loans up to ₹3,00,000 upon timely repayment.',
        description_te:
          'రూ. 3,00,000 వరకు సకాలంలో చెల్లించే స్వల్పకాలిక పంట రుణాలపై తక్కువ వడ్డీ రాయితీ.',
        description_hi:
          'समय पर चुकाने वाले ₹3,00,000 तक के अल्पकालिक फसल ऋण पर ब्याज राहत।',
        sort_order: 1,
      },
    ],
    eligibility_rules: [
      {
        id: 'rule-8-1',
        scheme_id: 'demo-scheme-kcc-interest-relief',
        rule_key: 'has_bank_account',
        operator: 'boolean',
        expected_value: true,
        is_mandatory: true,
        description_en: 'Bank or cooperative society account for KCC disbursement.',
        description_te: 'బ్యాంకు లేదా సహకార సంఘంలో ఖాతా ఉండాలి.',
        description_hi: 'बैंक या सहकारी समिति में खाता होना चाहिए।',
        sort_order: 1,
      },
      {
        id: 'rule-8-2',
        scheme_id: 'demo-scheme-kcc-interest-relief',
        rule_key: 'has_land_record',
        operator: 'boolean',
        expected_value: true,
        is_mandatory: false,
        description_en: 'Land record or CCRC card to determine scale of finance.',
        description_te: 'పంట రుణ పరిమితి కోసం భూమి లేదా కౌలు కార్డు వివరాలు.',
        description_hi: 'ऋण सीमा तय करने के लिए भूमि या बटाईदार कार्ड।',
        sort_order: 2,
      },
    ],
    documents: [
      {
        id: 'doc-8-1',
        scheme_id: 'demo-scheme-kcc-interest-relief',
        doc_code: 'LAND_RECORD',
        is_mandatory: true,
        name_en: 'Land Passbook / Tenant CCRC Certificate',
        name_te: 'భూమి పాస్‌బుక్ / CCRC కౌలు ధృవీకరణ',
        name_hi: 'भूमि पासबुक / बटाईदार प्रमाणपत्र',
        sort_order: 1,
      },
    ],
    application_steps: [
      {
        id: 'step-8-1',
        scheme_id: 'demo-scheme-kcc-interest-relief',
        step_number: 1,
        title_en: 'Submit KCC Form at Bank or PACS',
        title_te: 'బ్యాంకు లేదా PACS వద్ద KCC దరఖాస్తు ఇవ్వండి',
        title_hi: 'बैंक या सहकारी समिति में KCC फॉर्म जमा करें',
        instruction_en:
          'Submit crop details and land proof to your bank branch or PACS secretary for KCC credit limit sanction.',
        instruction_te:
          'పంట వివరాలు మరియు భూమి పత్రాలను మీ బ్యాంకు శాఖ లేదా PACS కార్యదర్శికి సమర్పించండి.',
        instruction_hi:
          'फसल विवरण व भूमि प्रमाण के साथ बैंक शाखा या PACS में आवेदन दें।',
      },
    ],
    faqs: [],
    source_evidence: [
      {
        id: 'ev-8',
        scheme_id: 'demo-scheme-kcc-interest-relief',
        source_name: 'Gazette of India (Demo Reference)',
        source_url: 'https://egazette.gov.in/',
        document_title: 'Modified Interest Subvention Notification (Sample)',
        content_hash: 'demo-sha256-sample-8',
        published_at: '2026-04-01T00:00:00Z',
        fetched_at: '2026-11-28T08:00:00Z',
        verified_at: '2026-11-28T08:00:00Z',
      },
    ],
  },

  // 9. Market & Procurement (New Scheme #9)
  {
    id: 'demo-scheme-msp-procurement',
    slug: 'sample-msp-paddy-procurement-storage',
    official_name:
      'Sample MSP Paddy Procurement & Rythu Procurement Center (Demo)',
    display_name: 'Sample MSP Paddy Procurement & Storage',
    government_type: 'joint',
    implementing_department:
      'Civil Supplies & Agricultural Marketing Dept. (Sample)',
    country: 'India',
    is_featured: false,
    is_demo_sample: true,
    categories: ['market_procurement'],
    state_codes: ['AP', 'TG'],
    district_codes: ['KKD', 'EG', 'WG', 'KRS', 'GNT', 'NLR', 'BPT', 'ELR'],
    crop_applicability: ['Paddy', 'Maize', 'Pulses', 'Cotton'],
    application_method: 'csc_rythu_bharosa_kendra',
    application_url: 'https://apagrisnet.gov.in/',
    guidelines_url: 'https://pib.gov.in/',
    application_start_date: '2026-11-01',
    application_deadline: '2027-03-31',
    application_status: 'applications_open',
    source_publication_date: '2026-10-25',
    effective_date: '2026-11-01',
    last_checked_at: '2026-11-25T08:00:00Z',
    last_fetched_at: '2026-11-25T08:00:00Z',
    last_verified_at: '2026-11-25T08:00:00Z',
    last_content_updated_at: '2026-11-25T08:00:00Z',
    verification_status: 'verified',
    publication_status: 'published',
    current_version: 1,
    translations: {
      en: {
        id: 'tr-9-en',
        scheme_id: 'demo-scheme-msp-procurement',
        language: 'en',
        title: 'Sample MSP Paddy Procurement & Storage',
        short_description:
          'Direct procurement of paddy and notified produce at Minimum Support Price (MSP) with gunny bag and transport support.',
        detailed_description:
          'Demonstration procurement workflow enabling farmers to schedule harvest slot bookings at village procurement centers, verify moisture standards, and receive MSP payments directly to their bank accounts.',
        benefits_summary:
          'Assured Minimum Support Price (MSP) payment and moisture testing at village centers.',
        eligibility_summary:
          'Farmers with e-Crop registered harvest in notified procurement mandals.',
        documents_summary:
          'e-Crop receipt, land/CCRC details, DBT bank passbook.',
        application_steps_summary:
          'Book procurement slot at RBK after harvest moisture check.',
        translation_status: 'verified',
      },
      te: {
        id: 'tr-9-te',
        scheme_id: 'demo-scheme-msp-procurement',
        language: 'te',
        title: 'నమూనా కనీస మద్దతు ధర (MSP) ధాన్యం కొనుగోలు',
        short_description:
          'గ్రామ కొనుగోలు కేంద్రాల వద్ద గోనె సంచులు, రవాణా సహాయంతో కనీస మద్దతు ధరకు ధాన్యం కొనుగోలు.',
        detailed_description:
          'రైతులు తమ పంటను తక్కువ ధరకు అమ్ముకోకుండా, గ్రామ రైతు భరోసా కేంద్రాల ద్వారా తేమ శాతాన్ని పరీక్షించుకుని కనీస మద్దతు ధర (MSP) పొందే నమూనా కొనుగోలు ప్రక్రియ.',
        benefits_summary:
          'హామీ ఇవ్వబడిన కనీస మద్దతు ధర (MSP) నేరుగా బ్యాంకు ఖాతాలోకి జమ (నమూనా).',
        eligibility_summary:
          'ఈ-క్రాప్‌లో పంట నమోదు చేసుకున్న ధాన్యం, మొక్కజొన్న రైతులు.',
        documents_summary: 'ఈ-క్రాప్ రశీదు, భూమి/CCRC వివరాలు, బ్యాంకు పాస్‌బుక్.',
        application_steps_summary:
          'కోత తర్వాత RBK లో తేమ పరీక్ష చేయించుకుని విక్రయ తేదీని బుక్ చేసుకోండి.',
        translation_status: 'verified',
      },
      hi: {
        id: 'tr-9-hi',
        scheme_id: 'demo-scheme-msp-procurement',
        language: 'hi',
        title: 'नमूना न्यूनतम समर्थन मूल्य (MSP) धान खरीद',
        short_description:
          'बोरी व परिवहन सहायता के साथ गांव खरीद केंद्रों पर न्यूनतम समर्थन मूल्य (MSP) पर उपज खरीद।',
        detailed_description:
          'ई-फसल में पंजीकृत किसान नमी जांच के बाद सीधे खरीद केंद्रों पर अपनी उपज बेचकर बैंक खाते में MSP भुगतान पा सकते हैं (नमूना)।',
        benefits_summary:
          'सुनिश्चित न्यूनतम समर्थन मूल्य (MSP) का सीधा बैंक भुगतान (नमूना)।',
        eligibility_summary: 'ई-फसल पंजीकृत धान, मक्का और दलहन किसान।',
        documents_summary: 'ई-फसल रसीद, भूमि/बटाईदार विवरण, बैंक पासबुक।',
        application_steps_summary:
          'कटाई के बाद केंद्र पर नमी जांच कराकर बिक्री स्लॉट बुक करें।',
        translation_status: 'reviewed',
      },
    },
    benefits: [
      {
        id: 'ben-9-1',
        scheme_id: 'demo-scheme-msp-procurement',
        benefit_type: 'other',
        amount_min: null,
        amount_max: null,
        currency: 'INR',
        frequency: 'Per quintal sold at MSP',
        description_en:
          'Government-notified Minimum Support Price (MSP) transferred via DBT after FAQ quality verification.',
        description_te:
          'నాణ్యత పరిశీలన తర్వాత ప్రభుత్వ MSP ధర నేరుగా రైతు బ్యాంకు ఖాతాలోకి జమ.',
        description_hi:
          'गुणवत्ता जांच के बाद सरकार द्वारा तय MSP राशि सीधे बैंक खाते में।',
        sort_order: 1,
      },
    ],
    eligibility_rules: [
      {
        id: 'rule-9-1',
        scheme_id: 'demo-scheme-msp-procurement',
        rule_key: 'primary_crops',
        operator: 'in',
        expected_value: ['Paddy', 'Maize', 'Pulses', 'Cotton'],
        is_mandatory: false,
        description_en: 'Harvested notified procurement crop.',
        description_te: 'నోటిఫైడ్ కొనుగోలు పంటల సాగు.',
        description_hi: 'अधिसूचित खरीद फसलों की खेती।',
        sort_order: 1,
      },
      {
        id: 'rule-9-2',
        scheme_id: 'demo-scheme-msp-procurement',
        rule_key: 'has_bank_account',
        operator: 'boolean',
        expected_value: true,
        is_mandatory: true,
        description_en: 'Active DBT bank account for procurement payout.',
        description_te: 'ధాన్యం డబ్బుల జమ కోసం యాక్టివ్ బ్యాంకు ఖాతా.',
        description_hi: 'फसल भुगतान के लिए सक्रिय बैंक खाता।',
        sort_order: 2,
      },
    ],
    documents: [
      {
        id: 'doc-9-1',
        scheme_id: 'demo-scheme-msp-procurement',
        doc_code: 'ECROP_RECEIPT',
        is_mandatory: true,
        name_en: 'e-Crop Registration & Moisture Check Slip',
        name_te: 'ఈ-క్రాప్ నమోదు & తేమ పరీక్ష రశీదు',
        name_hi: 'ई-फसल पंजीकरण और नमी जांच पर्ची',
        sort_order: 1,
      },
    ],
    application_steps: [
      {
        id: 'step-9-1',
        scheme_id: 'demo-scheme-msp-procurement',
        step_number: 1,
        title_en: 'Check Moisture & Book Mill Slot at RBK',
        title_te: 'RBK లో తేమ పరీక్ష & ట్రక్ షీట్ నమోదు',
        title_hi: 'सेवा केंद्र पर नमी जांच और बिक्री स्लॉट बुक करें',
        instruction_en:
          'Bring a sample of dried paddy to the village center for moisture testing, collect gunny bags, and obtain a digital truck sheet receipt.',
        instruction_te:
          'ఆరబెట్టిన ధాన్యం నమూనాను RBK వద్ద తేమ పరీక్ష చేయించి, గోనె సంచులు మరియు డిజిటల్ ట్రక్ షీట్ రశీదు పొందండి.',
        instruction_hi:
          'सूखे धान का नमूना जांच कराकर बोरियां लें और डिजिटल ट्रक रसीद प्राप्त करें।',
      },
    ],
    faqs: [],
    source_evidence: [
      {
        id: 'ev-9',
        scheme_id: 'demo-scheme-msp-procurement',
        source_name: 'Press Information Bureau (Demo Reference)',
        source_url: 'https://pib.gov.in/',
        document_title: 'Kharif MSP Procurement Advisory',
        content_hash: 'demo-sha256-sample-9',
        published_at: '2026-10-25T00:00:00Z',
        fetched_at: '2026-11-25T08:00:00Z',
        verified_at: '2026-11-25T08:00:00Z',
      },
    ],
  },

  // 10. Farmer Training + Soil Health (New Scheme #10)
  {
    id: 'demo-scheme-farmer-training',
    slug: 'sample-natural-farming-field-school',
    official_name:
      'Sample Community Natural Farming & Farmer Field School (Demo)',
    display_name: 'Sample Natural Farming Field School',
    government_type: 'state',
    implementing_department:
      'Rythu Sadhikara Samstha / Agricultural Extension Wing (Sample)',
    country: 'India',
    is_featured: false,
    is_demo_sample: true,
    categories: ['farmer_training', 'soil_health'],
    state_codes: ['AP'],
    district_codes: [],
    crop_applicability: ['All Crops'],
    application_method: 'offline',
    application_url: 'https://apagriculture.vassarlabs.com/',
    guidelines_url: 'https://apagriculture.vassarlabs.com/',
    application_status: 'continuous',
    source_publication_date: '2026-03-10',
    effective_date: '2026-04-01',
    last_checked_at: '2026-11-20T08:00:00Z',
    last_fetched_at: '2026-11-20T08:00:00Z',
    last_verified_at: '2026-11-20T08:00:00Z',
    last_content_updated_at: '2026-11-20T08:00:00Z',
    verification_status: 'verified',
    publication_status: 'published',
    current_version: 1,
    translations: {
      en: {
        id: 'tr-10-en',
        scheme_id: 'demo-scheme-farmer-training',
        language: 'en',
        title: 'Sample Natural Farming Field School',
        short_description:
          'Hands-on village workshops on natural farming, bio-inputs (Jeevamrutham), and low-cost pest control.',
        detailed_description:
          'Demonstration field-training initiative pairing village resource persons with farmers to teach chemical-free soil building, seed treatment, and climate-resilient multi-cropping.',
        benefits_summary:
          'Free field demonstrations, starter bio-input guidance, and peer workshops.',
        eligibility_summary: 'All interested farmers and women SHG cultivators.',
        documents_summary: 'Farmer contact details at Panchayat RBK.',
        application_steps_summary:
          'Join the weekly Polam Pilustondi / village farmer field school session.',
        translation_status: 'verified',
      },
      te: {
        id: 'tr-10-te',
        scheme_id: 'demo-scheme-farmer-training',
        language: 'te',
        title: 'నమూనా ప్రకృతి వ్యవసాయం & రైతు పొలం బడి శిక్షణ',
        short_description:
          'జీవామృతం తయారీ, విత్తన శుద్ధి మరియు తక్కువ ఖర్చుతో సస్యరక్షణపై గ్రామస్థాయి క్షేత్ర శిక్షణ.',
        detailed_description:
          'రసాయన ఎరువుల ఖర్చు తగ్గించి, నేల సారాన్ని పెంచే ప్రకృతి సేద్య పద్ధతులు మరియు అంతర పంటల సాగుపై రైతులకు ప్రత్యక్షంగా పొలాల్లో శిక్షణ ఇచ్చే నమూనా కార్యక్రమం.',
        benefits_summary:
          'ఉచిత పొలం బడి శిక్షణ, జీవ ఎరువుల తయారీ మార్గదర్శకత్వం (నమూనా).',
        eligibility_summary: 'ఆసక్తి గల ప్రతి రైతు మరియు మహిళా రైతు సంఘాలు.',
        documents_summary: 'గ్రామ RBK లో పేరు మరియు మొబైల్ నంబర్ నమోదు.',
        application_steps_summary:
          'వారాంతపు గ్రామ పొలం బడి కార్యక్రమంలో పాల్గొనేందుకు RBK లో సంప్రదించండి.',
        translation_status: 'verified',
      },
      hi: {
        id: 'tr-10-hi',
        scheme_id: 'demo-scheme-farmer-training',
        language: 'hi',
        title: 'नमूना प्राकृतिक खेती एवं किसान खेत पाठशाला',
        short_description:
          'जीवामृत बनाने, बीज उपचार और कम लागत वाले कीट प्रबंधन पर गांव स्तर का प्रशिक्षण।',
        detailed_description:
          'मिट्टी की सेहत सुधारने और रासायनिक खर्च कम करने के लिए प्राकृतिक खेती व मिश्रित फसल पर किसानों को खेत में प्रशिक्षण देने का उदाहरण।',
        benefits_summary: 'मुफ्त खेत प्रशिक्षण और जैविक खाद मार्गदर्शन (नमूना)।',
        eligibility_summary: 'सभी इच्छुक किसान और महिला किसान समूह।',
        documents_summary: 'ग्राम सेवा केंद्र पर नाम व मोबाइल पंजीकरण।',
        application_steps_summary:
          'साप्ताहिक खेत पाठशाला सत्र में जुड़ने के लिए कृषि सहायक से मिलें।',
        translation_status: 'draft',
      },
    },
    benefits: [
      {
        id: 'ben-10-1',
        scheme_id: 'demo-scheme-farmer-training',
        benefit_type: 'training',
        amount_min: null,
        amount_max: null,
        currency: 'INR',
        frequency: 'Weekly / Seasonal field sessions',
        description_en:
          'Free hands-on training in Beejamrutham, Jeevamrutham, and integrated pest traps.',
        description_te:
          'బీజామృతం, జీవామృతం మరియు ఎర పంటలపై ఉచిత క్షేత్రస్థాయి శిక్షణ.',
        description_hi:
          'बीजामृत, जीवामृत और प्राकृतिक कीट नियंत्रण पर मुफ्त क्षेत्रीय प्रशिक्षण।',
        sort_order: 1,
      },
    ],
    eligibility_rules: [
      {
        id: 'rule-10-1',
        scheme_id: 'demo-scheme-farmer-training',
        rule_key: 'state_code',
        operator: 'in',
        expected_value: ['AP'],
        is_mandatory: true,
        description_en: 'Open to farmers across Andhra Pradesh.',
        description_te: 'ఆంధ్రప్రదేశ్‌లోని రైతులందరికీ అందుబాటులో ఉంది.',
        description_hi: 'आंध्र प्रदेश के सभी किसानों के लिए खुला।',
        sort_order: 1,
      },
    ],
    documents: [
      {
        id: 'doc-10-1',
        scheme_id: 'demo-scheme-farmer-training',
        doc_code: 'FARMER_REG',
        is_mandatory: false,
        name_en: 'Mobile Number for Workshop Schedule Alerts',
        name_te: 'శిక్షణ తేదీల సమాచారం కోసం మొబైల్ నంబర్',
        name_hi: 'प्रशिक्षण तिथि सूचना के लिए मोबाइल नंबर',
        sort_order: 1,
      },
    ],
    application_steps: [
      {
        id: 'step-10-1',
        scheme_id: 'demo-scheme-farmer-training',
        step_number: 1,
        title_en: 'Register With Village Natural Farming Mentor',
        title_te: 'గ్రామ ప్రకృతి వ్యవసాయ సహాయకుడి వద్ద పేరు నమోదు చేయండి',
        title_hi: 'ग्राम कृषि प्रशिक्षक के पास नाम दर्ज कराएं',
        instruction_en:
          'Contact your RBK or village Community Resource Person (CRP) to join the next field school batch.',
        instruction_te:
          'తదుపరి పొలం బడి శిక్షణలో చేరడానికి మీ RBK లేదా గ్రామ CRP ను సంప్రదించండి.',
        instruction_hi:
          'अगले खेत पाठशाला सत्र में शामिल होने के लिए अपने सेवा केंद्र या CRP से मिलें।',
      },
    ],
    faqs: [],
    source_evidence: [],
  },

  // 11. Disaster Relief — Cyclone & Flood Input Relief (New Scheme #11)
  {
    id: 'demo-scheme-cyclone-flood-relief',
    slug: 'sample-cyclone-flood-input-relief',
    official_name:
      'Sample Cyclone & Flood Crop Damage Input Subsidy (Demo)',
    display_name: 'Sample Cyclone & Flood Input Relief',
    government_type: 'state',
    implementing_department:
      'Disaster Management & Revenue / Agriculture Dept. (Sample)',
    country: 'India',
    is_featured: false,
    is_demo_sample: true,
    categories: ['disaster_relief'],
    state_codes: ['AP', 'OD'],
    district_codes: [
      'KKD',
      'KNS',
      'EG',
      'WG',
      'BPT',
      'NLR',
      'SKL',
      'VSP',
      'ANP',
    ],
    crop_applicability: [
      'Paddy',
      'Horticulture',
      'Banana',
      'Vegetables',
      'Cotton',
    ],
    application_method: 'csc_rythu_bharosa_kendra',
    application_url: 'https://apagriculture.vassarlabs.com/',
    guidelines_url: 'https://apegazette.cgg.gov.in/',
    application_status: 'verification_required',
    source_publication_date: '2026-11-18',
    effective_date: '2026-11-18',
    last_checked_at: '2026-12-12T08:30:00Z',
    last_fetched_at: '2026-12-12T08:30:00Z',
    last_verified_at: '2026-11-22T08:00:00Z',
    last_content_updated_at: '2026-11-22T08:00:00Z',
    verification_status: 'pending_review',
    publication_status: 'published',
    current_version: 1,
    translations: {
      en: {
        id: 'tr-11-en',
        scheme_id: 'demo-scheme-cyclone-flood-relief',
        language: 'en',
        title: 'Sample Cyclone & Flood Input Relief',
        short_description:
          'Post-calamity input subsidy for crops suffering 33% or greater damage after notified floods or cyclones.',
        detailed_description:
          'Demonstration relief guideline outlining joint revenue-agriculture field enumeration and DBT input subsidy for notified coastal and flood-affected mandals.',
        benefits_summary:
          'Official calamity-notified input relief rate per hectare (subject to enumeration).',
        eligibility_summary:
          'Cultivators in notified flood/cyclone mandals with verified 33%+ crop damage.',
        documents_summary:
          'e-Crop record, geo-tagged damage photo, land/CCRC proof, DBT bank passbook.',
        application_steps_summary:
          'Report crop loss at RBK immediately for joint field inspection and list verification.',
        translation_status: 'verified',
      },
      te: {
        id: 'tr-11-te',
        scheme_id: 'demo-scheme-cyclone-flood-relief',
        language: 'te',
        title: 'నమూనా తుఫాను & వరద పంట నష్ట పెట్టుబడి సాయం',
        short_description:
          'ప్రకటిత వరదలు లేదా తుఫాన్లలో 33% అంతకంటే ఎక్కువ పంట నష్టపోయిన రైతులకు పెట్టుబడి రాయితీ.',
        detailed_description:
          'తుఫాను మరియు వరద ప్రభావిత మండలాల్లో రెవెన్యూ, వ్యవసాయ అధికారుల ఉమ్మడి పంట నష్ట అంచనా తర్వాత బాధిత రైతుల ఖాతాల్లో జమ చేసే నమూనా విపత్తు పెట్టుబడి సహాయం.',
        benefits_summary:
          'ఉమ్మడి అంచనా తర్వాత ప్రభుత్వం ప్రకటించే హెక్టారు నష్ట పరిహారం (నమూనా).',
        eligibility_summary:
          'ప్రకటిత మండలాల్లో 33% పైగా పంట నష్టపోయిన భూమి యజమానులు లేదా కౌలు రైతులు.',
        documents_summary:
          'ఈ-క్రాప్ నమోదు, దెబ్బతిన్న పొలం ఫోటోలు, పాస్‌బుక్/CCRC, బ్యాంకు ఖాతా.',
        application_steps_summary:
          'ఉమ్మడి క్షేత్ర పరిశీలన కోసం తక్షణమే RBK లో నష్ట వివరాలు నమోదు చేయించండి.',
        translation_status: 'reviewed',
      },
      hi: {
        id: 'tr-11-hi',
        scheme_id: 'demo-scheme-cyclone-flood-relief',
        language: 'hi',
        title: 'नमूना चक्रवात एवं बाढ़ फसल नुकसान राहत',
        short_description:
          'अधिसूचित बाढ़ या चक्रवात में 33% या अधिक फसल नुकसान पर किसानों को इनपुट राहत सहायता।',
        detailed_description:
          'प्रभावित जिलों में राजस्व व कृषि टीम के संयुक्त फसल सर्वेक्षण के बाद पात्र किसानों के बैंक खाते में आपदा राहत सहायता का उदाहरण।',
        benefits_summary:
          'फसल सर्वेक्षण के बाद सरकार द्वारा घोषित प्रति हेक्टेयर राहत राशि (नमूना)।',
        eligibility_summary:
          'अधिसूचित क्षेत्रों में 33% से अधिक फसल नुकसान वाले किसान व बटाईदार।',
        documents_summary:
          'ई-फसल रिकॉर्ड, नुकसान की फोटो, पासबुक/CCRC कार्ड, बैंक खाता।',
        application_steps_summary:
          'संयुक्त खेत निरीक्षण के लिए तुरंत ग्राम सेवा केंद्र पर फसल नुकसान दर्ज कराएं।',
        translation_status: 'awaiting_review',
      },
    },
    benefits: [
      {
        id: 'ben-11-1',
        scheme_id: 'demo-scheme-cyclone-flood-relief',
        benefit_type: 'cash_transfer',
        amount_min: null,
        amount_max: null,
        currency: 'INR',
        frequency: 'Per notified calamity event (subject to GoI/State norms)',
        description_en:
          'Exact per-hectare relief amounts are issued only via official calamity Government Orders after joint enumeration.',
        description_te:
          'ఖచ్చితమైన పరిహార మొత్తాలు ఉమ్మడి పంట నష్ట అంచనా తర్వాత ప్రభుత్వ జీవో ప్రకారం విడుదలవుతాయి.',
        description_hi:
          'प्रति हेक्टेयर सटीक राहत दरें संयुक्त सर्वेक्षण के बाद आधिकारिक सरकारी आदेश से जारी होती हैं।',
        sort_order: 1,
      },
    ],
    eligibility_rules: [
      {
        id: 'rule-11-1',
        scheme_id: 'demo-scheme-cyclone-flood-relief',
        rule_key: 'crop_loss_affected',
        operator: 'boolean',
        expected_value: true,
        is_mandatory: true,
        description_en: 'Crop suffered notified cyclone or flood damage.',
        description_te: 'తుఫాను లేదా వరద వల్ల పంట నష్టం జరిగి ఉండాలి.',
        description_hi: 'चक्रवात या बाढ़ से फसल को नुकसान हुआ हो।',
        sort_order: 1,
      },
      {
        id: 'rule-11-2',
        scheme_id: 'demo-scheme-cyclone-flood-relief',
        rule_key: 'has_bank_account',
        operator: 'boolean',
        expected_value: true,
        is_mandatory: true,
        description_en: 'Active bank account for DBT calamity relief.',
        description_te: 'నష్టపరిహారం జమ కావడానికి యాక్టివ్ బ్యాంకు ఖాతా.',
        description_hi: 'राहत राशि प्राप्त करने के लिए सक्रिय बैंक खाता।',
        sort_order: 2,
      },
    ],
    documents: [
      {
        id: 'doc-11-1',
        scheme_id: 'demo-scheme-cyclone-flood-relief',
        doc_code: 'ECROP_DAMAGE',
        is_mandatory: true,
        name_en: 'e-Crop Record & Joint Enumeration Receipt',
        name_te: 'ఈ-క్రాప్ నమోదు & ఉమ్మడి పంట నష్ట పరిశీలన రశీదు',
        name_hi: 'ई-फसल रिकॉर्ड व संयुक्त नुकसान सर्वे रसीद',
        sort_order: 1,
      },
    ],
    application_steps: [
      {
        id: 'step-11-1',
        scheme_id: 'demo-scheme-cyclone-flood-relief',
        step_number: 1,
        title_en: 'Request Field Enumeration at RBK',
        title_te: 'RBK లో పంట నష్ట పరిశీలన కోసం నమోదు చేసుకోండి',
        title_hi: 'सेवा केंद्र पर फसल नुकसान निरीक्षण दर्ज कराएं',
        instruction_en:
          'Submit plot details and photos to your VAA/VRO and verify your name in the village social-audit damage display list.',
        instruction_te:
          'పొలం వివరాలు మరియు ఫోటోలను VAA/VRO కు ఇచ్చి, గ్రామ సచివాలయ సామాజిక తనిఖీ జాబితాలో మీ పేరు చూసుకోండి.',
        instruction_hi:
          'खेत का विवरण व फोटो कृषि सहायक/VRO को दें और ग्राम जांच सूची में नाम सत्यापित करें।',
      },
    ],
    faqs: [],
    source_evidence: [
      {
        id: 'ev-11',
        scheme_id: 'demo-scheme-cyclone-flood-relief',
        source_name: 'AP e-Gazette (Demo Reference)',
        source_url: 'https://apegazette.cgg.gov.in/',
        document_title: 'Coastal Calamity Enumeration Protocol (Sample)',
        content_hash: 'demo-sha256-sample-11',
        published_at: '2026-11-18T00:00:00Z',
        fetched_at: '2026-12-12T08:30:00Z',
        verified_at: '2026-11-22T08:00:00Z',
      },
    ],
  },

  // 12. Financial Assistance / Tenant Support & Farmer Welfare (New Scheme #12)
  {
    id: 'demo-scheme-tenant-farmer-support',
    slug: 'sample-tenant-cultivator-welfare-card',
    official_name:
      'Sample Tenant Cultivator CCRC & Welfare Support (Demo)',
    display_name: 'Sample Tenant Cultivator Welfare Support',
    government_type: 'state',
    implementing_department:
      'Department of Revenue & Agriculture, Govt. of AP (Sample)',
    country: 'India',
    is_featured: false,
    is_demo_sample: true,
    categories: ['financial_assistance', 'farmer_welfare', 'loans_subsidies'],
    state_codes: ['AP'],
    district_codes: [],
    crop_applicability: ['Paddy', 'Cotton', 'Maize', 'Chilli', 'Groundnut'],
    application_method: 'csc_rythu_bharosa_kendra',
    application_url: 'https://apagrisnet.gov.in/',
    guidelines_url: 'https://apagriculture.vassarlabs.com/',
    application_start_date: '2026-06-01',
    application_deadline: '2026-12-31',
    application_status: 'applications_open',
    source_publication_date: '2026-05-20',
    effective_date: '2026-06-01',
    last_checked_at: '2026-12-12T08:00:00Z',
    last_fetched_at: '2026-12-12T08:00:00Z',
    last_verified_at: '2026-12-12T08:00:00Z',
    last_content_updated_at: '2026-11-18T08:00:00Z',
    verification_status: 'verified',
    publication_status: 'published',
    current_version: 1,
    translations: {
      en: {
        id: 'tr-12-en',
        scheme_id: 'demo-scheme-tenant-farmer-support',
        language: 'en',
        title: 'Sample Tenant Cultivator Welfare Support',
        short_description:
          'Annual Crop Cultivator Rights Card (CCRC) enabling tenant farmers to access input aid, crop loans, and insurance without affecting landowner title.',
        detailed_description:
          'Demonstration support package helping landless tenant farmers and sharecroppers obtain an 11-month Crop Cultivator Rights Card (CCRC) so they can receive seasonal input benefits, crop insurance, and zero-interest crop credit directly.',
        benefits_summary:
          'Access to seasonal input aid, bank crop loans, and disaster relief in tenant name.',
        eligibility_summary:
          'Actual tenant cultivators and sharecroppers farming leased agricultural land.',
        documents_summary:
          'Landowner consent form, copy of lease details, photo ID, bank passbook.',
        application_steps_summary:
          'Apply jointly with landowner at Village Secretariat / RBK for 11-month CCRC issuance.',
        translation_status: 'verified',
      },
      te: {
        id: 'tr-12-te',
        scheme_id: 'demo-scheme-tenant-farmer-support',
        language: 'te',
        title: 'నమూనా కౌలు రైతు (CCRC) సంక్షేమ & ఆర్థిక సహాయం',
        short_description:
          'భూయజమాని హక్కులకు భంగం కలగకుండా కౌలు రైతులకు పెట్టుబడి సాయం, పంట రుణాలు మరియు బీమా అందించే CCRC కార్డు పథకం.',
        detailed_description:
          'కౌలుకు సాగు చేసే రైతులు మరియు పాలి రైతులకు 11 నెలల క్రాప్ కల్టివేటర్ రైట్స్ కార్డు (CCRC) జారీ చేసి, తద్వారా పెట్టుబడి సహాయం, బ్యాంకు పంట రుణాలు, పంట బీమా మరియు విపత్తు పరిహారం నేరుగా అందించే నమూనా పథకం.',
        benefits_summary:
          'కౌలు రైతు పేరు మీదే పెట్టుబడి సాయం, పంట రుణాలు & బీమా రక్షణ (నమూనా).',
        eligibility_summary:
          'భూమిని కౌలుకు తీసుకుని సాగు చేస్తున్న కౌలు రైతులు మరియు పాలి రైతులు.',
        documents_summary:
          'భూయజమాని అంగీకార పత్రం, కౌలు వివరాలు, ఫోటో, బ్యాంకు పాస్‌బుక్.',
        application_steps_summary:
          'గ్రామ సచివాలయం / RBK వద్ద భూయజమాని సమక్షంలో 11 నెలల CCRC కార్డు కోసం నమోదు చేసుకోండి.',
        translation_status: 'verified',
      },
      hi: {
        id: 'tr-12-hi',
        scheme_id: 'demo-scheme-tenant-farmer-support',
        language: 'hi',
        title: 'नमूना बटाईदार किसान (CCRC) कल्याण सहायता',
        short_description:
          'भूस्वामी के मालिकाना हक को प्रभावित किए बिना बटाईदार किसानों को मदद, कर्ज और फसल बीमा दिलाने वाला CCRC कार्ड।',
        detailed_description:
          'किराये या बटाई पर खेती करने वाले किसानों को 11 महीने का फसल काश्तकार अधिकार कार्ड (CCRC) दिलाने का उदाहरण, जिससे उन्हें सीधे इनपुट सहायता, फसल ऋण और आपदा मुआवजा मिल सके।',
        benefits_summary:
          'बटाईदार के नाम से सीधी मदद, फसल ऋण व फसल बीमा लाभ (नमूना)।',
        eligibility_summary: 'पट्टे या बटाई की जमीन पर खेती करने वाले वास्तविक किसान।',
        documents_summary:
          'भूस्वामी सहमति पत्र, खेती अनुबंध विवरण, फोटो, बैंक पासबुक।',
        application_steps_summary:
          'ग्राम सचिवालय / सेवा केंद्र पर भूस्वामी की सहमति के साथ 11 माह के CCRC कार्ड के लिए आवेदन करें।',
        translation_status: 'verified',
      },
    },
    benefits: [
      {
        id: 'ben-12-1',
        scheme_id: 'demo-scheme-tenant-farmer-support',
        benefit_type: 'cash_transfer',
        amount_min: 10000,
        amount_max: 13500,
        currency: 'INR',
        frequency: 'Annual seasonal support (upon CCRC & e-Crop)',
        description_en:
          'Direct input assistance plus eligibility for crop insurance and interest-free crop loans.',
        description_te:
          'నేరుగా పెట్టుబడి సాయం, పంట బీమా మరియు సున్నా వడ్డీ పంట రుణ అర్హత.',
        description_hi:
          'सीधी इनपुट सहायता के साथ फसल बीमा व सस्ते फसल कर्ज की पात्रता।',
        sort_order: 1,
      },
    ],
    eligibility_rules: [
      {
        id: 'rule-12-1',
        scheme_id: 'demo-scheme-tenant-farmer-support',
        rule_key: 'state_code',
        operator: 'in',
        expected_value: ['AP'],
        is_mandatory: true,
        description_en: 'Cultivating leased farmland in Andhra Pradesh.',
        description_te: 'ఆంధ్రప్రదేశ్‌లో కౌలు భూమిని సాగు చేస్తున్న రైతు.',
        description_hi: 'आंध्र प्रदेश में बटाई/किराये की जमीन पर खेती करने वाले किसान।',
        sort_order: 1,
      },
      {
        id: 'rule-12-2',
        scheme_id: 'demo-scheme-tenant-farmer-support',
        rule_key: 'farmer_category',
        operator: 'in',
        expected_value: ['tenant', 'sharecropper'],
        is_mandatory: true,
        description_en: 'Active tenant cultivator or sharecropper.',
        description_te: 'యాక్టివ్ కౌలు రైతు లేదా పాలి సాగుదారు.',
        description_hi: 'सक्रिय किरायेदार किसान या बटाईदार।',
        sort_order: 2,
      },
    ],
    documents: [
      {
        id: 'doc-12-1',
        scheme_id: 'demo-scheme-tenant-farmer-support',
        doc_code: 'CCRC_AGREEMENT',
        is_mandatory: true,
        name_en: '11-Month CCRC Application With Landowner Consent',
        name_te: 'భూయజమాని సమ్మతితో కూడిన 11 నెలల CCRC దరఖాస్తు',
        name_hi: 'भूस्वामी की सहमति के साथ 11 माह का CCRC आवेदन',
        sort_order: 1,
      },
      {
        id: 'doc-12-2',
        scheme_id: 'demo-scheme-tenant-farmer-support',
        doc_code: 'BANK_PASSBOOK',
        is_mandatory: true,
        name_en: 'Tenant Farmer Active Bank Passbook',
        name_te: 'కౌలు రైతు యాక్టివ్ బ్యాంకు పాస్‌బుక్',
        name_hi: 'बटाईदार किसान की सक्रिय बैंक पासबुक',
        sort_order: 2,
      },
    ],
    application_steps: [
      {
        id: 'step-12-1',
        scheme_id: 'demo-scheme-tenant-farmer-support',
        step_number: 1,
        title_en: 'Obtain CCRC Card at Village Secretariat / RBK',
        title_te: 'గ్రామ సచివాలయం / RBK వద్ద CCRC కార్డు పొందండి',
        title_hi: 'ग्राम सचिवालय / सेवा केंद्र से CCRC कार्ड बनवाएं',
        instruction_en:
          'Complete the 11-month Crop Cultivator Rights Card form with landowner signature; VRO and MRO issue the card without altering land ownership records.',
        instruction_te:
          'భూయజమాని సంతకంతో CCRC ఫారం సమర్పించండి; ఇది భూమి హక్కులను మార్చకుండానే 11 నెలల కౌలు కార్డును జారీ చేస్తుంది.',
        instruction_hi:
          'भूस्वामी के हस्ताक्षर सहित फॉर्म जमा करें; बिना मालिकाना हक बदले 11 माह का CCRC कार्ड जारी हो जाएगा।',
      },
    ],
    faqs: [
      {
        id: 'faq-12-1',
        scheme_id: 'demo-scheme-tenant-farmer-support',
        question_en:
          'Does issuing a CCRC card affect the landowner’s title or Webland record?',
        question_te:
          'CCRC కార్డు ఇస్తే భూయజమాని భూమి హక్కులకు ఏమైనా ఇబ్బంది ఉంటుందా?',
        question_hi:
          'क्या CCRC कार्ड बनने से भूस्वामी के जमीन के मालिकाना हक पर कोई असर पड़ता है?',
        answer_en:
          'No. The CCRC is valid only for 11 months for crop cultivation, insurance, and input support and confers zero ownership rights.',
        answer_te:
          'లేదు. CCRC కార్డు కేవలం 11 నెలల పంట సాగు, బీమా మరియు ప్రభుత్వ సహాయం కోసం మాత్రమే; దీనివల్ల భూమి యాజమాన్య హక్కులు మారవు.',
        answer_hi:
          'नहीं, CCRC कार्ड केवल 11 महीने के लिए खेती, बीमा और सरकारी मदद दिलाने के लिए होता है और इससे जमीन के हक में कोई बदलाव नहीं होता।',
        sort_order: 1,
      },
    ],
    source_evidence: [
      {
        id: 'ev-12',
        scheme_id: 'demo-scheme-tenant-farmer-support',
        source_name: 'AP Agriculture Portal (Demo Reference)',
        source_url: 'https://apagriculture.vassarlabs.com/',
        document_title: 'CCRC Tenant Farmer Support Circular (Sample)',
        content_hash: 'demo-sha256-sample-12',
        published_at: '2026-05-20T00:00:00Z',
        fetched_at: '2026-12-12T08:00:00Z',
        verified_at: '2026-12-12T08:00:00Z',
      },
    ],
  },
];

// =============================================================================
// All 7 Official Government Sources
// =============================================================================

export const DEMO_SOURCES_SEED: GovernmentSource[] = [
  {
    id: 'src-myscheme',
    name: 'MyScheme National Portal',
    domain: 'myscheme.gov.in',
    base_url: 'https://www.myscheme.gov.in/',
    source_type: 'api',
    categories: [
      'financial_assistance',
      'crop_insurance',
      'loans_subsidies',
      'irrigation_water',
    ],
    connector_key: 'myscheme',
    reliability_tier: 1,
    fetch_frequency_hours: 24,
    is_enabled: true,
    last_checked_at: '2026-12-12T07:00:00Z',
    last_succeeded_at: '2026-12-12T07:00:00Z',
  },
  {
    id: 'src-apisetu-myscheme',
    name: 'API Setu MyScheme Directory',
    domain: 'directory.apisetu.gov.in',
    base_url: 'https://directory.apisetu.gov.in/api-collection/myscheme',
    source_type: 'api',
    categories: [
      'financial_assistance',
      'crop_insurance',
      'loans_subsidies',
      'soil_health',
    ],
    connector_key: 'api_setu_myscheme',
    reliability_tier: 1,
    fetch_frequency_hours: 24,
    is_enabled: true,
    last_checked_at: '2026-12-12T07:05:00Z',
    last_succeeded_at: '2026-12-12T07:05:00Z',
  },
  {
    id: 'src-agriwelfare',
    name: 'Dept. of Agriculture & Farmers Welfare (GoI)',
    domain: 'agriwelfare.gov.in',
    base_url: 'https://agriwelfare.gov.in/',
    source_type: 'html_portal',
    categories: [
      'crop_insurance',
      'soil_health',
      'crop_development',
      'agricultural_equipment',
    ],
    connector_key: 'central_agriculture',
    reliability_tier: 1,
    fetch_frequency_hours: 12,
    is_enabled: true,
    last_checked_at: '2026-12-12T07:10:00Z',
    last_succeeded_at: '2026-12-12T07:10:00Z',
  },
  {
    id: 'src-ap-agri',
    name: 'AP Agriculture Department Portal',
    domain: 'apagriculture.vassarlabs.com',
    base_url: 'https://apagriculture.vassarlabs.com/',
    source_type: 'html_portal',
    categories: [
      'financial_assistance',
      'seeds_fertilizers',
      'disaster_relief',
      'farmer_training',
    ],
    connector_key: 'ap_agriculture',
    reliability_tier: 1,
    fetch_frequency_hours: 12,
    is_enabled: true,
    last_checked_at: '2026-12-12T07:15:00Z',
    last_succeeded_at: '2026-12-12T07:15:00Z',
  },
  {
    id: 'src-ap-egazette',
    name: 'Andhra Pradesh e-Gazette',
    domain: 'apegazette.cgg.gov.in',
    base_url: 'https://apegazette.cgg.gov.in/',
    source_type: 'gazette',
    categories: [
      'disaster_relief',
      'financial_assistance',
      'irrigation_water',
      'loans_subsidies',
    ],
    connector_key: 'ap_egazette',
    reliability_tier: 1,
    fetch_frequency_hours: 24,
    is_enabled: true,
    last_checked_at: '2026-12-12T07:20:00Z',
    last_succeeded_at: '2026-12-12T07:20:00Z',
  },
  {
    id: 'src-india-egazette',
    name: 'Gazette of India',
    domain: 'egazette.gov.in',
    base_url: 'https://egazette.gov.in/',
    source_type: 'gazette',
    categories: ['financial_assistance', 'crop_insurance', 'loans_subsidies'],
    connector_key: 'india_egazette',
    reliability_tier: 1,
    fetch_frequency_hours: 24,
    is_enabled: true,
    last_checked_at: '2026-12-12T07:25:00Z',
    last_succeeded_at: '2026-12-12T07:25:00Z',
  },
  {
    id: 'src-pib',
    name: 'Press Information Bureau (Agriculture Releases)',
    domain: 'pib.gov.in',
    base_url: 'https://pib.gov.in/',
    source_type: 'press_release',
    categories: [
      'financial_assistance',
      'crop_insurance',
      'market_procurement',
      'disaster_relief',
    ],
    connector_key: 'pib',
    reliability_tier: 2,
    fetch_frequency_hours: 12,
    is_enabled: true,
    last_checked_at: '2026-12-12T07:30:00Z',
    last_succeeded_at: '2026-12-12T07:30:00Z',
  },
];

// =============================================================================
// 18 Verified Agricultural & Government Terminology Glossary Terms
// =============================================================================

export const DEMO_GLOSSARY_SEED: TerminologyGlossaryEntry[] = [
  {
    id: 'gl-1',
    term_key: 'kharif',
    term_en: 'Kharif Season',
    term_te: 'ఖరీఫ్ సీజన్ (వానాకాలం)',
    term_hi: 'खरीफ सीजन (मानसून फसल)',
    context_note: 'Monsoon sowing season (June–October)',
    category: 'seasons',
    is_verified: true,
  },
  {
    id: 'gl-2',
    term_key: 'rabi',
    term_en: 'Rabi Season',
    term_te: 'రబీ సీజన్ (యాసంగి)',
    term_hi: 'रबी सीजन (सर्दियों की फसल)',
    context_note: 'Winter sowing season (October–March)',
    category: 'seasons',
    is_verified: true,
  },
  {
    id: 'gl-3',
    term_key: 'tenant_farmer',
    term_en: 'Tenant Farmer',
    term_te: 'కౌలు రైతు',
    term_hi: 'किरायेदार किसान / बटाईदार',
    context_note: 'Cultivator farming leased land (CCRC holder in AP)',
    category: 'eligibility',
    is_verified: true,
  },
  {
    id: 'gl-4',
    term_key: 'small_marginal_farmer',
    term_en: 'Small & Marginal Farmers',
    term_te: 'చిన్న మరియు సన్నకారు రైతులు',
    term_hi: 'छोटे और सीमांत किसान',
    context_note: 'Cultivators owning/farming up to 5 acres (2 hectares)',
    category: 'eligibility',
    is_verified: true,
  },
  {
    id: 'gl-5',
    term_key: 'pattadar_passbook',
    term_en: 'Pattadar Passbook',
    term_te: 'పట్టాదార్ పాస్‌బుక్',
    term_hi: 'भूमि स्वामित्व पासबुक (खतौनी)',
    context_note: 'Official state landownership passbook used for verification',
    category: 'documents',
    is_verified: true,
  },
  {
    id: 'gl-6',
    term_key: 'ccrc_card',
    term_en: 'Crop Cultivator Rights Card (CCRC)',
    term_te: 'కౌలు రైతు కార్డు (CCRC)',
    term_hi: 'फसल काश्तकार अधिकार कार्ड (CCRC)',
    context_note: '11-month cultivation card for AP tenant farmers',
    category: 'documents',
    is_verified: true,
  },
  {
    id: 'gl-7',
    term_key: 'rythu_bharosa_kendra',
    term_en: 'Rythu Bharosa Kendra (RBK / RSK)',
    term_te: 'రైతు భరోసా కేంద్రం (RBK)',
    term_hi: 'ग्राम कृषि सेवा केंद्र (RBK)',
    context_note: 'Village agricultural facilitation and e-Crop center in AP',
    category: 'institutions',
    is_verified: true,
  },
  {
    id: 'gl-8',
    term_key: 'e_crop',
    term_en: 'e-Crop Registration',
    term_te: 'ఈ-క్రాప్ నమోదు',
    term_hi: 'ई-फसल पंजीकरण',
    context_note: 'Seasonal digital plot crop booking required for insurance & MSP',
    category: 'verification',
    is_verified: true,
  },
  {
    id: 'gl-9',
    term_key: 'dbt',
    term_en: 'Direct Benefit Transfer (DBT)',
    term_te: 'నేరుగా బ్యాంకు ఖాతాలోకి బదిలీ (DBT)',
    term_hi: 'सीधे बैंक खाते में लाभ (DBT)',
    context_note: 'Electronic transfer directly into verified farmer bank account',
    category: 'payments',
    is_verified: true,
  },
  {
    id: 'gl-10',
    term_key: 'ekyc',
    term_en: 'e-KYC Verification',
    term_te: 'ఈ-కేవైసీ ధృవీకరణ',
    term_hi: 'ई-केवाईसी सत्यापन',
    context_note: 'Official identity check done only at government portals/counters',
    category: 'verification',
    is_verified: true,
  },
  {
    id: 'gl-11',
    term_key: 'pmfby',
    term_en: 'Crop Insurance (Fasal Bima)',
    term_te: 'పంట బీమా',
    term_hi: 'फसल बीमा',
    context_note: 'Weather & yield loss insurance protection for notified crops',
    category: 'crop_insurance',
    is_verified: true,
  },
  {
    id: 'gl-12',
    term_key: 'kcc',
    term_en: 'Kisan Credit Card (KCC)',
    term_te: 'కిసాన్ క్రెడిట్ కార్డ్ (KCC)',
    term_hi: 'किसान क्रेडिट कार्ड (KCC)',
    context_note: 'Concessional short-term bank crop credit facility',
    category: 'loans_subsidies',
    is_verified: true,
  },
  {
    id: 'gl-13',
    term_key: 'drip_irrigation',
    term_en: 'Drip Irrigation',
    term_te: 'బిందు సేద్యం',
    term_hi: 'ड्रिप सिंचाई (टपक सिंचाई)',
    context_note: 'Water-saving root-zone irrigation eligible for subsidy',
    category: 'irrigation',
    is_verified: true,
  },
  {
    id: 'gl-14',
    term_key: 'sprinkler_irrigation',
    term_en: 'Sprinkler Irrigation',
    term_te: 'తుంపర సేద్యం',
    term_hi: 'स्प्रिंकलर सिंचाई (फव्वारा)',
    context_note: 'Pressurized overhead water-saving irrigation equipment',
    category: 'irrigation',
    is_verified: true,
  },
  {
    id: 'gl-15',
    term_key: 'msp',
    term_en: 'Minimum Support Price (MSP)',
    term_te: 'కనీస మద్దతు ధర (MSP)',
    term_hi: 'न्यूनतम समर्थन मूल्य (MSP)',
    context_note: 'Government-guaranteed procurement floor price',
    category: 'market_procurement',
    is_verified: true,
  },
  {
    id: 'gl-16',
    term_key: 'soil_health_card',
    term_en: 'Soil Health Card',
    term_te: 'భూసార పరీక్ష కార్డు',
    term_hi: 'मृदा स्वास्थ्य कार्ड',
    context_note: 'Field nutrient report recommending balanced fertilizer dosage',
    category: 'soil_health',
    is_verified: true,
  },
  {
    id: 'gl-17',
    term_key: 'crop_loss_72h',
    term_en: '72-Hour Crop Loss Intimation',
    term_te: '72 గంటల్లో పంట నష్టం నివేదిక',
    term_hi: '72 घंटे में फसल नुकसान की सूचना',
    context_note: 'Mandatory reporting window for localized calamity claims',
    category: 'disaster_relief',
    is_verified: true,
  },
  {
    id: 'gl-18',
    term_key: 'input_subsidy',
    term_en: 'Input Subsidy',
    term_te: 'పెట్టుబడి రాయితీ (ఇన్‌పుట్ సబ్సిడీ)',
    term_hi: 'खेती आदान (इनपुट) सहायता',
    context_note: 'Seeds, fertilizer, or post-calamity restoration cash aid',
    category: 'disaster_relief',
    is_verified: true,
  },
];

// =============================================================================
// 4 Realistic Pending Government Updates for Admin Update Review Queue
// =============================================================================

export const DEMO_PENDING_UPDATES_SEED: PendingUpdate[] = [
  {
    id: 'pu-demo-1',
    detected_update_id: 'du-demo-1',
    priority: 'high',
    status: 'pending',
    created_at: '2026-12-12T09:00:00Z',
    detected_update: {
      id: 'du-demo-1',
      scheme_id: 'demo-scheme-micro-irrigation',
      scheme_title: 'Sample Micro-Irrigation Subsidy',
      source_id: 'src-ap-agri',
      source_name: 'AP Agriculture Department Portal',
      source_url: 'https://apagriculture.vassarlabs.com/',
      source_published_at: '2026-12-11T00:00:00Z',
      detected_at: '2026-12-12T08:45:00Z',
      field_name: 'application_status',
      previous_value: 'applications_open',
      new_value: 'verification_required',
      diff_summary:
        'District allocation circular updated for Rabi micro-irrigation quota; district intake verification required.',
      confidence_score: 0.88,
      is_material_change: true,
      recommendation: 'admin_review_required',
      review_status: 'pending',
    },
  },
  {
    id: 'pu-demo-2',
    detected_update_id: 'du-demo-2',
    priority: 'high',
    status: 'pending',
    created_at: '2026-12-12T09:20:00Z',
    detected_update: {
      id: 'du-demo-2',
      scheme_id: 'demo-scheme-tenant-farmer-support',
      scheme_title: 'Sample Tenant Cultivator Welfare Support',
      source_id: 'src-ap-egazette',
      source_name: 'Andhra Pradesh e-Gazette',
      source_url: 'https://apegazette.cgg.gov.in/',
      source_published_at: '2026-12-10T00:00:00Z',
      detected_at: '2026-12-12T09:10:00Z',
      field_name: 'benefits_amount_max',
      previous_value: 13500,
      new_value: 15000,
      diff_summary:
        'Draft state notification proposes revised annual tenant cultivator input support ceiling pending formal budget order.',
      confidence_score: 0.84,
      is_material_change: true,
      recommendation: 'admin_review_required',
      review_status: 'pending',
    },
  },
  {
    id: 'pu-demo-3',
    detected_update_id: 'du-demo-3',
    priority: 'medium',
    status: 'pending',
    created_at: '2026-12-12T10:05:00Z',
    detected_update: {
      id: 'du-demo-3',
      scheme_id: 'demo-scheme-crop-insurance',
      scheme_title: 'Sample Crop Insurance Shield',
      source_id: 'src-pib',
      source_name: 'Press Information Bureau (Agriculture Releases)',
      source_url: 'https://pib.gov.in/',
      source_published_at: '2026-12-11T14:00:00Z',
      detected_at: '2026-12-12T09:50:00Z',
      field_name: 'application_deadline',
      previous_value: '2026-12-31',
      new_value: '2027-01-15',
      diff_summary:
        'Rabi notified crop enrollment deadline extended by 15 days for select coastal districts.',
      confidence_score: 0.91,
      is_material_change: true,
      recommendation: 'admin_review_required',
      review_status: 'pending',
    },
  },
  {
    id: 'pu-demo-4',
    detected_update_id: 'du-demo-4',
    priority: 'critical',
    status: 'needs_verification',
    created_at: '2026-12-12T10:40:00Z',
    reviewer_notes:
      'Conflicting district cutoff date detected between PIB summary and AP e-Gazette circular; confirm before publishing.',
    detected_update: {
      id: 'du-demo-4',
      scheme_id: 'demo-scheme-cyclone-flood-relief',
      scheme_title: 'Sample Cyclone & Flood Input Relief',
      source_id: 'src-ap-egazette',
      source_name: 'Andhra Pradesh e-Gazette',
      source_url: 'https://apegazette.cgg.gov.in/',
      source_published_at: '2026-12-12T06:00:00Z',
      detected_at: '2026-12-12T10:30:00Z',
      field_name: 'eligibility_rules',
      previous_value:
        'Notified coastal districts (KKD, KNS, EG, WG, BPT, NLR, SKL, VSP, ANP)',
      new_value:
        'Conflicting circular: press note lists 9 coastal districts while draft gazette addendum lists 11 mandals pending review',
      diff_summary:
        'Conflicting calamity enumeration scope between two official sources; manual editor verification required.',
      confidence_score: 0.62,
      is_material_change: true,
      recommendation: 'admin_review_required',
      review_status: 'needs_verification',
    },
  },
];
