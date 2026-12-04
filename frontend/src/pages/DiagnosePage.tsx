import type { AdvisorySourceDto, DiagnosisDto, DiseaseDto } from '@krishibid/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icons.js';
import { AlertBanner, CardSkeleton, DemoBadge, ErrorNote, Spinner } from '../components/ui.js';
import { api, apiRequest } from '../lib/api.js';
import { compressImage, formatDate } from '../lib/format.js';
import { currentLocale } from '../lib/i18n.js';

type Tab = 'detect' | 'library' | 'sources';

function resolveDiseaseName(
  slug: string | undefined,
  diseases: DiseaseDto[] | undefined,
  locale: 'bn' | 'en',
): string {
  if (!slug) return '';
  const match = diseases?.find((d) => d.slug === slug);
  return match ? match.names[locale] : slug.replace(/_/g, ' ');
}

const SEVERITY: Record<DiseaseDto['severity'], string> = {
  low: 'bg-slate-100 text-slate-800',
  moderate: 'bg-amber-100 text-amber-900',
  severe: 'bg-red-100 text-red-900',
};

/** A bar, because "72%" alone does not tell you whether that is a lot. */
function Confidence({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  return (
    <div className="flex items-center gap-2.5">
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${pct >= 80 ? 'bg-brand-600' : pct >= 60 ? 'bg-amber-500' : 'bg-slate-400'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-11 text-right text-sm font-semibold tabular-nums text-slate-700">{pct}%</span>
    </div>
  );
}

function ResultCard({
  result,
  diseases,
  locale,
}: {
  result: DiagnosisDto;
  diseases: DiseaseDto[] | undefined;
  locale: 'bn' | 'en';
}) {
  const { t } = useTranslation();
  const top = result.predictions[0];

  if (result.uncertain) {
    return (
      <AlertBanner
        tone="warning"
        title={t('diagnose.uncertain')}
        body={t('diagnose.uncertainHelp')}
        action={
          <a href="tel:16123" className="btn-accent">
            <Icon name="phone" className="h-4 w-4" />
            {t('diagnose.callHelpline')}
          </a>
        }
      />
    );
  }

  return (
    <div className="card p-5">
      <p className="text-sm font-semibold uppercase tracking-wide text-slate-600">
        {t('diagnose.result')}
      </p>
      <p className="mt-1 text-xl font-bold text-brand-900">
        {resolveDiseaseName(top?.diseaseSlug, diseases, locale)}
      </p>
      <div className="mt-3">
        <Confidence value={top?.confidence ?? 0} />
      </div>

      {result.remedy && (
        <div className="mt-4 rounded-xl bg-brand-50 p-4">
          <p className="text-sm font-semibold text-brand-800">{t('diagnose.remedy')}</p>
          <p className="mt-1.5 text-base leading-relaxed text-brand-900">{result.remedy}</p>
        </div>
      )}

      {result.predictions.length > 1 && (
        <div className="mt-4 border-t border-slate-100 pt-3">
          <p className="mb-2 text-sm font-semibold text-slate-600">
            {t('diagnose.alsoConsidered')}
          </p>
          <ul className="space-y-2.5">
            {result.predictions.slice(1).map((p) => (
              <li key={p.label}>
                <p className="mb-1 text-sm text-slate-700">
                  {resolveDiseaseName(p.diseaseSlug, diseases, locale)}
                </p>
                <Confidence value={p.confidence} />
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-4 rounded-lg border border-gov-200 bg-gov-50 px-3 py-2 text-xs leading-relaxed text-gov-900">
        {t('demo.aiDisclaimer')}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">{t('diagnose.confirmNote')}</p>
    </div>
  );
}

/** One disease, opened in the order somebody standing in a field works through it. */
function DiseaseCard({ disease }: { disease: DiseaseDto }) {
  const { t } = useTranslation();
  const locale = currentLocale();
  const [open, setOpen] = useState(false);

  const block = (labelKey: string, items: string[]) =>
    items.length > 0 && (
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t(labelKey)}</p>
        <ul className="mt-1.5 space-y-1">
          {items.map((line) => (
            <li key={line} className="flex gap-2 text-sm leading-relaxed text-slate-700">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-brand-500" />
              {line}
            </li>
          ))}
        </ul>
      </div>
    );

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex min-h-touch w-full items-center gap-3 p-4 text-left transition hover:bg-slate-50"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-bold text-slate-900">{disease.names[locale]}</p>
            <span className={`badge ${SEVERITY[disease.severity]}`}>
              {t(`diagnose.severity.${disease.severity}`)}
            </span>
          </div>
          <p className="mt-0.5 truncate text-sm text-slate-600">
            {disease.pathogen ? <em>{disease.pathogen}</em> : t('diagnose.pest')} · {disease.season[locale]}
          </p>
        </div>
        <Icon
          name="arrowRight"
          className={`h-4 w-4 shrink-0 text-slate-500 transition ${open ? 'rotate-90' : ''}`}
        />
      </button>

      {open && (
        <div className="space-y-4 border-t border-slate-100 p-4">
          {block('diagnose.symptoms', disease.symptoms[locale])}
          <div>
            <p className="text-sm font-semibold text-slate-600">
              {t('diagnose.cause')}
            </p>
            <p className="mt-1.5 text-base leading-relaxed text-slate-700">{disease.cause[locale]}</p>
          </div>
          {block('diagnose.treatment', disease.treatment[locale])}
          {block('diagnose.prevention', disease.prevention[locale])}

          {/* No doses anywhere above. The right rate depends on the formulation and the soil, and
              a number invented here would be the most harmful thing on this platform. */}
          <p className="rounded-xl bg-amber-50 p-3.5 text-sm leading-relaxed text-amber-900">
            {t('diagnose.doseWarning')}
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Crop disease: detect it, look it up, or go to somebody who knows.
 *
 * Three tabs because the model is only one of three answers, and on a deployment where it has not
 * been trained yet it is none of them. The library and the institution list stand on their own —
 * a page that went blank when the classifier was unavailable would be a page that had nothing to
 * say about crop disease, which is not true.
 */
export default function DiagnosePage() {
  const { t } = useTranslation();
  const locale = currentLocale();
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<Tab>('detect');
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [cropFilter, setCropFilter] = useState('');

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const health = useQuery({
    queryKey: ['diagnosis-health'],
    queryFn: () => api.get<{ ready: boolean; modelVersion: string }>('/diagnosis/health'),
    staleTime: 5 * 60_000,
  });

  const diseases = useQuery({
    queryKey: ['diseases'],
    queryFn: () => api.get<DiseaseDto[]>('/diagnosis/diseases'),
    staleTime: 60 * 60_000,
  });

  const sources = useQuery({
    queryKey: ['advisory-sources'],
    queryFn: () => api.get<AdvisorySourceDto[]>('/diagnosis/sources'),
    staleTime: 60 * 60_000,
  });

  const history = useQuery({
    queryKey: ['diagnosis-history'],
    queryFn: () => api.get<DiagnosisDto[]>('/diagnosis/history?limit=10'),
  });

  const diagnose = useMutation({
    mutationFn: async (file: File) => {
      // Compress in the browser first. A raw 6 MB camera photo on a rural 3G link is a
      // minutes-long upload that often just fails; ~150 KB is indistinguishable to a model that
      // only sees a 224px crop.
      const compressed = await compressImage(file);
      const form = new FormData();
      form.append('image', compressed, 'leaf.jpg');
      return apiRequest<DiagnosisDto>('/diagnosis', { method: 'POST', body: form });
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['diagnosis-history'] }),
  });

  const onPick = (file: File | undefined): void => {
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    diagnose.mutate(file);
  };

  const modelDown = health.data?.ready === false;
  const crops = [...new Set((diseases.data ?? []).map((d) => d.cropSlug))];
  const shownDiseases = (diseases.data ?? []).filter(
    (d) => !cropFilter || d.cropSlug === cropFilter,
  );

  const TABS: { key: Tab; icon: 'diagnose' | 'learn' | 'advisor' }[] = [
    { key: 'detect', icon: 'diagnose' },
    { key: 'library', icon: 'learn' },
    { key: 'sources', icon: 'advisor' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-800 sm:text-3xl">{t('diagnose.title')}</h1>
          <p className="mt-0.5 text-sm text-ink-muted">{t('diagnose.subtitle')}</p>
        </div>
        <DemoBadge />
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface-soft p-1">
        {TABS.map(({ key, icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            aria-pressed={tab === key}
            className={`flex min-h-touch flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition ${
              tab === key ? 'bg-white text-brand-800 shadow-card' : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Icon name={icon} className="h-4 w-4" />
            {t(`diagnose.tab.${key}`)}
          </button>
        ))}
      </div>

      {/* ----------------------------------------------------------- detect */}
      {tab === 'detect' && (
        <div className="space-y-4">
          {modelDown && (
            <AlertBanner
              tone="info"
              title={t('diagnose.unavailable')}
              body={t('diagnose.unavailableHelp')}
              action={
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setTab('library')} className="btn-secondary text-sm">
                    {t('diagnose.tab.library')}
                  </button>
                  <a href="tel:16123" className="btn-primary text-sm">
                    <Icon name="phone" className="h-4 w-4" />
                    {t('diagnose.callHelpline')}
                  </a>
                </div>
              }
            />
          )}

          <div className="rounded-xl border border-brand-200 bg-brand-50/70 px-4 py-3 text-xs text-brand-950">
            <p className="font-semibold">{t('diagnose.supportedScopeTitle')}</p>
            <p className="mt-0.5 text-slate-700">{t('diagnose.supportedScopeBody')}</p>
          </div>

          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            // `capture` opens the rear camera directly on a phone, skipping the file browser —
            // one fewer step for a user standing in a field.
            capture="environment"
            className="hidden"
            onChange={(e) => onPick(e.target.files?.[0])}
          />

          {/* A dropzone, not a button. On a desktop somebody has the photo in a folder; on a
              phone the same target opens the camera. */}
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={diagnose.isPending || modelDown}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              onPick(e.dataTransfer.files?.[0]);
            }}
            className={`flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-8 transition disabled:opacity-50 ${
              dragging ? 'border-brand-500 bg-brand-50' : 'border-slate-300 bg-white hover:border-brand-400'
            }`}
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
              <Icon name="camera" className="h-7 w-7" />
            </span>
            <span className="font-semibold text-slate-800">{t('diagnose.takePhoto')}</span>
            <span className="text-sm text-slate-600">{t('diagnose.help')}</span>
          </button>

          {preview && (
            <img src={preview} alt="" className="mx-auto max-h-72 rounded-2xl object-contain" />
          )}

          {diagnose.isPending && <Spinner label={t('diagnose.analysing')} />}
          {diagnose.isError && <ErrorNote error={diagnose.error} />}
          {diagnose.data && (
            <ResultCard result={diagnose.data} diseases={diseases.data} locale={locale} />
          )}

          {history.data && history.data.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-600">
                {t('diagnose.history')}
              </h2>
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                {history.data.map((item, i) => (
                  <div
                    key={item.id}
                    className={`flex items-center gap-3 p-3.5 ${i > 0 ? 'border-t border-slate-100' : ''}`}
                  >
                    <img src={item.imageUrl} alt="" className="h-12 w-12 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-semibold text-slate-900">
                        {item.uncertain
                          ? t('diagnose.uncertain')
                          : resolveDiseaseName(item.predictions[0]?.diseaseSlug, diseases.data, locale)}
                      </p>
                      <p className="text-sm text-slate-600">{formatDate(item.createdAt, locale)}</p>
                    </div>
                    {!item.uncertain && (
                      <span className="text-sm font-semibold tabular-nums text-slate-700">
                        {Math.round((item.predictions[0]?.confidence ?? 0) * 100)}%
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ---------------------------------------------------------- library */}
      {tab === 'library' && (
        <div className="space-y-4">
          <p className="text-sm text-slate-600">{t('diagnose.libraryHelp')}</p>

          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setCropFilter('')}
              className={`badge min-h-touch shrink-0 px-3.5 ${cropFilter === '' ? 'bg-brand-700 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200'}`}
            >
              {t('market.allCategories')}
            </button>
            {crops.map((slug) => (
              <button
                key={slug}
                type="button"
                onClick={() => setCropFilter(slug)}
                className={`badge min-h-touch shrink-0 px-3.5 ${cropFilter === slug ? 'bg-brand-700 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200'}`}
              >
                {t(`crops.${slug}`, { defaultValue: slug })}
              </button>
            ))}
          </div>

          {diseases.isLoading && <CardSkeleton count={4} />}
          <div className="space-y-2.5">
            {shownDiseases.map((disease) => (
              <DiseaseCard key={disease.slug} disease={disease} />
            ))}
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------- sources */}
      {tab === 'sources' && (
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-slate-600">{t('diagnose.sourcesHelp')}</p>

          {sources.isLoading && <CardSkeleton count={4} />}
          <div className="grid gap-3 sm:grid-cols-2">
            {sources.data?.map((source) => (
              <div key={source.slug} className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-slate-900">{source.names[locale]}</p>
                  <span className="badge shrink-0 bg-slate-100 text-slate-700">
                    {t(`diagnose.sourceKind.${source.kind}`)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {source.about[locale]}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {/* The phone first where there is one — a person beats a website. */}
                  {source.phone && (
                    <a href={`tel:${source.phone}`} className="btn-primary text-sm">
                      <Icon name="phone" className="h-4 w-4" />
                      {source.phone}
                    </a>
                  )}
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="btn-secondary text-sm"
                  >
                    {t('diagnose.visitSite')}
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
