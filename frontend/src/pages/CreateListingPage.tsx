import type { SaleMode, Unit } from '@krishibid/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/icons.js';
import PhotoPicker from '../components/PhotoPicker.js';
import { AlertBanner, ErrorNote } from '../components/ui.js';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.js';
import { useCategories } from '../lib/catalogue.js';
import { districtOptions } from '../lib/districts.js';
import { formatBdt } from '../lib/format.js';
import { currentLocale } from '../lib/i18n.js';

type FieldErrors = Partial<
  Record<
    'categorySlug' | 'title' | 'quantity' | 'district' | 'reservePriceBdt' | 'bidWindowHours' | 'pricePerUnitBdt',
    string
  >
>;

/**
 * Listing something for sale, in either shop.
 *
 * Prices are entered in whole taka and converted to integer poisha at submit, so a float never
 * reaches the wire.
 */
export default function CreateListingPage() {
  const { t } = useTranslation();
  const locale = currentLocale();
  const navigate = useNavigate();
  const user = useAuth((s) => s.user);

  const categories = useCategories();

  const [saleMode, setSaleMode] = useState<SaleMode>('auction');
  const [photos, setPhotos] = useState<string[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [form, setForm] = useState({
    categorySlug: '',
    title: '',
    quantity: '',
    unit: 'kg' as Unit,
    qualityGrade: 'A' as 'A' | 'B' | 'C',
    district: user?.district ?? '',
    reservePriceBdt: '',
    bidWindowHours: '48',
    pricePerUnitBdt: '',
    description: '',
  });

  const set = (patch: Partial<typeof form>): void => {
    setForm({ ...form, ...patch });
    const cleared = { ...errors };
    for (const key of Object.keys(patch) as (keyof FieldErrors)[]) {
      delete cleared[key];
    }
    setErrors(cleared);
  };

  const category = categories.data?.find((c) => c.slug === form.categorySlug);
  const units: Unit[] = category?.units ?? ['kg'];
  const districts = districtOptions(locale, form.district || user?.district);

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (!form.categorySlug) next.categorySlug = t('sell.validation.categoryRequired');
    if (form.title.trim().length < 3) next.title = t('sell.validation.titleLength');
    if (!(Number(form.quantity) > 0)) next.quantity = t('sell.validation.quantityPositive');
    if (!form.district.trim()) next.district = t('sell.validation.districtRequired');

    if (saleMode === 'auction') {
      if (!(Number(form.reservePriceBdt) > 0)) {
        next.reservePriceBdt = t('sell.validation.pricePositive');
      }
      const hours = Number(form.bidWindowHours);
      if (!Number.isInteger(hours) || hours < 1 || hours > 168) {
        next.bidWindowHours = t('sell.validation.bidWindowRange');
      }
    } else if (!(Number(form.pricePerUnitBdt) > 0)) {
      next.pricePerUnitBdt = t('sell.validation.pricePositive');
    }
    return next;
  };

  const create = useMutation({
    mutationFn: () =>
      api.post<{ id: string }>('/marketplace/listings', {
        categorySlug: form.categorySlug,
        title: form.title.trim(),
        quantity: Number(form.quantity),
        unit: form.unit,
        qualityGrade: form.qualityGrade,
        district: form.district,
        description: form.description || undefined,
        photos,
        saleMode,
        ...(saleMode === 'auction'
          ? {
              reservePricePoisha: Math.round(Number(form.reservePriceBdt) * 100),
              bidWindowHours: Number(form.bidWindowHours),
            }
          : {
              pricePerUnitPoisha: Math.round(Number(form.pricePerUnitBdt) * 100),
              stock: Number(form.quantity),
            }),
      }),
    onSuccess: (listing) => navigate(`/listing/${listing.id}`),
  });

  const fixedTotalPoisha =
    Math.round(Number(form.pricePerUnitBdt) * 100) * Number(form.quantity || 0);

  return (
    <form
      noValidate
      className="mx-auto max-w-2xl space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const nextErrors = validate();
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) return;
        create.mutate();
      }}
    >
      <h1 className="text-2xl font-bold text-brand-900">{t('market.createListing')}</h1>

      {/* ---- which shop ---- */}
      <div className="card space-y-3">
        <span className="label">{t('sell.howToSell')}</span>
        <div className="grid gap-2 sm:grid-cols-2">
          {(['auction', 'fixed'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setSaleMode(mode);
                setErrors({});
              }}
              aria-pressed={saleMode === mode}
              className={`min-h-touch rounded-xl border p-3.5 text-left transition ${
                saleMode === mode
                  ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600'
                  : 'border-slate-200 hover:border-brand-200'
              }`}
            >
              <span className="flex items-center gap-2 font-semibold text-brand-900">
                <Icon name={mode === 'auction' ? 'trending' : 'basket'} className="h-4 w-4" />
                {t(`market.shop.${mode}`)}
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-slate-600">
                {t(`sell.${mode}Help`)}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="card space-y-3.5">
        <div>
          <label htmlFor="category" className="label">
            {t('sell.category')}
          </label>
          <select
            id="category"
            value={form.categorySlug}
            onChange={(e) => {
              const next = categories.data?.find((c) => c.slug === e.target.value);
              set({ categorySlug: e.target.value, unit: (next?.units[0] ?? 'kg') as Unit });
            }}
            aria-invalid={Boolean(errors.categorySlug)}
            aria-describedby={errors.categorySlug ? 'category-error' : undefined}
            className="field"
          >
            <option value="">—</option>
            {categories.data?.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.names[locale]}
              </option>
            ))}
          </select>
          {errors.categorySlug && (
            <p id="category-error" role="alert" className="mt-1.5 text-sm font-medium text-red-700">
              {errors.categorySlug}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="title" className="label">
            {t('sell.productName')}
          </label>
          <input
            id="title"
            className="field"
            value={form.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder={t('sell.productPlaceholder')}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'title-error' : undefined}
            maxLength={120}
          />
          {errors.title && (
            <p id="title-error" role="alert" className="mt-1.5 text-sm font-medium text-red-700">
              {errors.title}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="qty" className="label">
              {t('market.quantity')}
            </label>
            <input
              id="qty"
              type="number"
              inputMode="decimal"
              step="any"
              min="1"
              value={form.quantity}
              onChange={(e) => set({ quantity: e.target.value })}
              aria-invalid={Boolean(errors.quantity)}
              aria-describedby={errors.quantity ? 'qty-error' : undefined}
              className="field"
            />
            {errors.quantity && (
              <p id="qty-error" role="alert" className="mt-1.5 text-sm font-medium text-red-700">
                {errors.quantity}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="unit" className="label">
              {t('sell.unit')}
            </label>
            <select
              id="unit"
              value={form.unit}
              onChange={(e) => set({ unit: e.target.value as Unit })}
              className="field"
              disabled={!form.categorySlug}
            >
              {units.map((u) => (
                <option key={u} value={u}>
                  {t(`units.${u}`)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="grade" className="label">
              {t('market.grade')}
            </label>
            <select
              id="grade"
              value={form.qualityGrade}
              onChange={(e) => set({ qualityGrade: e.target.value as 'A' | 'B' | 'C' })}
              className="field"
            >
              <option value="A">A</option>
              <option value="B">B</option>
              <option value="C">C</option>
            </select>
          </div>

          <div>
            <label htmlFor="district" className="label">
              {t('sell.district')}
            </label>
            <select
              id="district"
              value={form.district}
              onChange={(e) => set({ district: e.target.value })}
              aria-invalid={Boolean(errors.district)}
              aria-describedby={errors.district ? 'district-error' : 'district-help'}
              className="field"
            >
              <option value="">{t('sell.districtPlaceholder')}</option>
              {districts.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
            {errors.district ? (
              <p id="district-error" role="alert" className="mt-1.5 text-sm font-medium text-red-700">
                {errors.district}
              </p>
            ) : (
              <p id="district-help" className="mt-1.5 text-sm text-slate-600">
                {t('sell.districtHelp')}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ---- price, which is where the two shops differ ---- */}
      <div className="card space-y-3.5">
        {saleMode === 'auction' ? (
          <>
            <div>
              <label htmlFor="reserve" className="label">
                {t('sell.reserveLabel')}
              </label>
              <input
                id="reserve"
                type="number"
                inputMode="numeric"
                min="1"
                value={form.reservePriceBdt}
                onChange={(e) => set({ reservePriceBdt: e.target.value })}
                aria-invalid={Boolean(errors.reservePriceBdt)}
                aria-describedby={errors.reservePriceBdt ? 'reserve-error' : undefined}
                className="field"
              />
              {errors.reservePriceBdt && (
                <p id="reserve-error" role="alert" className="mt-1.5 text-sm font-medium text-red-700">
                  {errors.reservePriceBdt}
                </p>
              )}
              <p className="mt-1.5 text-sm text-slate-600">{t('sell.reserveHelp')}</p>
            </div>

            <div>
              <label htmlFor="window" className="label">
                {t('sell.bidWindow')}
              </label>
              <input
                id="window"
                type="number"
                min="1"
                max="168"
                value={form.bidWindowHours}
                onChange={(e) => set({ bidWindowHours: e.target.value })}
                aria-invalid={Boolean(errors.bidWindowHours)}
                aria-describedby={errors.bidWindowHours ? 'window-error' : undefined}
                className="field"
              />
              {errors.bidWindowHours && (
                <p id="window-error" role="alert" className="mt-1.5 text-sm font-medium text-red-700">
                  {errors.bidWindowHours}
                </p>
              )}
              {category?.perishable && Number(form.bidWindowHours) > 48 && (
                <div className="mt-2">
                  <AlertBanner tone="warning" title={t('sell.perishableWarning')} />
                </div>
              )}
            </div>
          </>
        ) : (
          <div>
            <label htmlFor="price" className="label">
              {t('sell.pricePerUnit', { unit: t(`units.${form.unit}`) })}
            </label>
            <input
              id="price"
              type="number"
              inputMode="decimal"
              step="any"
              min="1"
              value={form.pricePerUnitBdt}
              onChange={(e) => set({ pricePerUnitBdt: e.target.value })}
              aria-invalid={Boolean(errors.pricePerUnitBdt)}
              aria-describedby={errors.pricePerUnitBdt ? 'price-error' : undefined}
              className="field"
            />
            {errors.pricePerUnitBdt && (
              <p id="price-error" role="alert" className="mt-1.5 text-sm font-medium text-red-700">
                {errors.pricePerUnitBdt}
              </p>
            )}
            {fixedTotalPoisha > 0 && (
              <p className="mt-2 rounded-lg bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-900">
                {t('sell.fixedTotal', { amount: formatBdt(fixedTotalPoisha, locale) })}
              </p>
            )}
            <p className="mt-1.5 text-sm text-slate-600">{t('sell.stockHelp')}</p>
          </div>
        )}
      </div>

      <div className="card space-y-4">
        <PhotoPicker photos={photos} onChange={setPhotos} />

        <div>
          <label htmlFor="desc" className="label">
            {t('sell.description')}
          </label>
          <textarea
            id="desc"
            value={form.description}
            onChange={(e) => set({ description: e.target.value })}
            className="field min-h-24"
            maxLength={1000}
          />
        </div>

        {create.isError && <ErrorNote error={create.error} />}

        <button type="submit" className="btn-primary w-full" disabled={create.isPending}>
          {create.isPending ? t('common.loading') : t('market.createListing')}
        </button>
      </div>
    </form>
  );
}
