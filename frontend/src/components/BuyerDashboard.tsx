import type { BidSummaryDto, ListingDto, MyBidDto, OrderDto } from '@krishibid/shared';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Icon } from './icons.js';
import ListingCard from './ListingCard.js';
import { CardSkeleton, EmptyState, ErrorNote, OrderActionRow, SectionHeader, StatTile } from './ui.js';
import { useAccount } from '../lib/account.js';
import { api } from '../lib/api.js';
import { useCategoryName } from '../lib/catalogue.js';
import { formatBdt, formatNumber, timeRemaining } from '../lib/format.js';
import { currentLocale } from '../lib/i18n.js';

export default function BuyerDashboard() {
  const { t } = useTranslation();
  const locale = currentLocale();
  const account = useAccount();
  const categoryName = useCategoryName();

  const bids = useQuery({
    queryKey: ['my-bids'],
    queryFn: () =>
      api.get<{ bids: MyBidDto[]; summary: BidSummaryDto }>('/marketplace/bids/mine/detailed'),
    refetchInterval: 60_000,
  });
  const orders = useQuery({
    queryKey: ['orders'],
    queryFn: () => api.get<OrderDto[]>('/orders'),
  });
  const fresh = useQuery({
    queryKey: ['listings', 'dashboard'],
    queryFn: () => api.get<{ items: ListingDto[] }>('/marketplace/listings?limit=4'),
  });

  const summary = bids.data?.summary;
  const toPay = (orders.data ?? []).filter((o) => o.status === 'awaiting_payment');

  const losing = (bids.data?.bids ?? [])
    .filter((b) => !b.isLeading && b.listingStatus === 'open' && b.status !== 'won')
    .sort((a, b) => new Date(a.bidClosesAt).getTime() - new Date(b.bidClosesAt).getTime());

  const leadingVal = bids.isLoading
    ? '…'
    : bids.isError || !summary
      ? '—'
      : formatNumber(summary.leading, locale);
  const outbidVal = bids.isLoading
    ? '…'
    : bids.isError || !summary
      ? '—'
      : formatNumber(summary.outbid, locale);
  const toPayVal = orders.isLoading
    ? '…'
    : orders.isError
      ? '—'
      : formatNumber(toPay.length, locale);

  return (
    <div className="space-y-6">
      {/* Quick procurement navigation */}
      <section aria-label={t('nav.market')} className="grid gap-2.5 sm:grid-cols-3">
        <Link to="/auctions" className="btn-primary w-full justify-start sm:justify-center">
          <Icon name="trending" className="h-5 w-5" />
          {t('nav.auctions')}
        </Link>
        <Link to="/shop" className="btn-secondary w-full justify-start sm:justify-center">
          <Icon name="basket" className="h-5 w-5 text-brand-700" />
          {t('nav.shop')}
        </Link>
        <Link to="/insights" className="btn-secondary w-full justify-start sm:justify-center">
          <Icon name="insights" className="h-5 w-5 text-brand-700" />
          {t('nav.insights')}
        </Link>
      </section>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile icon="trending" tone="brand" label={t('bids.leadingCount')} value={leadingVal} to="/bids" />
        <StatTile
          icon="basket"
          tone={(summary?.outbid ?? 0) > 0 ? 'amber' : 'slate'}
          label={t('bids.outbidCount')}
          value={outbidVal}
          to="/bids"
        />
        <StatTile
          icon="orders"
          tone={toPay.length > 0 ? 'amber' : 'slate'}
          label={t('dash.toPay')}
          value={toPayVal}
          to="/orders"
        />
      </div>

      {bids.isError && <ErrorNote error={bids.error} onRetry={() => void bids.refetch()} />}
      {orders.isError && <ErrorNote error={orders.error} onRetry={() => void orders.refetch()} />}

      {account.data?.bidCeilingPoisha !== undefined && (
        <div className="card flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">{t('account.bidLimit')}</p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-brand-800">
              {formatBdt(account.data.bidCeilingPoisha, locale)}
            </p>
          </div>
          {account.data.nextTierRequirement && (
            <p className="max-w-sm text-sm text-ink-muted">{account.data.nextTierRequirement}</p>
          )}
        </div>
      )}

      {toPay.length > 0 && (
        <section>
          <SectionHeader
            title={t('dash.needsYourAction')}
            action={{ to: '/orders', label: t('dash.allOrders') }}
          />
          <div className="space-y-2.5">
            {toPay.slice(0, 3).map((order) => (
              <OrderActionRow key={order.id} order={order} actionLabel={t('orders.payNow')} />
            ))}
          </div>
        </section>
      )}

      {losing.length > 0 && (
        <section>
          <SectionHeader
            title={t('dash.losing')}
            action={{ to: '/bids', label: t('landing.seeAll') }}
          />
          <div className="space-y-2.5">
            {losing.slice(0, 3).map((bid) => {
              const left = timeRemaining(bid.bidClosesAt, locale);
              return (
                <Link
                  key={bid.id}
                  to={`/listing/${bid.listingId}`}
                  className="card flex min-h-touch items-center justify-between gap-3 py-3 transition hover:border-brand-300 hover:shadow-md"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{bid.title}</p>
                    <p className="text-sm tabular-nums text-slate-600">
                      {t('bids.yourBid')} {formatBdt(bid.amountPoisha, locale)} ·{' '}
                      {t('bids.currentHighest')} {formatBdt(bid.highestAmountPoisha, locale)}
                    </p>
                  </div>
                  {left && (
                    <span
                      className={`badge shrink-0 ${
                        left.urgent ? 'bg-red-100 text-red-900' : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {left.text}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section>
        <SectionHeader
          title={t('dash.freshOnMarket')}
          action={{ to: '/market', label: t('landing.seeAll') }}
        />
        {fresh.isLoading && <CardSkeleton count={2} />}
        {fresh.isError && <ErrorNote error={fresh.error} onRetry={() => void fresh.refetch()} />}
        {fresh.data && fresh.data.items.length === 0 && (
          <EmptyState icon="market" title={t('market.noListings')} />
        )}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
          {fresh.data?.items.slice(0, 4).map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              categoryName={categoryName(listing.categorySlug)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
