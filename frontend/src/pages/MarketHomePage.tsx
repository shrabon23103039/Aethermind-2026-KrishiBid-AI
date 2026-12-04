import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import BannerSlider, { type Slide } from '../components/BannerSlider.js';
import { Icon } from '../components/icons.js';
import ProductSlider from '../components/ProductSlider.js';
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
    image: '/assets/agriculture/learning/cultivation.webp',
    kicker: 'home.slide2.kicker',
    title: 'home.slide2.title',
    body: 'home.slide2.body',
    cta: { to: '/auctions', label: 'home.slide2.cta' },
  },
  {
    image: '/assets/agriculture/banners/hero-farmer.webp',
    kicker: 'home.slide3.kicker',
    title: 'home.slide3.title',
    body: 'home.slide3.body',
    cta: { to: '/categories', label: 'home.slide3.cta' },
  },
  {
    image: '/assets/agriculture/banners/fresh-produce-banner.webp',
    kicker: 'home.slide4.kicker',
    title: 'home.slide4.title',
    body: 'home.slide4.body',
    cta: { to: '/signup', label: 'home.slide4.cta' },
  },
];

/**
 * The front of the marketplace.
 *
 * Four things and nothing else: a banner, the categories people actually browse, what is on
 * auction, what can be bought outright. Each product section shows a row of four and offers a button to
 * the page that has the rest — this is a shop window, not the shop.
 *
 * What it deliberately does NOT have is filters, a shop toggle or a full grid. Those belong on
 * `/auctions` and `/shop`, which exist precisely so this page does not have to be all of them at
 * once. The previous version put a mode switcher and a filter toolbar above a mixed feed, which
 * asked the visitor to configure a page before it would show them anything.
 */
export default function MarketHomePage() {
  const { t } = useTranslation();
  const locale = currentLocale();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');

  const categories = useCategories();
  const categoryName = useCategoryName();

  // Twelve each: one row of four on screen, two more rows behind the arrows. Enough to feel
  // stocked without fetching a page's worth of products the visitor may never look at.
  const auctions = useShopListings('auction', { limit: 12 });
  const fixed = useShopListings('fixed', { limit: 12 });

  const popular = (categories.data ?? []).filter((c) =>
    (POPULAR_CATEGORIES as readonly string[]).includes(c.slug),
  );

  return (
    <div className="space-y-14">
      <BannerSlider slides={SLIDES} />

      {/* ------------------------------------------------------------ categories */}
      <section>
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-ink sm:text-3xl">
              {t('home.categoriesTitle')}
            </h2>
            <p className="mt-1 text-sm text-ink-muted sm:text-base">
              {t('home.categoriesBody')}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <form
              className="flex w-full gap-2 sm:w-80 lg:w-96"
              onSubmit={(e) => {
                e.preventDefault();
                const q = search.trim();
                navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
              }}
            >
              <div className="relative flex-1">
                <Icon
                  name="search"
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('home.searchPlaceholder')}
                  aria-label={t('home.searchPlaceholder')}
                  className="field pl-10"
                />
              </div>
              <button type="submit" className="btn-primary shrink-0 px-5">
                {t('common.search')}
              </button>
            </form>

            <Link
              to="/categories"
              className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-800 hover:underline"
            >
              {t('home.seeAllCategories')}
              <Icon name="arrowRight" className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 xs:grid-cols-3 sm:gap-4 lg:grid-cols-6">
          {popular.map((category) => (
            <Link
              key={category.slug}
              to={`/category/${category.slug}`}
              className="group block"
            >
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

      {/* -------------------------------------------------------------- auctions */}
      <ProductSlider
        title={t('home.auctionsTitle')}
        subtitle={t('home.auctionsBody')}
        icon="trending"
        accent="amber"
        listings={auctions.data?.items ?? []}
        loading={auctions.isLoading}
        categoryName={categoryName}
        seeAll={{ to: '/auctions', label: t('home.seeAllAuctions') }}
        emptyLabel={t('market.empty.auction')}
      />

      {/* --------------------------------------------------------------- buy now */}
      <ProductSlider
        title={t('home.shopTitle')}
        subtitle={t('home.shopBody')}
        icon="basket"
        listings={fixed.data?.items ?? []}
        loading={fixed.isLoading}
        categoryName={categoryName}
        seeAll={{ to: '/shop', label: t('home.seeAllProducts') }}
        emptyLabel={t('market.empty.fixed')}
      />
    </div>
  );
}
