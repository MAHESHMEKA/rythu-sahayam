import { createContext, useContext } from 'react';
import type { LanguageCode, Scheme } from '../types';
import type { ResolvedSchemeTranslation } from './schemeText';
import type { TranslationKey } from './types';

export interface I18nContextValue {
  lang: LanguageCode;
  setLang: (lang: LanguageCode) => void;
  t: (
    key: TranslationKey | string,
    params?: Record<string, string | number>
  ) => string;
  formatDate: (
    value: string | Date | null | undefined,
    options?: Intl.DateTimeFormatOptions
  ) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatCurrency: (amount: number) => string;
  getSchemeText: (scheme: Scheme) => ResolvedSchemeTranslation;
  getTranslationNoticeMessage: (scheme: Scheme) => string | null;
}

export const I18nContext = createContext<I18nContextValue | null>(null);

export function useTranslation(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useTranslation must be used within an I18nProvider.');
  }
  return ctx;
}
