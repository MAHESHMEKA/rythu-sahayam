import { useCallback, useEffect, useRef, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { useTranslation } from '../../localization';
import type { LanguageCode } from '../../types';

const AUDIO_LANGUAGES: Array<{ code: LanguageCode; label: string }> = [
  { code: 'te', label: 'తెలుగు' },
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
];

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export interface AudioGuideBarProps {
  audioSrcs: Record<LanguageCode, string>;
  listenLabel: string;
  stopLabel: string;
}

export function AudioGuideBar({
  audioSrcs,
  listenLabel,
  stopLabel,
}: AudioGuideBarProps) {
  const { lang } = useTranslation();
  const [selectedAudioLang, setSelectedAudioLang] = useState<LanguageCode | null>(
    null
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [errorText, setErrorText] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playAttemptRef = useRef(0);
  const activeLang: LanguageCode = selectedAudioLang ?? lang;

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'none';

    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onLoadedMetadata = () => setDuration(audio.duration || 0);
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };
    const onError = () => {
      if (!audio.getAttribute('src')) return;
      setIsPlaying(false);
      setErrorText('Unable to load audio. Please check your connection.');
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);
    audioRef.current = audio;

    return () => {
      playAttemptRef.current += 1;
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
      audio.removeAttribute('src');
      audioRef.current = null;
    };
  }, []);

  const stopAudio = useCallback(() => {
    playAttemptRef.current += 1;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setCurrentTime(0);
  }, []);

  const playLanguage = useCallback(
    async (targetLang: LanguageCode) => {
      const audio = audioRef.current;
      if (!audio) return;

      playAttemptRef.current += 1;
      const attemptId = playAttemptRef.current;

      setErrorText(null);
      setSelectedAudioLang(targetLang);

      const nextSrc = audioSrcs[targetLang];
      const currentPathname = audio.getAttribute('src') ?? '';
      if (currentPathname !== nextSrc) {
        audio.pause();
        audio.src = nextSrc;
        setCurrentTime(0);
        setDuration(0);
      } else {
        audio.currentTime = 0;
      }

      try {
        await audio.play();
        if (playAttemptRef.current === attemptId) {
          setIsPlaying(true);
        }
      } catch (err) {
        if (playAttemptRef.current !== attemptId) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setIsPlaying(false);
        setErrorText('Tap Listen again to play audio.');
      }
    },
    [audioSrcs]
  );

  const progressPct =
    duration > 0 ? Math.min(100, Math.round((currentTime / duration) * 100)) : 0;

  return (
    <div className="flex flex-col items-start lg:items-end gap-2">
      <div className="rounded-[14px] border border-[#E6C775] bg-white p-2.5 shadow-2xs flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => (isPlaying ? stopAudio() : void playLanguage(activeLang))}
          className={[
            'min-h-[44px] px-4 py-2 rounded-[10px] text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer shrink-0',
            isPlaying
              ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
              : 'bg-[#0E4D24] text-white hover:bg-[#092E16]',
          ].join(' ')}
        >
          {isPlaying ? (
            <>
              <Square
                className="h-3.5 w-3.5 fill-white shrink-0"
                aria-hidden="true"
              />
              <span>{stopLabel}</span>
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{listenLabel}</span>
            </>
          )}
        </button>

        <div
          role="group"
          aria-label="Audio language"
          className="inline-flex items-center rounded-[10px] border border-[#CFC8B8] bg-[#FBF9F5] p-1 gap-0.5"
        >
          {AUDIO_LANGUAGES.map((item) => {
            const active = activeLang === item.code;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => void playLanguage(item.code)}
                aria-pressed={active}
                className={[
                  'min-h-[36px] px-2.5 rounded-[7px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                  active
                    ? 'bg-[#0E4D24] text-white shadow-xs'
                    : 'text-[#161E18] hover:bg-[#EFEAE0]',
                ].join(' ')}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {isPlaying && (
        <div className="w-full max-w-sm rounded-[10px] border border-[#BBF7D0] bg-[#EEFBF3] px-3 py-2 flex items-center gap-2.5 text-xs font-semibold text-[#14532D]">
          <span className="tabular-nums shrink-0">
            {formatSeconds(currentTime)} / {formatSeconds(duration)}
          </span>
          <div className="h-1.5 flex-1 rounded-full bg-[#DCFCE7] overflow-hidden">
            <div
              className="h-full bg-[#0E4D24] transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {errorText && (
        <p role="status" className="text-xs font-medium text-[#991B1B]">
          {errorText}
        </p>
      )}
    </div>
  );
}
