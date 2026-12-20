// =============================================================================
// Rythu Sahayam (రైతు సహాయం) — I18nProvider Component
// =============================================================================

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { LanguageCode, Scheme } from '../types';
import { I18nContext, type I18nContextValue } from './context';
import { en } from './locales/en';
import { hi } from './locales/hi';
import { te } from './locales/te';
import {
  resolveSchemeTranslation,
  type ResolvedSchemeTranslation,
} from './schemeText';
import type { TranslationDictionary, TranslationKey } from './types';

const LANG_STORAGE_KEY = 'rythu_sahayam_language';

const DICTIONARIES: Record<LanguageCode, TranslationDictionary> = {
  en,
  te,
  hi,
};

const INTL_LOCALES: Record<LanguageCode, string> = {
  en: 'en-IN',
  te: 'te-IN',
  hi: 'hi-IN',
};

const LANGUAGE_DISPLAY_NAMES: Record<
  LanguageCode,
  Record<LanguageCode, string>
> = {
  en: { en: 'English', te: 'Telugu', hi: 'Hindi' },
  te: { en: 'ఇంగ్లీష్', te: 'తెలుగు', hi: 'హిందీ' },
  hi: { en: 'अंग्रेजी', te: 'तेलुगु', hi: 'हिंदी' },
};

function isValidLang(value: string | null): value is LanguageCode {
  return value === 'en' || value === 'te' || value === 'hi';
}

function getNestedValue(obj: unknown, path: string): string | undefined {
  const parts = path.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (
      typeof current !== 'object' ||
      current === null ||
      !(part in current)
    ) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'string' ? current : undefined;
}

function interpolate(
  template: string,
  params?: Record<string, string | number>
): string {
  if (!params) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => {
    const value = params[key];
    return value !== undefined ? String(value) : '';
  });
}

export interface I18nProviderProps {
  children: ReactNode;
  initialLang?: LanguageCode;
}

export function I18nProvider({ children, initialLang }: I18nProviderProps) {
  const [lang, setLangState] = useState<LanguageCode>(() => {
    if (initialLang) return initialLang;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
        if (isValidLang(stored)) return stored;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'en';
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(LANG_STORAGE_KEY, lang);
      }
    } catch {
      // Ignore storage access errors
    }
  }, [lang]);

  const setLang = useCallback((nextLang: LanguageCode) => {
    setLangState(nextLang);
  }, []);

  const t = useCallback(
    (
      key: TranslationKey | string,
      params?: Record<string, string | number>
    ): string => {
      const currentDict = DICTIONARIES[lang];
      const value =
        getNestedValue(currentDict, key) ??
        getNestedValue(DICTIONARIES.en, key);
      if (!value) return key;
      return interpolate(value, params);
    },
    [lang]
  );

  const formatDate = useCallback(
    (
      value: string | Date | null | undefined,
      options?: Intl.DateTimeFormatOptions
    ): string => {
      if (!value) return '—';
      const parsed = value instanceof Date ? value : new Date(value);
      if (Number.isNaN(parsed.getTime())) return String(value);
      return new Intl.DateTimeFormat(INTL_LOCALES[lang], {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        ...options,
      }).format(parsed);
    },
    [lang]
  );

  const formatNumber = useCallback(
    (value: number, options?: Intl.NumberFormatOptions): string => {
      return new Intl.NumberFormat(INTL_LOCALES[lang], options).format(value);
    },
    [lang]
  );

  const formatCurrency = useCallback(
    (amount: number): string => {
      return new Intl.NumberFormat(INTL_LOCALES[lang], {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      }).format(amount);
    },
    [lang]
  );

  const getSchemeText = useCallback(
    (scheme: Scheme): ResolvedSchemeTranslation =>
      resolveSchemeTranslation(scheme, lang),
    [lang]
  );

  const getTranslationNoticeMessage = useCallback(
    (scheme: Scheme): string | null => {
      const resolved = resolveSchemeTranslation(scheme, lang);
      const targetLangLabel = LANGUAGE_DISPLAY_NAMES[lang][lang];

      if (resolved.noticeType === 'exact_verified') {
        return null;
      }
      if (resolved.noticeType === 'fallback_to_english') {
        return t('translationNotice.fallbackToEnglish', {
          lang: targetLangLabel,
        });
      }
      if (resolved.noticeType === 'exact_unverified' && resolved.translation) {
        const status = resolved.translation.translation_status;
        if (status === 'draft') {
          return t('translationNotice.draftNotice', { lang: targetLangLabel });
        }
        if (status === 'reviewed') {
          return t('translationNotice.reviewedNotice', {
            lang: targetLangLabel,
          });
        }
        return t('translationNotice.awaitingReview', {
          lang: targetLangLabel,
        });
      }
      return t('translationNotice.unavailable');
    },
    [lang, t]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      setLang,
      t,
      formatDate,
      formatNumber,
      formatCurrency,
      getSchemeText,
      getTranslationNoticeMessage,
    }),
    [
      lang,
      setLang,
      t,
      formatDate,
      formatNumber,
      formatCurrency,
      getSchemeText,
      getTranslationNoticeMessage,
    ]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
