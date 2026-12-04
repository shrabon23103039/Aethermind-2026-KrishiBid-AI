import type { OrderDto } from '@krishibid/shared';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ApiRequestError } from '../lib/api.js';
import { formatBdt, formatNumber } from '../lib/format.js';
import { currentLocale } from '../lib/i18n.js';
import { hasCopyFor, resolveError } from '../lib/messages.js';
import { Icon, type IconName } from './icons.js';

export function Spinner({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-center gap-2.5 py-8 text-slate-600" role="status">
      <span
        aria-hidden="true"
        className="h-5 w-5 animate-spin rounded-full border-2 border-brand-300 border-t-brand-700"
      />
      <span className="text-sm font-medium">{label ?? t('common.loading')}</span>
    </div>
  );
}

/** Skeletons preserve layout, so the page doesn't jump when data lands. */
export function CardSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card space-y-3">
          <div className="skeleton h-5 w-2/5" />
          <div className="skeleton h-4 w-3/5" />
          <div className="skeleton h-9 w-full" />
        </div>
      ))}
    </div>
  );
}

export type AlertTone = 'info' | 'success' | 'warning' | 'danger';

const ALERT_STYLES: Record<AlertTone, { box: string; icon: IconName }> = {
  info: { box: 'border-gov-200 bg-gov-50 text-gov-900', icon: 'advisor' },
  success: { box: 'border-brand-200 bg-brand-50 text-brand-900', icon: 'verified' },
  warning: { box: 'border-harvest-200 bg-harvest-50 text-harvest-900', icon: 'review' },
  danger: { box: 'border-danger-100 bg-danger-50 text-danger-900', icon: 'review' },
};

export function DemoBadge({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <span className="badge-demo">
      <Icon name="shield" className="h-3.5 w-3.5 text-gov-700" />
      {label ?? t('demo.badge')}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  kicker,
  action,
  demoBadge = false,
}: {
  title: string;
  subtitle?: string;
  kicker?: string;
  action?: ReactNode;
  demoBadge?: boolean;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
      <div className="min-w-0">
        {(kicker || demoBadge) && (
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            {kicker && (
              <span className="text-xs font-semibold uppercase tracking-wider text-gov-700">
                {kicker}
              </span>
            )}
            {demoBadge && <DemoBadge />}
          </div>
        )}
        <h1 className="text-2xl font-bold tracking-tight text-brand-800 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

export function AlertBanner({
  tone = 'info',
  title,
  body,
  action,
}: {
  tone?: AlertTone;
  title: string;
  body?: ReactNode;
  action?: ReactNode;
}) {
  const style = ALERT_STYLES[tone];
  return (
    <div
      className={`rounded-lg border p-4 ${style.box}`}
      role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
    >
      <div className="flex items-start gap-3">
        <Icon name={style.icon} className="mt-0.5 h-5 w-5 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-snug">{title}</p>
          {body && <div className="mt-1 text-sm leading-relaxed opacity-90">{body}</div>}
          {action && <div className="mt-3">{action}</div>}
        </div>
      </div>
    </div>
  );
}

/**
 * Error display.
 *
 * Resolves through the message catalogue first so domain 5xx codes (like `mail_send_failed`)
 * show actionable guidance while unknown 5xx errors never leak internal details.
 */
export function ErrorNote({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useTranslation();

  const api = error instanceof ApiRequestError ? error : null;
  const known = api ? hasCopyFor(api.code) : false;
  const resolved = api && known ? resolveError(api.code, api.message) : null;

  const title =
    resolved?.title ?? (api && api.status < 500 ? api.message : t('common.error'));

  return (
    <AlertBanner
      tone="danger"
      title={title}
      body={resolved?.hint}
      action={
        onRetry ? (
          <button type="button" onClick={onRetry} className="btn-secondary">
            {t('common.retry')}
          </button>
        ) : undefined
      }
    />
  );
}

export function SuccessNote({
  title,
  body,
  action,
}: {
  title: string;
  body?: ReactNode;
  action?: ReactNode;
}) {
  return <AlertBanner tone="success" title={title} body={body} action={action} />;
}

export function EmptyState({
  icon,
  title,
  action,
}: {
  icon: IconName;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center gap-3 py-10 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-surface-soft text-brand-800">
        <Icon name={icon} className="h-5 w-5" strokeWidth={1.75} />
      </span>
      <p className="max-w-sm text-base leading-relaxed text-slate-700">{title}</p>
      {action}
    </div>
  );
}

const STATUS_STYLES: Record<string, { cls: string; icon?: IconName }> = {
  awaiting_payment: { cls: 'bg-harvest-100 text-harvest-900', icon: 'review' },
  confirmed: { cls: 'bg-gov-100 text-gov-900', icon: 'check' },
  in_transit: { cls: 'bg-gov-100 text-gov-900', icon: 'truck' },
  completed: { cls: 'bg-brand-100 text-brand-900', icon: 'verified' },
  disputed: { cls: 'bg-danger-100 text-danger-900', icon: 'review' },
  refunded: { cls: 'bg-surface-soft text-ink', icon: 'shield' },
  cancelled: { cls: 'bg-surface-soft text-ink-muted' },
  held: { cls: 'bg-gov-100 text-gov-900', icon: 'shield' },
  released: { cls: 'bg-brand-100 text-brand-900', icon: 'verified' },
  pending: { cls: 'bg-harvest-100 text-harvest-900', icon: 'review' },
  failed: { cls: 'bg-danger-100 text-danger-900', icon: 'review' },
};

export function StatusBadge({ status, label }: { status: string; label: string }) {
  const entry = STATUS_STYLES[status];
  return (
    <span className={`badge ${entry?.cls ?? 'bg-slate-100 text-slate-800'}`}>
      {entry?.icon && <Icon name={entry.icon} className="h-3.5 w-3.5" aria-hidden="true" />}
      {label}
    </span>
  );
}

export function StatTile({
  icon,
  label,
  value,
  to,
  tone = 'slate',
}: {
  icon: IconName;
  label: string;
  value: string;
  to?: string;
  tone?: 'brand' | 'amber' | 'slate';
}) {
  const tones = {
    brand: 'text-brand-800',
    amber: 'text-harvest-600',
    slate: 'text-ink-muted',
  };

  const body = (
    <div className="card flex items-center justify-between gap-3 py-3.5 transition hover:border-brand-600">
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">{label}</p>
        <p className="mt-1 truncate text-xl font-bold tabular-nums text-ink">{value}</p>
      </div>
      <Icon name={icon} className={`h-5 w-5 shrink-0 ${tones[tone]}`} />
    </div>
  );

  return to ? <Link to={to}>{body}</Link> : body;
}

export function SectionHeader({
  title,
  action,
}: {
  title: string;
  action?: { to: string; label: string };
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 className="text-lg font-bold text-brand-900">{title}</h2>
      {action && (
        <Link
          to={action.to}
          className="inline-flex min-h-touch items-center gap-1 px-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
        >
          {action.label}
          <Icon name="arrowRight" className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

/** Lightweight inline SVG bar chart — zero external dependencies to protect the bundle budget. */
export function MiniBarChart({
  data,
  label,
}: {
  data: { name: string; value: number }[];
  label: string;
}) {
  if (data.length === 0) return null;
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
      <div className="space-y-2" role="img" aria-label={label}>
      {data.map((d) => {
        const pct = Math.max(4, Math.round((d.value / max) * 100));
        return (
          <div key={d.name} className="flex items-center gap-3 text-sm">
            <span className="w-24 shrink-0 truncate text-slate-700">{d.name}</span>
            <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-brand-600" style={{ width: `${pct}%` }} />
            </div>
            <span className="w-14 shrink-0 text-right font-semibold tabular-nums text-slate-900">
              {d.value}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Shared order row for dashboard action queues (farmer ship / buyer pay). */
export function OrderActionRow({
  order,
  actionLabel,
}: {
  order: OrderDto;
  actionLabel: string;
}) {
  const { t } = useTranslation();
  const locale = currentLocale();
  const cropLabel = t(`crops.${order.cropSlug}`, { defaultValue: order.cropSlug });

  return (
    <Link
      to={`/orders/${order.id}`}
      className="card flex min-h-touch items-center justify-between gap-3 py-3 transition hover:border-brand-300 hover:shadow-md"
    >
      <div className="min-w-0">
        <p className="truncate text-base font-semibold text-slate-900">{cropLabel}</p>
        <p className="text-sm tabular-nums text-slate-600">
          {formatNumber(order.quantityKg, locale)} · {formatBdt(order.agreedAmountPoisha, locale)}
        </p>
      </div>
      <span className="badge shrink-0 bg-amber-100 text-amber-900">{actionLabel}</span>
    </Link>
  );
}
