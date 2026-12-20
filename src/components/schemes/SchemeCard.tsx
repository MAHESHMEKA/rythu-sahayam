import { ArrowRight, Bookmark, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getCategoryMeta } from '../../config/categories';
import { useTranslation } from '../../localization';
import type { LanguageCode, Scheme } from '../../types';
import { StatusBadge } from '../ui';

export interface SchemeCardProps {
  scheme: Scheme;
  variant?: 'featured' | 'compact';
  isSaved?: boolean;
  onToggleSave?: (schemeId: string) => void | Promise<void>;
  isSaving?: boolean;
  showSaveButton?: boolean;
  className?: string;
}

function getLocalizedRuleOrBenefitFallback(
  scheme: Scheme,
  lang: LanguageCode,
  type: 'benefit' | 'eligibility'
): string | null {
  if (type === 'benefit') {
    const first = scheme.benefits?.[0];
    if (!first) return null;
    if (lang === 'te' && first.description_te) return first.description_te;
    if (lang === 'hi' && first.description_hi) return first.description_hi;
    return first.description_en;
  }

  const firstRule = scheme.eligibility_rules?.[0];
  if (!firstRule) return null;
  if (lang === 'te' && firstRule.description_te) return firstRule.description_te;
  if (lang === 'hi' && firstRule.description_hi) return firstRule.description_hi;
  return firstRule.description_en;
}

export function SchemeCard({
  scheme,
  variant = 'featured',
  isSaved = false,
  onToggleSave,
  isSaving = false,
  showSaveButton = false,
  className = '',
}: SchemeCardProps) {
  const { lang, t, formatDate, getSchemeText, getTranslationNoticeMessage } =
    useTranslation();

  const resolved = getSchemeText(scheme);
  const noticeMessage = getTranslationNoticeMessage(scheme);
  const govtLabel = t(`status.${scheme.government_type}`);

  if (variant === 'compact') {
    const primaryCategory = scheme.categories[0];
    const categoryLabel = primaryCategory
      ? t(`categories.${primaryCategory}.title`)
      : getCategoryMeta('farmer_welfare').label[lang];
    const updatedDate = formatDate(
      scheme.last_content_updated_at ?? scheme.updated_at ?? scheme.created_at
    );

    return (
      <article
        className={[
          'bg-white border border-[#E5E0D5] rounded-[14px] p-5 flex flex-col justify-between',
          'shadow-[0_2px_6px_rgba(22,30,24,0.05)] transition-all duration-150',
          'hover:border-[#B6C7B9] hover:shadow-[0_6px_18px_rgba(22,30,24,0.08)]',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <div>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center rounded-full bg-[#EEFBF3] text-[#0E4D24] border border-[#BBF7D0] px-2.5 py-0.5 text-xs font-semibold">
              {govtLabel} • {categoryLabel}
            </span>
            <time
              dateTime={
                scheme.last_content_updated_at ??
                scheme.updated_at ??
                undefined
              }
              className="text-xs font-medium text-[#59645C]"
            >
              {updatedDate}
            </time>
          </div>

          <h3 className="mt-3 text-base sm:text-lg font-bold text-[#161E18] leading-snug font-display">
            <Link
              to={`/schemes/${scheme.slug}`}
              className="hover:text-[#0E4D24] transition-colors"
            >
              {resolved.title}
            </Link>
          </h3>

          {noticeMessage && (
            <p className="mt-2 inline-flex items-start gap-1.5 text-xs text-[#854D0E] bg-[#FFFBEB] border border-[#FDE68A] rounded-[8px] px-2.5 py-1.5">
              <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{noticeMessage}</span>
            </p>
          )}
        </div>

        <div className="mt-4 pt-2 flex items-center justify-between gap-2">
          <Link
            to={`/schemes/${scheme.slug}`}
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E4D24] hover:text-[#092E16] hover:underline"
          >
            <span>{t('common.viewDetails')}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>

          {showSaveButton && onToggleSave && (
            <button
              type="button"
              onClick={() => void onToggleSave(scheme.id)}
              disabled={isSaving}
              aria-pressed={isSaved}
              aria-label={
                isSaved ? t('schemes.savedScheme') : t('schemes.saveScheme')
              }
              className={[
                'min-h-[44px] min-w-[44px] px-2.5 rounded-[10px] border inline-flex items-center justify-center transition-colors cursor-pointer',
                isSaved
                  ? 'bg-[#EEFBF3] border-[#0E4D24] text-[#0E4D24]'
                  : 'bg-white border-[#CFC8B8] text-[#434E46] hover:bg-[#F5F1E8]',
              ].join(' ')}
            >
              <Bookmark
                className={`h-4 w-4 ${isSaved ? 'fill-[#0E4D24]' : ''}`}
                aria-hidden="true"
              />
            </button>
          )}
        </div>
      </article>
    );
  }

  const tagPillLabel = scheme.is_demo_sample
    ? `${t('status.demoSample')} — ${govtLabel}`
    : govtLabel;

  const benefitText =
    resolved.translation?.benefits_summary ||
    getLocalizedRuleOrBenefitFallback(scheme, lang, 'benefit') ||
    t('common.notAvailable');

  const eligibilityText =
    resolved.translation?.eligibility_summary ||
    getLocalizedRuleOrBenefitFallback(scheme, lang, 'eligibility') ||
    t('common.notAvailable');

  return (
    <article
      className={[
        'h-full bg-white border border-[#E5E0D5] rounded-[14px] p-4 sm:p-5 flex flex-col justify-between',
        'shadow-[0_2px_6px_rgba(22,30,24,0.05)] transition-all duration-150',
        'hover:border-[#B6C7B9] hover:shadow-[0_6px_18px_rgba(22,30,24,0.08)]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center rounded-full bg-[#EFEAE0] text-[#3F4741] border border-[#E0D9CA] px-2.5 py-0.5 text-xs font-semibold">
            {tagPillLabel}
          </span>
          <StatusBadge applicationStatus={scheme.application_status}>
            {t(`status.${scheme.application_status}`)}
          </StatusBadge>
        </div>

        <h3 className="mt-3 text-base sm:text-lg font-bold text-[#161E18] leading-snug font-display line-clamp-2 min-h-[2.75rem]">
          <Link
            to={`/schemes/${scheme.slug}`}
            className="hover:text-[#0E4D24] transition-colors"
          >
            {resolved.title}
          </Link>
        </h3>

        <p className="mt-1.5 text-xs sm:text-sm text-[#434E46] line-clamp-2 leading-relaxed min-h-[2.5rem]">
          {resolved.shortDescription}
        </p>

        {noticeMessage && (
          <div
            title={noticeMessage}
            className="mt-2.5 rounded-[8px] bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-1.5 text-xs text-[#854D0E] flex items-center gap-1.5"
          >
            <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="line-clamp-1">{noticeMessage}</span>
          </div>
        )}

        <div className="mt-3 rounded-[10px] bg-[#FBF9F5] border border-[#EFEAE0] p-3 space-y-1.5 text-xs text-[#434E46] leading-relaxed">
          <p className="line-clamp-2" title={benefitText}>
            <span className="font-bold text-[#161E18]">
              {t('home.mainBenefitLabel')}{' '}
            </span>
            <span>{benefitText}</span>
          </p>
          <p className="line-clamp-2" title={eligibilityText}>
            <span className="font-bold text-[#161E18]">
              {t('home.eligibilityLabel')}{' '}
            </span>
            <span>{eligibilityText}</span>
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <Link
          to={`/schemes/${scheme.slug}`}
          className="flex-1 min-h-[44px] px-4 py-2 rounded-[10px] bg-[#0E4D24] hover:bg-[#092E16] active:bg-[#072411] text-white text-sm font-semibold inline-flex items-center justify-center transition-colors shadow-xs"
        >
          {t('common.viewDetails')}
        </Link>

        {showSaveButton && onToggleSave && (
          <button
            type="button"
            onClick={() => void onToggleSave(scheme.id)}
            disabled={isSaving}
            aria-pressed={isSaved}
            aria-label={
              isSaved ? t('schemes.savedScheme') : t('schemes.saveScheme')
            }
            title={
              isSaved ? t('schemes.savedScheme') : t('schemes.saveScheme')
            }
            className={[
              'min-h-[44px] min-w-[44px] px-3 rounded-[10px] border inline-flex items-center justify-center gap-1.5 text-sm font-semibold transition-colors cursor-pointer shrink-0',
              isSaved
                ? 'bg-[#EEFBF3] border-[#0E4D24] text-[#0E4D24]'
                : 'bg-white border-[#CFC8B8] text-[#161E18] hover:bg-[#F5F1E8]',
            ].join(' ')}
          >
            <Bookmark
              className={`h-4 w-4 ${isSaved ? 'fill-[#0E4D24]' : ''}`}
              aria-hidden="true"
            />
            <span className="sr-only sm:not-sr-only">
              {isSaved ? t('common.saved') : t('common.save')}
            </span>
          </button>
        )}
      </div>
    </article>
  );
}
