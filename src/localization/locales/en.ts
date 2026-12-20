import type { TranslationDictionary } from '../types';

export const en: TranslationDictionary = {
  brand: {
    name: 'Rythu Sahayam',
    teluguName: 'రైతు సహాయం',
    subtitle: 'రైతు సహాయం • Farmer Support',
    tagline: 'Government Schemes Made Simple for Every Farmer.',
  },
  nav: {
    home: 'Home',
    exploreSchemes: 'Explore Schemes',
    checkEligibility: 'Check Eligibility',
    disasterAssistance: 'Disaster Assistance',
    howToApply: 'How to Apply',
    aboutUs: 'About Us',
    findSchemes: 'Find Schemes',
    searchPlaceholder: 'Search for schemes, benefits, crop support...',
    account: 'Account',
    signIn: 'Sign In',
    register: 'Register',
    dashboard: 'My Dashboard',
    savedSchemes: 'Saved Schemes',
    profile: 'Farmer Profile',
    adminPortal: 'Admin Portal',
    signOut: 'Sign Out',
    menuOpen: 'Open navigation menu',
    menuClose: 'Close navigation menu',
  },
  common: {
    loading: 'Loading...',
    errorTitle: 'Something went wrong',
    retry: 'Try Again',
    emptyTitle: 'No matching records found',
    emptyDescription:
      'Try adjusting your search keywords, state, or district filter.',
    viewDetails: 'View Details',
    back: 'Back',
    next: 'Next',
    previous: 'Previous',
    save: 'Save Scheme',
    saved: 'Saved',
    cancel: 'Cancel',
    confirm: 'Confirm',
    close: 'Close',
    search: 'Search',
    filter: 'Filter',
    clearFilters: 'Clear Filters',
    state: 'State',
    district: 'District',
    allIndia: 'All India',
    demoBannerTitle: 'Demonstration Mode',
    demoBannerText:
      'Showing sample illustrative scheme entries stored locally. Switch VITE_APP_MODE=production with verified Supabase credentials for live records.',
    productionMisconfiguredText:
      'Production mode was requested without Supabase keys; safely running in fallback demonstration mode.',
    languageLabel: 'Select language',
    skipToContent: 'Skip to main content',
    pageOf: 'Page {{page}} of {{totalPages}}',
    all: 'All',
    viewAll: 'View All',
    edit: 'Edit',
    delete: 'Delete',
    submit: 'Submit',
    reset: 'Reset',
    yes: 'Yes',
    voiceSearch: {
      buttonLabel: 'Voice search',
      stopLabel: 'Stop listening',
      listeningPrefix: 'Listening',
      speakHint:
        'Speak naturally in English, Telugu, or Hindi (short words or a full sentence).',
      voiceLanguageLabel: 'Voice language:',
      permissionDenied:
        'Microphone permission is needed for voice search. Tap "Allow Microphone" or allow it in your browser address bar.',
      speechServiceBlocked:
        'Microphone is connected, but this browser blocks online speech-to-text (e.g. Brave blocks Google speech services). Please try Chrome or type your search.',
      allowAndRetry: 'Allow Microphone',
      noSpeech:
        'No clear speech detected. Tap the microphone and speak close to your phone.',
      unsupported:
        'Voice search is not supported in this browser. Please type your search instead.',
      understoodKeywords: 'Understood topics:',
    },
    no: 'No',
    optional: 'Optional',
    required: 'Required',
    notAvailable: 'Not specified',
    lastUpdated: 'Last updated',
    liveModeLabel: 'Live Supabase',
    selectPlaceholder: 'Select an option',
    applyNow: 'Apply Now',
    officialPortal: 'Official Government Portal',
    copied: 'Copied to clipboard',
  },
  status: {
    applications_open: 'Applications Open',
    upcoming: 'Upcoming Window',
    applications_closed: 'Applications Closed',
    continuous: 'Open Year-Round',
    temporarily_suspended: 'Temporarily Suspended',
    availability_unknown: 'Availability Unknown',
    verification_required: 'Verify Availability',
    verified: 'Verified Source',
    pending_review: 'Pending Verification',
    unverified: 'Unverified',
    outdated: 'May Be Outdated',
    central: 'Central Govt',
    state: 'State Govt',
    joint: 'Central + State',
    demoSample: 'Sample Entry',
    published: 'Published',
    archived: 'Archived',
    draft: 'Draft',
    awaiting_review: 'Awaiting Review',
    reviewed: 'Reviewed',
    translation_verified: 'Verified Translation',
    online: 'Online Portal',
    offline: 'In-Person Office / Camp',
    csc_rythu_bharosa_kendra: 'Rythu Bharosa Kendra / CSC',
    hybrid: 'Online Portal or RBK / CSC',
  },
  translationNotice: {
    fallbackToEnglish:
      '{{lang}} translation is not yet available for this scheme. Showing the English summary instead.',
    awaitingReview:
      'This {{lang}} translation is a draft awaiting verification against official circulars.',
    draftNotice: 'This {{lang}} translation is an unreviewed draft.',
    reviewedNotice:
      'This {{lang}} translation is reviewed and pending final verification.',
    unavailable:
      'Localized summary is currently unavailable; showing core scheme record.',
  },
  footer: {
    platformHeading: 'Platform',
    resourcesHeading: 'Resources',
    disclaimerHeading: 'Disclaimer',
    officialWebsites: 'Government Official Websites',
    contactInfo: 'Contact & Helpdesk Info',
    privacyPolicy: 'Privacy & Data Policy',
    demoDisclaimer:
      'Rythu Sahayam is an informational platform and is not an official government website. Current entries are demonstration samples for evaluation.',
    productionDisclaimer:
      'Rythu Sahayam is an independent agricultural information platform summarizing verified Central and State notifications. Always confirm final terms on official .gov.in portals.',
    copyright: '© {{year}} Rythu Sahayam (రైతు సహాయం). Built for farmers.',
  },
  errors: {
    boundaryTitle: 'Unable to display this section',
    boundaryMessage:
      'An unexpected display error occurred. Your saved data has not been lost.',
    reloadPage: 'Reload Page',
    notFoundTitle: 'Page Not Found',
    notFoundMessage:
      'The page you requested could not be found. Browse active farmer schemes instead.',
    goHome: 'Return Home',
    adminAccessRequiredTitle: 'Administrator Access Required',
    adminAccessRequiredMessage:
      'Your account does not hold Scheme Editor, Admin, or Super Admin permissions.',
    networkError:
      'Could not connect to the service right now. Please check your internet connection and try again.',
    unauthorized: 'Please sign in to access this feature.',
  },
  categories: {
    financial_assistance: {
      title: 'Financial Assistance',
      description: 'Direct seasonal income & input support',
    },
    crop_insurance: {
      title: 'Crop Insurance',
      description: 'Protection against weather & yield loss',
    },
    crop_development: {
      title: 'Crop Development',
      description: 'Horticulture, pulses & yield programs',
    },
    irrigation_water: {
      title: 'Irrigation & Water',
      description: 'Drip, sprinkler & farm pond subsidies',
    },
    seeds_fertilizers: {
      title: 'Seeds & Fertilizers',
      description: 'Subsidized certified seeds & nutrients',
    },
    agricultural_equipment: {
      title: 'Agricultural Equipment',
      description: 'Tractors, sprayers & custom hiring',
    },
    loans_subsidies: {
      title: 'Loans & Subsidies',
      description: 'Low-interest crop credit & interest relief',
    },
    disaster_relief: {
      title: 'Disaster Relief',
      description: 'Flood, cyclone & drought crop aid',
    },
    soil_health: {
      title: 'Soil Health',
      description: 'Soil testing & organic farming support',
    },
    market_procurement: {
      title: 'Market & Procurement',
      description: 'MSP centers, storage & fair selling',
    },
    farmer_training: {
      title: 'Farmer Training',
      description: 'Field workshops & modern methods',
    },
    farmer_welfare: {
      title: 'Farmer Welfare',
      description: 'Pension, family security & allied welfare',
    },
  },
  home: {
    heroBadge: 'Government Schemes Made Simple for Every Farmer',
    heroTitle: 'Every Farmer Deserves to Know Their Benefits.',
    heroSubtitle:
      'Discover government schemes, check your eligibility, and get the support you deserve — all in one place.',
    heroExploreCta: 'Explore Government Schemes',
    heroEligibilityCta: 'Check My Eligibility',
    searchLabel: 'Search schemes, crops, or support',
    searchPlaceholder: 'Search for schemes, benefits, crop support...',
    stateLabel: 'State',
    districtLabel: 'District',
    allDistricts: 'All Districts',
    searchButton: 'Search',
    browseByNeedTitle: 'Browse by Farmer Need',
    browseByNeedSubtitle:
      'Select a category to see Central and Andhra Pradesh support programs.',
    locationPillPrefix: 'Region',
    importantSchemesTitle: 'Important Government Schemes',
    importantSchemesSubtitleDemo:
      'Demonstration entries showing how Central and Andhra Pradesh schemes are summarized clearly.',
    importantSchemesSubtitleLive:
      'Featured Central and State farmer welfare schemes verified against official notifications.',
    mainBenefitLabel: 'Main Benefit:',
    eligibilityLabel: 'Eligibility:',
    recentlyUpdatedTitle: 'Recently Updated Schemes',
    recentlyUpdatedSubtitleDemo:
      'Latest demonstration updates and seasonal registration windows.',
    recentlyUpdatedSubtitleLive:
      'Latest verified circular updates and active registration windows.',
    viewAllSchemes: 'View All Schemes',
    disasterBannerBadge: 'Emergency & Crop Loss Relief',
    disasterBannerTitle: 'Need Help After Crop Loss or Natural Disaster?',
    disasterBannerSubtitle:
      'Find step-by-step guidance on reporting crop damage, required documents, and relief support.',
    disasterBannerCta: 'Explore Disaster Support',
    disasterCards: {
      flood: {
        title: 'Flood Damage Assistance',
        description: 'Inundation assessment & input subsidy relief steps.',
      },
      drought: {
        title: 'Drought-Related Support',
        description: 'Dry-spell relief and contingency seed assistance.',
      },
      cyclone: {
        title: 'Cyclone Damage Assistance',
        description: 'Coastal crop & horticulture damage reporting.',
      },
      cropLoss72h: {
        title: 'Crop Loss & Insurance',
        description: 'Timely claim intimation within 72 hours.',
      },
    },
    howItWorksTitle: 'How Rythu Sahayam Works',
    howItWorksSubtitle:
      'Three simple steps to understand your benefits without confusion.',
    howItWorksSteps: {
      step1: {
        title: '1. Find a Scheme',
        description:
          'Search or browse available Central and State schemes by crop or need.',
      },
      step2: {
        title: '2. Check Eligibility',
        description:
          'Answer a few simple questions about your land, crop, and district.',
      },
      step3: {
        title: '3. Apply',
        description:
          'Follow the document checklist and visit the official application portal.',
      },
    },
    bottomCtaTitle: 'Need Help Finding the Right Scheme?',
    bottomCtaSubtitle: 'We make it easier to understand government benefits.',
    bottomCtaBrowse: 'Browse All Schemes',
    bottomCtaHowToApply: 'Read How to Apply',
  },
  schemes: {
    pageTitle: 'Explore Government Schemes',
    pageSubtitle:
      'Search and filter Central and State agricultural schemes by category, district, crop, and application window.',
    searchLabel: 'Search schemes, crops, or keywords',
    searchPlaceholder:
      'Try "paddy", "crop insurance", "drip", "tenant", or "MSP"...',
    searchHintTitle: 'Helpful search keywords:',
    searchHintExamples:
      'Try paddy, cotton, drip irrigation, tenant farmer, CCRC, soil testing, interest subsidy, or cyclone relief.',
    filtersHeading: 'Filter Schemes',
    categoryLabel: 'Category',
    allCategories: 'All Categories',
    govtTypeLabel: 'Government Level',
    allGovtTypes: 'All Levels (Central & State)',
    statusLabel: 'Application Status',
    allStatuses: 'All Statuses',
    stateLabel: 'State',
    districtLabel: 'District',
    allDistricts: 'All Districts',
    cropLabel: 'Crop',
    allCrops: 'All Crops',
    disasterOnlyLabel: 'Disaster & Crop Loss Relief Only',
    featuredOnlyLabel: 'Featured Schemes Only',
    sortLabel: 'Sort By',
    sortFeatured: 'Featured First',
    sortRecentlyUpdated: 'Recently Updated',
    sortDeadline: 'Nearest Deadline',
    sortTitle: 'Alphabetical (A–Z)',
    clearFilters: 'Clear Filters',
    showFilters: 'Show Filters',
    hideFilters: 'Hide Filters',
    resultsCount: 'Showing {{count}} of {{total}} schemes',
    emptyTitle: 'No matching schemes found',
    emptyDescription:
      'Try clearing one or more filters or selecting "All Districts" to see state-wide and Central programs.',
    saveScheme: 'Save Scheme',
    savedScheme: 'Saved',
    signInToSaveHint: 'Sign in to bookmark schemes for offline visits.',
    deadlineLabel: 'Deadline:',
    noDeadline: 'Ongoing / As per notification',
    applicableCropsLabel: 'Crops:',
    applicableRegionLabel: 'Region:',
  },
  schemeDetail: {
    overviewHeading: '1. Scheme Overview',
    governmentLevelLabel: 'Government Level',
    departmentLabel: 'Implementing Department',
    categoriesLabel: 'Categories',
    regionLabel: 'Applicable Region',
    cropsLabel: 'Applicable Crops',
    benefitsHeading: '2. Benefits & Financial Support',
    benefitAmountLabel: 'Indicative Benefit Range',
    benefitFrequencyLabel: 'Disbursal Frequency',
    noBenefitsListed:
      'Refer to the official department circular for exact benefit breakdown.',
    eligibilityHeading: '3. Eligibility Criteria',
    mandatoryLabel: 'Mandatory',
    optionalLabel: 'Priority / Additional',
    checkMyEligibilityCta: 'Check My Eligibility Against Rules',
    documentsHeading: '4. Required Documents Checklist',
    documentChecklistHint:
      'Keep original documents and clear photocopies ready before visiting a Rythu Bharosa Kendra (RBK), CSC, or filling out an online portal form.',
    mandatoryDocTag: 'Required',
    optionalDocTag: 'If Applicable',
    noDocumentsListed:
      'Carry your land passbook / CCRC tenant card and bank passbook for verification.',
    stepsHeading: '5. How to Apply (Step-by-Step)',
    applicationMethodLabel: 'Application Channel',
    noStepsListed:
      'Visit your nearest Rythu Bharosa Kendra (RBK) or official department portal listed below.',
    datesHeading: '6. Important Dates & Window',
    startDateLabel: 'Window Opens',
    deadlineLabel: 'Application Deadline',
    effectiveDateLabel: 'Effective From',
    sourcePublishedLabel: 'Notification Date',
    continuousWindowNote:
      'Open year-round or subject to seasonal district budget targets.',
    statusCaveatHeading: '7. Application Status & Verification Caveats',
    applicationStatusLabel: 'Current Window Status',
    verificationStatusLabel: 'Source Verification Status',
    statusCaveatNote:
      'District-level quotas, seasonal cutoffs, or budget releases can pause or reopen portals without prior notice.',
    verificationRequiredCaveat:
      'This entry is flagged for verification. Confirm active acceptance with your local Mandal Agriculture Officer or RBK before submitting documents.',
    demoSampleCaveat:
      'Demonstration Entry: Amounts and dates shown here are sample placeholders illustrating how verified official circulars appear.',
    applySectionHeading: '8. Official Portal & Guidelines',
    applyOnOfficialPortal: 'Visit Official Application Portal',
    viewGuidelinesPdf: 'Read Official Guidelines',
    externalPortalDisclaimer:
      'You are leaving Rythu Sahayam for an official government website (.gov.in / state portal). Rythu Sahayam never asks for your Aadhaar number, OTP, or bank password.',
    officialLinkUnavailable:
      'Direct portal link is not published yet; contact your local Rythu Bharosa Kendra (RBK) or agriculture office.',
    sourceEvidenceHeading: '9. Official Source Evidence & Circulars',
    sourceUrlLabel: 'Official Reference Link',
    publishedOnLabel: 'Circular Published',
    fetchedOnLabel: 'Captured On',
    excerptLabel: 'Verified Circular Excerpt',
    noSourceEvidence:
      'Detailed circular evidence references are pending attachment by the verification team.',
    faqsHeading: '10. Frequently Asked Questions',
    noFaqsListed:
      'No FAQs recorded yet for this scheme. Ask your local RBK assistant for plot-specific clarifications.',
    freshnessHeading: '11. Freshness & Audit Metadata',
    lastCheckedLabel: 'Last Checked',
    lastVerifiedLabel: 'Last Verified',
    lastUpdatedLabel: 'Last Content Update',
    versionLabel: 'Record Version',
    translationSectionHeading: '12. Language & Translation Verification',
    translationStatusLabel: 'Translation Quality Status',
    translationPills: {
      verified: 'Verified Translation',
      reviewed: 'Reviewed (Pending Final Sign-Off)',
      awaiting_review: 'Awaiting Review',
      draft: 'Draft Translation',
    },
    saveBookmarkLabel: 'Save Scheme',
    savedBookmarkLabel: 'Saved to My Schemes',
    printSummary: 'Print Checklist',
    shareScheme: 'Share Scheme Link',
    backToSchemes: 'Back to All Schemes',
    schemeNotFoundTitle: 'Scheme Not Found',
    schemeNotFoundMessage:
      'This scheme may have been archived or the link is incorrect. Browse active schemes instead.',
  },
  eligibility: {
    pageTitle: 'Check Scheme Eligibility',
    pageSubtitle:
      'Answer a few simple questions about your location, landholding, crops, and current situation to see which Central and State schemes may fit your farm.',
    resultsPageTitle: 'Your Indicative Eligibility Results',
    resultsPageSubtitle:
      'Transparent rule-by-rule comparison against published Central and State scheme rules.',
    steps: {
      step1Location: '1. Location',
      step2FarmProfile: '2. Farmer & Land',
      step3CropsIrrigation: '3. Crops & Water',
      step4SituationDocs: '4. Relief & Records',
    },
    stepProgressLabel: 'Step {{current}} of {{total}}',
    stateLabel: 'State where you cultivate',
    districtLabel: 'District',
    selectState: 'Select State',
    selectDistrict: 'Select District (optional for Central schemes)',
    farmerCategoryLabel: 'Cultivator / Landholding Category',
    farmerCategories: {
      marginal: 'Marginal Farmer (under 2.5 acres)',
      small: 'Small Farmer (2.5 to 5 acres)',
      medium: 'Medium Farmer (5 to 25 acres)',
      large: 'Large Farmer (over 25 acres)',
      tenant: 'Tenant Farmer (Leased Land / CCRC)',
      sharecropper: 'Sharecropper',
      landless_laborer: 'Agricultural / Landless Laborer',
    },
    landholdingAcresLabel: 'Cultivated Land Area (in Acres)',
    landholdingAcresHint:
      'Enter total cultivated acres (e.g., 2.5). Leave blank if landless.',
    landholdingAcresPlaceholder: 'e.g. 2.5',
    primaryCropsLabel: 'Primary Crops Grown',
    primaryCropsHint: 'Select one or more crops you cultivate this year.',
    irrigationTypeLabel: 'Primary Irrigation Source',
    irrigationTypes: {
      rainfed: 'Rainfed (Monsoon Dependent)',
      canal: 'Canal / Tank Irrigation',
      borewell: 'Borewell / Open Well',
      drip_sprinkler: 'Drip or Sprinkler (Micro-Irrigation)',
      none: 'Not Applicable / No Farm Plot',
    },
    cropLossAffectedLabel:
      'Was your crop damaged by recent weather or natural calamity?',
    cropLossYes: 'Yes, crop damaged / affected',
    cropLossNo: 'No recent crop loss',
    disasterTypeLabel: 'Type of Calamity / Crop Damage',
    disasterTypes: {
      flood: 'Flood / Waterlogging',
      cyclone: 'Cyclone / High Winds',
      drought: 'Drought / Dry Spell',
      pest: 'Severe Pest / Disease Outbreak',
      hailstorm: 'Hailstorm / Unseasonal Rain',
      none: 'None',
    },
    hasBankAccountLabel:
      'Do you have an active bank account linked for Direct Benefit Transfer (DBT)?',
    hasLandRecordLabel:
      'Do you hold a Pattadar Passbook, ROR-1B, or Tenant CCRC card?',
    hasPmKisanLabel:
      'Are you already registered under PM-KISAN / State farmer database?',
    socialCategoryLabel: 'Social Category (Optional)',
    socialCategories: {
      general: 'General',
      obc: 'OBC / BC',
      sc: 'Scheduled Caste (SC)',
      st: 'Scheduled Tribe (ST)',
    },
    genderLabel: 'Gender (Optional)',
    genders: {
      male: 'Male',
      female: 'Female',
      other: 'Other',
    },
    ageGroupLabel: 'Age Group (Optional)',
    ageGroups: {
      '18_35': '18 – 35 years',
      '36_60': '36 – 60 years',
      '60_plus': '60+ years (Senior Farmer)',
    },
    optionalDemographicNote:
      'Optional details help match special subsidies for women farmers, SC/ST cultivators, or senior pension programs. You do NOT need to enter Aadhaar or bank numbers.',
    evaluateButton: 'Check Eligible Schemes',
    quickCheckButton: 'Skip Optional & Check Now',
    recheckButton: 'Re-check Eligibility',
    editAnswersButton: 'Edit My Details',
    resetWizardButton: 'Start Over',
    trustItems: {
      noLoginNeeded: 'No Login Required',
      quickCheck: '1-Minute Check',
      schemesCovered: 'Checks 67+ Central & AP Schemes',
    },
    assistanceNeededLabel: 'What kind of help are you looking for? (Optional)',
    assistanceNeededHint:
      'Pick one or more support areas so matching schemes appear right at the top.',
    landSizePresetsLabel: 'Quick-select land size (Optional)',
    landPresets: {
      upTo2_5: 'Up to 2.5 acres',
      '2_5To5': '2.5 – 5 acres',
      '5To10': '5 – 10 acres',
      above10: '10+ acres',
    },
    alliedActivitiesLabel: 'Allied Farming & Livelihood Activities (Optional)',
    alliedActivitiesHint:
      'Select if you also raise livestock, fish, bees, or horticultural crops.',
    alliedOptions: {
      dairy_cattle: 'Dairy & Cattle',
      goat_sheep_poultry: 'Goat, Sheep & Poultry',
      fisheries: 'Fisheries & Aquaculture',
      beekeeping: 'Beekeeping & Honey',
      horticulture: 'Fruits, Vegetables & Oil Palm',
    },
    optionalCardsLabel: 'Additional Cards & Farm Connections (Optional)',
    optionalCardsHint:
      'Select any card or connection you already have to uncover extra linked benefits.',
    optionalCardOptions: {
      has_kcc_card: 'Kisan Credit Card (KCC)',
      has_soil_health_card: 'Soil Health Card',
      is_fpo_or_shg_member: 'Women SHG / FPO Member',
      has_agri_electricity: 'Borewell / Farm Power Connection',
    },
    summaryCard: {
      title: 'Your Farming Profile',
      subtitle:
        'Only State is required — everything else is optional to sharpen matches.',
      quickSubmitHint:
        'Ready anytime? Check schemes now with what you already entered.',
      locationLabel: 'Location',
      categoryLabel: 'Farmer Type',
      landLabel: 'Land Size',
      cropsLabel: 'Crops',
      needsLabel: 'Support Needed',
      alliedLabel: 'Allied Activities',
      cardsLabel: 'Cards & Connections',
      notSelected: 'Optional / Any',
      editStep: 'Edit',
    },
    searchResultsPlaceholder:
      'Filter results by scheme name, crop, or keyword (e.g. drip, KCC, solar)...',
    statuses: {
      likely_eligible: {
        title: 'Likely Eligible',
        description:
          'Your provided profile matches all checked mandatory criteria for this scheme.',
      },
      possibly_eligible: {
        title: 'Possibly Eligible',
        description:
          'You match core requirements, though some optional or missing details need confirmation.',
      },
      verification_required: {
        title: 'Verification Required',
        description:
          'Scheme guidelines or district intake windows are under review; verify locally before applying.',
      },
      not_eligible: {
        title: 'Not Eligible',
        description:
          'One or more mandatory criteria (such as state, district, or cultivator type) did not match.',
      },
    },
    matchScoreLabel: 'Rule Match',
    confidenceLabel: 'Assessment Confidence',
    confidenceLevels: {
      high: 'High Confidence',
      medium: 'Medium Confidence',
      low: 'Low Confidence (More info needed)',
    },
    matchedCriteriaHeading: 'Matched Criteria',
    unmatchedCriteriaHeading: 'Criteria Not Met',
    unverifiedCriteriaHeading: 'Needs Confirmation / Missing Info',
    missingInfoHeading: 'Missing Profile Details',
    allSchemesEvaluatedCount: 'Evaluated {{count}} published schemes for your profile.',
    noResultsMessage:
      'Complete the eligibility steps first to view scheme-by-scheme matching.',
    disclaimerTitle: 'Important Indicative Assessment Notice',
    disclaimerText:
      'You may be eligible based on the information provided. Final eligibility, subsidy calculation, and benefit disbursal are decided solely by the concerned government department after official verification of land, e-Crop, and KYC records.',
  },
  disaster: {
    pageTitle: 'Emergency & Crop Loss Relief',
    pageSubtitle:
      'Step-by-step farmer action guide for floods, cyclones, drought, heavy rainfall, and insured crop damage reporting.',
    urgentBannerTitle: 'Act Quickly: 72-Hour Insurance Reporting Window',
    urgentBannerText:
      'If insured crops suffer localized hailstorm, inundation, cyclone, or post-harvest damage, notify your insurance provider, bank, or Rythu Bharosa Kendra within 72 hours.',
    zeroFabricatedWarningTitle: 'Official Compensation Warning',
    zeroFabricatedWarningText:
      'Relief rates per hectare are notified separately after official government joint crop-damage enumeration. Never rely on unverified WhatsApp rumors or pay middlemen to speed up compensation.',
    categoriesHeading: 'Disaster & Crop Damage Situations',
    categories: {
      floods: {
        title: 'Floods & Waterlogging',
        description:
          'Submerged paddy, cotton, or vegetable fields caused by overflowing rivers, canals, or breached bunds.',
        immediateAction:
          'Take date-stamped photos of submerged fields and notify your Village Revenue Officer (VRO) & Agricultural Assistant for joint inspection.',
      },
      drought: {
        title: 'Drought & Prolonged Dry Spell',
        description:
          'Severe moisture stress causing failed germination or withered standing crops during Kharif or Rabi.',
        immediateAction:
          'Ensure your sown crop was recorded in e-Crop and apply for contingency seed supply or drought relief blocks through your Mandal Agriculture Office.',
      },
      cyclones: {
        title: 'Cyclones & Coastal Gales',
        description:
          'Wind lodging in paddy, banana, coconut, and horticulture plantations along coastal districts.',
        immediateAction:
          'Report orchard and field crop lodging at the Rythu Bharosa Kendra (RBK) within 72 hours and keep your insurance acknowledgment ID.',
      },
      heavyRainfall: {
        title: 'Unseasonal Heavy Rainfall',
        description:
          'Unexpected rain damaging harvested produce drying in fields or threshing yards.',
        immediateAction:
          'For cut-and-spread crops damaged within 14 days of harvesting, submit post-harvest loss intimation immediately under PMFBY / state insurance.',
      },
      cropDamage: {
        title: 'Localized Hailstorm & Pest Outbreak',
        description:
          'Sudden localized hailstorms, landslides, or severe pest outbreaks wiping out standing yield.',
        immediateAction:
          'Register localized calamity loss via the Crop Insurance portal/helpline and get field inspection signed by the local agriculture officer.',
      },
    },
    checklistHeading: 'Farmer Crop-Loss Reporting Checklist',
    checklistSubtitle:
      'Prepare these items before filing a damage claim or meeting enumeration officers:',
    checklistItems: {
      item1:
        'Clear photos/videos of damaged crops showing field landmarks and date/location.',
      item2:
        'e-Crop booking receipt or crop insurance policy / bank premium deduction slip.',
      item3:
        'Land Pattadar Passbook, survey number details, or CCRC Tenant Farmer Card.',
      item4:
        'Active bank passbook copy (for DBT compensation) and registered mobile number.',
      item5:
        'Written acknowledgment or ticket number received after submitting the 72-hour intimation.',
    },
    insurance72hTitle: 'How the 72-Hour Crop Insurance Rule Works',
    insurance72hDescription:
      'Under Central and State crop insurance guidelines, individual farmers experiencing localized calamities or post-harvest rain loss must intimate the insurer within 72 hours via the national crop insurance helpline, official app, bank branch, or nearest Rythu Bharosa Kendra.',
    insurance72hHelplineNote:
      'Always keep your Claim Intimation Docket Number safe for follow-up.',
    activeDisasterSchemesTitle: 'Disaster & Crop Insurance Relief Schemes',
    activeDisasterSchemesSubtitle:
      'Relevant Central and State relief entries currently listed for your region:',
    noDisasterSchemes:
      'No specific disaster schemes matched your current district filter. Switch to All Districts to view state and national relief programs.',
    checkEligibilityForDisasterCta: 'Check Disaster Relief Eligibility',
    officialHelplinesTitle: 'Official Verification Channels',
    officialHelplinesNote:
      'Tap any number below to call directly from your phone. If you do not have a smartphone app, visit your nearest Rythu Seva Kendra (RSK), Grama Sachivalayam, or Bank branch.',
    listenGuideButton: 'Listen to This Guide',
    stopListeningButton: 'Stop Audio',
    audioGuideText:
      'Hello farmer friends. If your crop is damaged by flood, cyclone, heavy rain, or drought, do not panic. First, take clear photos and video of your damaged field and boundary today. Second, if you have crop insurance, call toll-free 14447 within 72 hours, or inform your Rythu Seva Kendra or bank branch. Third, keep your land passbook or CCRC tenant card, bank passbook, Aadhaar, and e-Crop receipt ready. Never pay cash to middlemen; government relief is sent directly to your bank account.',
    quickDialHeading: 'Emergency Toll-Free Helplines (Tap to Call)',
    helplines: {
      pmfby: {
        title: 'Crop Insurance Loss (PMFBY)',
        number: '14447',
        desc: 'Report crop loss within 72 hours (Toll-Free)',
      },
      kisan: {
        title: 'Kisan Call Centre',
        number: '1800-180-1551',
        desc: 'Free farmer guidance in your language (6 AM – 10 PM)',
      },
      stateDisaster: {
        title: 'State Disaster Control Room',
        number: '1070',
        desc: 'Flood / cyclone emergency & district 1077 support',
      },
      emergency: {
        title: 'National Emergency Rescue',
        number: '112',
        desc: 'Immediate life, flood, or livestock rescue help',
      },
    },
    selectSituationHint:
      'Tap what happened on your farm to see exact steps:',
    stepsHeading: '4 Simple Steps to Get Relief & Insurance',
    stepsSubtitle:
      'Follow these four steps in order so your claim is not rejected.',
    steps: {
      s1Title: '1. Take Photos & Video Today',
      s1Desc:
        'Stand in your field and take clear photos showing damaged crops and field edges before clearing the land.',
      s2Title: '2. Report Within 72 Hours',
      s2Desc:
        'Call 14447, use the Crop Insurance portal, or tell your Village Agriculture Assistant / Bank within 72 hours.',
      s3Title: '3. Keep 4 Simple Papers Ready',
      s3Desc:
        'Land Passbook (or Tenant CCRC card), Bank Passbook, Aadhaar ID, and e-Crop / Insurance premium slip.',
      s4Title: '4. File Official Claim & Keep Receipt',
      s4Desc:
        'Submit through the official portal below or Rythu Seva Kendra and save your complaint/ticket number.',
    },
    portalsHeading: 'Official Government Filing Portals',
    portalsSubtitle:
      'Use these verified government websites directly — never share OTPs or pay agents.',
    openPortalButton: 'Open Official Portal',
    portals: {
      pmfby: {
        title: 'PMFBY Crop Insurance Portal',
        desc: 'File 72-hour crop loss intimation, check insurance status, and track claim payout.',
        tag: 'Central Insurance Filing',
      },
      apAgri: {
        title: 'AP Agriculture & Rythu Seva Kendra',
        desc: 'Check e-Crop booking, input subsidy eligibility, and AP Agriculture updates.',
        tag: 'Andhra Pradesh Portal',
      },
      apsdma: {
        title: 'AP State Disaster Management (APSDMA)',
        desc: 'Live cyclone, heavy rain, flood warnings, and official state relief bulletins.',
        tag: 'Weather & Disaster Alerts',
      },
      centralAgri: {
        title: 'Ministry of Agriculture (GoI)',
        desc: 'Official central drought, calamity, and SDRF/NDRF agricultural relief guidelines.',
        tag: 'Central Guidelines',
      },
    },
    offlineHelpHeading: 'Cannot File Online? Visit Here In Person (Free)',
    offlineHelpSubtitle:
      'If you find online portals hard to use, walk into any of these nearby offices with your documents:',
    offlinePlaces: {
      rsk: {
        title: 'Rythu Seva Kendra (RSK) / Grama Sachivalayam',
        desc: 'Meet your Village Agriculture Assistant (VAA) for e-Crop check, input subsidy listing, and crop damage inspection.',
      },
      vro: {
        title: 'Village Revenue Officer (VRO) / MRO (Tahsildar) Office',
        desc: 'Reports flood/cyclone crop loss for SDRF/NDRF government input subsidy enumeration.',
      },
      bankCsc: {
        title: 'Your Crop Loan Bank Branch or CSC / Meeseva',
        desc: 'If insurance premium was cut from your KCC loan, the bank or CSC operator helps upload your 72-hour loss form.',
      },
    },
    checklistProgressLabel: '{{done}} of {{total}} items ready',
    callNowLabel: 'Tap to Call',
  },
  howToApply: {
    pageTitle: 'How to Apply for Farmer Schemes',
    pageSubtitle:
      'Clear, step-by-step instructions to apply safely through Village Rythu Bharosa Kendras (RBK), Common Service Centers (CSC), or official .gov.in portals.',
    channelsHeading: 'Three Trusted Ways to Apply',
    rbk: {
      title: '1. Rythu Bharosa Kendra (RBK) / Village Agriculture Center',
      subtitle:
        'Best option for Andhra Pradesh farmers seeking in-person assistance, e-Crop booking, seeds, and tenant card verification.',
      stepsTitle: 'Steps at your local RBK:',
      step1:
        'Visit your Panchayat Rythu Bharosa Kendra with your original Pattadar Passbook (or CCRC card) and bank passbook.',
      step2:
        'Ask the Village Agriculture Assistant (VAA) to verify that your current season crop is entered in e-Crop.',
      step3:
        'Complete biometric / e-KYC verification and submit the scheme registration form.',
      step4:
        'Collect a printed or SMS acknowledgment receipt with your registration number before leaving.',
    },
    csc: {
      title: '2. Common Service Center (CSC / Grama Sachivalayam)',
      subtitle:
        'Convenient for Central schemes like PM-KISAN, Fasal Bima (PMFBY), and Kisan Credit Card forms.',
      stepsTitle: 'Steps at a CSC center:',
      step1:
        'Carry your land records, sowing proof, bank passbook, and registered mobile phone.',
      step2:
        'Ask the operator to open the official .gov.in scheme portal and fill out your details accurately.',
      step3:
        'Double-check your name, survey number, bank account spelling, and crop name on the preview screen.',
      step4:
        'Pay only the official government-prescribed CSC service fee and keep the stamped receipt.',
    },
    onlinePortal: {
      title: '3. Direct Self-Application on Official .gov.in Portals',
      subtitle:
        'Recommended for farmers comfortable using a smartphone or computer.',
      stepsTitle: 'Steps to apply safely online:',
      step1:
        'Open the official link provided on the Rythu Sahayam scheme page and verify the URL ends in .gov.in or an official state domain.',
      step2:
        'Register or sign in using your mobile number and complete OTP verification.',
      step3:
        'Upload clear scans/photos of your land passbook, bank passbook, and required certificates.',
      step4:
        'Download or screenshot the submitted Application ID to track approval status later.',
    },
    documentsBeforeVisitHeading: 'Common Documents to Keep Ready',
    documentsBeforeVisitList: {
      doc1: 'Land Record: Pattadar Passbook / ROR-1B / Adangal (or CCRC Card for tenant farmers).',
      doc2: 'Active Bank Passbook linked to your mobile number for Direct Benefit Transfer (DBT).',
      doc3: 'Season e-Crop booking / Crop Sowing Certificate from the agriculture officer.',
      doc4: 'Valid Photo Identity & e-KYC confirmation (required only at official government counters/portals).',
      doc5: 'Passport-size photograph & vendor quotation (only for drip irrigation or equipment subsidies).',
    },
    safetyTipsHeading: 'Protect Yourself From Scams',
    safetyTips: {
      tip1: 'Check the web address: Official Indian government portals end in .gov.in or .nic.in.',
      tip2: 'Never share bank PINs, card CVV, or unauthorized OTPs over phone calls promising faster payouts.',
      tip3: 'Do not pay middlemen or unofficial agents; RBK verification and e-Crop registration are free farmer services.',
      tip4: 'Rythu Sahayam NEVER asks for your Aadhaar number or bank account credentials.',
    },
  },
  about: {
    pageTitle: 'About Rythu Sahayam & Official Sources',
    pageSubtitle:
      'Built to make Central and State agricultural schemes easy to discover, understand, and verify in Telugu, English, and Hindi.',
    missionHeading: 'Why We Built Rythu Sahayam',
    missionText:
      'Important benefits for farmers are often scattered across different websites, PDF circulars, and technical government language. Rythu Sahayam brings verified summaries, transparent eligibility rules, and clear document checklists together so farmers can prepare confidently before visiting an RBK or applying online.',
    transparencyHeading: 'Editorial & Source Transparency',
    transparencyText:
      'Rythu Sahayam is an independent informational tool — NOT an official government portal. Every verified entry links directly to its primary government notification or portal, displays when the source was last checked, and highlights unverified translations or pending circular changes instead of hiding uncertainty.',
    demoVsLiveHeading: 'Demonstration Mode vs. Live Verified Mode',
    demoVsLiveText:
      'In Demonstration Mode, the application uses locally stored sample entries clearly tagged "Sample Entry" so anyone can test search, multilingual switching, eligibility checks, and admin workflows safely. In Live Production Mode, records are served from a secured Supabase database synchronized with official portals and verified by trained editors.',
    officialDirectoryHeading: 'Official Government Source Directory',
    officialDirectorySubtitle:
      'Authoritative portals and gazettes monitored for Central and Andhra Pradesh farmer schemes:',
    visitPortal: 'Visit Official Website',
    sourceTypeLabel: 'Source Type',
    reliabilityLabel: 'Tier',
    lastCheckedLabel: 'Last Checked',
    privacyHeading: 'Privacy & Minimal Data Policy',
    privacyIntro:
      'Farmer trust comes first. You can browse schemes, switch languages, and check eligibility completely anonymously without creating an account.',
    noSensitiveDataTitle: 'Zero Sensitive Credential Collection',
    noSensitiveDataText:
      'Rythu Sahayam NEVER collects, asks for, or stores Aadhaar numbers, bank account numbers, IFSC codes, PAN cards, or external government portal passwords.',
    dataCollectedTitle: 'What Optional Account Data We Store',
    dataCollectedText:
      'If you choose to create an account to bookmark schemes, we only store your name, optional phone or email for login, preferred language, state/district, primary crops, and saved scheme notes.',
    userRightsTitle: 'Your Control & Account Deletion',
    userRightsText:
      'You can disable recently viewed tracking, update your crop/district profile anytime, or permanently delete your account and all saved data directly from your Profile page.',
    contactHeading: 'Contact & Local Farmer Support',
    contactText:
      'For official scheme approvals, grievance redressal, or land record corrections, please contact your local Rythu Bharosa Kendra (RBK), Mandal Agriculture Officer (MAO), or official department helpdesk listed on each scheme page.',
    supportChannelsNote:
      'For feedback on translation clarity or broken official links on Rythu Sahayam, reach out to the platform review team through your district coordinator.',
  },
  auth: {
    signInTitle: 'Farmer Sign In',
    signInSubtitle:
      'Sign in easily with your mobile number or email to save schemes and remember your district preferences.',
    tabPhoneOtp: 'Phone + OTP',
    tabPhonePassword: 'Phone + Password',
    tabEmailPassword: 'Email + Password',
    phoneLabel: 'Mobile Number',
    phonePlaceholder: '10-digit mobile number (e.g. 9000000001)',
    phoneHint: 'Indian mobile numbers are automatically formatted with +91.',
    otpLabel: '6-Digit Verification OTP',
    otpPlaceholder: 'Enter 6-digit OTP',
    sendOtpButton: 'Send OTP',
    resendOtpButton: 'Resend OTP',
    verifyOtpButton: 'Verify & Sign In',
    devOtpNoticeTitle: 'DEV MODE ONLY — Simulated OTP',
    devOtpNoticeText:
      'No real SMS is sent in Demonstration Mode. Use the preview code shown below (123456) to test OTP sign-in.',
    emailLabel: 'Email Address',
    emailPlaceholder: 'farmer@example.com',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter your password',
    confirmPasswordLabel: 'Confirm Password',
    signInButton: 'Sign In',
    signingIn: 'Signing in...',
    googleSignInButton: 'Continue with Google',
    googleDivider: 'or',
    forgotPasswordLink: 'Forgot password?',
    noAccountPrompt: 'New to Rythu Sahayam?',
    createAccountLink: 'Create Farmer Account',
    haveAccountPrompt: 'Already have an account?',
    signInLink: 'Sign In',
    demoRolesTitle: 'Quick Demo Role Sign-In (Testing Only)',
    demoRolesSubtitle:
      'Test different user permissions locally without creating an account:',
    demoFarmerRole: 'Demo Farmer',
    demoEditorRole: 'Demo Scheme Editor',
    demoAdminRole: 'Demo Admin',
    demoSuperAdminRole: 'Demo Super Admin',
    registerTitle: 'Create Farmer Account',
    registerSubtitle:
      'Register with basic farming preferences to bookmark schemes and receive tailored district updates.',
    fullNameLabel: 'Full Name',
    fullNamePlaceholder: 'e.g. Ramesh Rao',
    preferredLanguageLabel: 'Preferred Language',
    stateLabel: 'State',
    districtLabel: 'District',
    landholdingCategoryLabel: 'Cultivator Category',
    primaryCropsLabel: 'Primary Crops (Optional)',
    privacyRegistrationNotice:
      'Privacy Guarantee: Do NOT enter Aadhaar numbers, bank account details, or ration card numbers here.',
    registerButton: 'Create Account',
    registering: 'Creating account...',
    forgotPasswordTitle: 'Reset Your Password',
    forgotPasswordSubtitle:
      'Enter the email address associated with your account to receive a password reset link.',
    sendResetLinkButton: 'Send Reset Link',
    resetSuccessMessage:
      'If an account matches that email, password reset instructions have been sent.',
    backToSignIn: 'Back to Sign In',
    adminLoginTitle: 'Staff & Admin Portal Sign In',
    adminLoginSubtitle:
      'Authorized access for Scheme Editors, Administrators, and Super Administrators.',
    adminLoginWarning:
      'All administrative edits, update approvals, role assignments, and translation sign-offs are recorded in an immutable audit trail.',
  },
  user: {
    dashboardTitle: 'My Farmer Dashboard',
    dashboardWelcome: 'Welcome back, {{name}}',
    dashboardSubtitle:
      'Your personalized hub for bookmarked schemes, local district support, and eligibility readiness.',
    quickStatsSaved: 'Saved Schemes',
    quickStatsDistrict: 'My Region',
    quickStatsRecent: 'Recently Viewed',
    quickActionsHeading: 'Quick Actions',
    editProfileCta: 'Edit Profile',
    checkEligibilityCta: 'Run Eligibility Check',
    exploreMoreCta: 'Browse More Schemes',
    districtSchemesHeading: 'Schemes Active in Your District',
    recentlyViewedHeading: 'Recently Viewed Schemes',
    noRecentlyViewed:
      'Schemes you open will appear here when history tracking is enabled.',
    savedSchemesTitle: 'My Saved Schemes',
    savedSchemesSubtitle:
      'Keep important schemes and personal checklist notes handy before visiting an RBK or CSC.',
    noSavedSchemesTitle: 'No saved schemes yet',
    noSavedSchemesDescription:
      'Browse government schemes and tap "Save Scheme" to bookmark them here.',
    removeBookmark: 'Remove Bookmark',
    personalNoteLabel: 'Personal Checklist Note',
    personalNotePlaceholder:
      'Add a reminder (e.g. "Take updated CCRC card to RBK on Monday")...',
    saveNoteButton: 'Save Note',
    noteSavedToast: 'Personal note saved.',
    profileTitle: 'Farmer Profile & Preferences',
    profileSubtitle:
      'Update your preferred language, district, crops, and privacy preferences.',
    basicInfoHeading: 'Basic Contact & Language',
    farmingPreferencesHeading: 'Default Farm & Location Preferences',
    privacyPreferencesHeading: 'Privacy Preferences',
    trackRecentlyViewedLabel: 'Remember recently viewed schemes',
    trackRecentlyViewedHint:
      'Turn this off if you share this device with other farmers.',
    saveProfileButton: 'Save Changes',
    profileSavedMessage: 'Your profile and preferences have been updated.',
    dangerZoneHeading: 'Account & Data Control',
    deleteAccountTitle: 'Delete My Account',
    deleteAccountWarning:
      'Permanently delete your profile, saved schemes, and preferences. This action cannot be undone.',
    deleteAccountButton: 'Delete Account Permanently',
    deleteConfirmTitle: 'Confirm Account Deletion',
    deleteConfirmMessage:
      'Are you sure you want to permanently remove your Rythu Sahayam account and all saved bookmarks?',
    deleteConfirmInputHint: 'Type DELETE to confirm permanent removal.',
    accountDeletedMessage: 'Your account and saved data have been deleted.',
  },
  admin: {
    portalTitle: 'Rythu Sahayam Admin Portal',
    portalSubtitle:
      'Govern verified schemes, review automated circular updates, approve multilingual translations, and monitor platform health.',
    roleBadgeLabel: 'Active Role',
    sidebar: {
      overview: 'Overview & KPIs',
      schemes: 'Manage Schemes',
      newScheme: 'Add New Scheme',
      pendingUpdates: 'Update Review Queue',
      translations: 'Translation Review',
      glossary: 'Agri Glossary',
      sources: 'Official Sources',
      versions: 'Version History',
      users: 'Users & Roles',
      activityLogs: 'Activity Logs',
      systemJobs: 'Sync Job Logs',
      healthDb: 'Health & Database',
      backToPublic: 'View Public Site',
    },
    kpi: {
      publishedSchemes: 'Published Schemes',
      draftSchemes: 'Draft Schemes',
      archivedSchemes: 'Archived Schemes',
      pendingUpdates: 'Pending Updates',
      unverifiedTranslations: 'Pending Translations',
      activeSources: 'Active Official Sources',
      failingSources: 'Sources With Errors',
      registeredFarmers: 'Registered Farmers',
      lastSync: 'Last Sync Job',
    },
    schemes: {
      title: 'Scheme Content Management',
      subtitle:
        'Create, edit, validate, publish, or archive Central and State agricultural schemes.',
      createNew: 'Create New Scheme',
      editScheme: 'Edit Scheme',
      searchPlaceholder: 'Search by title, slug, or department...',
      publishButton: 'Validate & Publish',
      archiveButton: 'Archive Scheme',
      saveDraftButton: 'Save Changes',
      validationErrorMissingSource:
        'Cannot publish without a title, implementing department, and at least one official URL or circular evidence.',
      versionBadge: 'v{{version}}',
      fields: {
        slug: 'URL Slug',
        officialName: 'Official Scheme Name',
        displayName: 'Farmer-Friendly Display Title',
        govtType: 'Government Type',
        department: 'Implementing Department',
        categories: 'Categories',
        states: 'State Codes',
        districts: 'District Codes',
        crops: 'Applicable Crops',
        appMethod: 'Application Method',
        appUrl: 'Official Application URL',
        guidelinesUrl: 'Official Guidelines / Gazette URL',
        startDate: 'Start Date',
        deadline: 'Deadline Date',
        appStatus: 'Application Status',
        verificationStatus: 'Verification Status',
        pubStatus: 'Publication Status',
        effectiveDate: 'Effective Date',
        changeSummary: 'Version Change Summary',
        featured: 'Feature on Home Page',
      },
    },
    pendingUpdates: {
      title: 'Detected Government Updates Queue',
      subtitle:
        'Review changes detected by the government monitoring pipeline before updating published farmer records.',
      filterAll: 'All Updates',
      filterPending: 'Pending Review',
      filterApproved: 'Approved',
      filterRejected: 'Rejected',
      filterNeedsVerification: 'Needs Verification',
      fieldLabel: 'Changed Field',
      previousValue: 'Current Published Value',
      newValue: 'Detected New Value',
      confidenceScore: 'Confidence',
      materialChange: 'Material Change',
      autoEligible: 'Auto-Publish Eligible',
      adminRequired: 'Admin Review Required',
      sourceLink: 'Inspect Official Source',
      detectedAt: 'Detected At',
      reviewerNotes: 'Reviewer Decision Notes',
      approveButton: 'Approve Update',
      rejectButton: 'Reject Update',
      markVerifyButton: 'Flag Needs Verification',
      emptyQueue: 'No updates match the selected review filter.',
    },
    translations: {
      title: 'Multilingual Translation Review',
      subtitle:
        'Verify Telugu and Hindi scheme summaries against official circulars and standard agricultural terminology.',
      filterPending: 'Showing unverified or draft translations',
      languageLabel: 'Language',
      statusLabel: 'Review Status',
      fieldsTitle: 'Localized Title',
      shortDesc: 'Short Description',
      detailedDesc: 'Detailed Explanation',
      benefitsSummary: 'Benefits Summary',
      eligibilitySummary: 'Eligibility Summary',
      documentsSummary: 'Documents Summary',
      stepsSummary: 'Application Steps Summary',
      markReviewed: 'Mark as Reviewed',
      markVerified: 'Approve & Mark Verified',
      sendBackDraft: 'Return to Draft',
      saveTranslation: 'Save Translation',
      allVerifiedEmpty: 'All scheme translations are currently verified!',
    },
    glossary: {
      title: 'Agricultural Terminology Glossary',
      subtitle:
        'Standardize Telugu, Hindi, and English agricultural terms used by translators and automated checkers.',
      addTerm: 'Add Glossary Term',
      editTerm: 'Edit Term',
      termKey: 'Term Key',
      termEn: 'English Term',
      termTe: 'Telugu Term (తెలుగు)',
      termHi: 'Hindi Term (हिंदी)',
      category: 'Category',
      contextNote: 'Usage / Context Note',
      verifiedToggle: 'Approved Standard Term',
      saveTerm: 'Save Glossary Term',
    },
    sources: {
      title: 'Official Government Source Registry',
      subtitle:
        'Enable, configure, or inspect the 7 authoritative portals, APIs, and e-Gazettes monitored for scheme updates.',
      addSource: 'Add Official Source',
      editSource: 'Edit Source',
      name: 'Source Name',
      domain: 'Domain',
      baseUrl: 'Base URL',
      sourceType: 'Source Type',
      connectorKey: 'Connector Key',
      reliabilityTier: 'Reliability Tier',
      fetchFrequency: 'Check Interval (Hours)',
      enabledLabel: 'Source Enabled',
      triggerSyncButton: 'Run Sync Check Now',
      syncRunning: 'Running sync check...',
      syncSuccess: 'Sync check completed and logged.',
      lastChecked: 'Last Checked',
      lastSucceeded: 'Last Succeeded',
      lastError: 'Last Error',
    },
    versions: {
      title: 'Scheme Version History',
      subtitle:
        'Immutable historical snapshots of scheme edits, approved circular updates, and editorial changes.',
      versionNumber: 'Version',
      changeSummary: 'Change Summary',
      changedBy: 'Changed By',
      createdAt: 'Saved At',
      viewSnapshot: 'Inspect Snapshot',
      emptyVersions: 'No historical version snapshots recorded yet.',
    },
    users: {
      title: 'User & Role Governance',
      subtitle:
        'Manage farmer accounts, scheme editor privileges, and administrative access controls.',
      displayName: 'Name',
      email: 'Email',
      phone: 'Phone',
      roleLabel: 'Assigned Role',
      accountStatusLabel: 'Account Status',
      assignRole: 'Update Role',
      suspendUser: 'Suspend',
      activateUser: 'Reactivate',
      initiateDeletion: 'Mark Pending Deletion',
      roles: {
        guest: 'Guest',
        farmer: 'Farmer',
        scheme_editor: 'Scheme Editor',
        admin: 'Administrator',
        super_admin: 'Super Administrator',
      },
      statuses: {
        active: 'Active',
        suspended: 'Suspended',
        pending_deletion: 'Pending Deletion',
      },
      superAdminOnlyHint:
        'Only Super Administrators can assign Admin/Super Admin roles or initiate account deletion.',
      cannotSuspendSelf: 'You cannot suspend your own active account.',
    },
    logs: {
      activityTitle: 'Immutable Admin Activity Logs',
      activitySubtitle:
        'Append-only audit trail of every scheme edit, update review, translation verification, and role change.',
      jobsTitle: 'Government Sync Job Logs',
      jobsSubtitle:
        'Execution history of scheduled and manual source monitoring runs.',
      timestamp: 'Timestamp',
      actor: 'Actor / Role',
      action: 'Action',
      target: 'Target',
      summary: 'Summary',
      jobName: 'Job Name',
      recordsChecked: 'Records Checked',
      updatesDetected: 'Updates Detected',
      jobStatus: 'Status',
      errorMessage: 'Error Details',
    },
    health: {
      title: 'System Health & Database Overview',
      subtitle:
        'Inspect active mode (Demo vs. Production), database connectivity, and table health metrics.',
      modeLabel: 'Operating Mode',
      supabaseConfigured: 'Supabase Configured',
      reachable: 'Database Reachable',
      latency: 'Response Latency',
      checkedAt: 'Checked At',
      publishedCount: 'Published Schemes',
      sourceCount: 'Active Sources',
      dbManagerTitle: 'Database Tables & Data Snapshot',
      dbManagerSubtitle:
        'Quick inspection across schemes, sources, glossary, updates, and user summaries.',
      runHealthCheck: 'Run Health Check',
    },
  },
  crops: {
    all: 'All Crops',
    paddy: 'Paddy (Rice)',
    cotton: 'Cotton',
    maize: 'Maize (Corn)',
    groundnut: 'Groundnut',
    pulses: 'Pulses (Red/Black/Bengal Gram)',
    chilli: 'Chilli',
    horticulture: 'Horticulture Crops',
    vegetables: 'Vegetables',
    sugarcane: 'Sugarcane',
    millets: 'Millets',
    turmeric: 'Turmeric',
    mango: 'Mango',
    banana: 'Banana',
    oilseeds: 'Oilseeds',
    allCrops: 'All Crops',
  },
  validation: {
    requiredField: 'This field is required.',
    invalidEmail: 'Please enter a valid email address.',
    invalidPhone:
      'Please enter a valid 10-digit Indian mobile number (e.g. 9000000001).',
    invalidOtp: 'Please enter the 6-digit verification code.',
    passwordTooShort: 'Password must be at least 8 characters long.',
    passwordsDoNotMatch: 'Passwords do not match.',
    invalidUrl: 'Please enter a valid URL starting with https:// or http://.',
    invalidAcres: 'Please enter a valid non-negative acreage (e.g. 2.5).',
    selectStateRequired: 'Please select your state first.',
    selectOptionRequired: 'Please choose an option to continue.',
    fixErrorsBeforeSubmit: 'Please review the highlighted fields before continuing.',
  },
};
