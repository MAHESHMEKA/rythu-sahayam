// =============================================================================
// Rythu Sahayam (రైతు సహాయం) — Multilingual Normalized & Ranked Scheme Search
// Supports short keywords, acronyms, and long spoken sentences in EN / TE / HI.
// Shared across ExploreSchemesPage, SupabaseDataProvider, and DemoDataProvider.
// =============================================================================

import type { Scheme } from '../types';

const AGRICULTURAL_SYNONYM_GROUPS: string[][] = [
  ['pm kisan', 'pmkisan', 'samman nidhi', 'పీఎం కిసాన్', 'కిసాన్ సమ్మాన్', 'पीएम किसान', 'किसान सम्मान'],
  ['annadata', 'annadatha', 'sukhibhava', 'rythu bharosa', 'అన్నదాత', 'సుఖీభవ', 'రైతు భరోసా', 'अन्नदाता', 'सुखीभव'],
  ['paddy', 'rice', 'dhanya', 'వరి', 'వడ్లు', 'ధాన్యం', 'బియ్యం', 'धान', 'चावल'],
  ['cotton', 'kapas', 'పత్తి', 'కపాస్', 'कपास', 'रुई'],
  ['insurance', 'bima', 'beema', 'pmfby', 'rwbcis', 'crop loss', 'livestock insurance', 'బీమా', 'పంట బీమా', 'బీమా పథకం', 'बीमा', 'फसल बीमा'],
  ['drip', 'sprinkler', 'irrigation', 'micro irrigation', 'apmip', 'pdmc', 'pmksy', 'water', 'farm pond', 'బిందు', 'తుంపర', 'సూక్ష్మ సేద్యం', 'నీటిపారుదల', 'నీరు', 'డ్రిప్', 'ड्रिप', 'सिंचाई', 'पानी', 'टपक'],
  ['solar', 'kusum', 'pm kusum', 'pmkusum', 'pump', 'సోలార్', 'సౌర', 'పంపు', 'మోటారు', 'सोलर', 'सौर', 'पंप', 'मोटर'],
  ['power', 'electricity', 'free power', '9 hour', 'కరెంట్', 'విద్యుత్', 'బిజలీ', 'बिजली'],
  ['loan', 'credit', 'kcc', 'miss', 'interest', 'subvention', 'pledge', 'aif', 'రుణం', 'వడ్డీ', 'రాయితీ', 'కిసాన్ క్రెడిట్', 'బ్యాంకు రుణం', 'ऋण', 'कर्ज', 'ब्याज', 'केसीसी', 'लोन'],
  ['subsidy', 'grant', 'financial assistance', 'సబ్సిడీ', 'రాయితీ', 'ఆర్థిక సహాయం', 'డబ్బులు', 'सब्सिडी', 'अनुदान', 'सहायता', 'छूट', 'पैसा', 'मुआवजा'],
  ['seed', 'seeds', 'minikit', 'fertilizer', 'nutrient', 'nfsm', 'smsp', 'pranam', 'విత్తనం', 'విత్తనాలు', 'ఎరువు', 'ఎరువులు', 'మినీకిట్', 'बीज', 'उर्वरक', 'खाद'],
  ['soil', 'organic', 'natural farming', 'pkvy', 'apcnf', 'nmnf', 'shc', 'gobardhan', 'నేల', 'భూసార', 'సేంద్రియ', 'ప్రకృతి వ్యవసాయం', 'मृदा', 'मिट्टी', 'जैविक', 'प्राकृतिक खेती'],
  ['tractor', 'equipment', 'machinery', 'sprayer', 'mechanization', 'smam', 'chc', 'యంత్రం', 'యంత్రాలు', 'ట్రాక్టర్', 'యాంత్రీకరణ', 'పరికరాలు', 'ट्रैक्टर', 'यंत्र', 'उपकरण', 'मशीनीकरण', 'स्प्रेयर'],
  ['drone', 'namo drone', 'drone didi', 'డ్రోన్', 'ड्रोन'],
  ['tenant', 'ccrc', 'lease', 'sharecropper', 'కౌలు', 'కౌలు రైతు', 'సీసీఆర్సీ', 'బటాయి', 'बटाईदार', 'किरायेदार', 'पट्टेदार'],
  ['disaster', 'flood', 'cyclone', 'drought', 'rain', 'hailstorm', 'calamity', 'input subsidy', 'compensation', 'విపత్తు', 'వరద', 'వరదలు', 'తుఫాను', 'కరువు', 'వర్షం', 'వర్షాలు', 'పంట నష్టం', 'నష్టపరిహారం', 'పరిహారం', 'आपदा', 'बाढ़', 'चक्रवात', 'सूखा', 'बारिश', 'ओलावृष्टि', 'नुकसान', 'फसल नुकसान'],
  ['market', 'msp', 'mandi', 'procurement', 'enam', 'e nam', 'storage', 'warehouse', 'godown', 'aasha', 'మార్కెట్', 'గిట్టుబాటు', 'కొనుగోలు', 'గిడ్డంగి', 'गोदाम', 'बाजार', 'खरीद', 'मंडी', 'भंडारण'],
  ['pension', 'maandhan', 'pm kmy', 'pmkmy', 'పెన్షన్', 'మాన్‌ధన్', 'पेंशन', 'मानधन'],
  ['fish', 'fisheries', 'aquaculture', 'matsya', 'pmmsy', 'matsyakara', 'మత్స్య', 'చేపలు', 'ఆక్వా', 'मत्स्य', 'मछली'],
  ['dairy', 'cow', 'buffalo', 'cattle', 'livestock', 'goat', 'sheep', 'poultry', 'gokul', 'nlm', 'ahidf', 'milk', 'పశు', 'పాడి', 'ఆవు', 'గేదె', 'మేక', 'గొర్రె', 'కోళ్లు', 'పాలు', 'पशुपालन', 'डेयरी', 'गाय', 'भैंस', 'बकरी', 'मुर्गी', 'दूध'],
  ['horticulture', 'fruit', 'vegetable', 'mango', 'banana', 'oil palm', 'nmeo', 'midh', 'polyhouse', 'shade net', 'tomato', 'onion', 'ఉద్యానవన', 'తోట', 'పండ్లు', 'కూరగాయలు', 'ఆయిల్ పామ్', 'టమాటా', 'ఉల్లి', 'మామిడి', 'बागवानी', 'फल', 'सब्जी', 'ऑयल पाम', 'टमाटर', 'प्याज'],
  ['food processing', 'pmfme', 'odop', 'ఫుడ్ ప్రాసెసింగ్', 'खाद्य प्रसंस्करण'],
  ['fpo', 'shg', 'cooperative', 'women', 'farmer producer', 'ఎఫ్‌పీవో', 'మహిళా సంఘం', 'సహకార', 'మహిళ', 'एफपीओ', 'समूह', 'महिला'],
  ['training', 'field school', 'polambadi', 'kvk', 'atma', 'acabc', 'శిక్షణ', 'పొలంబడి', 'ప్రదర్శన', 'प्रशिक्षण', 'ट्रेनिंग'],
  ['honey', 'bee', 'beekeeping', 'nbhm', 'తేనె', 'తేనెటీగ', 'మధు', 'शहद', 'मधुमक्खी'],
  ['bamboo', 'agroforestry', 'trees', 'smaf', 'వెదురు', 'చెట్లు', 'बांस', 'कृषि वानिकी'],
  ['maize', 'corn', 'మొక్కజొన్న', 'मक्का'],
  ['groundnut', 'peanut', 'వేరుశనగ', 'मूंगफली'],
  ['pulses', 'gram', 'tur', 'urad', 'పప్పుధాన్యాలు', 'కంది', 'మినుము', 'दलहन', 'दाल', 'अरहर'],
  ['chilli', 'mirchi', 'turmeric', 'మిరప', 'పసుపు', 'మిర్చి', 'मिर्च', 'हल्दी'],
  ['millets', 'shree anna', 'ragi', 'jowar', 'bajra', 'చిరుధాన్యాలు', 'రాగులు', 'జొన్నలు', 'श्री अन्न', 'मोटा अनाज', 'ज्वार', 'बाजरा'],
];

// Generic & conversational filler words stripped from long spoken voice queries
const STOP_WORDS = new Set([
  // Domain generics
  'scheme', 'schemes', 'yojana', 'mission', 'program', 'programme', 'govt',
  'government', 'india', 'indian', 'andhra', 'pradesh', 'ap', 'pm', 'farmer',
  'farmers', 'agriculture', 'agricultural', 'farming', 'farm', 'field', 'crop',
  'crops', 'benefits', 'benefit', 'info', 'information', 'details', 'apply',
  'online', 'eligible', 'eligibility', 'available', 'support', 'help',
  // English conversational words
  'i', 'me', 'my', 'mine', 'we', 'our', 'you', 'your', 'he', 'she', 'it', 'they',
  'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
  'do', 'does', 'did', 'will', 'would', 'can', 'could', 'should', 'may', 'might',
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'so', 'as', 'at', 'by', 'for',
  'from', 'in', 'into', 'of', 'on', 'to', 'with', 'about', 'regarding', 'under',
  'want', 'need', 'looking', 'searching', 'search', 'find', 'show', 'tell',
  'give', 'get', 'know', 'check', 'how', 'what', 'which', 'where', 'when',
  'who', 'please', 'sir', 'madam', 'hello', 'any', 'some', 'all', 'this',
  'that', 'these', 'those', 'there', 'here', 'due', 'during', 'getting', 'grow',
  'growing', 'buy', 'buying', 'taking', 'make', 'making',
  // Telugu generics & conversational words
  'పథకం', 'పథకాలు', 'రైతు', 'రైతులకు', 'రైతులు', 'వ్యవసాయం', 'వ్యవసాయ', 'పంట', 'పంటలు',
  'ప్రభుత్వ', 'ప్రభుత్వం', 'కేంద్ర', 'రాష్ట్ర', 'ఆంధ్రప్రదేశ్', 'నేను', 'నాకు', 'మాకు',
  'మేము', 'మీరు', 'ఇది', 'అది', 'ఏది', 'ఏవి', 'ఏమిటి', 'ఎలా', 'ఎక్కడ', 'ఎప్పుడు',
  'గురించి', 'కోసం', 'కావాలి', 'చెప్పండి', 'చూపించండి', 'తెలపండి', 'ఇవ్వండి',
  'దొరుకుతుంది', 'వస్తుంది', 'వస్తాయి', 'ఉంది', 'ఉన్నాయి', 'ఉన్నాయా', 'అర్హత',
  'వివరాలు', 'సమాచారం', 'దరఖాస్తు', 'వేసాను', 'సాగు', 'చేస్తున్నాను', 'లో',
  'కి', 'కు', 'పై', 'ద్వారా', 'వల్ల', 'మరియు', 'లేదా', 'కొరకు', 'ఒక', 'అన్నీ',
  // Hindi generics & conversational words
  'योजना', 'योजनाएं', 'योजनाओं', 'किसान', 'किसानों', 'खेती', 'कृषि', 'फसल', 'फसलें',
  'सरकारी', 'सरकार', 'भारत', 'राज्य', 'आंध्र', 'प्रदेश', 'मैं', 'मुझे', 'हम', 'हमें',
  'मेरा', 'मेरी', 'मेरे', 'आप', 'यह', 'वह', 'क्या', 'कैसे', 'कहां', 'कब', 'कौन',
  'कौनसी', 'किस', 'किसके', 'लिए', 'बारे', 'चाहिए', 'बताओ', 'बताइए', 'दिखाओ',
  'दिखाइए', 'दीजिए', 'मिलेगा', 'मिलती', 'मिलते', 'मिलता', 'है', 'हैं', 'था', 'हूं',
  'हूँ', 'को', 'के', 'का', 'की', 'में', 'से', 'पर', 'और', 'या', 'करना', 'लेना',
  'जानकारी', 'विवरण', 'आवेदन', 'पात्रता', 'कुछ', 'कोई', 'सारी', 'सभी', 'अपने', 'अपनी',
]);

export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[-_/.,():;'"!?₹।|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function compactSearchText(normalized: string): string {
  return normalized.replace(/\s+/g, '');
}

function buildSchemeSearchFields(scheme: Scheme): {
  titleNormalized: string;
  titleCompact: string;
  bodyNormalized: string;
  bodyCompact: string;
} {
  const titleParts: string[] = [
    scheme.display_name,
    scheme.official_name,
    scheme.slug,
  ];
  const bodyParts: string[] = [
    scheme.implementing_department,
    ...scheme.crop_applicability,
    ...scheme.categories,
  ];

  if (scheme.translations) {
    for (const tr of Object.values(scheme.translations)) {
      if (tr) {
        titleParts.push(tr.title);
        bodyParts.push(
          tr.short_description,
          tr.detailed_description,
          tr.benefits_summary,
          tr.eligibility_summary,
          tr.documents_summary
        );
      }
    }
  }

  if (scheme.benefits) {
    for (const b of scheme.benefits) {
      bodyParts.push(
        b.description_en,
        b.description_te ?? '',
        b.description_hi ?? ''
      );
    }
  }

  const titleNormalized = normalizeSearchText(titleParts.join(' '));
  const bodyNormalized = normalizeSearchText(
    `${titleNormalized} ${bodyParts.join(' ')}`
  );

  return {
    titleNormalized,
    titleCompact: compactSearchText(titleNormalized),
    bodyNormalized,
    bodyCompact: compactSearchText(bodyNormalized),
  };
}

function expandTokenVariants(token: string): string[] {
  const variants = new Set<string>([token]);
  for (const group of AGRICULTURAL_SYNONYM_GROUPS) {
    const inGroup = group.some((term) => {
      const norm = normalizeSearchText(term);
      return (
        norm === token ||
        norm.includes(token) ||
        (norm.length >= 3 && token.includes(norm))
      );
    });
    if (inGroup) {
      for (const term of group) {
        variants.add(normalizeSearchText(term));
      }
    }
  }
  return Array.from(variants);
}

/**
 * Extracts domain intent phrases & keywords from both short queries and long
 * conversational spoken voice sentences across English, Telugu, and Hindi.
 */
export function extractSearchIntents(rawQuery: string): {
  normQuery: string;
  strippedQuery: string;
  meaningfulTokens: string[];
  matchedPhraseGroups: string[][];
} {
  const normQuery = normalizeSearchText(rawQuery);
  const rawTokens = normQuery.split(' ').filter((tok) => tok.length >= 2);
  const meaningfulTokens = rawTokens.filter((tok) => !STOP_WORDS.has(tok));
  const effectiveTokens =
    meaningfulTokens.length > 0 ? meaningfulTokens : rawTokens;
  const strippedQuery = effectiveTokens.join(' ');

  // Detect any multi-word or exact domain synonym phrases spoken inside the sentence
  const matchedPhraseGroups: string[][] = [];
  for (const group of AGRICULTURAL_SYNONYM_GROUPS) {
    const phraseHit = group.some((term) => {
      const normTerm = normalizeSearchText(term);
      return normTerm.includes(' ') && normQuery.includes(normTerm);
    });
    if (phraseHit) {
      matchedPhraseGroups.push(group.map((t) => normalizeSearchText(t)));
    }
  }

  return {
    normQuery,
    strippedQuery,
    meaningfulTokens: effectiveTokens,
    matchedPhraseGroups,
  };
}

export function scoreSchemeForQuery(scheme: Scheme, rawQuery: string): number {
  const { normQuery, strippedQuery, meaningfulTokens, matchedPhraseGroups } =
    extractSearchIntents(rawQuery);
  if (!normQuery) return 1;

  const compactQuery = compactSearchText(strippedQuery || normQuery);
  const { titleNormalized, titleCompact, bodyNormalized, bodyCompact } =
    buildSchemeSearchFields(scheme);

  let score = 0;

  // 1. Exact phrase or compact acronym match (supports both full query and stopword-stripped phrase)
  if (
    titleNormalized.includes(normQuery) ||
    (strippedQuery && titleNormalized.includes(strippedQuery)) ||
    (compactQuery.length >= 3 && titleCompact.includes(compactQuery))
  ) {
    score += 150;
  }

  if (
    bodyNormalized.includes(normQuery) ||
    (strippedQuery && bodyNormalized.includes(strippedQuery)) ||
    (compactQuery.length >= 4 && bodyCompact.includes(compactQuery))
  ) {
    score += 70;
  }

  // 2. Spoken phrase-group intent matching (crucial for long voice queries)
  let phraseGroupHits = 0;
  for (const groupVariants of matchedPhraseGroups) {
    const inTitle = groupVariants.some(
      (v) =>
        titleNormalized.includes(v) ||
        titleCompact.includes(compactSearchText(v))
    );
    const inBody = groupVariants.some(
      (v) =>
        bodyNormalized.includes(v) ||
        bodyCompact.includes(compactSearchText(v))
    );
    if (inTitle) {
      score += 80;
      phraseGroupHits += 1;
    } else if (inBody) {
      score += 45;
      phraseGroupHits += 1;
    }
  }

  // 3. Token & multilingual synonym matching
  const isLongSpokenQuery = normQuery.split(' ').length >= 4;
  const dedupedTokens = Array.from(new Set(meaningfulTokens));

  if (dedupedTokens.length > 0) {
    let titleMatches = 0;
    let bodyMatches = 0;
    let domainTokenMatches = 0;

    for (const tok of dedupedTokens) {
      const variants = expandTokenVariants(tok);
      const isKnownDomainToken = variants.length > 1;
      const inTitle = variants.some(
        (v) =>
          titleNormalized.includes(v) ||
          titleCompact.includes(compactSearchText(v))
      );
      const inBody = variants.some(
        (v) =>
          bodyNormalized.includes(v) ||
          bodyCompact.includes(compactSearchText(v))
      );

      if (inTitle) titleMatches += 1;
      if (inBody) {
        bodyMatches += 1;
        if (isKnownDomainToken || tok.length >= 3) {
          domainTokenMatches += 1;
        }
      }
    }

    if (titleMatches === dedupedTokens.length) {
      score += 90;
    } else if (titleMatches > 0) {
      score += titleMatches * 32;
    }

    if (bodyMatches === dedupedTokens.length) {
      score += 55;
    } else if (bodyMatches > 0) {
      if (isLongSpokenQuery) {
        // For long spoken queries, reward every real domain keyword match without
        // penalizing extra conversational words the farmer spoke.
        if (domainTokenMatches > 0 || phraseGroupHits > 0) {
          score += bodyMatches * 22 + domainTokenMatches * 10;
        }
      } else {
        const minRequired = Math.ceil(dedupedTokens.length / 2);
        if (bodyMatches >= minRequired) {
          score += bodyMatches * 16;
        }
      }
    }
  }

  return score;
}

export function filterAndRankSchemes(
  schemes: Scheme[],
  rawQuery: string
): Scheme[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) return schemes;

  return schemes
    .map((scheme) => ({
      scheme,
      score: scoreSchemeForQuery(scheme, trimmed),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.scheme.is_featured !== b.scheme.is_featured) {
        return a.scheme.is_featured ? -1 : 1;
      }
      return a.scheme.display_name.localeCompare(b.scheme.display_name);
    })
    .map((entry) => entry.scheme);
}
