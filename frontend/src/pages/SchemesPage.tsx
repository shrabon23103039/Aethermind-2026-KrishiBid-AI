import type {
  MatchLevel,
  SavedSchemeDto,
  SchemeCategory,
  SchemePublicDto,
} from '@krishibid/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../components/icons.js';
import { CardSkeleton, EmptyState, ErrorNote } from '../components/ui.js';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.js';
import { DISTRICTS } from '../lib/districts.js';
import { formatDate } from '../lib/format.js';
import { currentLocale } from '../lib/i18n.js';
import { useToast } from '../lib/toast.js';

const CATEGORIES: { value: '' | SchemeCategory; bn: string; en: string }[] = [
  { value: '', bn: 'সব ধরন', en: 'All categories' },
  { value: 'seed_input', bn: 'বীজ ও সার সহায়তা', en: 'Seeds & Inputs' },
  { value: 'subsidy', bn: 'ভর্তুকি ও কৃষক কার্ড', en: 'Subsidies & Farmer Card' },
  { value: 'mechanization', bn: 'কৃষি যান্ত্রিকীকরণ', en: 'Farm Mechanization' },
  { value: 'credit_loan', bn: 'কৃষি ঋণ ও সুদ ভর্তুকি', en: 'Agricultural Credit' },
  { value: 'storage_marketing', bn: 'হিমাগার ও বিপণন', en: 'Storage & Marketing' },
  { value: 'training_advisory', bn: 'প্রশিক্ষণ ও পরামর্শ', en: 'Training & Advisory' },
  { value: 'disaster_rehab', bn: 'দুর্যোগ পুনর্বাসন', en: 'Disaster Rehabilitation' },
];

const MATCH_BADGE: Record<MatchLevel, { bn: string; en: string; cls: string }> = {
  eligible: {
    bn: 'প্রাথমিকভাবে যোগ্য (নিয়ম-ভিত্তিক)',
    en: 'Rule-based match',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  potentially_relevant: {
    bn: 'আংশিক মিল / প্রাসঙ্গিক',
    en: 'Potentially relevant',
    cls: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  insufficient_profile: {
    bn: 'প্রোফাইল তথ্য অসম্পূর্ণ',
    en: 'Complete profile to match',
    cls: 'bg-amber-50 text-amber-900 border-amber-200',
  },
  not_eligible: {
    bn: 'প্রোফাইলের সাথে মেলেনি',
    en: 'Does not match profile',
    cls: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

export default function SchemesPage() {
  const locale = currentLocale();
  const user = useAuth((s) => s.user);
  const queryClient = useQueryClient();
  const showSuccess = useToast((s) => s.showSuccess);

  const [view, setView] = useState<'discover' | 'saved'>('discover');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState<'' | SchemeCategory>('');
  const [district, setDistrict] = useState('');
  const [onlyMatching, setOnlyMatching] = useState(false);
  const [includeExpired, setIncludeExpired] = useState(false);

  const queryParams = useMemo(() => {
    const sp = new URLSearchParams();
    if (category) sp.set('category', category);
    if (district) sp.set('district', district);
    if (q.trim()) sp.set('q', q.trim());
    if (onlyMatching) sp.set('onlyMatching', 'true');
    if (includeExpired) sp.set('includeExpired', 'true');
    const qs = sp.toString();
    return qs ? `/schemes?${qs}` : '/schemes';
  }, [category, district, q, onlyMatching, includeExpired]);

  const schemesQuery = useQuery({
    queryKey: ['schemes', queryParams, user?.id ?? 'anon'],
    queryFn: () => api.get<SchemePublicDto[]>(queryParams),
  });

  const savedQuery = useQuery({
    queryKey: ['schemes', 'saved', user?.id],
    queryFn: () =>
      api.get<Array<{ scheme: SchemePublicDto; saved: SavedSchemeDto }>>('/schemes/saved/mine'),
    enabled: Boolean(user) && view === 'saved',
  });

  const toggleSave = useMutation({
    mutationFn: async (scheme: SchemePublicDto) => {
      if (scheme.saved) {
        await api.del(`/schemes/${scheme.id}/save`);
        return false;
      }
      await api.post(`/schemes/${scheme.id}/save`, { status: 'interested', personalNote: '' });
      return true;
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ['schemes'] });
      showSuccess(
        'saved',
        saved
          ? locale === 'bn'
            ? 'কর্মসূচিটি সংরক্ষণ করা হয়েছে'
            : 'Scheme saved to your list'
          : locale === 'bn'
            ? 'সংরক্ষণ তালিকা থেকে সরানো হয়েছে'
            : 'Removed from saved schemes',
      );
    },
  });

  const categoryLabel = (cat: SchemeCategory) => {
    const found = CATEGORIES.find((c) => c.value === cat);
    return found ? (locale === 'bn' ? found.bn : found.en) : cat;
  };

  return (
    <div className="space-y-5">
      <header className="rounded-2xl border border-brand-200 bg-brand-50/70 p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-3xl space-y-1.5">
            <h1 className="text-2xl font-bold text-brand-950">
              {locale === 'bn'
                ? 'সরকারি কৃষি সহায়তা, ভর্তুকি ও প্রণোদনা'
                : 'Government Agricultural Schemes & Farmer Benefits'}
            </h1>
            <p className="text-sm text-slate-700">
              {locale === 'bn'
                ? 'কৃষি মন্ত্রণালয়, ডিএই, বাংলাদেশ ব্যাংক ও বিএডিসি-র যাচাইকৃত সরকারি সহায়তা কর্মসূচি খুঁজুন এবং আপনার প্রোফাইল অনুযায়ী প্রাথমিক যোগ্যতা যাচাই করুন।'
                : 'Discover verified government support programs from MoA, DAE, Bangladesh Bank, and BADC with transparent profile-based matching.'}
            </p>
          </div>
          {user && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setView('discover')}
                className={`min-h-touch rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                  view === 'discover'
                    ? 'bg-brand-700 text-white'
                    : 'border border-brand-200 bg-white text-brand-900 hover:bg-brand-50'
                }`}
              >
                {locale === 'bn' ? 'সব কর্মসূচি' : 'Discover'}
              </button>
              <button
                type="button"
                onClick={() => setView('saved')}
                className={`min-h-touch rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                  view === 'saved'
                    ? 'bg-brand-700 text-white'
                    : 'border border-brand-200 bg-white text-brand-900 hover:bg-brand-50'
                }`}
              >
                {locale === 'bn' ? 'সংরক্ষিত ও আমার ট্র্যাকিং' : 'Saved & Tracking'}
              </button>
            </div>
          )}
        </div>

        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
          {locale === 'bn'
            ? 'গুরুত্বপূর্ণ তথ্য: কৃষিবিড কোনো সরকারি পোর্টালে আপনার পক্ষে স্বয়ংক্রিয়ভাবে আবেদন জমা দেয় না। প্রতিটি কর্মসূচির নির্ধারিত সরকারি উৎস ও উপজেলা কৃষি অফিসের নির্দেশনা অনুসরণ করে নিজ উদ্যোগে আবেদন করুন।'
            : 'Important: KrishiBid does not submit applications to government portals on your behalf. Use the official source links and Upazila Agriculture Office guidance to apply independently.'}
        </div>
      </header>

      {view === 'discover' && (
        <>
          <section className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-xs font-medium text-slate-700">
              {locale === 'bn' ? 'খুঁজুন' : 'Search'}
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={locale === 'bn' ? 'যেমন: কৃষক কার্ড, ঋণ, বীজ...' : 'e.g. Farmers Card, credit, seed...'}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none"
              />
            </label>

            <label className="block text-xs font-medium text-slate-700">
              {locale === 'bn' ? 'সহায়তার ধরন' : 'Category'}
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as '' | SchemeCategory)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value || 'all'} value={c.value}>
                    {locale === 'bn' ? c.bn : c.en}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-medium text-slate-700">
              {locale === 'bn' ? 'জেলা' : 'District'}
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none"
              >
                <option value="">{locale === 'bn' ? 'সব জেলা (৬৪)' : 'All districts'}</option>
                {DISTRICTS.map((d) => (
                  <option key={d.en} value={d.en}>
                    {locale === 'bn' ? d.bn : d.en}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex flex-col justify-end gap-2 text-xs text-slate-700">
              {user && (
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={onlyMatching}
                    onChange={(e) => setOnlyMatching(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-brand-700"
                  />
                  <span>
                    {locale === 'bn' ? 'শুধু আমার প্রোফাইলের সাথে মেলে' : 'Only matching my profile'}
                  </span>
                </label>
              )}
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={includeExpired}
                  onChange={(e) => setIncludeExpired(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-700"
                />
                <span>{locale === 'bn' ? 'মেয়াদোত্তীর্ণ কর্মসূচি দেখুন' : 'Include expired schemes'}</span>
              </label>
            </div>
          </section>

          {schemesQuery.isLoading ? (
            <div className="grid gap-4 md:grid-cols-2">
              <CardSkeleton />
              <CardSkeleton />
            </div>
          ) : schemesQuery.isError ? (
            <ErrorNote error={schemesQuery.error} />
          ) : !schemesQuery.data || schemesQuery.data.length === 0 ? (
            <EmptyState
              icon="advisor"
              title={
                locale === 'bn'
                  ? 'এই ফিল্টারে কোনো সরকারি কর্মসূচি পাওয়া যায়নি'
                  : 'No government schemes match your filters'
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {schemesQuery.data.map((scheme) => {
                const matchMeta = scheme.match ? MATCH_BADGE[scheme.match.level] : null;
                return (
                  <article
                    key={scheme.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-brand-300"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-800">
                          {categoryLabel(scheme.category)}
                        </span>
                        {matchMeta && (
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${matchMeta.cls}`}
                          >
                            {locale === 'bn' ? matchMeta.bn : matchMeta.en}
                          </span>
                        )}
                        {scheme.isExpired && (
                          <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
                            {locale === 'bn' ? 'মেয়াদোত্তীর্ণ' : 'Expired'}
                          </span>
                        )}
                      </div>

                      <div>
                        <h2 className="text-lg font-bold text-slate-900">
                          <Link to={`/schemes/${scheme.slug}`} className="hover:text-brand-700">
                            {locale === 'bn' ? scheme.title.bn : scheme.title.en}
                          </Link>
                        </h2>
                        <p className="mt-1 text-xs font-medium text-slate-600">
                          {locale === 'bn' ? scheme.sourceAuthority.bn : scheme.sourceAuthority.en}
                        </p>
                        <p className="mt-2 text-sm text-slate-700">
                          {locale === 'bn' ? scheme.summary.bn : scheme.summary.en}
                        </p>
                      </div>

                      {scheme.match && scheme.match.reasons[locale].length > 0 && (
                        <ul className="space-y-1 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">
                          {scheme.match.reasons[locale].slice(0, 2).map((reason, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <Icon name="check" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-700" />
                              <span>{reason}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <div className="text-xs text-slate-500">
                        {scheme.lastVerifiedAt && (
                          <span>
                            {locale === 'bn' ? 'সর্বশেষ যাচাই: ' : 'Verified: '}
                            {formatDate(scheme.lastVerifiedAt)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {user && (
                          <button
                            type="button"
                            onClick={() => toggleSave.mutate(scheme)}
                            disabled={toggleSave.isPending}
                            className={`min-h-touch rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                              scheme.saved
                                ? 'border-brand-600 bg-brand-50 text-brand-800'
                                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {scheme.saved
                              ? locale === 'bn'
                                ? 'সংরক্ষিত'
                                : 'Saved'
                              : locale === 'bn'
                                ? 'সংরক্ষণ করুন'
                                : 'Save'}
                          </button>
                        )}
                        <Link
                          to={`/schemes/${scheme.slug}`}
                          className="btn-primary min-h-touch px-3.5 py-1.5 text-xs"
                        >
                          {locale === 'bn' ? 'বিস্তারিত দেখুন' : 'View details'}
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {view === 'saved' && user && (
        <section className="space-y-3">
          {savedQuery.isLoading ? (
            <CardSkeleton />
          ) : savedQuery.isError ? (
            <ErrorNote error={savedQuery.error} />
          ) : !savedQuery.data || savedQuery.data.length === 0 ? (
            <EmptyState
              icon="advisor"
              title={
                locale === 'bn'
                  ? 'এখনো কোনো কর্মসূচি সংরক্ষণ করা হয়নি'
                  : 'No saved schemes yet'
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {savedQuery.data.map(({ scheme, saved }) => (
                <div
                  key={saved.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-bold text-slate-900">
                      <Link to={`/schemes/${scheme.slug}`} className="hover:text-brand-700">
                        {locale === 'bn' ? scheme.title.bn : scheme.title.en}
                      </Link>
                    </h2>
                    <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-900">
                      {locale === 'bn' ? 'নিজস্ব ট্র্যাকিং' : 'Self-reported'}: {saved.status}
                    </span>
                  </div>
                  {saved.personalNote && (
                    <p className="mt-2 text-xs text-slate-600">{saved.personalNote}</p>
                  )}
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {locale === 'bn' ? 'হালনাগাদ: ' : 'Updated: '}
                      {formatDate(saved.updatedAt)}
                    </span>
                    <Link
                      to={`/schemes/${scheme.slug}`}
                      className="font-semibold text-brand-700 hover:underline"
                    >
                      {locale === 'bn' ? 'ট্র্যাকিং হালনাগাদ করুন' : 'Update tracking'}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
