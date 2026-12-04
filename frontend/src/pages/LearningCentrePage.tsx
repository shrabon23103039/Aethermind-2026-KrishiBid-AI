import type {
  CertificateOwnerDto,
  CourseProgressDto,
  CourseSummaryDto,
  LearningCategory,
} from '@krishibid/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../components/icons.js';
import { CardSkeleton, EmptyState, ErrorNote, PageHeader, SectionHeader } from '../components/ui.js';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.js';
import { formatDate, formatNumber } from '../lib/format.js';
import { currentLocale } from '../lib/i18n.js';

const CATEGORY_LABELS: Record<'all' | LearningCategory, { bn: string; en: string }> = {
  all: { bn: 'সব কোর্স', en: 'All Courses' },
  soil_health: { bn: 'মাটির স্বাস্থ্য', en: 'Soil Health' },
  seed_crop: { bn: 'বীজ ও ফসল', en: 'Seeds & Crops' },
  pest_disease: { bn: 'বালাই ব্যবস্থাপনা', en: 'Pest Prevention' },
  post_harvest: { bn: 'সংগ্রহ-পরবর্তী', en: 'Post-Harvest' },
  market_readiness: { bn: 'বাজার প্রস্তুতি', en: 'Market Readiness' },
};

export default function LearningCentrePage() {
  const locale = currentLocale();
  const user = useAuth((s) => s.user);
  const [category, setCategory] = useState<'all' | LearningCategory>('all');

  const courses = useQuery({
    queryKey: ['learning', 'courses', category],
    queryFn: () =>
      api.get<CourseSummaryDto[]>(
        category === 'all' ? '/learning/courses' : `/learning/courses?category=${category}`,
      ),
  });

  const progress = useQuery({
    queryKey: ['learning', 'progress'],
    queryFn: () => api.get<CourseProgressDto[]>('/learning/progress'),
    enabled: Boolean(user),
  });

  const certificates = useQuery({
    queryKey: ['learning', 'certificates'],
    queryFn: () => api.get<CertificateOwnerDto[]>('/learning/certificates'),
    enabled: Boolean(user),
  });

  const progressBySlug = new Map((progress.data ?? []).map((p) => [p.courseSlug, p]));

  return (
    <div className="space-y-6">
      <PageHeader
        title={locale === 'bn' ? 'কৃষি শিক্ষা কেন্দ্র' : 'KrishiBid AI Learning Centre'}
        subtitle={
          locale === 'bn'
            ? 'বাস্তব কৃষি দক্ষতা, কুইজ ও যাচাইযোগ্য কোর্স সম্পন্ন সনদ'
            : 'Practical farming courses, quizzes, and verifiable completion certificates'
        }
        demoBadge
      />

      <p className="rounded-lg border border-line bg-surface-soft px-4 py-2.5 text-sm text-ink-muted">
        {locale === 'bn'
          ? 'শিক্ষামূলক নোট: এগুলো সাধারণ কৃষি শিক্ষামূলক পাঠ্যক্রম। মাঠপর্যায়ের নির্দিষ্ট পরামর্শের জন্য উপজেলা কৃষি অফিস বা ১৬১২৩ নম্বরে যোগাযোগ করুন।'
          : 'Educational Notice: Lessons provide general agricultural guidance only. Consult your Upazila Agriculture Officer or helpline 16123 for plot-specific advice.'}
      </p>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Course categories">
        {(Object.keys(CATEGORY_LABELS) as ('all' | LearningCategory)[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`min-h-touch rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              category === cat
                ? 'bg-brand-700 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {CATEGORY_LABELS[cat][locale]}
          </button>
        ))}
      </div>

      {courses.isLoading && <CardSkeleton count={3} />}
      {courses.isError && <ErrorNote error={courses.error} onRetry={() => void courses.refetch()} />}

      {courses.data && courses.data.length === 0 && (
        <EmptyState
          icon="learn"
          title={locale === 'bn' ? 'এই বিভাগে এখনো কোনো কোর্স নেই' : 'No courses in this category yet'}
        />
      )}

      {courses.data && courses.data.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {courses.data.map((c) => {
            const p = progressBySlug.get(c.slug);
            const pct = p?.completionPercent ?? 0;

            return (
              <article key={c.id} className="card flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 font-semibold text-brand-800">
                      {CATEGORY_LABELS[c.category][locale]}
                    </span>
                    <span className="text-slate-600">
                      {formatNumber(c.lessonCount, locale)} {locale === 'bn' ? 'টি পাঠ' : 'lessons'} ·{' '}
                      {formatNumber(c.durationMinutes, locale)} {locale === 'bn' ? 'মিনিট' : 'min'}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900">{c.title[locale]}</h2>
                  <p className="text-sm leading-relaxed text-slate-600">{c.description[locale]}</p>
                </div>

                <div className="space-y-3 border-t border-slate-100 pt-3">
                  {user && p && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-medium text-slate-700">
                        <span>
                          {locale === 'bn' ? 'অগ্রগতি' : 'Progress'}: {formatNumber(pct, locale)}%
                        </span>
                        {p.quizPassed && (
                          <span className="font-semibold text-brand-700">
                            {locale === 'bn' ? 'কুইজ উত্তীর্ণ' : 'Quiz Passed'}
                          </span>
                        )}
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-brand-700" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Link to={`/learn/${c.slug}`} className="btn-primary flex-1 text-center text-sm">
                      {p
                        ? locale === 'bn'
                          ? 'কোর্স চালিয়ে যান'
                          : 'Continue Course'
                        : locale === 'bn'
                          ? 'শেখা শুরু করুন'
                          : 'Start Learning'}
                    </Link>
                    {p?.certificateCode && (
                      <Link
                        to={`/certificate/${p.certificateCode}`}
                        className="btn-secondary text-sm"
                      >
                        {locale === 'bn' ? 'সনদ দেখুন' : 'View Certificate'}
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {user && (certificates.data?.length ?? 0) > 0 && (
        <section className="space-y-3 border-t border-slate-200 pt-6">
          <SectionHeader
            title={locale === 'bn' ? 'আমার অর্জিত সনদসমূহ' : 'My Completion Certificates'}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            {certificates.data!.map((cert) => (
              <div key={cert.id} className="card flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-slate-900">{cert.courseTitle[locale]}</p>
                  <p className="font-mono text-xs text-slate-600">{cert.verificationCode}</p>
                  <p className="text-xs text-slate-600">{formatDate(cert.issuedAt, locale)}</p>
                </div>
                <Link to={`/certificate/${cert.verificationCode}`} className="btn-secondary text-sm">
                  {locale === 'bn' ? 'যাচাই ও প্রিন্ট' : 'Verify & Print'}
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
