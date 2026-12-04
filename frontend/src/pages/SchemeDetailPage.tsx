import type {
  SavedSchemeDto,
  SavedSchemeStatus,
  SaveSchemeTrackingInput,
  SchemePublicDto,
} from '@krishibid/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '../components/icons.js';
import { CardSkeleton, ErrorNote } from '../components/ui.js';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.js';
import { formatDate } from '../lib/format.js';
import { currentLocale } from '../lib/i18n.js';
import { useToast } from '../lib/toast.js';

const TRACKING_STATUSES: { value: SavedSchemeStatus; bn: string; en: string }[] = [
  { value: 'interested', bn: 'আগ্রহী', en: 'Interested' },
  { value: 'preparing_documents', bn: 'কাগজপত্র প্রস্তুত করছি', en: 'Preparing documents' },
  { value: 'applied_independently', bn: 'নিজে আবেদন করেছি', en: 'Applied independently' },
  { value: 'awaiting_response', bn: 'অপেক্ষমাণ', en: 'Awaiting response' },
  { value: 'approved', bn: 'অনুমোদিত (নিজস্ব তথ্য)', en: 'Approved (self-reported)' },
  { value: 'rejected', bn: 'প্রত্যাখ্যাত (নিজস্ব তথ্য)', en: 'Rejected (self-reported)' },
  { value: 'withdrawn', bn: 'প্রত্যাহার করা হয়েছে', en: 'Withdrawn' },
];

export default function SchemeDetailPage() {
  const { slug } = useParams();
  const locale = currentLocale();
  const user = useAuth((s) => s.user);
  const queryClient = useQueryClient();
  const showSuccess = useToast((s) => s.showSuccess);

  const query = useQuery({
    queryKey: ['schemes', 'detail', slug, user?.id ?? 'anon'],
    queryFn: () => api.get<SchemePublicDto>(`/schemes/${slug}`),
    enabled: Boolean(slug),
  });

  const [trackingStatus, setTrackingStatus] = useState<SavedSchemeStatus>('interested');
  const [personalNote, setPersonalNote] = useState('');

  useEffect(() => {
    if (query.data?.saved) {
      setTrackingStatus(query.data.saved.status);
      setPersonalNote(query.data.saved.personalNote ?? '');
    }
  }, [query.data?.saved]);

  const saveTracking = useMutation({
    mutationFn: (input: SaveSchemeTrackingInput) =>
      api.post<SavedSchemeDto>(`/schemes/${query.data!.id}/save`, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['schemes'] });
      showSuccess(
        'saved',
        locale === 'bn'
          ? 'আপনার ব্যক্তিগত ট্র্যাকিং সংরক্ষিত হয়েছে'
          : 'Your personal tracking was saved',
      );
    },
  });

  const removeTracking = useMutation({
    mutationFn: () => api.del(`/schemes/${query.data!.id}/save`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['schemes'] });
      setPersonalNote('');
      showSuccess(
        'removed',
        locale === 'bn'
          ? 'সংরক্ষিত তালিকা থেকে সরানো হয়েছে'
          : 'Removed from saved schemes',
      );
    },
  });

  if (query.isLoading) return <CardSkeleton />;
  if (query.isError) return <ErrorNote error={query.error} />;
  const scheme = query.data;
  if (!scheme) return null;

  return (
    <div className="space-y-5">
      <nav aria-label="Breadcrumb" className="text-sm text-slate-600">
        <Link to="/schemes" className="font-medium text-brand-700 hover:underline">
          ← {locale === 'bn' ? 'সব সরকারি কর্মসূচি' : 'All Government Schemes'}
        </Link>
      </nav>

      {scheme.isExpired && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          {locale === 'bn'
            ? 'এই কর্মসূচির আবেদন সময়সীমা শেষ হয়েছে। এটি কেবল তথ্য ও রেফারেন্সের জন্য প্রদর্শিত হচ্ছে।'
            : 'This scheme has expired and is no longer open for applications. Shown for reference only.'}
        </div>
      )}

      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">
          {locale === 'bn' ? scheme.title.bn : scheme.title.en}
        </h1>
        <p className="mt-1 text-sm font-medium text-brand-800">
          {locale === 'bn' ? scheme.sourceAuthority.bn : scheme.sourceAuthority.en}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">
          {locale === 'bn' ? scheme.summary.bn : scheme.summary.en}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <a
            href={scheme.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 font-semibold text-brand-800 hover:bg-brand-100"
          >
            {locale === 'bn' ? 'সরকারি উৎস দেখুন' : 'Official Source Portal'} ↗
          </a>
          {scheme.lastVerifiedAt && (
            <span>
              {locale === 'bn' ? 'সর্বশেষ যাচাই: ' : 'Last verified: '}
              {formatDate(scheme.lastVerifiedAt)}
            </span>
          )}
          <span>
            {scheme.applicationDeadline
              ? `${locale === 'bn' ? 'শেষ তারিখ: ' : 'Deadline: '}${formatDate(scheme.applicationDeadline)}`
              : locale === 'bn'
                ? 'চলমান / মৌসুমি প্রজ্ঞাপন অনুযায়ী'
                : 'Ongoing / Per seasonal circular'}
          </span>
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-bold text-slate-900">
              {locale === 'bn' ? 'সহায়তার বিবরণ' : 'Benefit Details'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {locale === 'bn' ? scheme.benefitDescription.bn : scheme.benefitDescription.en}
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-bold text-slate-900">
              {locale === 'bn' ? 'আবেদন প্রক্রিয়া' : 'How to Apply'}
            </h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {locale === 'bn' ? scheme.howToApply.bn : scheme.howToApply.en}
            </p>
            <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
              <strong>{locale === 'bn' ? 'যোগাযোগের কার্যালয়: ' : 'Local Office: '}</strong>
              {locale === 'bn' ? scheme.officeContactNote.bn : scheme.officeContactNote.en}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-bold text-slate-900">
              {locale === 'bn' ? 'প্রয়োজনীয় কাগজপত্র' : 'Required Documents'}
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {(locale === 'bn' ? scheme.requiredDocuments.bn : scheme.requiredDocuments.en).map(
                (doc, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                    <span>{doc}</span>
                  </li>
                ),
              )}
            </ul>
          </section>
        </div>

        <aside className="space-y-5">
          {scheme.match && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-slate-900">
                {locale === 'bn' ? 'যোগ্যতা বিশ্লেষণ' : 'Eligibility Check'}
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-slate-700">
                {scheme.match.reasons[locale].map((r, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <Icon name="check" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-700" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
              {scheme.match.missingProfileFields.length > 0 && (
                <div className="mt-3">
                  <Link
                    to={user ? '/account' : '/login'}
                    className="text-xs font-semibold text-brand-700 hover:underline"
                  >
                    {user
                      ? locale === 'bn'
                        ? 'আপনার কৃষক প্রোফাইল সম্পূর্ণ করুন →'
                        : 'Complete your farmer profile →'
                      : locale === 'bn'
                        ? 'প্রোফাইল ম্যাচ দেখতে লগইন করুন →'
                        : 'Log in to check profile match →'}
                  </Link>
                </div>
              )}
              <p className="mt-3 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                {locale === 'bn' ? scheme.match.disclaimer.bn : scheme.match.disclaimer.en}
              </p>
            </section>
          )}

          {user && (
            <section className="rounded-2xl border border-brand-200 bg-brand-50/40 p-5">
              <h2 className="text-base font-bold text-slate-900">
                {locale === 'bn' ? 'আমার ব্যক্তিগত ট্র্যাকিং' : 'My Personal Tracking'}
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                {locale === 'bn'
                  ? 'এটি কেবল আপনার নিজস্ব রেকর্ড (সরকারিভাবে যাচাইকৃত নয়)।'
                  : 'Farmer-reported status for your own records (not government-verified).'}
              </p>

              <div className="mt-3 space-y-3">
                <label className="block text-xs font-medium text-slate-700">
                  {locale === 'bn' ? 'বর্তমান অবস্থা' : 'Status'}
                  <select
                    value={trackingStatus}
                    onChange={(e) => setTrackingStatus(e.target.value as SavedSchemeStatus)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {TRACKING_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {locale === 'bn' ? s.bn : s.en}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  {locale === 'bn' ? 'ব্যক্তিগত নোট' : 'Personal note'}
                  <textarea
                    rows={3}
                    value={personalNote}
                    onChange={(e) => setPersonalNote(e.target.value)}
                    placeholder={
                      locale === 'bn'
                        ? 'যেমন: উপজেলা অফিসে কাগজপত্র জমা দেওয়ার তারিখ...'
                        : 'e.g. Date visited Upazila Agriculture Office...'
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </label>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={saveTracking.isPending}
                    onClick={() =>
                      saveTracking.mutate({
                        status: trackingStatus,
                        personalNote,
                      })
                    }
                    className="btn-primary min-h-touch flex-1 text-xs"
                  >
                    {locale === 'bn' ? 'সংরক্ষণ করুন' : 'Save tracking'}
                  </button>
                  {scheme.saved && (
                    <button
                      type="button"
                      disabled={removeTracking.isPending}
                      onClick={() => removeTracking.mutate()}
                      className="btn-secondary min-h-touch text-xs text-rose-700"
                    >
                      {locale === 'bn' ? 'মুছুন' : 'Remove'}
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
