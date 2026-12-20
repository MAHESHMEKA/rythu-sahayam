import { Mic, MicOff, Square } from 'lucide-react';
import { useTranslation } from '../../localization';
import type { LanguageCode } from '../../types';

const VOICE_LANG_LABELS: Array<{ code: LanguageCode; label: string }> = [
  { code: 'te', label: 'తెలుగు' },
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
];

export interface VoiceSearchButtonProps {
  isSupported: boolean;
  isListening: boolean;
  onClick: () => void;
  className?: string;
}

export function VoiceSearchButton({
  isSupported,
  isListening,
  onClick,
  className = '',
}: VoiceSearchButtonProps) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={
        isListening
          ? t('common.voiceSearch.stopLabel')
          : t('common.voiceSearch.buttonLabel')
      }
      aria-pressed={isListening}
      title={
        isSupported
          ? t('common.voiceSearch.buttonLabel')
          : t('common.voiceSearch.unsupported')
      }
      className={[
        'min-h-[38px] min-w-[38px] px-2.5 rounded-[8px] inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer shrink-0',
        isListening
          ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B] animate-pulse'
          : 'bg-[#EEFBF3] text-[#0E4D24] hover:bg-[#DCFCE7] border border-[#BBF7D0]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {isListening ? (
        <>
          <Square className="h-3.5 w-3.5 fill-white" aria-hidden="true" />
          <span className="hidden sm:inline">
            {t('common.voiceSearch.stopLabel')}
          </span>
        </>
      ) : !isSupported ? (
        <MicOff className="h-4 w-4 text-[#59645C]" aria-hidden="true" />
      ) : (
        <Mic className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}

export interface VoiceSearchStatusProps {
  isListening: boolean;
  voiceLang: LanguageCode;
  interimText: string;
  errorMessage: string | null;
  canRequestPermission?: boolean;
  onSwitchVoiceLang: (lang: LanguageCode) => void;
  onStop: () => void;
  onRetryPermission?: () => void;
  onDismissError: () => void;
}

export function VoiceSearchStatus({
  isListening,
  voiceLang,
  interimText,
  errorMessage,
  canRequestPermission = false,
  onSwitchVoiceLang,
  onStop,
  onRetryPermission,
  onDismissError,
}: VoiceSearchStatusProps) {
  const { t } = useTranslation();

  if (!isListening && !errorMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`mt-2.5 rounded-[10px] border px-3.5 py-2.5 text-xs sm:text-sm ${
        errorMessage && !isListening
          ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
          : 'bg-[#EEFBF3] border-[#BBF7D0] text-[#14532D]'
      }`}
    >
      {isListening ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start sm:items-center gap-2 min-w-0">
            <span
              className="mt-1 sm:mt-0 h-2.5 w-2.5 rounded-full bg-[#DC2626] animate-ping shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="font-bold">
                {t('common.voiceSearch.listeningPrefix')} (
                {VOICE_LANG_LABELS.find((l) => l.code === voiceLang)?.label})…
              </p>
              <p className="text-xs text-[#434E46] truncate">
                {interimText || t('common.voiceSearch.speakHint')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-semibold text-[#434E46] mr-1">
              {t('common.voiceSearch.voiceLanguageLabel')}
            </span>
            {VOICE_LANG_LABELS.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => onSwitchVoiceLang(item.code)}
                className={[
                  'min-h-[32px] px-2.5 rounded-[7px] text-xs font-semibold cursor-pointer border transition-colors',
                  voiceLang === item.code
                    ? 'bg-[#0E4D24] text-white border-[#0E4D24]'
                    : 'bg-white text-[#161E18] border-[#CFC8B8] hover:bg-[#F5F1E8]',
                ].join(' ')}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={onStop}
              className="min-h-[32px] px-2.5 rounded-[7px] bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer ml-1"
            >
              {t('common.voiceSearch.stopLabel')}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>{errorMessage}</span>
          <div className="flex items-center gap-2 shrink-0">
            {canRequestPermission && onRetryPermission && (
              <button
                type="button"
                onClick={onRetryPermission}
                className="min-h-[34px] px-3 rounded-[8px] bg-[#0E4D24] text-white text-xs font-semibold cursor-pointer hover:bg-[#092E16]"
              >
                {t('common.voiceSearch.allowAndRetry')}
              </button>
            )}
            <button
              type="button"
              onClick={onDismissError}
              className="text-xs font-bold underline cursor-pointer shrink-0"
            >
              {t('common.close')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
