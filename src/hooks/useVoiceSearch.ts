import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from '../localization';
import type { LanguageCode } from '../types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: ((this: SpeechRecognitionLike, ev: Event) => void) | null;
  onresult:
    | ((this: SpeechRecognitionLike, ev: SpeechRecognitionEventLike) => void)
    | null;
  onerror:
    | ((
        this: SpeechRecognitionLike,
        ev: SpeechRecognitionErrorEventLike
      ) => void)
    | null;
  onend: ((this: SpeechRecognitionLike, ev: Event) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export const VOICE_LANG_MAP: Record<LanguageCode, string> = {
  en: 'en-IN',
  te: 'te-IN',
  hi: 'hi-IN',
};

export interface UseVoiceSearchOptions {
  onTranscript: (transcript: string, isFinal: boolean) => void;
}

export function useVoiceSearch({ onTranscript }: UseVoiceSearchOptions) {
  const { lang, t } = useTranslation();
  const [customVoiceLang, setCustomVoiceLang] = useState<LanguageCode | null>(
    null
  );
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [canRequestPermission, setCanRequestPermission] = useState(false);

  const voiceLang: LanguageCode = customVoiceLang ?? lang;

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onTranscriptRef = useRef(onTranscript);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  const isSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already ended
      }
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(
    async (overrideLang?: LanguageCode) => {
      const targetLang = overrideLang ?? voiceLang;
      if (overrideLang) setCustomVoiceLang(overrideLang);

      if (!isSupported) {
        setCanRequestPermission(false);
        setErrorMessage(t('common.voiceSearch.unsupported'));
        return;
      }

      const RecognitionCtor =
        window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!RecognitionCtor) {
        setCanRequestPermission(false);
        setErrorMessage(t('common.voiceSearch.unsupported'));
        return;
      }

      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore abort errors
        }
      }

      setErrorMessage(null);
      setCanRequestPermission(false);
      setInterimText('');

      // Explicitly request microphone access first so browsers prompt the user
      // instead of silently failing inside SpeechRecognition.start().
      let micConfirmed = false;
      if (
        typeof navigator !== 'undefined' &&
        navigator.mediaDevices &&
        typeof navigator.mediaDevices.getUserMedia === 'function'
      ) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
          });
          stream.getTracks().forEach((track) => track.stop());
          micConfirmed = true;
        } catch {
          setIsListening(false);
          setCanRequestPermission(true);
          setErrorMessage(t('common.voiceSearch.permissionDenied'));
          return;
        }
      }

      const recognition = new RecognitionCtor();
      recognition.lang = VOICE_LANG_MAP[targetLang];
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      let latestTranscript = '';
      let emittedFinal = false;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        let combined = '';
        let hasFinal = false;

        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? '';
          combined += text;
          if (result.isFinal) {
            hasFinal = true;
          }
        }

        const cleaned = combined.replace(/\s+/g, ' ').trim();
        if (!cleaned) return;

        latestTranscript = cleaned;
        setInterimText(cleaned);

        if (hasFinal) {
          emittedFinal = true;
          onTranscriptRef.current(cleaned, true);
        } else {
          onTranscriptRef.current(cleaned, false);
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (
          event.error === 'not-allowed' ||
          event.error === 'service-not-allowed'
        ) {
          if (micConfirmed) {
            setCanRequestPermission(false);
            setErrorMessage(t('common.voiceSearch.speechServiceBlocked'));
          } else {
            setCanRequestPermission(true);
            setErrorMessage(t('common.voiceSearch.permissionDenied'));
          }
        } else if (event.error === 'network') {
          setCanRequestPermission(false);
          setErrorMessage(t('common.voiceSearch.speechServiceBlocked'));
        } else if (event.error === 'no-speech') {
          setCanRequestPermission(false);
          setErrorMessage(t('common.voiceSearch.noSpeech'));
        } else if (event.error !== 'aborted') {
          setCanRequestPermission(false);
          setErrorMessage(t('common.voiceSearch.noSpeech'));
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        if (latestTranscript && !emittedFinal) {
          emittedFinal = true;
          onTranscriptRef.current(latestTranscript, true);
        }
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
      } catch {
        setIsListening(false);
        setErrorMessage(t('common.voiceSearch.noSpeech'));
      }
    },
    [isSupported, t, voiceLang]
  );

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      void startListening();
    }
  }, [isListening, startListening, stopListening]);

  const requestAndRetry = useCallback(() => {
    void startListening();
  }, [startListening]);

  const switchVoiceLang = useCallback(
    (nextLang: LanguageCode) => {
      setCustomVoiceLang(nextLang);
      if (isListening) {
        void startListening(nextLang);
      }
    },
    [isListening, startListening]
  );

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore unmount cleanup errors
        }
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    voiceLang,
    interimText,
    errorMessage,
    canRequestPermission,
    clearError: () => {
      setErrorMessage(null);
      setCanRequestPermission(false);
    },
    toggleListening,
    stopListening,
    requestAndRetry,
    switchVoiceLang,
  };
}
