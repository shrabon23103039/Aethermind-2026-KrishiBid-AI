import { Icon } from './icons.js';
import { currentLocale } from '../lib/i18n.js';

interface SpeakResponseButtonProps {
  id: string;
  text: string;
  hasApi: boolean;
  canSpeak: boolean;
  speakingId: string | null;
  onSpeak: (text: string, id: string) => void;
  onStop: () => void;
}

export default function SpeakResponseButton({
  id,
  text,
  hasApi,
  canSpeak,
  speakingId,
  onSpeak,
  onStop,
}: SpeakResponseButtonProps) {
  const locale = currentLocale();
  const isSpeakingThis = speakingId === id;

  if (!hasApi) return null;

  if (!canSpeak) {
    return (
      <p className="mt-2 text-[11px] text-slate-500">
        {locale === 'bn'
          ? 'এই ব্রাউজারে বাংলা ভয়েস শোনা সমর্থিত নয়; উপরের লেখা পড়ুন।'
          : 'Spoken voice output is unavailable for this language in your browser.'}
      </p>
    );
  }

  return (
    <div className="mt-2 flex items-center gap-2">
      <button
        type="button"
        onClick={() => (isSpeakingThis ? onStop() : onSpeak(text, id))}
        aria-pressed={isSpeakingThis}
        className="inline-flex min-h-touch items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-800"
      >
        <Icon name="volume" className="h-3.5 w-3.5" />
        <span>
          {isSpeakingThis
            ? locale === 'bn'
              ? 'শোনা থামান'
              : 'Stop audio'
            : locale === 'bn'
              ? 'উত্তর শুনুন'
              : 'Listen'}
        </span>
      </button>
    </div>
  );
}
