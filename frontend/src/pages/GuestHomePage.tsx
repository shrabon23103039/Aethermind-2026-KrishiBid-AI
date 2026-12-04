import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import BannerSlider, { type Slide } from '../components/BannerSlider.js';
import { Icon, type IconName } from '../components/icons.js';
import ListingCard from '../components/ListingCard.js';
import { CardSkeleton, DemoBadge } from '../components/ui.js';
import { useCategories, useCategoryName, useShopListings } from '../lib/catalogue.js';
import { categoryImage, POPULAR_CATEGORIES } from '../lib/categoryImage.js';
import { currentLocale } from '../lib/i18n.js';

const SLIDES: Slide[] = [
  {
    image: '/assets/agriculture/banners/harvest-banner.webp',
    kicker: 'home.slide1.kicker',
    title: 'home.slide1.title',
    body: 'home.slide1.body',
    cta: { to: '/shop', label: 'home.slide1.cta' },
  },
  {
    image: '/assets/agriculture/banners/hero-farmer.webp',
    kicker: 'home.slide2.kicker',
    title: 'home.slide2.title',
    body: 'home.slide2.body',
    cta: { to: '/auctions', label: 'home.slide2.cta' },
  },
  {
    image: '/assets/agriculture/banners/fresh-produce-banner.webp',
    kicker: 'home.slide4.kicker',
    title: 'home.slide4.title',
    body: 'home.slide4.body',
    cta: { to: '/signup', label: 'home.slide4.cta' },
  },
];

/** How it works, once, in three steps. */
const STEPS: { icon: IconName; key: string }[] = [
  { icon: 'market', key: 'browse' },
  { icon: 'shield', key: 'pay' },
  { icon: 'truck', key: 'receive' },
];

const FEATURES: { icon: IconName; key: string; to: string }[] = [
  { icon: 'gavel', key: 'auctions', to: '/auctions' },
  { icon: 'basket', key: 'shop', to: '/shop' },
  { icon: 'diagnose', key: 'diagnose', to: '/signup' },
  { icon: 'advisor', key: 'advisor', to: '/signup' },
  { icon: 'learn', key: 'blog', to: '/blog' },
  { icon: 'account', key: 'sell', to: '/signup' },
];

/**
 * Restored full-width homepage layout (1440px container via Layout) updated with
 * Concept A (National AgriTech — Bangladesh) tokens, global buttons, and clean imagery.
 */
export default function GuestHomePage() {
  const { t } = useTranslation();
  const locale = currentLocale();

  const categories = useCategories();
  const categoryName = useCategoryName();
  const auctions = useShopListings('auction', { limit: 4 });
  const fixed = useShopListings('fixed', { limit: 4 });

  const popular = (categories.data ?? []).filter((c) =>
    (POPULAR_CATEGORIES as readonly string[]).includes(c.slug),
  );

  return (
    <div className="space-y-14 sm:space-y-16">
      <BannerSlider slides={SLIDES} />

      {/* ------------------------------------------------------------ how it works */}
      <section>
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-ink sm:text-3xl">{t('guest.howTitle')}</h2>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-muted sm:text-base">
            {t('guest.howBody')}
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <div
              key={step.key}
              className="relative flex h-full flex-col rounded-lg border border-line bg-white p-6"
            >
              <span className="absolute right-4 top-3 text-3xl font-bold tabular-nums text-line">
                0{i + 1}
              </span>
              <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-surface-soft text-brand-800">
                <Icon name={step.icon} className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-bold text-ink">{t(`guest.step.${step.key}`)}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                {t(`guest.step.${step.key}Body`)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* -------------------------------------------------------------- categories */}
      <section>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-ink sm:text-3xl">
              {t('home.categoriesTitle')}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">{t('home.categoriesBody')}</p>
          </div>
          <Link
            to="/categories"
            className="flex items-center gap-1 text-sm font-semibold text-brand-800 hover:underline"
          >
            {t('home.seeAllCategories')}
            <Icon name="arrowRight" className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 xs:grid-cols-3 sm:gap-4 lg:grid-cols-6">
          {popular.map((category) => (
            <Link key={category.slug} to={`/category/${category.slug}`} className="group block">
              <div className="overflow-hidden rounded-lg border border-line bg-surface-soft transition group-hover:border-brand-600">
                <img
                  src={categoryImage(category)}
                  alt={category.names[locale]}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-105"
                />
              </div>
              <p className="mt-2 truncate text-sm font-semibold text-ink group-hover:text-brand-800">
                {category.names[locale]}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* ----------------------------------------------------------- real produce */}
      <section>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2">
              <DemoBadge label={t('demo.dataLabel')} />
            </div>
            <h2 className="text-2xl font-bold text-ink sm:text-3xl">{t('guest.liveTitle')}</h2>
            <p className="mt-1 max-w-2xl text-sm text-ink-muted sm:text-base">
              {t('guest.liveBody')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/auctions" className="btn-accent text-sm">
              <Icon name="gavel" className="h-4 w-4" />
              {t('home.seeAllAuctions')}
            </Link>
            <Link to="/shop" className="btn-primary text-sm">
              <Icon name="market" className="h-4 w-4" />
              {t('home.seeAllProducts')}
            </Link>
          </div>
        </div>

        {auctions.isLoading || fixed.isLoading ? (
          <CardSkeleton count={4} />
        ) : (
          (() => {
            const combined = [
              ...(auctions.data?.items ?? []).slice(0, 4),
              ...(fixed.data?.items ?? []).slice(0, 4),
            ].slice(0, 8);
            const desktopCols =
              combined.length === 4 || combined.length >= 7 ? 'lg:grid-cols-4' : 'lg:grid-cols-3';
            return (
              <div className={`grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-5 ${desktopCols}`}>
                {combined.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    categoryName={categoryName(listing.categorySlug)}
                  />
                ))}
              </div>
            );
          })()
        )}
      </section>

      {/* ------------------------------------------------------------- everything */}
      <section>
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-ink sm:text-3xl">
            {t('guest.featuresTitle')}
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-muted sm:text-base">
            {t('guest.featuresBody')}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <Link
              key={feature.key}
              to={feature.to}
              className="group flex h-full items-start gap-3.5 rounded-lg border border-line bg-white p-5 transition hover:border-brand-600 hover:bg-surface-soft/50"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-soft text-brand-800">
                <Icon name={feature.icon} className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h3 className="font-bold text-ink group-hover:text-brand-800">
                  {t(`guest.feature.${feature.key}`)}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                  {t(`guest.feature.${feature.key}Body`)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* --------------------------------------------------------------- for both */}
      <section className="grid gap-5 lg:grid-cols-2">
        {(['buyer', 'farmer'] as const).map((who) => (
          <div
            key={who}
            className="relative overflow-hidden rounded-lg border border-line"
          >
            <img
              src={
                who === 'buyer'
                  ? '/assets/agriculture/banners/fresh-produce-banner.webp'
                  : '/assets/agriculture/farmers/farmer-01.webp'
              }
              alt=""
              loading="lazy"
              className="h-64 w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-950/90 via-brand-950/55 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-end p-6">
              <h3 className="text-xl font-bold text-white">{t(`guest.cta.${who}`)}</h3>
              <p className="mt-1.5 max-w-sm text-sm text-brand-100">
                {t(`guest.cta.${who}Body`)}
              </p>
              <Link
                to={`/signup?role=${who}`}
                className="btn-secondary mt-4 w-fit text-sm"
              >
                {t(`guest.cta.${who}Action`)}
                <Icon name="arrowRight" className="h-4 w-4" />
              </Link>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
