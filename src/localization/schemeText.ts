import type { LanguageCode, Scheme, SchemeTranslation } from '../types';

export interface ResolvedSchemeTranslation {
  translation: SchemeTranslation | null;
  activeLanguage: LanguageCode;
  isFallback: boolean;
  isUnverified: boolean;
  noticeType:
    | 'exact_verified'
    | 'exact_unverified'
    | 'fallback_to_english'
    | 'no_translation';
  title: string;
  shortDescription: string;
}

export function resolveSchemeTranslation(
  scheme: Scheme,
  preferredLang: LanguageCode
): ResolvedSchemeTranslation {
  const exact = scheme.translations?.[preferredLang];
  if (exact) {
    const isVerified = exact.translation_status === 'verified';
    return {
      translation: exact,
      activeLanguage: preferredLang,
      isFallback: false,
      isUnverified: !isVerified,
      noticeType: isVerified ? 'exact_verified' : 'exact_unverified',
      title: exact.title || scheme.display_name,
      shortDescription: exact.short_description,
    };
  }

  const englishFallback = scheme.translations?.en;
  if (englishFallback) {
    return {
      translation: englishFallback,
      activeLanguage: 'en',
      isFallback: preferredLang !== 'en',
      isUnverified: englishFallback.translation_status !== 'verified',
      noticeType:
        preferredLang !== 'en'
          ? 'fallback_to_english'
          : englishFallback.translation_status === 'verified'
            ? 'exact_verified'
            : 'exact_unverified',
      title: englishFallback.title || scheme.display_name,
      shortDescription: englishFallback.short_description,
    };
  }

  return {
    translation: null,
    activeLanguage: 'en',
    isFallback: true,
    isUnverified: true,
    noticeType: 'no_translation',
    title: scheme.display_name,
    shortDescription: scheme.official_name,
  };
}
