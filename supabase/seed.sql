-- seed.sql
-- Rythu Sahayam (రైతు సహాయం) — Idempotent Reference Taxonomy, Official Source Registry, Glossary & Demo Sample Schemes
-- IMPORTANT: All sample schemes are strictly marked is_demo_sample = true and contain ZERO real user accounts or credentials.

BEGIN;

-- ============================================================================
-- 1. Farmer Need Categories (11 Stitch UI Categories + Farmer Welfare)
-- ============================================================================
INSERT INTO public.scheme_categories (code, icon, sort_order, name_en, name_te, name_hi, desc_en, desc_te, desc_hi)
VALUES
  ('financial_assistance', 'Wallet', 1, 'Financial Assistance', 'ఆర్థిక సహాయం', 'वित्तीय सहायता',
   'Direct seasonal income & input support', 'సీజనల్ ఆదాయం & పెట్టుబడి సహాయం', 'प्रत्यक्ष मौसमी आय व इनपुट सहायता'),
  ('crop_insurance', 'ShieldCheck', 2, 'Crop Insurance', 'పంట బీమా', 'फसल बीमा',
   'Protection against weather & yield loss', 'వాతావరణం & దిగుబడి నష్టాల నుండి రక్షణ', 'मौसम व उपज नुकसान से सुरक्षा'),
  ('crop_development', 'Sprout', 3, 'Crop Development', 'పంట అభివృద్ధి', 'फसल विकास',
   'Horticulture, pulses & yield programs', 'ఉద్యానవన, పప్పుధాన్యాలు & దిగుబడి పథకాలు', 'बागवानी, दलहन और उपज कार्यक्रम'),
  ('irrigation_water', 'Droplets', 4, 'Irrigation & Water', 'నీటిపారుదల & నీరు', 'सिंचाई और जल',
   'Drip, sprinkler & farm pond subsidies', 'డ్రిప్, స్ప్రింక్లర్ & ఫామ్ పాండ్ సబ్సిడీలు', 'ड्रिप, स्प्रिंकलर और खेत तालाब सब्सिडी'),
  ('seeds_fertilizers', 'Wheat', 5, 'Seeds & Fertilizers', 'విత్తనాలు & ఎరువులు', 'बीज और उर्वरक',
   'Subsidized certified seeds & nutrients', 'సబ్సిడీపై నాణ్యమైన విత్తనాలు & ఎరువులు', 'सब्सिडी वाले प्रमाणित बीज और पोषक तत्व'),
  ('agricultural_equipment', 'Tractor', 6, 'Agricultural Equipment', 'వ్యవసాయ యంత్రాలు', 'कृषि उपकरण',
   'Tractors, sprayers & custom hiring', 'ట్రాక్టర్లు, స్ప్రేయర్లు & కస్టమ్ హైరింగ్', 'ट्रैक्टर, स्प्रेयर और कस्टम हायरिंग'),
  ('loans_subsidies', 'Landmark', 7, 'Loans & Subsidies', 'రుణాలు & సబ్సిడీలు', 'ऋण और सब्सिडी',
   'Low-interest crop credit & interest relief', 'తక్కువ వడ్డీ పంట రుణాలు & వడ్డీ రాయితీ', 'कम ब्याज फसल ऋण और ब्याज राहत'),
  ('disaster_relief', 'TriangleAlert', 8, 'Disaster Relief', 'విపత్తు సహాయం', 'आपदा राहत',
   'Flood, cyclone & drought crop aid', 'వరద, తుఫాను & కరువు పంట నష్ట పరిహారం', 'बाढ़, चक्रवात और सूखा फसल सहायता'),
  ('soil_health', 'Leaf', 9, 'Soil Health', 'నేల ఆరోగ్యం', 'मृदा स्वास्थ्य',
   'Soil testing & organic farming support', 'భూసార పరీక్షలు & సేంద్రియ వ్యవసాయ సహాయం', 'मृदा परीक्षण व जैविक खेती सहायता'),
  ('market_procurement', 'Store', 10, 'Market & Procurement', 'మార్కెట్ & కొనుగోలు', 'बाजार और खरीद',
   'MSP centers, storage & fair selling', 'MSP కేంద్రాలు, గిడ్డంగులు & గిట్టుబాటు ధర', 'MSP केंद्र, भंडारण और उचित बिक्री'),
  ('farmer_training', 'GraduationCap', 11, 'Farmer Training', 'రైతు శిక్షణ', 'किसान प्रशिक्षण',
   'Field workshops & modern methods', 'క్షేత్రస్థాయి శిక్షణ & ఆధునిక పద్ధతులు', 'क्षेत्रीय कार्यशालाएं व आधुनिक तरीके'),
  ('farmer_welfare', 'HeartHandshake', 12, 'Farmer Welfare', 'రైతు సంక్షేమం', 'किसान कल्याण',
   'Pension, family security & allied welfare', 'పెన్షన్, కుటుంబ భద్రత & సంక్షేమ పథకాలు', 'पेंशन, पारिवारिक सुरक्षा और कल्याण')
ON CONFLICT (code) DO UPDATE SET
  icon = EXCLUDED.icon,
  sort_order = EXCLUDED.sort_order,
  name_en = EXCLUDED.name_en,
  name_te = EXCLUDED.name_te,
  name_hi = EXCLUDED.name_hi,
  desc_en = EXCLUDED.desc_en,
  desc_te = EXCLUDED.desc_te,
  desc_hi = EXCLUDED.desc_hi;

-- ============================================================================
-- 2. Indian States (Extensible Catalog)
-- ============================================================================
INSERT INTO public.scheme_states (code, name_en, name_te, name_hi, is_active)
VALUES
  ('AP', 'Andhra Pradesh', 'ఆంధ్రప్రదేశ్', 'आंध्र प्रदेश', true),
  ('TG', 'Telangana', 'తెలంగాణ', 'तेलंगाना', true),
  ('KA', 'Karnataka', 'కర్ణాటక', 'कर्नाटक', true),
  ('TN', 'Tamil Nadu', 'తమిళనాడు', 'तमिलनाडु', true),
  ('OD', 'Odisha', 'ఒడిశా', 'ओडिशा', true),
  ('ALL', 'All India (Central Schemes)', 'భారతదేశం అంతటా (కేంద్ర పథకాలు)', 'संपूर्ण भारत (केंद्रीय योजनाएं)', true)
ON CONFLICT (code) DO UPDATE SET
  name_en = EXCLUDED.name_en,
  name_te = EXCLUDED.name_te,
  name_hi = EXCLUDED.name_hi,
  is_active = EXCLUDED.is_active;

-- ============================================================================
-- 3. All 26 Andhra Pradesh Districts + Sample Neighboring State Districts
-- ============================================================================
WITH st AS (
  SELECT id, code FROM public.scheme_states
)
INSERT INTO public.scheme_districts (state_id, code, name_en, name_te, name_hi, is_active)
SELECT st.id, d.code, d.name_en, d.name_te, d.name_hi, true
FROM (
  VALUES
    ('AP', 'ASR', 'Alluri Sitharama Raju', 'అల్లూరి సీతారామరాజు', 'अल्लूरी सीताराम राजू'),
    ('AP', 'ANP', 'Anakapalli', 'అనకాపల్లి', 'अनकापल्ली'),
    ('AP', 'ATP', 'Anantapuramu', 'అనంతపురం', 'अनंतपुरम'),
    ('AP', 'ANY', 'Annamayya', 'అన్నమయ్య', 'अन्नमय्या'),
    ('AP', 'BPT', 'Bapatla', 'బాపట్ల', 'बापटला'),
    ('AP', 'CTR', 'Chittoor', 'చిత్తూరు', 'चित्तूर'),
    ('AP', 'KNS', 'Dr. B. R. Ambedkar Konaseema', 'డా. బి.ఆర్. అంబేద్కర్ కోనసీమ', 'डॉ. बी. आर. अम्बेडकर कोनसीमा'),
    ('AP', 'EG',  'East Godavari', 'తూర్పు గోదావరి', 'पूर्वी गोदावरी'),
    ('AP', 'ELR', 'Eluru', 'ఏలూరు', 'एलुरु'),
    ('AP', 'GNT', 'Guntur', 'గుంటూరు', 'गुंटूर'),
    ('AP', 'KKD', 'Kakinada', 'కాకినాడ', 'काकीनाडा'),
    ('AP', 'KRS', 'Krishna', 'కృష్ణా', 'कृष्णा'),
    ('AP', 'KNL', 'Kurnool', 'కర్నూలు', 'कुरनूल'),
    ('AP', 'NDL', 'Nandyal', 'నంద్యాల', 'नंद्याल'),
    ('AP', 'NTR', 'NTR', 'ఎన్టీఆర్', 'एनटीआर'),
    ('AP', 'PLN', 'Palnadu', 'పల్నాడు', 'पलनाडु'),
    ('AP', 'PMM', 'Parvathipuram Manyam', 'పార్వతీపురం మన్యం', 'पार्वतीपुरम मान्यम'),
    ('AP', 'PKM', 'Prakasam', 'ప్రకాశం', 'प्रकाशम'),
    ('AP', 'NLR', 'Sri Potti Sriramulu Nellore', 'శ్రీ పొట్టి శ్రీరాములు నెల్లూరు', 'श्री पोट्टी श्रीरामुलु नेल्लोर'),
    ('AP', 'SSS', 'Sri Sathya Sai', 'శ్రీ సత్యసాయి', 'श्री सत्य साईं'),
    ('AP', 'SKL', 'Srikakulam', 'శ్రీకాకుళం', 'श्रीकाकुलम'),
    ('AP', 'TPT', 'Tirupati', 'తిరుపతి', 'तिरुपति'),
    ('AP', 'VSP', 'Visakhapatnam', 'విశాఖపట్నం', 'विशाखापत्तनम'),
    ('AP', 'VZM', 'Vizianagaram', 'విజయనగరం', 'विजयनगरम'),
    ('AP', 'WG',  'West Godavari', 'పశ్చిమ గోదావరి', 'पश्चिम गोदावरी'),
    ('AP', 'KDP', 'YSR Kadapa', 'వైఎస్ఆర్ కడప', 'वाईएसआर कडप्पा'),
    ('TG', 'HYD', 'Hyderabad', 'హైదరాబాద్', 'हैदराबाद'),
    ('TG', 'KHM', 'Khammam', 'ఖమ్మం', 'खम्मम'),
    ('TG', 'NLG', 'Nalgonda', 'నల్గొండ', 'नलगोंडा'),
    ('TG', 'WGL', 'Warangal', 'వరంగల్', 'वारंगल'),
    ('TG', 'NZB', 'Nizamabad', 'నిజామాబాద్', 'निजामाबाद'),
    ('KA', 'BLR', 'Bengaluru Rural', 'బెంగళూరు గ్రామీణ', 'बेंगलुरु ग्रामीण'),
    ('KA', 'MYS', 'Mysuru', 'మైసూరు', 'मैसूर'),
    ('KA', 'BLY', 'Ballari', 'బళ్లారి', 'बल्लारी'),
    ('TN', 'TNJ', 'Thanjavur', 'తంజావూరు', 'तंजावुर'),
    ('TN', 'CBE', 'Coimbatore', 'కోయంబత్తూరు', 'कोयंबटूर'),
    ('TN', 'MDU', 'Madurai', 'మధురై', 'मदुरै'),
    ('OD', 'CTC', 'Cuttack', 'కటక్', 'कटक'),
    ('OD', 'PRI', 'Puri', 'పూరి', 'पुरी')
) AS d(state_code, code, name_en, name_te, name_hi)
JOIN st ON st.code = d.state_code
ON CONFLICT (code) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  name_en = EXCLUDED.name_en,
  name_te = EXCLUDED.name_te,
  name_hi = EXCLUDED.name_hi,
  is_active = true;

-- ============================================================================
-- 4. Official Government Source Registry (7 Authoritative Sources)
-- ============================================================================
INSERT INTO public.government_sources (
  name,
  domain,
  base_url,
  source_type,
  categories,
  connector_key,
  reliability_tier,
  fetch_frequency_hours,
  api_config_ref,
  is_enabled
)
VALUES
  (
    'MyScheme National Portal',
    'myscheme.gov.in',
    'https://www.myscheme.gov.in',
    'portal',
    ARRAY['financial_assistance', 'crop_insurance', 'loans_subsidies', 'irrigation_water'],
    'myscheme',
    'tier_1_official',
    24,
    'MYSCHEME_API_KEY',
    true
  ),
  (
    'API Setu MyScheme Directory',
    'directory.apisetu.gov.in',
    'https://directory.apisetu.gov.in/api-collection/myscheme',
    'api',
    ARRAY['financial_assistance', 'crop_insurance', 'loans_subsidies', 'soil_health'],
    'api_setu_myscheme',
    'tier_1_official',
    24,
    'API_SETU_API_KEY,API_SETU_CLIENT_ID',
    true
  ),
  (
    'Ministry of Agriculture & Farmers Welfare',
    'agriwelfare.gov.in',
    'https://agriwelfare.gov.in',
    'portal',
    ARRAY['financial_assistance', 'crop_insurance', 'soil_health', 'agricultural_equipment'],
    'central_agri',
    'tier_1_official',
    12,
    NULL,
    true
  ),
  (
    'Andhra Pradesh Department of Agriculture',
    'apagriculture.vassarlabs.com',
    'https://apagriculture.vassarlabs.com',
    'portal',
    ARRAY['financial_assistance', 'seeds_fertilizers', 'irrigation_water', 'disaster_relief'],
    'ap_agri',
    'tier_1_official',
    12,
    NULL,
    true
  ),
  (
    'Andhra Pradesh e-Gazette',
    'apegazette.cgg.gov.in',
    'https://apegazette.cgg.gov.in',
    'gazette',
    ARRAY['disaster_relief', 'financial_assistance', 'irrigation_water', 'loans_subsidies'],
    'ap_egazette',
    'tier_1_official',
    24,
    NULL,
    true
  ),
  (
    'Gazette of India',
    'egazette.gov.in',
    'https://egazette.gov.in',
    'gazette',
    ARRAY['financial_assistance', 'crop_insurance', 'loans_subsidies'],
    'india_egazette',
    'tier_1_official',
    24,
    NULL,
    true
  ),
  (
    'Press Information Bureau (Agriculture Releases)',
    'pib.gov.in',
    'https://pib.gov.in',
    'press_release',
    ARRAY['financial_assistance', 'crop_insurance', 'market_procurement', 'disaster_relief'],
    'pib',
    'tier_2_aggregator',
    12,
    NULL,
    true
  )
ON CONFLICT (connector_key) DO UPDATE SET
  name = EXCLUDED.name,
  domain = EXCLUDED.domain,
  base_url = EXCLUDED.base_url,
  source_type = EXCLUDED.source_type,
  categories = EXCLUDED.categories,
  reliability_tier = EXCLUDED.reliability_tier,
  fetch_frequency_hours = EXCLUDED.fetch_frequency_hours,
  api_config_ref = EXCLUDED.api_config_ref,
  is_enabled = EXCLUDED.is_enabled;

-- ============================================================================
-- 5. Verified Agricultural Terminology Glossary (English, Telugu, Hindi)
-- ============================================================================
INSERT INTO public.terminology_glossary (term_key, term_en, term_te, term_hi, context_note, category, is_verified)
VALUES
  ('kharif', 'Kharif Season', 'ఖరీఫ్ సీజన్ (వానాకాలం)', 'खरीफ सीजन (मानसून फसल)',
   'Monsoon cropping season typically from June to October.', 'seasons', true),
  ('rabi', 'Rabi Season', 'రబీ సీజన్ (యాసంగి)', 'रबी सीजन (सर्दियों की फसल)',
   'Winter cropping season typically from October to March.', 'seasons', true),
  ('tenant_farmer', 'Tenant Farmer', 'కౌలు రైతు', 'किरायेदार किसान / बटाईदार',
   'Cultivator farming leased agricultural land (CCRC cardholder in Andhra Pradesh).', 'eligibility', true),
  ('small_marginal_farmer', 'Small & Marginal Farmer', 'చిన్న మరియు సన్నకారు రైతు', 'छोटे और सीमांत किसान',
   'Farmers cultivating up to 2 hectares (5 acres) of agricultural land.', 'eligibility', true),
  ('pattadar_passbook', 'Land Ownership Passbook', 'పట్టాదార్ పాస్‌బుక్', 'भूमि स्वामित्व पासबुक (खतौनी)',
   'Official state landholding record used for scheme verification.', 'documents', true),
  ('rythu_seva_kendra', 'Village Agriculture Support Center (RBK / RSK)', 'రైతు సేవా కేంద్రం (ఆర్‌బీకే)', 'ग्राम कृषि सेवा केंद्र',
   'Local village-level facilitation center for e-Crop booking, seeds, and scheme applications.', 'institutions', true),
  ('dbt', 'Direct Benefit Transfer (DBT)', 'నేరుగా బ్యాంకు ఖాతాలోకి బదిలీ (DBT)', 'प्रत्यक्ष लाभ अंतरण (DBT)',
   'Direct transfer of financial benefits into the farmer''s verified bank account.', 'finance', true),
  ('msp', 'Minimum Support Price (MSP)', 'కనీస మద్దతు ధర (MSP)', 'न्यूनतम समर्थन मूल्य (MSP)',
   'Government-announced procurement floor price protecting farmers from distress sales.', 'market', true),
  ('micro_irrigation', 'Micro-Irrigation (Drip & Sprinkler)', 'సూక్ష్మ నీటిపారుదల (డ్రిప్ & స్ప్రింక్లర్)', 'सूक्ष्म सिंचाई (ड्रिप और स्प्रिंकलर)',
   'Water-saving pressurized irrigation equipment eligible for state/central subsidy.', 'irrigation', true),
  ('soil_health_card', 'Soil Health Card', 'భూసార పరీక్ష కార్డు', 'मृदा स्वास्थ्य कार्ड',
   'Plot-level soil nutrient diagnostic report with recommended fertilizer dosages.', 'soil', true),
  ('crop_loss_72h', '72-Hour Crop Loss Intimation', '72 గంటల్లో పంట నష్టం నివేదిక', '72 घंटे के भीतर फसल नुकसान सूचना',
   'Mandatory localized calamity reporting window under crop insurance schemes.', 'disaster', true),
  ('input_subsidy', 'Input Subsidy', 'పెట్టుబడి రాయితీ (ఇన్‌పుట్ సబ్సిడీ)', 'कृषि आदान (इनपुट) सब्सिडी',
   'Financial relief or subsidy for seeds, fertilizers, and crop restoration after calamity.', 'disaster', true)
ON CONFLICT (term_key) DO UPDATE SET
  term_en = EXCLUDED.term_en,
  term_te = EXCLUDED.term_te,
  term_hi = EXCLUDED.term_hi,
  context_note = EXCLUDED.context_note,
  category = EXCLUDED.category,
  is_verified = EXCLUDED.is_verified;

-- ============================================================================
-- 6. Demonstration Sample Schemes (Clearly flagged is_demo_sample = true)
--    Matches Stitch UI sample cards and frontend demo seed slugs.
-- ============================================================================
INSERT INTO public.schemes (
  id,
  official_name,
  display_name,
  slug,
  government_type,
  implementing_department,
  country,
  is_featured,
  crop_applicability,
  application_method,
  application_url,
  guidelines_url,
  application_start_date,
  application_deadline,
  application_status,
  source_publication_date,
  effective_date,
  last_checked_at,
  last_fetched_at,
  last_verified_at,
  last_content_updated_at,
  verification_status,
  publication_status,
  current_version,
  is_demo_sample
)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'Sample Farmer Input Assistance (Demo)',
    'Sample Farmer Input Assistance',
    'sample-farmer-input-assistance',
    'state',
    'Department of Agriculture, Govt. of Andhra Pradesh (Sample)',
    'IN',
    true,
    ARRAY['Paddy', 'Cotton', 'Maize', 'Groundnut'],
    'csc_rythu_bharosa_kendra',
    'https://apagriculture.vassarlabs.com/',
    'https://apagriculture.vassarlabs.com/',
    '2026-06-01',
    '2026-12-31',
    'applications_open',
    '2026-05-15',
    '2026-06-01',
    '2026-12-12T08:00:00Z',
    '2026-12-12T08:00:00Z',
    '2026-12-12T08:00:00Z',
    '2026-12-12T08:00:00Z',
    'verified',
    'published',
    1,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Sample Crop Insurance Shield (Demo)',
    'Sample Crop Insurance Shield',
    'sample-crop-insurance-shield',
    'central',
    'Ministry of Agriculture & Farmers Welfare (Sample)',
    'IN',
    true,
    ARRAY['Paddy', 'Maize', 'Pulses', 'Chilli', 'Groundnut'],
    'hybrid',
    'https://pmfby.gov.in/',
    'https://agriwelfare.gov.in/',
    '2026-06-15',
    '2026-12-31',
    'applications_open',
    '2026-06-01',
    '2026-06-15',
    '2026-12-12T08:00:00Z',
    '2026-12-12T08:00:00Z',
    '2026-12-12T08:00:00Z',
    '2026-12-10T08:00:00Z',
    'verified',
    'published',
    1,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'Sample Micro-Irrigation Subsidy (Demo)',
    'Sample Micro-Irrigation Subsidy',
    'sample-micro-irrigation-subsidy',
    'state',
    'AP Micro Irrigation Project (Sample)',
    'IN',
    true,
    ARRAY['Horticulture', 'Vegetables', 'Cotton', 'Groundnut'],
    'online',
    'https://apagriculture.vassarlabs.com/',
    'https://apegazette.cgg.gov.in/',
    '2026-05-01',
    NULL,
    'verification_required',
    '2026-04-20',
    '2026-05-01',
    '2026-12-12T08:00:00Z',
    '2026-12-12T08:00:00Z',
    '2026-12-01T08:00:00Z',
    '2026-12-03T08:00:00Z',
    'pending_review',
    'published',
    1,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'Sample Rabi Certified Seed Distribution (Demo)',
    'Sample Rabi Certified Seed Distribution',
    'sample-rabi-certified-seed-distribution',
    'state',
    'AP Seeds Development Corporation (Sample)',
    'IN',
    false,
    ARRAY['Pulses', 'Groundnut', 'Paddy'],
    'csc_rythu_bharosa_kendra',
    'https://apagriculture.vassarlabs.com/',
    'https://apagriculture.vassarlabs.com/',
    '2026-10-15',
    '2026-12-31',
    'applications_open',
    '2026-10-01',
    '2026-10-15',
    '2026-12-12T08:00:00Z',
    '2026-12-12T08:00:00Z',
    '2026-12-12T08:00:00Z',
    '2026-12-12T08:00:00Z',
    'verified',
    'published',
    1,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'Sample Village Soil Testing Camp (Demo)',
    'Sample Village Soil Testing Camp',
    'sample-village-soil-testing-camp',
    'central',
    'Soil Health Card Program (Sample)',
    'IN',
    false,
    ARRAY['All Crops'],
    'offline',
    'https://agriwelfare.gov.in/',
    'https://agriwelfare.gov.in/',
    NULL,
    NULL,
    'continuous',
    '2026-01-15',
    '2026-02-01',
    '2026-12-08T08:00:00Z',
    '2026-12-08T08:00:00Z',
    '2026-12-08T08:00:00Z',
    '2026-12-08T08:00:00Z',
    'verified',
    'published',
    1,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111106',
    'Sample Farm Mechanization Hub Support (Demo)',
    'Sample Farm Mechanization Hub Support',
    'sample-farm-mechanization-hub-support',
    'state',
    'AP Farm Mechanization Wing (Sample)',
    'IN',
    false,
    ARRAY['Paddy', 'Maize', 'Sugarcane'],
    'csc_rythu_bharosa_kendra',
    'https://apagriculture.vassarlabs.com/',
    'https://apagriculture.vassarlabs.com/',
    NULL,
    NULL,
    'upcoming',
    '2026-12-01',
    '2027-01-01',
    '2026-12-03T08:00:00Z',
    '2026-12-03T08:00:00Z',
    '2026-12-03T08:00:00Z',
    '2026-12-03T08:00:00Z',
    'verified',
    'published',
    1,
    true
  )
ON CONFLICT (slug) DO UPDATE SET
  official_name = EXCLUDED.official_name,
  display_name = EXCLUDED.display_name,
  application_status = EXCLUDED.application_status,
  verification_status = EXCLUDED.verification_status,
  publication_status = EXCLUDED.publication_status,
  is_featured = EXCLUDED.is_featured,
  is_demo_sample = true;

-- ============================================================================
-- 7. Demo Scheme Translations (en & te verified; sample hi reviewed/awaiting_review)
-- ============================================================================
INSERT INTO public.scheme_translations (
  scheme_id, language, title, short_description, detailed_description,
  benefits_summary, eligibility_summary, documents_summary, application_steps_summary, translation_status
)
VALUES
  (
    '11111111-1111-4111-8111-111111111101', 'en',
    'Sample Farmer Input Assistance',
    'Seasonal financial support before Kharif and Rabi sowing for registered cultivators.',
    'Demonstration entry illustrating seasonal direct bank transfer input support for small, marginal, and eligible tenant cultivators prior to sowing.',
    'Demonstration seasonal cash transfer to farmer bank account.',
    'Small & marginal landholders or eligible tenant farmers (sample).',
    'Land passbook / tenant card, bank passbook, e-KYC confirmation.',
    'Visit local Rythu Seva Kendra / RBK with land records and bank details for seasonal registration.',
    'verified'
  ),
  (
    '11111111-1111-4111-8111-111111111101', 'te',
    'నమూనా రైతు పెట్టుబడి సహాయం',
    'ఖరీఫ్ మరియు రబీ విత్తనాలకు ముందు నమోదిత రైతులకు సీజనల్ ఆర్థిక సహాయం.',
    'విత్తనాలకు ముందు చిన్న, సన్నకారు మరియు అర్హత గల కౌలు రైతులకు నేరుగా బ్యాంకు ఖాతాలోకి పెట్టుబడి సహాయం అందించే నమూనా పథకం.',
    'రైతు బ్యాంకు ఖాతాలోకి సీజనల్ నగదు బదిలీ (నమూనా).',
    'చిన్న & సన్నకారు రైతులు లేదా అర్హత గల కౌలు రైతులు (నమూనా).',
    'భూమి పాస్‌బుక్, బ్యాంకు ఖాతా వివరాలు, ఈ-కేవైసీ.',
    'సమీప రైతు సేవా కేంద్రంలో భూమి పత్రాలతో నమోదు చేసుకోండి.',
    'verified'
  ),
  (
    '11111111-1111-4111-8111-111111111101', 'hi',
    'नमूना किसान इनपुट सहायता',
    'खरीफ और रबी बुवाई से पहले पंजीकृत किसानों के लिए मौसमी वित्तीय सहायता।',
    'बुवाई से पहले छोटे, सीमांत और पात्र किरायेदार किसानों को सीधे बैंक खाते में सहायता का उदाहरण।',
    'किसान के बैंक खाते में मौसमी नकद हस्तांतरण (नमूना)।',
    'छोटे और सीमांत भूमिधारक या पात्र किरायेदार किसान (नमूना)।',
    'भूमि रिकॉर्ड, बैंक पासबुक, ई-केवाईसी।',
    'नजदीकी कृषि सेवा केंद्र पर दस्तावेजों के साथ पंजीकरण करें।',
    'reviewed'
  ),
  (
    '11111111-1111-4111-8111-111111111102', 'en',
    'Sample Crop Insurance Shield',
    'Covers notified crops against unseasonal rain, pests, and post-harvest losses.',
    'Demonstration subsidized crop insurance scheme protecting farmers against natural calamities, drought, flood, cyclone, and localized yield loss.',
    'Demonstration subsidized crop insurance coverage per acre.',
    'Farmers growing notified crops in enrolled districts (sample).',
    'Sowing certificate / e-Crop record, bank account, land details.',
    'Enroll through official portal, bank branch, or CSC before season cutoff; report crop loss within 72 hours.',
    'verified'
  ),
  (
    '11111111-1111-4111-8111-111111111102', 'te',
    'నమూనా పంట బీమా రక్షణ',
    'అకాల వర్షాలు, చీడపీడలు మరియు కోత తర్వాత నష్టాల నుండి నోటిఫైడ్ పంటలకు రక్షణ.',
    'ప్రకృతి వైపరీత్యాలు, కరువు, వరదలు మరియు తుఫాన్ల నుండి రైతులను రక్షించే నమూనా సబ్సిడీ పంట బీమా పథకం.',
    'ఎకరాకు సబ్సిడీ పంట బీమా కవరేజ్ (నమూనా).',
    'నోటిఫైడ్ జిల్లాల్లో పంటలు సాగు చేసే రైతులు (నమూనా).',
    'విత్తన ధృవీకరణ పత్రం, బ్యాంకు ఖాతా, భూమి వివరాలు.',
    'గడువుకు ముందు నమోదు చేసుకోండి; నష్టం జరిగితే 72 గంటల్లో నివేదించండి.',
    'verified'
  ),
  (
    '11111111-1111-4111-8111-111111111103', 'en',
    'Sample Micro-Irrigation Subsidy',
    'Financial support to install drip and sprinkler irrigation systems on farmland.',
    'Demonstration water-conservation subsidy supporting drip and sprinkler hardware installation for eligible small and marginal farmers.',
    'Demonstration equipment subsidy for water-saving irrigation.',
    'Small & marginal farmers with valid land & water source records (sample).',
    'Land ownership record, borewell/water source declaration, vendor quotation.',
    'Apply online or via horticulture officer; verify district budget window availability.',
    'verified'
  ),
  (
    '11111111-1111-4111-8111-111111111103', 'te',
    'నమూనా సూక్ష్మ నీటిపారుదల సబ్సిడీ',
    'వ్యవసాయ భూముల్లో డ్రిప్ మరియు స్ప్రింక్లర్ పరికరాల ఏర్పాటుకు ఆర్థిక సాయం.',
    'చిన్న మరియు సన్నకారు రైతుల కోసం నీటి ఆదా చేసే డ్రిప్, స్ప్రింక్లర్ వ్యవస్థల ఏర్పాటుకు నమూనా రాయితీ.',
    'నీటి ఆదా పరికరాలపై సబ్సిడీ సహాయం (నమూనా).',
    'చెల్లుబాటు అయ్యే భూమి మరియు నీటి వనరుల పత్రాలు గల చిన్న, సన్నకారు రైతులు (నమూనా).',
    'భూమి రికార్డు, బోరు/నీటి వనరు ధృవీకరణ, కొటేషన్.',
    'ఆన్‌లైన్‌లో లేదా ఉద్యానవన అధికారి ద్వారా దరఖాస్తు చేయండి.',
    'verified'
  ),
  (
    '11111111-1111-4111-8111-111111111104', 'en',
    'Sample Rabi Certified Seed Distribution',
    'Subsidized certified Rabi pulse and oilseed distribution at local centers.',
    'Demonstration entry for seasonal subsidized certified seed supply.',
    'Subsidized seed pricing (sample).',
    'Cultivating farmers registered with local agriculture center.',
    'Farmer ID and landholding record.',
    'Indent seed requirement at RBK before seasonal deadline.',
    'verified'
  ),
  (
    '11111111-1111-4111-8111-111111111105', 'en',
    'Sample Village Soil Testing Camp',
    'Free soil sample nutrient analysis and fertilizer dosage card.',
    'Demonstration entry for periodic soil health testing and advisory.',
    'Free soil testing and crop-wise nutrient advisory.',
    'All cultivating farmers.',
    'Plot survey number and contact details.',
    'Submit soil sample at village testing camp.',
    'verified'
  ),
  (
    '11111111-1111-4111-8111-111111111106', 'en',
    'Sample Farm Mechanization Hub Support',
    'Custom hiring center equipment access and subsidy for farmer groups.',
    'Demonstration entry for tractor, harvester, and sprayer subsidies.',
    'Subsidized equipment rental & FPO purchase support.',
    'Registered farmer groups (FPOs) and eligible individual farmers.',
    'FPO registration or landholding proof.',
    'Submit equipment request through district agriculture office.',
    'verified'
  )
ON CONFLICT (scheme_id, language) DO UPDATE SET
  title = EXCLUDED.title,
  short_description = EXCLUDED.short_description,
  detailed_description = EXCLUDED.detailed_description,
  benefits_summary = EXCLUDED.benefits_summary,
  eligibility_summary = EXCLUDED.eligibility_summary,
  documents_summary = EXCLUDED.documents_summary,
  application_steps_summary = EXCLUDED.application_steps_summary,
  translation_status = EXCLUDED.translation_status;

-- ============================================================================
-- 8. Category, State & District Links for Demo Schemes
-- ============================================================================
INSERT INTO public.scheme_category_links (scheme_id, category_id, is_primary)
SELECT m.scheme_id, c.id, m.is_primary
FROM (
  VALUES
    ('11111111-1111-4111-8111-111111111101'::uuid, 'financial_assistance', true),
    ('11111111-1111-4111-8111-111111111102'::uuid, 'crop_insurance', true),
    ('11111111-1111-4111-8111-111111111102'::uuid, 'disaster_relief', false),
    ('11111111-1111-4111-8111-111111111103'::uuid, 'irrigation_water', true),
    ('11111111-1111-4111-8111-111111111103'::uuid, 'agricultural_equipment', false),
    ('11111111-1111-4111-8111-111111111104'::uuid, 'seeds_fertilizers', true),
    ('11111111-1111-4111-8111-111111111105'::uuid, 'soil_health', true),
    ('11111111-1111-4111-8111-111111111106'::uuid, 'agricultural_equipment', true)
) AS m(scheme_id, cat_code, is_primary)
JOIN public.scheme_categories c ON c.code = m.cat_code
ON CONFLICT (scheme_id, category_id) DO NOTHING;

INSERT INTO public.scheme_state_links (scheme_id, state_id)
SELECT m.scheme_id, s.id
FROM (
  VALUES
    ('11111111-1111-4111-8111-111111111101'::uuid, 'AP'),
    ('11111111-1111-4111-8111-111111111102'::uuid, 'ALL'),
    ('11111111-1111-4111-8111-111111111102'::uuid, 'AP'),
    ('11111111-1111-4111-8111-111111111103'::uuid, 'AP'),
    ('11111111-1111-4111-8111-111111111104'::uuid, 'AP'),
    ('11111111-1111-4111-8111-111111111105'::uuid, 'ALL'),
    ('11111111-1111-4111-8111-111111111105'::uuid, 'AP'),
    ('11111111-1111-4111-8111-111111111106'::uuid, 'AP')
) AS m(scheme_id, state_code)
JOIN public.scheme_states s ON s.code = m.state_code
ON CONFLICT (scheme_id, state_id) DO NOTHING;

INSERT INTO public.scheme_district_links (scheme_id, district_id)
SELECT m.scheme_id, d.id
FROM (
  VALUES
    ('11111111-1111-4111-8111-111111111101'::uuid, 'KKD'),
    ('11111111-1111-4111-8111-111111111101'::uuid, 'EG'),
    ('11111111-1111-4111-8111-111111111101'::uuid, 'WG'),
    ('11111111-1111-4111-8111-111111111101'::uuid, 'GNT'),
    ('11111111-1111-4111-8111-111111111103'::uuid, 'ATP'),
    ('11111111-1111-4111-8111-111111111103'::uuid, 'KNL'),
    ('11111111-1111-4111-8111-111111111103'::uuid, 'KKD')
) AS m(scheme_id, dist_code)
JOIN public.scheme_districts d ON d.code = m.dist_code
ON CONFLICT (scheme_id, district_id) DO NOTHING;

-- ============================================================================
-- 9. Benefits, Eligibility Rules, Documents, Steps, FAQs & Evidence for Demo Schemes
-- ============================================================================
INSERT INTO public.scheme_benefits (id, scheme_id, benefit_type, amount_min, amount_max, currency, frequency, description_en, description_te, description_hi, sort_order)
VALUES
  ('21111111-1111-4111-8111-111111111101', '11111111-1111-4111-8111-111111111101', 'cash_transfer', 4000, 13500, 'INR', 'Annual (installments)',
   'Demonstration seasonal cash transfer to farmer bank account.', 'రైతు బ్యాంకు ఖాతాలోకి సీజనల్ నగదు బదిలీ (నమూనా).', 'किसान बैंक खाते में मौसमी नकद सहायता (नमूना)।', 1),
  ('21111111-1111-4111-8111-111111111102', '11111111-1111-4111-8111-111111111102', 'insurance_cover', 15000, 60000, 'INR', 'Per crop season',
   'Demonstration subsidized crop insurance coverage per acre.', 'ఎకరాకు సబ్సిడీ పంట బీమా కవరేజ్ (నమూనా).', 'प्रति एकड़ सब्सिडी वाली फसल बीमा सुरक्षा (नमूना)।', 1),
  ('21111111-1111-4111-8111-111111111103', '11111111-1111-4111-8111-111111111103', 'subsidy', 20000, 90000, 'INR', 'One-time per 5 years',
   'Demonstration equipment subsidy for water-saving irrigation.', 'నీటి ఆదా పరికరాలపై సబ్సిడీ సహాయం (నమూనా).', 'जल-बचत सिंचाई उपकरण सब्सिडी (नमूना)।', 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.scheme_eligibility_rules (id, scheme_id, rule_key, operator, expected_value, is_mandatory, description_en, description_te, description_hi, sort_order)
VALUES
  ('31111111-1111-4111-8111-111111111101', '11111111-1111-4111-8111-111111111101', 'state_code', 'in', '["AP"]'::jsonb, true,
   'Resident cultivator in Andhra Pradesh.', 'ఆంధ్రప్రదేశ్‌లో సాగు చేసే రైతు అయి ఉండాలి.', 'आंध्र प्रदेश के निवासी किसान होने चाहिए।', 1),
  ('31111111-1111-4111-8111-111111111102', '11111111-1111-4111-8111-111111111101', 'farmer_category', 'in', '["marginal","small","tenant"]'::jsonb, true,
   'Small, marginal, or registered tenant cultivator.', 'చిన్న, సన్నకారు లేదా నమోదిత కౌలు రైతు.', 'छोटे, सीमांत या पंजीकृत किरायेदार किसान।', 2),
  ('31111111-1111-4111-8111-111111111103', '11111111-1111-4111-8111-111111111102', 'has_bank_account', 'boolean', 'true'::jsonb, true,
   'Active bank account for claim settlement.', 'బీమా క్లెయిమ్ కోసం యాక్టివ్ బ్యాంకు ఖాతా అవసరం.', 'दावा निपटान के लिए सक्रिय बैंक खाता आवश्यक है।', 1),
  ('31111111-1111-4111-8111-111111111104', '11111111-1111-4111-8111-111111111103', 'landholding_acres', 'lte', '5'::jsonb, false,
   'Higher subsidy tier for landholdings up to 5 acres.', '5 ఎకరాల వరకు భూమి ఉన్న రైతులకు అధిక రాయితీ.', '5 एकड़ तक की भूमि वाले किसानों के लिए उच्च सब्सिडी।', 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.scheme_documents (scheme_id, doc_code, is_mandatory, name_en, name_te, name_hi, sort_order)
VALUES
  ('11111111-1111-4111-8111-111111111101', 'LAND_RECORD', true, 'Pattadar Passbook / Cultivating Tenant Card', 'పట్టాదార్ పాస్‌బుక్ / కౌలు రైతు కార్డు', 'भूमि स्वामित्व पासबुक / किरायेदार कार्ड', 1),
  ('11111111-1111-4111-8111-111111111101', 'BANK_PASSBOOK', true, 'Active Bank Account Linked for DBT', 'DBT లింక్ చేయబడిన బ్యాంకు ఖాతా', 'डीबीटी से जुड़ा सक्रिय बैंक खाता', 2),
  ('11111111-1111-4111-8111-111111111102', 'SOWING_CERT', true, 'Crop Sowing Certificate / e-Crop Entry', 'పంట సాగు ధృవీకరణ పత్రం / ఈ-క్రాప్ నమోదు', 'फसल बुवाई प्रमाणपत्र / ई-फसल प्रविष्टि', 1),
  ('11111111-1111-4111-8111-111111111103', 'WATER_SOURCE_DECL', true, 'Land Ownership & Water Source Declaration', 'భూమి మరియు నీటి వనరుల ధృవీకరణ', 'भूमि स्वामित्व और जल स्रोत घोषणा', 1)
ON CONFLICT (scheme_id, doc_code) DO NOTHING;

INSERT INTO public.scheme_application_steps (scheme_id, step_number, title_en, title_te, title_hi, instruction_en, instruction_te, instruction_hi)
VALUES
  ('11111111-1111-4111-8111-111111111101', 1, 'Verify Land & Crop Entry', 'భూమి మరియు పంట వివరాల పరిశీలన', 'भूमि और फसल विवरण सत्यापित करें',
   'Confirm land survey details and e-Crop registration at the village secretariat / RBK.',
   'గ్రామ సచివాలయం / రైతు సేవా కేంద్రంలో భూమి సర్వే మరియు ఈ-క్రాప్ వివరాలు ధృవీకరించుకోండి.',
   'ग्राम कृषि केंद्र पर भूमि सर्वेक्षण और ई-फसल पंजीकरण की पुष्टि करें।'),
  ('11111111-1111-4111-8111-111111111102', 1, 'Report Crop Damage Within 72 Hours', '72 గంటల్లో పంట నష్టం నివేదించండి', '72 घंटे के भीतर फसल नुकसान की रिपोर्ट करें',
   'In case of flood, cyclone, or hailstorm, submit claim intimation within 72 hours via the official portal or helpline.',
   'వరదలు, తుఫాను లేదా వడగండ్ల నష్టం జరిగితే 72 గంటల్లో పోర్టల్ లేదా హెల్ప్‌లైన్ ద్వారా తెలియజేయండి.',
   'बाढ़ या चक्रवात से नुकसान होने पर 72 घंटे के भीतर पोर्टल या हेल्पलाइन पर सूचना दें।')
ON CONFLICT (scheme_id, step_number) DO NOTHING;

INSERT INTO public.scheme_faqs (id, scheme_id, question_en, question_te, question_hi, answer_en, answer_te, answer_hi, sort_order)
VALUES
  ('41111111-1111-4111-8111-111111111101', '11111111-1111-4111-8111-111111111101',
   'Can tenant farmers apply under this demonstration entry?',
   'కౌలు రైతులు ఈ నమూనా పథకానికి దరఖాస్తు చేయవచ్చా?',
   'क्या किरायेदार किसान इस नमूना योजना के लिए आवेदन कर सकते हैं?',
   'Yes, cultivating tenants holding a valid Crop Cultivator Rights Card (CCRC) are included in the sample criteria.',
   'అవును, చెల్లుబాటు అయ్యే సీసీఆర్సీ (CCRC) కార్డు ఉన్న కౌలు రైతులు అర్హులు.',
   'हां, वैध खेती अधिकार कार्ड वाले किरायेदार किसान पात्र हैं।', 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.scheme_source_evidence (id, scheme_id, source_id, source_url, document_title, content_hash, published_at, fetched_at, verified_at, excerpt)
SELECT
  ev.id,
  ev.scheme_id,
  gs.id,
  ev.source_url,
  ev.document_title,
  ev.content_hash,
  ev.published_at,
  ev.fetched_at,
  ev.verified_at,
  ev.excerpt
FROM (
  VALUES
    ('51111111-1111-4111-8111-111111111101'::uuid, '11111111-1111-4111-8111-111111111101'::uuid, 'ap_agri',
     'https://apagriculture.vassarlabs.com/', 'Sample Kharif Input Subsidy Guidelines (Demo Reference)',
     'demo-sha256-sample-1', '2026-05-15T00:00:00Z'::timestamptz, '2026-12-12T08:00:00Z'::timestamptz, '2026-12-12T08:00:00Z'::timestamptz,
     'Demonstration evidence record reflecting Stitch UI sample card.'),
    ('51111111-1111-4111-8111-111111111102'::uuid, '11111111-1111-4111-8111-111111111102'::uuid, 'central_agri',
     'https://agriwelfare.gov.in/', 'Sample Crop Insurance Operational Guidelines (Demo Reference)',
     'demo-sha256-sample-2', '2026-06-01T00:00:00Z'::timestamptz, '2026-12-12T08:00:00Z'::timestamptz, '2026-12-12T08:00:00Z'::timestamptz,
     'Demonstration evidence record reflecting Stitch UI sample card.')
) AS ev(id, scheme_id, connector_key, source_url, document_title, content_hash, published_at, fetched_at, verified_at, excerpt)
JOIN public.government_sources gs ON gs.connector_key = ev.connector_key
ON CONFLICT (id) DO NOTHING;

-- Sample pending update item for admin moderation queue demonstration
INSERT INTO public.detected_updates (
  id, scheme_id, source_id, source_url, source_published_at, detected_at,
  field_name, previous_value, new_value, diff_summary,
  confidence_score, is_material_change, recommendation, review_status
)
SELECT
  '61111111-1111-4111-8111-111111111101'::uuid,
  '11111111-1111-4111-8111-111111111103'::uuid,
  gs.id,
  'https://apagriculture.vassarlabs.com/',
  '2026-12-11T00:00:00Z'::timestamptz,
  '2026-12-12T08:45:00Z'::timestamptz,
  'application_status',
  '"applications_open"'::jsonb,
  '"verification_required"'::jsonb,
  'District allocation circular updated for Rabi micro-irrigation quota (sample review item).',
  0.880,
  true,
  'admin_review_required',
  'pending'
FROM public.government_sources gs
WHERE gs.connector_key = 'ap_agri'
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.pending_updates (id, detected_update_id, priority, reviewer_notes, status)
VALUES (
  '71111111-1111-4111-8111-111111111101'::uuid,
  '61111111-1111-4111-8111-111111111101'::uuid,
  'high',
  'Verify district horticulture allocation circular before re-opening status.',
  'pending'
)
ON CONFLICT (detected_update_id) DO NOTHING;

COMMIT;
