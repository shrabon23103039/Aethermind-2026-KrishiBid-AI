import { displayPricePoisha, type ListingDto } from '@krishibid/shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Icon } from './icons.js';
import { Stars } from './Stars.js';
import { useCategoryImage } from '../lib/catalogue.js';
import { categoryImage } from '../lib/categoryImage.js';
import { formatBdt, formatNumber, timeRemaining } from '../lib/format.js';
import { currentLocale } from '../lib/i18n.js';

export function listingImage(
  listing: Pick<ListingDto, 'photos' | 'categorySlug'>,
  resolveCatImage?: (slug: string) => string,
): string {
  /**
   * Falls back to the category's picture.
   *
   * A grid where some cards have a photograph and others have a grey rectangle looks broken
   * rather than sparse, and it is the older listings — the ones from before photos existed —
   * that would carry the holes. A category shot is honest enough: it is obviously not this
   * particular lot, and the card names the category right underneath.
   */
  return listing.photos[0] ?? (resolveCatImage ? resolveCatImage(listing.categorySlug) : categoryImage(listing.categorySlug));
}

/**
 * One listing, in either shop.
 *
 * Three pages were each rendering their own version of this and drifting apart. More importantly,
 * the two sale modes need genuinely different cards: an auction leads with a countdown and the
 * current bid, a fixed-price lot leads with a price and what is left in stock. A single card that
 * showed both would put a ticking clock next to a Buy button, which reads as pressure selling.
 *
 * The image is a fixed 4:3 frame with `object-cover`, so a portrait phone photo and a wide stock
 * shot occupy exactly the same space. Letting each card size itself to its picture produces a grid
 * with ragged rows, which is the single thing that makes a marketplace look amateur.
 */
export default function ListingCard({
  listing,
  categoryName,
}: {
  listing: ListingDto;
  /** Resolved by the caller, which already holds the category catalogue. */
  categoryName: string;
}) {
  const { t } = useTranslation();
  const locale = currentLocale();
  const getCatImage = useCategoryImage();

  const isAuction = listing.saleMode === 'auction';
  const remaining =
    isAuction && listing.bidClosesAt ? timeRemaining(listing.bidClosesAt, locale) : null;
  const price = displayPricePoisha(listing);
  const stock = listing.stock ?? 0;
  const soldOut = !isAuction && stock <= 0;

  return (
    <Link
      to={`/listing/${listing.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-lg border border-line bg-white transition hover:border-brand-600 hover:shadow-card"
    >
      {/* 4:3 and large. The photograph is the single most persuasive thing on this card —
          produce is what somebody is buying and cannot touch — so it gets the top of the card
          at full width rather than a thumbnail beside the text. */}
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-50">
        <img
          src={listingImage(listing, getCatImage)}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />

        {/* Top-left: which shop this is. */}
        <span
          className={`absolute left-2 top-2 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold sm:left-2.5 sm:top-2.5 sm:px-2 sm:text-xs ${
            isAuction ? 'bg-harvest-500 text-white' : 'bg-brand-800 text-white'
          }`}
        >
          <Icon name={isAuction ? 'gavel' : 'market'} className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          {t(`market.shop.${listing.saleMode}`)}
        </span>

        {/* Top-right: the deadline, or that there is none left to buy. */}
        {isAuction && remaining && (
          <span
            className={`absolute right-2 top-2 rounded px-1.5 py-0.5 text-[11px] font-semibold shadow-sm sm:right-2.5 sm:top-2.5 sm:px-2 sm:text-xs ${
              remaining.urgent ? 'bg-danger-600 text-white' : 'bg-white/95 text-ink'
            }`}
          >
            {remaining.text}
          </span>
        )}

        {soldOut && (
          <span className="absolute inset-0 flex items-center justify-center bg-white/70 text-sm font-bold uppercase tracking-wide text-slate-600">
            {t('shop.soldOut')}
          </span>
        )}

        {listing.photos.length > 1 && (
          <span className="absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white">
            <Icon name="camera" className="h-3 w-3" />
            {listing.photos.length}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
          <p className="truncate text-xs font-medium text-brand-600">{categoryName}</p>
          <span className="inline-flex shrink-0 items-center gap-0.5 text-xs text-ink-muted">
            <Icon name="mapPin" className="h-3.5 w-3.5" />
            {listing.district}
          </span>
        </div>
        <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-ink group-hover:text-brand-800 sm:truncate sm:text-base">
          {listing.title}
        </h3>
        <p className="mt-1 text-xs text-ink-muted sm:text-[13px]">
          {formatNumber(listing.quantity, locale)} {t(`units.${listing.unit}`)} ·{' '}
          {t('market.grade')} {listing.qualityGrade}
        </p>

        <div className="mt-auto flex flex-col gap-1 pt-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-2 sm:pt-3">
          <div>
            <p className="text-[11px] text-ink-muted sm:text-xs">
              {isAuction
                ? listing.highestBid
                  ? t('market.highestBid')
                  : t('market.reserve')
                : t('shop.perUnit', { unit: t(`units.${listing.unit}`) })}
            </p>
            <p className={`text-lg font-bold tabular-nums sm:text-xl ${isAuction ? 'text-harvest-600' : 'text-brand-800'}`}>
              {formatBdt(price, locale)}
            </p>
          </div>

          <span className="flex items-center gap-1 text-[11px] font-medium text-ink-muted sm:text-xs">
            {isAuction ? (
              <>
                <Icon name="trending" className="h-3.5 w-3.5 shrink-0" />
                {(listing.bidCount ?? 0) > 0
                  ? t('market.bidCount', { count: listing.bidCount })
                  : t('market.noBids')}
              </>
            ) : (
              !soldOut && (
                <>
                  <Icon name="basket" className="h-3.5 w-3.5 shrink-0" />
                  {t('shop.inStock', {
                    qty: formatNumber(stock, locale),
                    unit: t(`units.${listing.unit}`),
                  })}
                </>
              )
            )}
          </span>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-line pt-2 text-[11px] text-ink-muted sm:mt-3 sm:pt-2.5 sm:text-xs">
          <span className="flex min-w-0 items-center gap-1.5">
            <Icon name="account" className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {listing.supplierType ? t(`supplier.${listing.supplierType}`) : listing.farmerName}
            </span>
          </span>
          {/* Absent rather than zero when nobody has rated them — unrated is not the same as bad. */}
          {listing.supplierRating && (
            <span className="flex shrink-0 items-center gap-1">
              <Stars value={listing.supplierRating.average} className="h-3 w-3" />
              {listing.supplierRating.average.toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
