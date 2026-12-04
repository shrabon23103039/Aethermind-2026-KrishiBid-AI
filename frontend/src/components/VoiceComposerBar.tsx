import { Icon } from './icons.js';
import { currentLocale } from '../lib/i18n.js';
import {
  localeToVoiceLanguage,
  useVoiceInput,
  type VoiceErrorCode,
  type VoiceLanguage,
} from '../lib/voice.js';

interface VoiceComposerBarProps {
  maxLength: number;
  disabled?: boolean;
  onTranscriptReady: (text: string) => void;
}

function errorMessage(code: VoiceErrorCode | null, locale: 'bn' | 'en'): string | null {
  if (!code) return null;
  const map: Record<VoiceErrorCode, { bn: string; en: string }> = {
    unsupported: {
      bn: 'এই ব্রাউজারে সরাসরি ভয়েস ইনপুট সমর্থিত নয়। নিচের ঘরে বাংলা বা ইংরেজিতে লিখে প্রশ্ন পাঠান।',
      en: 'Voice input is not supported in this browser. Type your question below instead.',
    },
    permission_denied: {
      bn: 'মাইক্রোফোনের অনুমতি দেওয়া হয়নি। ব্রাউজার সেটিংস থেকে মাইক্রোফোন অনুমতি দিন অথবা নিচে লিখে পাঠান।',
      en: 'Microphone permission was denied. Allow microphone access in browser settings or type below.',
    },
    mic_unavailable: {
      bn: 'কোনো মাইক্রোফোন পাওয়া যায়নি। ডিভাইসের মাইক্রোফোন পরীক্ষা করুন অথবা লিখে প্রশ্ন করুন।',
      en: 'No microphone was detected. Check your device microphone or type your question.',
    },
    no_speech: {
      bn: 'কোনো কথা শনাক্ত হয়নি। মাইক্রোফোনের কাছে স্পষ্টভাবে বলুন অথবা নিচে লিখুন।',
      en: 'No speech was detected. Speak clearly near the microphone or type below.',
    },
    network_error: {
      bn: 'নেটওয়ার্ক সমস্যার কারণে ভয়েস শনাক্ত করা যায়নি। আবার চেষ্টা করুন অথবা লিখে পাঠান।',
      en: 'Network error during speech recognition. Retry or type your question below.',
    },
    aborted: {
      bn: 'ভয়েস রেকর্ডিং বাতিল করা হয়েছে।',
      en: 'Voice recording was cancelled.',
    },
    empty_transcript: {
      bn: 'কোনো লেখা তৈরি হয়নি। আবার চেষ্টা করুন অথবা নিচে টাইপ করুন।',
      en: 'No text was captured. Try speaking again or type below.',
    },
    recognition_failed: {
      bn: 'ভয়েস শনাক্তকরণে সমস্যা হয়েছে। অনুগ্রহ করে নিচের ঘরে লিখে প্রশ্ন পাঠান।',
      en: 'Speech recognition failed. Please type your question in the text box below.',
    },
  };
  return map[code][locale];
}

export default function VoiceComposerBar({
  maxLength,
  disabled = false,
  onTranscriptReady,
}: VoiceComposerBarProps) {
  const locale = currentLocale();
  const voice = useVoiceInput({
    initialLang: localeToVoiceLanguage(locale),
    maxLength,
    onTranscriptReady,
  });

  const toggleLanguage = () => {
    const next: VoiceLanguage = voice.lang === 'bn-BD' ? 'en-US' : 'bn-BD';
    voice.setLang(next);
  };

  const errText = errorMessage(voice.errorCode, locale);
  const isListening = voice.status === 'listening';
  const isProcessing = voice.status === 'processing';

  return (
    <div className="space-y-1.5 border-t border-slate-100 bg-slate-50/70 px-3 py-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={disabled || !voice.isSupported}
            onClick={() => (isListening ? voice.stop() : voice.start())}
            aria-pressed={isListening}
            aria-label={
              isListening
                ? locale === 'bn'
                  ? 'ভয়েস রেকর্ডিং থামান'
                  : 'Stop voice recording'
                : locale === 'bn'
                  ? 'ভয়েসে প্রশ্ন বলুন'
                  : 'Speak your question'
            }
            className={`inline-flex min-h-touch items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              !voice.isSupported
                ? 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-500'
                : isListening
                  ? 'bg-rose-600 text-white shadow-sm hover:bg-rose-700'
                  : 'border border-brand-200 bg-white text-brand-800 hover:bg-brand-50'
            }`}
          >
            <Icon name="mic" className="h-4 w-4" />
            <span>
              {isListening
                ? locale === 'bn'
                  ? 'থামান (শুনছি...)'
                  : 'Stop (Listening...)'
                : isProcessing
                  ? locale === 'bn'
                    ? 'প্রক্রিয়াকরণ চলছে...'
                    : 'Processing...'
                  : locale === 'bn'
                    ? 'ভয়েসে বলুন'
                    : 'Voice Input'}
            </span>
          </button>

          {isListening && (
            <button
              type="button"
              onClick={voice.cancel}
              className="min-h-touch rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              {locale === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>
          )}

          <button
            type="button"
            disabled={isListening || isProcessing}
            onClick={toggleLanguage}
            aria-label={
              locale === 'bn' ? 'ভয়েস ভাষা পরিবর্তন করুন' : 'Switch voice recognition language'
            }
            className="min-h-touch rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
          >
            {voice.lang === 'bn-BD' ? 'বাংলা (bn-BD)' : 'English (en-US)'}
          </button>
        </div>

        <span className="text-[11px] text-slate-600">
          {locale === 'bn'
            ? 'মাইক্রোফোন চাপলে চালু হবে; অডিও সংরক্ষণ করা হয় না।'
            : 'Mic activates only on click; no audio is stored.'}
        </span>
      </div>

      <div aria-live="polite" className="space-y-1">
        {isListening && (
          <p className="font-medium text-rose-700">
            {voice.interimText
              ? `${locale === 'bn' ? 'শোনা যাচ্ছে: ' : 'Hearing: '}${voice.interimText}`
              : locale === 'bn'
                ? 'এখন বলুন — বলা শেষ হলে "থামান" চাপুন।'
                : 'Speak now — press Stop when finished.'}
          </p>
        )}

        {voice.status === 'ready' && (
          <p className="font-medium text-emerald-800">
            {locale === 'bn'
              ? 'ভয়েস থেকে লেখা তৈরি হয়েছে। নিচের ঘরে দেখে ও প্রয়োজনে সম্পাদনা করে পাঠান।'
              : 'Transcript ready below. Please review or edit before sending.'}
            {voice.truncated
              ? locale === 'bn'
                ? ' (দীর্ঘ লেখা সীমাবদ্ধ করা হয়েছে)'
                : ' (Truncated to max length)'
              : ''}
          </p>
        )}

        {errText && <p className="text-amber-900">{errText}</p>}
      </div>
    </div>
  );
}
