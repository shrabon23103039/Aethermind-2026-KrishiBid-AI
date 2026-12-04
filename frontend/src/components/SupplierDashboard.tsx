import type { BalanceDto, ListingDto, OrderDto } from '@krishibid/shared';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Icon } from './icons.js';
import FarmerWithdrawalsPanel from './FarmerWithdrawalsPanel.js';
import ListingCard from './ListingCard.js';
import {
  AlertBanner,
  CardSkeleton,
  EmptyState,
  ErrorNote,
  OrderActionRow,
  SectionHeader,
  StatTile,
} from './ui.js';
import { useAccount } from '../lib/account.js';
import { api } from '../lib/api.js';
import { useCategoryName } from '../lib/catalogue.js';
import { useSalesReport } from '../lib/fulfilment.js';
import { formatBdt, formatNumber } from '../lib/format.js';
import { currentLocale } from '../lib/i18n.js';

/**
 * Farmer Field Command Center.
 *
 * Prioritizes urgent actions (KYC approval if pending, orders awaiting shipment, closing-soon
 * auctions), real escrow/settled earnings, and 1-tap access to listing, disease scan, and advisor.
 */
export default function SupplierDashboard() {
  const sales = useSalesReport();
  const { t } = useTranslation();
  const locale = currentLocale();
  const account = useAccount();
  const categoryName = useCategoryName();

  const listings = useQuery({
    queryKey: ['listings', 'mine'],
    queryFn: () => api.get<ListingDto[]>('/marketplace/listings/mine'),
  });
  const orders = useQuery({
    queryKey: ['orders'],
    queryFn: () => api.get<OrderDto[]>('/orders'),
  });
  const balance = useQuery({
    queryKey: ['balance'],
    queryFn: () => api.get<BalanceDto>('/payments/balance'),
  });

  const live = (listings.data ?? []).filter((l) => l.status === 'open');
  const closingSoon = live.filter((l) => {
    if (l.saleMode !== 'auction' || !l.bidClosesAt) return false;
    const left = new Date(l.bidClosesAt).getTime() - Date.now();
    return left > 0 && left < 24 * 60 * 60 * 1000;
  });

  const toShip = (orders.data ?? []).filter((o) => o.status === 'confirmed');
  const canList = account.data?.canListProduce ?? false;

  const liveValue = listings.isLoading
    ? '…'
    : listings.isError
      ? '—'
      : formatNumber(live.length, locale);
  const toShipValue = orders.isLoading
    ? '…'
    : orders.isError
      ? '—'
      : formatNumber(toShip.length, locale);
  const availableValue = balance.isLoading
    ? '…'
    : balance.isError || !balance.data
      ? '—'
      : formatBdt(balance.data.availablePoisha, locale);

  return (
    <div className="space-y-6">
      {account.data && !canList && (
        <AlertBanner
          tone="warning"
          title={t('dash.notApprovedYet')}
          body={t(`account.cannotList.${account.data.cannotListReason ?? 'kyc_not_started'}`)}
          action={
            account.data.cannotListReason === 'kyc_not_started' ? (
              <Link to="/verify" className="btn-primary w-full sm:w-auto">
                {t('account.startVerification')}
              </Link>
            ) : undefined
          }
        />
      )}

      {/* Quick actions — 1-tap farmer tools */}
      <section aria-label={t('nav.dashboard')} className="grid gap-2.5 sm:grid-cols-3">
        {canList && (
          <Link to="/listing/new" className="btn-primary w-full justify-start sm:justify-center">
            <Icon name="sprout" className="h-5 w-5" />
            {t('market.createListing')}
          </Link>
        )}
        <Link to="/diagnose" className="btn-secondary w-full justify-start sm:justify-center">
          <Icon name="diagnose" className="h-5 w-5 text-brand-700" />
          {t('nav.diagnose')}
        </Link>
        <Link to="/advisor" className="btn-secondary w-full justify-start sm:justify-center">
          <Icon name="advisor" className="h-5 w-5 text-brand-700" />
          {t('nav.advisor')}
        </Link>
      </section>

      {/* Core status tiles */}
      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile icon="trending" tone="brand" label={t('dash.liveListings')} value={liveValue} />
        <StatTile
          icon="orders"
          tone={toShip.length > 0 ? 'amber' : 'slate'}
          label={t('dash.toShip')}
          value={toShipValue}
          to="/orders"
        />
        <StatTile
          icon="shield"
          tone="brand"
          label={t('payment.available')}
          value={availableValue}
          to="/account"
        />
      </div>

      {balance.isError && (
        <ErrorNote error={balance.error} onRetry={() => void balance.refetch()} />
      )}

      {/* Settled vs escrow sales summary */}
      {sales.isLoading && <CardSkeleton count={1} />}
      {sales.isError && <ErrorNote error={sales.error} onRetry={() => void sales.refetch()} />}
      {sales.data && (
        <section className="grid divide-y divide-line rounded-lg border border-line bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">{t('sales.settled')}</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-brand-800">
              {formatBdt(sales.data.settledNetPoisha, locale)}
            </p>
            <p className="mt-0.5 text-sm text-ink-muted">
              {formatNumber(sales.data.settledOrders, locale)} {t('sales.orders')}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">{t('sales.pending')}</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-harvest-600">
              {formatBdt(sales.data.pendingNetPoisha, locale)}
            </p>
            <p className="mt-0.5 text-sm text-ink-muted">{t('sales.pendingHelp')}</p>
          </div>
          <div className="p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">{t('sales.thisMonth')}</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-ink">
              {formatBdt(sales.data.thisMonthNetPoisha, locale)}
            </p>
            <p className="mt-0.5 text-sm text-ink-muted">
              {formatNumber(sales.data.thisMonthOrders, locale)} {t('sales.orders')}
            </p>
          </div>
        </section>
      )}

      {orders.isError && (
        <ErrorNote error={orders.error} onRetry={() => void orders.refetch()} />
      )}

      {toShip.length > 0 && (
        <section>
          <SectionHeader
            title={t('dash.needsYourAction')}
            action={{ to: '/orders', label: t('dash.allOrders') }}
          />
          <div className="space-y-2.5">
            {toShip.slice(0, 3).map((order) => (
              <OrderActionRow key={order.id} order={order} actionLabel={t('orders.markShipped')} />
            ))}
          </div>
        </section>
      )}

      {closingSoon.length > 0 && (
        <section>
          <SectionHeader title={t('dash.closingSoon')} />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
            {closingSoon.slice(0, 4).map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                categoryName={categoryName(listing.categorySlug)}
              />
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionHeader
          title={t('dash.yourListings')}
          action={{ to: '/market', label: t('landing.seeAll') }}
        />
        {listings.isLoading && <CardSkeleton count={2} />}
        {listings.isError && (
          <ErrorNote error={listings.error} onRetry={() => void listings.refetch()} />
        )}
        {listings.data && live.length === 0 && (
          <EmptyState
            icon="market"
            title={t('dash.noListings')}
            action={
              canList ? (
                <Link to="/listing/new" className="btn-primary">
                  {t('market.createListing')}
                </Link>
              ) : undefined
            }
          />
        )}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
          {live.slice(0, 4).map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              categoryName={categoryName(listing.categorySlug)}
            />
          ))}
        </div>
      </section>

      <FarmerWithdrawalsPanel />
    </div>
  );
}
