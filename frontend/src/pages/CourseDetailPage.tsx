import type {
  CertificateOwnerDto,
  CourseDetailDto,
  CourseProgressDto,
  QuizAttemptDto,
} from '@krishibid/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CardSkeleton, ErrorNote } from '../components/ui.js';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.js';
import { formatNumber } from '../lib/format.js';
import { currentLocale } from '../lib/i18n.js';

export default function CourseDetailPage() {
  const { slug = '' } = useParams();
  const locale = currentLocale();
  const user = useAuth((s) => s.user);
  const queryClient = useQueryClient();

  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [lastAttempt, setLastAttempt] = useState<QuizAttemptDto | null>(null);

  const course = useQuery({
    queryKey: ['learning', 'course', slug],
    queryFn: () => api.get<CourseDetailDto>(`/learning/courses/${slug}`),
  });

  const progressList = useQuery({
    queryKey: ['learning', 'progress'],
    queryFn: () => api.get<CourseProgressDto[]>('/learning/progress'),
    enabled: Boolean(user),
  });

  const invalidate = (): void => {
    void queryClient.invalidateQueries({ queryKey: ['learning', 'progress'] });
    void queryClient.invalidateQueries({ queryKey: ['learning', 'certificates'] });
  };

  const completeLesson = useMutation({
    mutationFn: (lessonId: string) =>
      api.post<CourseProgressDto>(`/learning/courses/${slug}/lessons/${lessonId}/complete`),
    onSuccess: invalidate,
  });

  const submitQuiz = useMutation({
    mutationFn: () =>
      api.post<{
        attempt: QuizAttemptDto;
        progress: CourseProgressDto;
        certificate: CertificateOwnerDto | null;
      }>(`/learning/courses/${slug}/quiz`, {
        answers: Object.entries(answers).map(([questionId, optionId]) => ({
          questionId,
          optionId,
        })),
        idempotencyKey: `quiz-${slug}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      }),
    onSuccess: (res) => {
      setLastAttempt(res.attempt);
      invalidate();
    },
  });

  if (course.isLoading) return <CardSkeleton count={2} />;
  if (course.isError) return <ErrorNote error={course.error} onRetry={() => void course.refetch()} />;
  if (!course.data) return null;

  const c = course.data;
  const lessons = c.lessons;
  const currentLesson = lessons.find((l) => l.id === activeLessonId) ?? lessons[0];
  const myProgress = (progressList.data ?? []).find((p) => p.courseSlug === c.slug);
  const completedSet = new Set(myProgress?.completedLessonIds ?? []);
  const allQuestionsAnswered = c.quiz.questions.every((q) => Boolean(answers[q.id]));
  const attemptsLeft = Math.max(0, c.quiz.maxAttempts - (myProgress?.attemptsUsed ?? 0));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to="/learn" className="text-sm font-semibold text-brand-700 hover:underline">
          ← {locale === 'bn' ? 'শিক্ষা কেন্দ্রে ফিরুন' : 'Back to Learning Centre'}
        </Link>
        {myProgress?.certificateCode && (
          <Link to={`/certificate/${myProgress.certificateCode}`} className="btn-primary text-sm">
            {locale === 'bn' ? 'সনদ দেখুন' : 'View Certificate'}
          </Link>
        )}
      </div>

      <header className="card space-y-2">
        <h1 className="text-2xl font-bold text-brand-900">{c.title[locale]}</h1>
        <p className="text-sm text-slate-600">{c.description[locale]}</p>
        <p className="text-xs text-slate-600">{c.sourceNote[locale]}</p>
        {myProgress && (
          <div className="pt-2">
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>
                {locale === 'bn' ? 'পাঠ সম্পন্ন:' : 'Lessons completed:'}{' '}
                {formatNumber(completedSet.size, locale)} / {formatNumber(lessons.length, locale)} (
                {formatNumber(myProgress.completionPercent, locale)}%)
              </span>
              <span>
                {myProgress.quizPassed
                  ? locale === 'bn'
                    ? 'কুইজ উত্তীর্ণ'
                    : 'Quiz Passed'
                  : locale === 'bn'
                    ? `পাস নম্বর: ${formatNumber(c.passPercent, locale)}%`
                    : `Pass mark: ${c.passPercent}%`}
              </span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-brand-700"
                style={{ width: `${myProgress.completionPercent}%` }}
              />
            </div>
          </div>
        )}
      </header>

      <div className="grid gap-5 lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-start">
        <nav aria-label="Course lessons" className="card space-y-1.5">
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-700">
            {locale === 'bn' ? 'পাঠ তালিকা' : 'Lessons'}
          </h2>
          {lessons.map((l) => {
            const done = completedSet.has(l.id);
            const active = currentLesson?.id === l.id;
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => setActiveLessonId(l.id)}
                className={`flex min-h-touch w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition ${
                  active
                    ? 'bg-brand-50 font-semibold text-brand-900'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="min-w-0 truncate">
                  {formatNumber(l.order, locale)}. {l.title[locale]}
                </span>
                {done && (
                  <span className="shrink-0 text-xs font-bold text-brand-700" aria-label="Completed">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-6">
          {currentLesson && (
            <article className="card space-y-4">
              <div>
                <p className="text-xs font-semibold text-brand-700">
                  {locale === 'bn' ? `পাঠ ${formatNumber(currentLesson.order, locale)}` : `Lesson ${currentLesson.order}`} ·{' '}
                  {formatNumber(currentLesson.durationMinutes, locale)} {locale === 'bn' ? 'মিনিট' : 'min'}
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  {currentLesson.title[locale]}
                </h2>
                <p className="mt-1 text-sm text-slate-600">{currentLesson.summary[locale]}</p>
              </div>

              {currentLesson.objectives[locale].length > 0 && (
                <div className="rounded-xl bg-brand-50 p-4">
                  <p className="text-sm font-bold text-brand-900">
                    {locale === 'bn' ? 'শিখনফল' : 'Learning Objectives'}
                  </p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-brand-900">
                    {currentLesson.objectives[locale].map((obj, i) => (
                      <li key={i}>{obj}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-4">
                {currentLesson.sections.map((sec, i) => (
                  <div key={i} className="space-y-1">
                    <h3 className="font-bold text-slate-900">{sec.heading[locale]}</h3>
                    <p className="text-[15px] leading-relaxed text-slate-700">
                      {sec.body[locale]}
                    </p>
                  </div>
                ))}
              </div>

              <p className="border-t border-slate-100 pt-3 text-xs text-slate-600">
                {locale === 'bn' ? 'তথ্যসূত্র:' : 'Source:'} {currentLesson.sourceAttribution}
              </p>

              {user ? (
                <button
                  type="button"
                  disabled={completeLesson.isPending || completedSet.has(currentLesson.id)}
                  onClick={() => completeLesson.mutate(currentLesson.id)}
                  className="btn-primary"
                >
                  {completedSet.has(currentLesson.id)
                    ? locale === 'bn'
                      ? 'পাঠ সম্পন্ন হয়েছে ✓'
                      : 'Lesson Completed ✓'
                    : completeLesson.isPending
                      ? locale === 'bn'
                        ? 'সংরক্ষণ হচ্ছে…'
                        : 'Saving…'
                      : locale === 'bn'
                        ? 'পাঠ সম্পন্ন হিসেবে চিহ্নিত করুন'
                        : 'Mark Lesson Complete'}
                </button>
              ) : (
                <Link to="/login" className="btn-secondary inline-flex">
                  {locale === 'bn' ? 'অগ্রগতি সংরক্ষণে লগইন করুন' : 'Log in to save progress'}
                </Link>
              )}
            </article>
          )}

          <section className="card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {locale === 'bn' ? 'মূল্যায়ন কুইজ' : 'Course Assessment Quiz'}
                </h2>
                <p className="text-xs text-slate-600">
                  {locale === 'bn'
                    ? `পাস নম্বর: ${formatNumber(c.passPercent, locale)}% · বাকি চেষ্টা: ${formatNumber(attemptsLeft, locale)}`
                    : `Pass mark: ${c.passPercent}% · Remaining attempts: ${attemptsLeft}`}
                </p>
              </div>
              {myProgress?.quizPassed && (
                <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-800">
                  {locale === 'bn'
                    ? `উত্তীর্ণ (${formatNumber(myProgress.bestScorePercent, locale)}%)`
                    : `Passed (${myProgress.bestScorePercent}%)`}
                </span>
              )}
            </div>

            {lastAttempt && (
              <div
                role="status"
                className={`rounded-xl border px-4 py-3 text-sm ${
                  lastAttempt.passed
                    ? 'border-brand-200 bg-brand-50 text-brand-900'
                    : 'border-amber-200 bg-amber-50 text-amber-950'
                }`}
              >
                <p className="font-bold">
                  {lastAttempt.passed
                    ? locale === 'bn'
                      ? `অভিনন্দন! আপনি ${formatNumber(lastAttempt.scorePercent, locale)}% নম্বর পেয়ে উত্তীর্ণ হয়েছেন।`
                      : `Congratulations! You passed with ${lastAttempt.scorePercent}%.`
                    : locale === 'bn'
                      ? `আপনার স্কোর ${formatNumber(lastAttempt.scorePercent, locale)}%। পাসের জন্য ${formatNumber(c.passPercent, locale)}% প্রয়োজন।`
                      : `You scored ${lastAttempt.scorePercent}%. ${c.passPercent}% is required to pass.`}
                </p>
              </div>
            )}

            {submitQuiz.isError && <ErrorNote error={submitQuiz.error} />}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitQuiz.mutate();
              }}
              className="space-y-4"
            >
              {c.quiz.questions.map((q, qi) => {
                const fb = lastAttempt?.feedback.find((f) => f.questionId === q.id);
                return (
                  <fieldset key={q.id} className="space-y-2 rounded-xl border border-slate-200 p-4">
                    <legend className="px-1 text-sm font-bold text-slate-900">
                      {formatNumber(qi + 1, locale)}. {q.prompt[locale]}
                    </legend>
                    <div className="space-y-1.5">
                      {q.options.map((opt) => (
                        <label
                          key={opt.id}
                          className="flex min-h-touch cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm text-slate-800 hover:bg-slate-50"
                        >
                          <input
                            type="radio"
                            name={`q-${q.id}`}
                            value={opt.id}
                            checked={answers[q.id] === opt.id}
                            onChange={() =>
                              setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))
                            }
                            disabled={!user || attemptsLeft === 0}
                          />
                          <span>{opt.label[locale]}</span>
                        </label>
                      ))}
                    </div>
                    {fb && (
                      <p
                        className={`text-xs font-semibold ${
                          fb.correct ? 'text-brand-700' : 'text-red-700'
                        }`}
                      >
                        {fb.correct
                          ? locale === 'bn'
                            ? 'সঠিক উত্তর ✓'
                            : 'Correct ✓'
                          : locale === 'bn'
                            ? 'সঠিক নয় — আবার চেষ্টা করুন'
                            : 'Incorrect — please review lesson'}
                      </p>
                    )}
                  </fieldset>
                );
              })}

              {user ? (
                <button
                  type="submit"
                  disabled={!allQuestionsAnswered || submitQuiz.isPending || attemptsLeft === 0}
                  className="btn-primary w-full"
                >
                  {submitQuiz.isPending
                    ? locale === 'bn'
                      ? 'মূল্যায়ন হচ্ছে…'
                      : 'Grading…'
                    : locale === 'bn'
                      ? 'কুইজ জমা দিন'
                      : 'Submit Quiz'}
                </button>
              ) : (
                <Link to="/login" className="btn-primary block w-full text-center">
                  {locale === 'bn' ? 'কুইজে অংশ নিতে লগইন করুন' : 'Log in to take quiz'}
                </Link>
              )}
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
