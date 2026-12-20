import { useTranslation } from '../../localization';
import type { LanguageCode } from '../../types';

export interface LanguageSelectorProps {
  className?: string;
  fullWidth?: boolean;
}

const LANGUAGE_OPTIONS: Array<{
  code: LanguageCode;
  nativeLabel: string;
  ariaLabel: string;
}> = [
  { code: 'te', nativeLabel: 'తెలుగు', ariaLabel: 'Telugu (తెలుగు)' },
  { code: 'en', nativeLabel: 'English', ariaLabel: 'English' },
  { code: 'hi', nativeLabel: 'हिंदी', ariaLabel: 'Hindi (हिंदी)' },
];

export function LanguageSelector({
  className = '',
  fullWidth = false,
}: LanguageSelectorProps) {
  const { lang, setLang, t } = useTranslation();

  return (
    <div
      role="group"
      aria-label={t('common.languageLabel')}
      className={[
        'inline-flex items-center rounded-[10px] border border-[#CFC8B8] bg-[#FBF9F5] p-1 gap-0.5',
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {LANGUAGE_OPTIONS.map((option) => {
        const isActive = lang === option.code;
        return (
          <button
            key={option.code}
            type="button"
            onClick={() => setLang(option.code)}
            aria-pressed={isActive}
            aria-label={option.ariaLabel}
            className={[
              'px-2.5 sm:px-3 rounded-[7px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center justify-center',
              fullWidth ? 'flex-1 h-10 text-sm' : 'h-8',
              isActive
                ? 'bg-[#0E4D24] text-white shadow-xs'
                : 'text-[#161E18] hover:bg-[#EFEAE0]',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {option.nativeLabel}
          </button>
        );
      })}
    </div>
  );
}
