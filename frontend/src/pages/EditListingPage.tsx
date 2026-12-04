import type { ListingDto } from '@krishibid/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import PhotoPicker from '../components/PhotoPicker.js';
import { AlertBanner, CardSkeleton, ErrorNote } from '../components/ui.js';
import { api, apiRequest } from '../lib/api.js';
import { useAuth } from '../lib/auth.js';
import { useCategoryName } from '../lib/catalogue.js';
import { districtOptions } from '../lib/districts.js';
import { formatBdt } from '../lib/format.js';
import { currentLocale } from '../lib/i18n.js';
import { useToast } from '../lib/toast.js';

type FieldErrors = Partial<Record<'title' | 'district' | 'priceBdt' | 'stock', string>>;

export default function EditListingPage() {
  const { id = '' } = useParams();
  const { t } = useTranslation();
  const locale = currentLocale();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const user = useAuth((s) => s.user);
  const categoryName = useCategoryName();

  const listing = useQuery({
    queryKey: ['listing', id],
    queryFn: () => api.get<ListingDto>(`/marketplace/listings/${id}`),
  });

  const [form, setForm] = useState({
    title: '',
    description: '',
    qualityGrade: 'A' as 'A' | 'B' | 'C',
    district: '',
    priceBdt: '',
    stock: '',
  });
  const [photos, setPhotos] = useState<string[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [ready, setReady] = useState(false);

  const data = listing.data;

  useEffect(() => {
    if (!data || ready) return;
    setForm({
      title: data.title,
      description: data.description ?? '',
      qualityGrade: data.qualityGrade,
      district: data.district,
      priceBdt: String(
        ((data.saleMode === 'auction' ? data.reservePricePoisha : data.pricePerUnitPoisha) ?? 0) /
          100,
      ),
      stock: String(data.stock ?? ''),
    });
    setPhotos(data.photos);
    setReady(true);
  }, [data, ready]);

  const set = (patch: Partial<typeof form>): void => {
    setForm({ ...form, ...patch });
    const cleared = { ...errors };
    for (const key of Object.keys(patch) as (keyof FieldErrors)[]) {
      delete cleared[key];
    }
    setErrors(cleared);
  };

  const isAuction = data?.saleMode === 'auction';
  const priceLocked = Boolean(isAuction && (data?.bidCount ?? 0) > 0);

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (form.title.trim().length < 3) next.title = t('sell.validation.titleLength');
    if (!form.district.trim()) next.district = t('sell.validation.districtRequired');
    if (!priceLocked && !(Number(form.priceBdt) > 0)) {
      next.priceBdt = t('sell.validation.pricePositive');
    }
    if (!isAuction && (form.stock === '' || Number(form.stock) < 0 || Number.isNaN(Number(form.stock)))) {
      next.stock = t('sell.validation.stockNonNegative');
    }
    return next;
  };

  const save = useMutation({
    mutationFn: () =>
      apiRequest<ListingDto>(`/marketplace/listings/${id}`, {
        method: 'PATCH',
        body: {
          title: form.title.trim(),
          description: form.description || undefined,
          qualityGrade: form.qualityGrade,
          district: form.district,
          photos,
          ...(priceLocked
            ? {}
            : isAuction
              ? { reservePricePoisha: Math.round(Number(form.priceBdt) * 100) }
              : {
                  pricePerUnitPoisha: Math.round(Number(form.priceBdt) * 100),
                  stock: Number(form.stock),
                }),
        },
      }),
    onSuccess: async () => {
      toast.showSuccess('listing_updated');
      await queryClient.invalidateQueries({ queryKey: ['listing', id] });
      await queryClient.invalidateQueries({ queryKey: ['listings'] });
      navigate(`/listing/${id}`);
    },
  });

  if (listing.isLoading) return <CardSkeleton count={2} />;
  if (listing.isError) return <ErrorNote error={listing.error} onRetry={() => void listing.refetch()} />;
  if (!data) return null;

  if (user?.id !== data.farmerId) {
    return <ErrorNote error={new Error(t('sell.notYours'))} />;
  }

  const districts = districtOptions(locale, form.district || data.district);

  return (
    <form
      noValidate
      className="mx-auto max-w-2xl space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const nextErrors = validate();
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) return;
        save.mutate();
      }}
    >
      <div>
        <h1 className="text-2xl font-bold text-brand-900">{t('sell.editTitle')}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {t('sell.editHelp', { category: categoryName(data.categorySlug) })}
        </p>
      </div>

      <div className="card space-y-3.5">
        <div>
          <label htmlFor="title" className="label">
            {t('sell.productName')}
          </label>
          <input
            id="title"
            className="field"
            value={form.title}
            onChange={(e) => set({ title: e.target.value })}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'edit-title-error' : undefined}
            maxLength={120}
          />
          {errors.title && (
            <p id="edit-title-error" role="alert" className="mt-1.5 text-sm font-medium text-red-700">
              {errors.title}
            </p>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="grade" className="label">
              {t('market.grade')}
            </label>
            <select
              id="grade"
              className="field"
              value={form.qualityGrade}
              onChange={(e) => set({ qualityGrade: e.target.value as 'A' | 'B' | 'C' })}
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
              className="field"
              value={form.district}
              onChange={(e) => set({ district: e.target.value })}
              aria-invalid={Boolean(errors.district)}
              aria-describedby={errors.district ? 'edit-district-error' : undefined}
            >
              <option value="">{t('sell.districtPlaceholder')}</option>
              {districts.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
            {errors.district && (
              <p id="edit-district-error" role="alert" className="mt-1.5 text-sm font-medium text-red-700">
                {errors.district}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="card space-y-3.5">
        <div>
          <label htmlFor="price" className="label">
            {isAuction
              ? t('sell.reserveLabel')
              : t('sell.pricePerUnit', { unit: t(`units.${data.unit}`) })}
          </label>
          <input
            id="price"
            type="number"
            inputMode="decimal"
            step="any"
            min="1"
            className="field"
            value={form.priceBdt}
            onChange={(e) => set({ priceBdt: e.target.value })}
            disabled={priceLocked}
            aria-invalid={Boolean(errors.priceBdt)}
            aria-describedby={errors.priceBdt ? 'edit-price-error' : undefined}
          />
          {errors.priceBdt && (
            <p id="edit-price-error" role="alert" className="mt-1.5 text-sm font-medium text-red-700">
              {errors.priceBdt}
            </p>
          )}
          {priceLocked && (
            <div className="mt-2">
              <AlertBanner
                tone="warning"
                title={t('sell.priceLocked', { count: data.bidCount ?? 0 })}
              />
            </div>
          )}
        </div>

        {!isAuction && (
          <div>
            <label htmlFor="stock" className="label">
              {t('shop.available')}
            </label>
            <input
              id="stock"
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              className="field"
              value={form.stock}
              onChange={(e) => set({ stock: e.target.value })}
              aria-invalid={Boolean(errors.stock)}
              aria-describedby={errors.stock ? 'edit-stock-error' : undefined}
            />
            {errors.stock && (
              <p id="edit-stock-error" role="alert" className="mt-1.5 text-sm font-medium text-red-700">
                {errors.stock}
              </p>
            )}
            <p className="mt-1.5 text-sm text-slate-600">{t('sell.stockZeroNote')}</p>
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
            className="field min-h-24"
            maxLength={1000}
            value={form.description}
            onChange={(e) => set({ description: e.target.value })}
          />
        </div>

        {save.isError && <ErrorNote error={save.error} />}

        <div className="flex gap-2">
          <button type="submit" className="btn-primary flex-1" disabled={save.isPending}>
            {save.isPending ? t('common.loading') : t('common.save')}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => navigate(`/listing/${id}`)}
          >
            {t('common.cancel')}
          </button>
        </div>

        {!priceLocked && Number(form.priceBdt) > 0 && (
          <p className="text-center text-sm font-medium tabular-nums text-slate-600">
            {formatBdt(Math.round(Number(form.priceBdt) * 100), locale)}
          </p>
        )}
      </div>
    </form>
  );
}
