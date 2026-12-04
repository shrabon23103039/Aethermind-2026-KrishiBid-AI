import type { AnswerDto, Citation } from '@krishibid/shared';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icons.js';
import SpeakResponseButton from '../components/SpeakResponseButton.js';
import VoiceComposerBar from '../components/VoiceComposerBar.js';
import { DemoBadge, ErrorNote } from '../components/ui.js';
import { api } from '../lib/api.js';
import { currentLocale } from '../lib/i18n.js';
import { localeToVoiceLanguage, useSpeechSynthesis } from '../lib/voice.js';

interface Turn {
  role: 'user' | 'assistant';
  content: string;
  citations?: Citation[];
  sufficient?: boolean;
  degraded?: boolean;
  cached?: boolean;
}

/** Openers, in both languages, so the first question does not have to be invented. */
const STARTERS = [
  'advisor.starter1',
  'advisor.starter2',
  'advisor.starter3',
  'advisor.starter4',
] as const;

/**
 * Renders citation markers as clickable superscripts.
 *
 * Making [n] a real link to the source is the visible half of the grounding guarantee: an answer
 * the farmer can check is an answer they can trust, and it is what distinguishes this from a
 * chatbot that sounds confident.
 */
function AnswerText({ text, citations }: { text: string; citations: Citation[] }) {
  const parts = text.split(/(\[\d+])/g);

  return (
    <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-slate-800">
      {parts.map((part, i) => {
        const match = /^\[(\d+)]$/.exec(part);
        if (!match) return <span key={i}>{part}</span>;

        const n = Number(match[1]);
        const citation = citations.find((c) => c.n === n);
        if (!citation) return null;

        return (
          <a
            key={i}
            href={citation.url}
            target="_blank"
            rel="noreferrer noopener"
            title={citation.title}
            className="mx-0.5 rounded bg-brand-100 px-1 align-super text-[10px] font-bold text-brand-800 hover:bg-brand-200"
          >
            {n}
          </a>
        );
      })}
    </p>
  );
}

/**
 * Sources, folded away.
 *
 * They were always open, which put a list of URLs between every answer and the next question and
 * made a two-line reply look like a document. Collapsed, with the count on the summary, so the
 * fact that an answer IS sourced stays visible while the list itself is opt-in.
 */
function Sources({ citations }: { citations: Citation[] }) {
  const { t } = useTranslation();
  if (citations.length === 0) return null;

  return (
    <details className="mt-3 border-t border-slate-100 pt-2.5">
      <summary className="inline-flex min-h-touch cursor-pointer list-none items-center text-sm font-semibold text-slate-600 hover:text-brand-800">
        {t('advisor.sources')} · {citations.length}
      </summary>
      <ul className="mt-1.5 space-y-1.5">
        {citations.map((c) => (
          <li key={c.n} className="text-sm">
            <a
              href={c.url}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex min-h-touch items-center text-brand-700 underline hover:text-brand-900"
            >
              [{c.n}] {c.title}
              {c.section ? ` — ${c.section}` : ''}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

/**
 * The Bangla farming advisor.
 *
 * Laid out as a conversation that owns the screen: the thread scrolls, the composer is pinned to
 * the bottom, and neither depends on a hardcoded viewport arithmetic. It previously used
 * `h-[calc(100vh-14rem)]` — a number guessed against a header that has since changed height and a
 * footer that no longer renders here — which is why the page had a screen of dead space in the
 * middle and the composer floated in it.
 *
 * The answer is only ever as good as the knowledge base behind it, and the interface says so:
 * "not enough in the sources" is shown as its own state rather than dressed up as an answer.
 */
export default function AdvisorPage() {
  const { t } = useTranslation();
  const locale = currentLocale();

  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [failedQuestion, setFailedQuestion] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const tts = useSpeechSynthesis(localeToVoiceLanguage(locale));

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns]);

  const ask = useMutation({
    mutationFn: (q: string) =>
      api.post<AnswerDto>('/advisory/ask', { question: q, locale, sessionId }),
    onSuccess: (answer) => {
      setFailedQuestion(null);
      setSessionId(answer.sessionId);
      setTurns((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: answer.answer,
          citations: answer.citations,
          sufficient: answer.sufficient,
          degraded: answer.degraded,
          cached: answer.cached,
        },
      ]);
    },
    onError: (_err, submittedQuestion) => {
      setFailedQuestion(submittedQuestion);
    },
  });

  const send = (raw: string): void => {
    const q = raw.trim();
    if (!q || ask.isPending) return;
    setFailedQuestion(null);
    setTurns((prev) => [...prev, { role: 'user', content: q }]);
    setQuestion('');
    ask.mutate(q);
  };

  return (
    /**
     * Fills the viewport below the header, whatever that header happens to be.
     *
     * `100dvh` rather than `100vh`: on mobile Safari and Chrome the address bar makes `vh` taller
     * than what is actually visible, so the composer sat below the fold until you scrolled — on
     * the page whose entire job is a text box.
     */
    <div className="-mt-5 flex h-[calc(100dvh-4rem)] flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-gov-200 bg-gov-50 text-gov-700">
            <Icon name="advisor" className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-bold text-brand-800">{t('advisor.title')}</h1>
            <p className="text-sm text-ink-muted">{t('advisor.subtitle')}</p>
          </div>
        </div>
        <DemoBadge />
      </header>

      <p className="mt-3 rounded-lg border border-gov-200 bg-gov-50 px-3 py-2 text-xs text-gov-900">
        {t('demo.aiDisclaimer')}
      </p>

      <div className="flex-1 space-y-4 overflow-y-auto py-5" aria-live="polite">
        {turns.length === 0 && (
          <div className="mx-auto max-w-lg py-8 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
              <Icon name="advisor" className="h-7 w-7" />
            </span>
            <p className="mt-4 text-base leading-relaxed text-slate-700">{t('advisor.intro')}</p>

            {/* Openers rather than a blank box. The hardest question to ask an assistant is the
                first one, and these also demonstrate that Bangla is understood. */}
            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {STARTERS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => send(t(key))}
                  className="min-h-touch rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm leading-relaxed text-slate-800 transition hover:border-brand-300 hover:text-brand-800"
                >
                  {t(key)}
                </button>
              ))}
            </div>
          </div>
        )}

        {turns.map((turn, i) =>
            turn.role === 'user' ? (
              <div key={i} className="flex justify-end">
                <p className="max-w-[85%] rounded-2xl rounded-br-md bg-brand-800 px-4 py-2.5 text-[15px] text-white">
                  {turn.content}
                </p>
              </div>
          ) : (
            <div key={i} className="flex gap-2.5">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                <Icon name="advisor" className="h-4 w-4" />
              </span>

              <div className="min-w-0 max-w-[85%] rounded-2xl rounded-tl-md border border-slate-200 bg-white px-4 py-3">
                {/* Degraded and insufficient states are labelled, never disguised as a normal
                    answer. An advisor that hides how sure it is, is worse than no advisor. */}
                {turn.degraded && (
                  <p className="badge mb-2 bg-amber-100 text-amber-900">
                    <Icon name="review" className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('advisor.degraded')}
                  </p>
                )}
                {turn.sufficient === false && !turn.degraded && (
                  <p className="badge mb-2 bg-slate-100 text-slate-700">
                    <Icon name="advisor" className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('advisor.insufficient')}
                  </p>
                )}
                {turn.cached && (
                  <p className="badge mb-2 bg-brand-50 text-brand-800">
                    <Icon name="verified" className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('advisor.cached')}
                  </p>
                )}

                <AnswerText text={turn.content} citations={turn.citations ?? []} />
                <SpeakResponseButton
                  id={`advisor-${i}`}
                  text={turn.content}
                  hasApi={tts.hasApi}
                  canSpeak={tts.canSpeak}
                  speakingId={tts.speakingId}
                  onSpeak={tts.speak}
                  onStop={tts.stop}
                />
                <Sources citations={turn.citations ?? []} />
              </div>
            </div>
          ),
        )}

        {ask.isPending && (
          <div className="flex gap-2.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
              <Icon name="advisor" className="h-4 w-4" />
            </span>
            {/* Three dots rather than a spinner with a label: it reads as the other side typing,
                which is what is actually happening. */}
            <div className="flex items-center gap-1 rounded-2xl rounded-tl-md border border-slate-200 bg-white px-4 py-4">
              {[0, 150, 300].map((delay) => (
                <span
                  key={delay}
                  className="h-2 w-2 animate-bounce rounded-full bg-brand-400"
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </div>
          </div>
        )}

        {ask.isError && (
          <ErrorNote
            error={ask.error}
            onRetry={
              failedQuestion
                ? () => {
                    if (!ask.isPending) ask.mutate(failedQuestion);
                  }
                : undefined
            }
          />
        )}
        <div ref={bottom} />
      </div>

      <VoiceComposerBar
        maxLength={1000}
        disabled={ask.isPending}
        onTranscriptReady={(text) => {
          setQuestion((prev) => (prev.trim() ? `${prev.trim()} ${text}`.slice(0, 1000) : text));
          inputRef.current?.focus();
        }}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(question);
        }}
        className="flex gap-2 border-t border-slate-200 bg-surface py-3"
      >
        <input
          ref={inputRef}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={t('advisor.placeholder')}
          className="field flex-1"
          aria-label={t('advisor.placeholder')}
          maxLength={1000}
        />
        <button
          type="submit"
          className="btn-primary px-5"
          disabled={ask.isPending || !question.trim()}
          aria-label={t('advisor.send')}
        >
          <Icon name="arrowRight" className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
