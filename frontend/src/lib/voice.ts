import { useCallback, useEffect, useRef, useState } from 'react';

export type VoiceLanguage = 'bn-BD' | 'en-US';

export type VoiceRecognitionStatus =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'ready'
  | 'error'
  | 'unsupported';

export type VoiceErrorCode =
  | 'unsupported'
  | 'permission_denied'
  | 'mic_unavailable'
  | 'no_speech'
  | 'network_error'
  | 'aborted'
  | 'empty_transcript'
  | 'recognition_failed';

export interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence?: number;
}

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

export interface SpeechRecognitionInstanceLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

export function getSpeechRecognitionConstructor(
  win: unknown = typeof window !== 'undefined' ? window : undefined,
): SpeechRecognitionCtor | null {
  if (!win || typeof win !== 'object') return null;
  const record = win as Record<string, unknown>;
  const ctor = record.SpeechRecognition ?? record.webkitSpeechRecognition;
  return typeof ctor === 'function' ? (ctor as SpeechRecognitionCtor) : null;
}

export function mapSpeechErrorCode(errorName: string): VoiceErrorCode {
  switch (errorName) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'permission_denied';
    case 'audio-capture':
      return 'mic_unavailable';
    case 'no-speech':
      return 'no_speech';
    case 'network':
      return 'network_error';
    case 'aborted':
      return 'aborted';
    default:
      return 'recognition_failed';
  }
}

export function localeToVoiceLanguage(locale: 'bn' | 'en'): VoiceLanguage {
  return locale === 'en' ? 'en-US' : 'bn-BD';
}

export function truncateTranscript(
  raw: string,
  maxLength: number,
): { text: string; truncated: boolean } {
  const normalized = raw.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) {
    return { text: normalized, truncated: false };
  }
  return { text: normalized.slice(0, maxLength).trimEnd(), truncated: true };
}

export interface VoiceLike {
  lang: string;
  name: string;
  localService?: boolean;
}

/**
 * Picks the best available speech-synthesis voice for the target language.
 * Returns `null` if the browser does not have a matching language voice — never
 * falls back to an English voice for Bangla text.
 */
export function findBestVoice<T extends VoiceLike>(
  voices: readonly T[],
  targetLang: VoiceLanguage,
): T | null {
  if (!voices || voices.length === 0) return null;
  const exact = targetLang.toLowerCase();
  const prefix = exact.split('-')[0]!;

  const exactMatch = voices.find((v) => v.lang.toLowerCase() === exact);
  if (exactMatch) return exactMatch;

  const prefixMatch = voices.find((v) => v.lang.toLowerCase().startsWith(`${prefix}-`) || v.lang.toLowerCase() === prefix);
  return prefixMatch ?? null;
}

export interface UseVoiceInputOptions {
  initialLang: VoiceLanguage;
  maxLength?: number;
  onTranscriptReady?: (text: string) => void;
}

export function useVoiceInput({
  initialLang,
  maxLength = 1000,
  onTranscriptReady,
}: UseVoiceInputOptions) {
  const ctor = getSpeechRecognitionConstructor();
  const isSupported = ctor !== null;

  const [lang, setLang] = useState<VoiceLanguage>(initialLang);
  const [status, setStatus] = useState<VoiceRecognitionStatus>(
    isSupported ? 'idle' : 'unsupported',
  );
  const [errorCode, setErrorCode] = useState<VoiceErrorCode | null>(
    isSupported ? null : 'unsupported',
  );
  const [interimText, setInterimText] = useState('');
  const [truncated, setTruncated] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const finalBufferRef = useRef('');
  const interimBufferRef = useRef('');
  const userStoppedRef = useRef(false);
  const onTranscriptReadyRef = useRef(onTranscriptReady);
  onTranscriptReadyRef.current = onTranscriptReady;

  useEffect(() => {
    setLang(initialLang);
  }, [initialLang]);

  // Ensure microphone session is aborted on component unmount — never record in background.
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore cleanup errors
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const stop = useCallback(() => {
    userStoppedRef.current = true;
    const rec = recognitionRef.current;
    if (!rec) return;
    setStatus('processing');
    try {
      rec.stop();
    } catch {
      setStatus('idle');
    }
  }, []);

  const cancel = useCallback(() => {
    userStoppedRef.current = true;
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    finalBufferRef.current = '';
    setInterimText('');
    setTruncated(false);
    if (rec) {
      try {
        rec.abort();
      } catch {
        // ignore
      }
    }
    setStatus(isSupported ? 'idle' : 'unsupported');
    setErrorCode(isSupported ? null : 'unsupported');
  }, [isSupported]);

  const start = useCallback(() => {
    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setStatus('unsupported');
      setErrorCode('unsupported');
      return;
    }

    // Abort any prior active instance before starting a new one.
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    userStoppedRef.current = false;
    finalBufferRef.current = '';
    interimBufferRef.current = '';
    setInterimText('');
    setTruncated(false);
    setErrorCode(null);

    const rec = new RecognitionCtor();
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      setStatus('listening');
    };

    rec.onresult = (event) => {
      let finalChunk = '';
      let interimChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (!result) continue;
        const alt = result[0];
        if (!alt?.transcript) continue;
        if (result.isFinal) {
          finalChunk += ` ${alt.transcript}`;
        } else {
          interimChunk += ` ${alt.transcript}`;
        }
      }
      if (finalChunk.trim()) {
        finalBufferRef.current = `${finalBufferRef.current} ${finalChunk}`.trim();
      }
      interimBufferRef.current = interimChunk.trim();
      setInterimText(interimBufferRef.current);
    };

    rec.onerror = (event) => {
      const mapped = mapSpeechErrorCode(event.error);
      if (mapped === 'aborted' && userStoppedRef.current) {
        setStatus('idle');
        setErrorCode(null);
        return;
      }
      setStatus('error');
      setErrorCode(mapped);
    };

    rec.onend = () => {
      recognitionRef.current = null;
      const combined = `${finalBufferRef.current} ${interimBufferRef.current}`.trim();
      interimBufferRef.current = '';
      setInterimText('');

      setStatus((prev) => {
        if (prev === 'error') return 'error';
        if (!combined) {
          setErrorCode(userStoppedRef.current ? null : 'empty_transcript');
          return userStoppedRef.current ? 'idle' : 'error';
        }
        const capped = truncateTranscript(combined, maxLength);
        setTruncated(capped.truncated);
        onTranscriptReadyRef.current?.(capped.text);
        return 'ready';
      });
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      recognitionRef.current = null;
      setStatus('error');
      setErrorCode('recognition_failed');
    }
  }, [lang, maxLength]);

  return {
    isSupported,
    lang,
    setLang,
    status,
    errorCode,
    interimText,
    truncated,
    start,
    stop,
    cancel,
  };
}

export function useSpeechSynthesis(lang: VoiceLanguage) {
  const hasApi =
    typeof window !== 'undefined' &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() =>
    hasApi ? window.speechSynthesis.getVoices() : [],
  );
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    if (!hasApi) return;
    const update = () => setVoices(window.speechSynthesis.getVoices());
    update();
    window.speechSynthesis.addEventListener?.('voiceschanged', update);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', update);
      window.speechSynthesis.cancel();
    };
  }, [hasApi]);

  const matchedVoice = hasApi ? findBestVoice(voices, lang) : null;
  const canSpeak = hasApi && matchedVoice !== null;

  const stop = useCallback(() => {
    if (!hasApi) return;
    window.speechSynthesis.cancel();
    setSpeakingId(null);
  }, [hasApi]);

  const speak = useCallback(
    (text: string, id: string) => {
      if (!hasApi || !matchedVoice) return;
      const clean = text.replace(/\[\d+]/g, '').trim();
      if (!clean) return;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.voice = matchedVoice;
      utterance.lang = matchedVoice.lang || lang;
      utterance.rate = 0.95;
      utterance.onend = () => setSpeakingId((cur) => (cur === id ? null : cur));
      utterance.onerror = () => setSpeakingId((cur) => (cur === id ? null : cur));
      setSpeakingId(id);
      window.speechSynthesis.speak(utterance);
    },
    [hasApi, lang, matchedVoice],
  );

  return {
    hasApi,
    canSpeak,
    matchedVoiceName: matchedVoice?.name ?? null,
    speakingId,
    speak,
    stop,
  };
}
