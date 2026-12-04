import type { MarketInsightsDto } from '@krishibid/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../lib/api.js';
import { DISTRICTS } from '../lib/districts.js';
import { formatBdt, formatNumber } from '../lib/format.js';
import { currentLocale } from '../lib/i18n.js';
import { CardSkeleton, EmptyState, ErrorNote, SectionHeader } from './ui.js';

export default function MarketInsightsPanel() {
  const locale = currentLocale();
  const [cropSlug, setCropSlug] = useState('');
  const [district, setDistrict] = useState('');
  const [unit, setUnit] = useState('');
  const [days, setDays] = useState<7 | 30 | 90>(30);

  const qs = new URLSearchParams({ days: String(days) });
  if (cropSlug) qs.set('cropSlug', cropSlug);
  if (district) qs.set('district', district);
  if (unit) qs.set('unit', unit);

  const insights = useQuery({
    queryKey: ['market-insights', cropSlug, district, unit, days],
    queryFn: () => api.get<MarketInsightsDto>(`/market/insights?${qs.toString()}`),
    staleTime: 2 * 60_000,
  });

  const data = insights.data;

  return (
    <section className="space-y-4">
      <SectionHeader
        title={locale === 'bn' ? 'সম্পন্ন বিক্রয়ের মূল্য পরিসংখ্যান' : 'Completed-Sale Price Statistics'}
      />

      <p className="rounded-xl border border-gov-200 bg-gov-50 px-4 py-2.5 text-sm text-gov-900">
        {locale === 'bn'
          ? 'নোট: এই পরিসংখ্যান কেবল আর্থিকভাবে নিষ্পত্তি হওয়া সম্পন্ন অর্ডারের ওপর ভিত্তি করে রোলিং মিডিয়ান দেখায় — এটি এআই পূর্বাভাস নয় (নমুনা প্রদর্শনী তথ্য)।'
          : 'Note: Rolling median derived strictly from financially settled completed orders — not an AI price forecast (Sample Demonstration Data).'}
      </p>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="ins-crop" className="label">
            {locale === 'bn' ? 'ফসল / বিভাগ' : 'Crop / Category'}
          </label>
          <select
            id="ins-crop"
            value={cropSlug}
            onChange={(e) => setCropSlug(e.target.value)}
            className="field"
          >
            <option value="">{locale === 'bn' ? 'সব বিভাগ' : 'All categories'}</option>
            {(data?.availableCrops ?? []).map((c) => (
              <option key={c.slug} value={c.slug}>
                {locale === 'bn' ? c.bn : c.en}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ins-district" className="label">
            {locale === 'bn' ? 'জেলা' : 'District'}
          </label>
          <select
            id="ins-district"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="field"
          >
            <option value="">{locale === 'bn' ? 'সব জেলা' : 'All districts'}</option>
            {(data?.availableDistricts ?? []).map((d) => {
              const match = DISTRICTS.find((x) => x.value === d);
              return (
                <option key={d} value={d}>
                  {match ? match[locale] : d}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label htmlFor="ins-unit" className="label">
            {locale === 'bn' ? 'একক' : 'Unit'}
          </label>
          <select
            id="ins-unit"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="field"
          >
            <option value="">{locale === 'bn' ? 'সব একক' : 'All units'}</option>
            <option value="kg">kg</option>
            <option value="maund">maund</option>
            <option value="ton">ton</option>
            <option value="piece">piece</option>
            <option value="crate">crate</option>
          </select>
        </div>

        <div>
          <label htmlFor="ins-days" className="label">
            {locale === 'bn' ? 'সময়সীমা' : 'Date Window'}
          </label>
          <select
            id="ins-days"
            value={days}
            onChange={(e) => setDays(Number(e.target.value) as 7 | 30 | 90)}
            className="field"
          >
            <option value={7}>{locale === 'bn' ? 'গত ৭ দিন' : 'Last 7 days'}</option>
            <option value={30}>{locale === 'bn' ? 'গত ৩০ দিন' : 'Last 30 days'}</option>
            <option value={90}>{locale === 'bn' ? 'গত ৯০ দিন' : 'Last 90 days'}</option>
          </select>
        </div>
      </div>

      {insights.isLoading && <CardSkeleton count={2} />}
      {insights.isError && (
        <ErrorNote error={insights.error} onRetry={() => void insights.refetch()} />
      )}

      {data && data.series.length === 0 && (
        <EmptyState
          icon="insights"
          title={
            locale === 'bn'
              ? 'নির্বাচিত ফিল্টারে কোনো নিষ্পত্তি হওয়া বিক্রয় পাওয়া যায়নি'
              : 'No settled sales found for the selected filters'
          }
        />
      )}

      {data && data.series.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.series.map((s) => (
            <div key={`${s.cropSlug}-${s.unit}-${s.qualityGrade}`} className="card space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-900">
                    {locale === 'bn' ? s.cropNameBn : s.cropNameEn}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {locale === 'bn' ? `গ্রেড ${s.qualityGrade}` : `Grade ${s.qualityGrade}`} ·{' '}
                    {s.unit}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  n = {formatNumber(s.sampleSize, locale)}
                </span>
              </div>

              {!s.sufficient ? (
                <div className="rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-950">
                  <p className="font-semibold">
                    {locale === 'bn' ? 'অপর্যাপ্ত তথ্য' : 'Insufficient data'}
                  </p>
                  <p className="mt-0.5 text-xs">
                    {locale === 'bn'
                      ? `নির্ভরযোগ্য মিডিয়ান দেখাতে কমপক্ষে ${formatNumber(data.minSampleSize, locale)}টি নিষ্পত্তি হওয়া বিক্রয় প্রয়োজন।`
                      : `At least ${data.minSampleSize} settled sales are required to report a median price.`}
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <p className="text-xs text-slate-600">
                      {locale === 'bn'
                        ? `মিডিয়ান মূল্য / ${s.unit}`
                        : `Median price / ${s.unit}`}
                    </p>
                    <p className="text-2xl font-bold text-brand-700">
                      {formatBdt(s.medianPoishaPerUnit!, locale)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs text-slate-600">
                    <span>
                      {locale === 'bn' ? 'সর্বনিম্ন–সর্বোচ্চ:' : 'Min–Max:'}{' '}
                      <strong className="text-slate-800">
                        {formatBdt(s.minPoishaPerUnit!, locale)} –{' '}
                        {formatBdt(s.maxPoishaPerUnit!, locale)}
                      </strong>
                    </span>
                    <span>
                      {s.trendDirection === 'insufficient_data' ? (
                        <span className="text-slate-600">
                          {locale === 'bn' ? 'ধারা: অপর্যাপ্ত তথ্য' : 'Trend: insufficient data'}
                        </span>
                      ) : (
                        <span
                          className={`font-semibold ${
                            s.trendDirection === 'up'
                              ? 'text-amber-800'
                              : s.trendDirection === 'down'
                                ? 'text-brand-700'
                                : 'text-slate-700'
                          }`}
                        >
                          {s.trendPct! > 0 ? `+${s.trendPct}%` : `${s.trendPct}%`}
                        </span>
                      )}
                    </span>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
