import type { BalanceDto, PayoutMethod, WithdrawalDto } from '@krishibid/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../lib/api.js';
import { formatBdt, formatDate } from '../lib/format.js';
import { currentLocale } from '../lib/i18n.js';
import { CardSkeleton, EmptyState, ErrorNote, SectionHeader, StatusBadge } from './ui.js';

interface MyWithdrawalsResponse {
  withdrawals: WithdrawalDto[];
  balance: BalanceDto;
}

const METHOD_LABELS: Record<PayoutMethod, { bn: string; en: string }> = {
  bkash: { bn: 'বিকাশ (bKash)', en: 'bKash' },
  nagad: { bn: 'নগদ (Nagad)', en: 'Nagad' },
  rocket: { bn: 'রকেট (Rocket)', en: 'Rocket' },
  bank: { bn: 'ব্যাংক ট্রান্সফার', en: 'Bank Transfer' },
};

const STATUS_LABELS: Record<WithdrawalDto['status'], { bn: string; en: string }> = {
  pending: { bn: 'অপেক্ষমাণ', en: 'Pending' },
  approved: { bn: 'অনুমোদিত', en: 'Approved' },
  paid: { bn: 'পরিশোধিত', en: 'Paid' },
  rejected: { bn: 'প্রত্যাখ্যাত', en: 'Rejected' },
  failed: { bn: 'ব্যর্থ', en: 'Failed' },
  cancelled: { bn: 'বাতিল', en: 'Cancelled' },
};

export default function FarmerWithdrawalsPanel() {
  const locale = currentLocale();
  const queryClient = useQueryClient();

  const [amountBdt, setAmountBdt] = useState('');
  const [method, setMethod] = useState<PayoutMethod>('bkash');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['withdrawals', 'mine'],
    queryFn: () => api.get<MyWithdrawalsResponse>('/payments/withdrawals/mine'),
  });

  const invalidate = (): void => {
    void queryClient.invalidateQueries({ queryKey: ['withdrawals', 'mine'] });
    void queryClient.invalidateQueries({ queryKey: ['balance'] });
  };

  const requestMutation = useMutation({
    mutationFn: () => {
      const amountPoisha = Math.round(Number(amountBdt) * 100);
      return api.post<WithdrawalDto>('/payments/withdrawals', {
        amountPoisha,
        method,
        accountNumber: accountNumber.trim(),
        accountName: accountName.trim() || undefined,
        idempotencyKey: `wd-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      });
    },
    onSuccess: () => {
      setAmountBdt('');
      setAccountNumber('');
      setAccountName('');
      setFormError(null);
      setSuccessMsg(
        locale === 'bn'
          ? 'উত্তোলনের অনুরোধ জমা হয়েছে। অ্যাডমিন যাচাইয়ের পর পে-আউট সম্পন্ন হবে।'
          : 'Withdrawal request submitted. Payout will be processed after admin verification.',
      );
      invalidate();
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => api.post<WithdrawalDto>(`/payments/withdrawals/${id}/cancel`),
    onSuccess: invalidate,
  });

  const bal = query.data?.balance;
  const withdrawablePoisha = bal?.withdrawablePoisha ?? bal?.availablePoisha ?? 0;
  const hasInFlight = (query.data?.withdrawals ?? []).some(
    (w) => w.status === 'pending' || w.status === 'approved',
  );

  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);
    const num = Number(amountBdt);
    if (!Number.isFinite(num) || num < 100) {
      setFormError(locale === 'bn' ? 'সর্বনিম্ন উত্তোলন পরিমাণ ৳১০০।' : 'Minimum withdrawal is ৳100.');
      return;
    }
    if (Math.round(num * 100) > withdrawablePoisha) {
      setFormError(
        locale === 'bn'
          ? 'অনুরোধকৃত পরিমাণ আপনার উত্তোলনযোগ্য ব্যালেন্সের চেয়ে বেশি।'
          : 'Amount exceeds your withdrawable balance.',
      );
      return;
    }
    if (accountNumber.trim().length < 5) {
      setFormError(
        locale === 'bn'
          ? 'সঠিক অ্যাকাউন্ট বা মোবাইল নম্বর দিন।'
          : 'Enter a valid account or mobile number.',
      );
      return;
    }
    requestMutation.mutate();
  };

  return (
    <section className="space-y-4">
      <SectionHeader
        title={locale === 'bn' ? 'টাকা উত্তোলন ও পে-আউট' : 'Withdrawals & Payouts'}
      />

      {query.isLoading && <CardSkeleton count={1} />}
      {query.isError && (
        <ErrorNote error={query.error} onRetry={() => void query.refetch()} />
      )}

      {query.data && (
        <div className="grid gap-4 lg:grid-cols-2">
          <form onSubmit={handleSubmit} className="card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 text-sm">
              <div>
                <p className="text-slate-600">
                  {locale === 'bn' ? 'উত্তোলনযোগ্য ব্যালেন্স' : 'Withdrawable Balance'}
                </p>
                <p className="text-xl font-bold text-brand-700">
                  {formatBdt(withdrawablePoisha, locale)}
                </p>
              </div>
              {(bal?.pendingWithdrawalPoisha ?? 0) > 0 && (
                <div className="text-right">
                  <p className="text-slate-600">
                    {locale === 'bn' ? 'অপেক্ষমাণ উত্তোলন' : 'In-Flight Withdrawal'}
                  </p>
                  <p className="font-semibold text-amber-800">
                    {formatBdt(bal?.pendingWithdrawalPoisha ?? 0, locale)}
                  </p>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="wd-amount" className="label">
                {locale === 'bn' ? 'উত্তোলনের পরিমাণ (৳)' : 'Withdrawal Amount (BDT)'}
              </label>
              <input
                id="wd-amount"
                type="number"
                min={100}
                step="1"
                value={amountBdt}
                onChange={(e) => setAmountBdt(e.target.value)}
                className="field"
                placeholder="100"
                disabled={hasInFlight || requestMutation.isPending}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="wd-method" className="label">
                  {locale === 'bn' ? 'পে-আউট মাধ্যম' : 'Payout Method'}
                </label>
                <select
                  id="wd-method"
                  value={method}
                  onChange={(e) => setMethod(e.target.value as PayoutMethod)}
                  className="field"
                  disabled={hasInFlight || requestMutation.isPending}
                >
                  {(Object.keys(METHOD_LABELS) as PayoutMethod[]).map((m) => (
                    <option key={m} value={m}>
                      {METHOD_LABELS[m][locale]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="wd-account" className="label">
                  {locale === 'bn' ? 'অ্যাকাউন্ট / মোবাইল নম্বর' : 'Account / Mobile Number'}
                </label>
                <input
                  id="wd-account"
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="field"
                  placeholder="017XXXXXXXX"
                  disabled={hasInFlight || requestMutation.isPending}
                />
              </div>
            </div>

            <div>
              <label htmlFor="wd-name" className="label">
                {locale === 'bn' ? 'অ্যাকাউন্টধারীর নাম (ঐচ্ছিক)' : 'Account Holder Name (Optional)'}
              </label>
              <input
                id="wd-name"
                type="text"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                className="field"
                disabled={hasInFlight || requestMutation.isPending}
              />
            </div>

            {formError && (
              <p role="alert" className="text-sm font-medium text-red-700">
                {formError}
              </p>
            )}
            {requestMutation.isError && <ErrorNote error={requestMutation.error} />}
            {successMsg && (
              <p role="status" className="rounded-lg bg-brand-50 px-3 py-2 text-sm font-medium text-brand-800">
                {successMsg}
              </p>
            )}
            {hasInFlight && (
              <p className="text-sm text-amber-800">
                {locale === 'bn'
                  ? 'আপনার একটি উত্তোলন অনুরোধ চলমান থাকায় নতুন অনুরোধ করা যাবে না।'
                  : 'You already have an active withdrawal request in progress.'}
              </p>
            )}

            <button
              type="submit"
              className="btn-primary w-full"
              disabled={hasInFlight || requestMutation.isPending || withdrawablePoisha < 10_000}
            >
              {requestMutation.isPending
                ? locale === 'bn'
                  ? 'জমা হচ্ছে…'
                  : 'Submitting…'
                : locale === 'bn'
                  ? 'উত্তোলনের অনুরোধ পাঠান'
                  : 'Request Withdrawal'}
            </button>
          </form>

          <div className="card space-y-3">
            <h3 className="font-bold text-slate-900">
              {locale === 'bn' ? 'সাম্প্রতিক উত্তোলন ইতিহাস' : 'Withdrawal History'}
            </h3>

            {query.data.withdrawals.length === 0 ? (
              <EmptyState
                icon="orders"
                title={locale === 'bn' ? 'কোনো উত্তোলন অনুরোধ নেই' : 'No withdrawal requests yet'}
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {query.data.withdrawals.map((w) => (
                  <li key={w.id} className="space-y-1.5 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        {formatBdt(w.amountPoisha, locale)}
                      </span>
                      <StatusBadge status={w.status} label={STATUS_LABELS[w.status][locale]} />
                    </div>
                    <p className="text-sm text-slate-600">
                      {METHOD_LABELS[w.method][locale]} · {w.accountNumber}
                    </p>
                    <p className="text-xs text-slate-600">{formatDate(w.createdAt, locale)}</p>
                    {w.payoutReference && (
                      <p className="text-xs font-medium text-brand-800">
                        {locale === 'bn' ? 'ম্যানুয়াল যাচাইকৃত পে-আউট রেফ:' : 'Manual Verified Payout Ref:'}{' '}
                        <span className="font-mono">{w.payoutReference}</span>
                      </p>
                    )}
                    {w.reviewNote && (
                      <p className="text-xs text-slate-600">{w.reviewNote}</p>
                    )}
                    {w.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => cancelMutation.mutate(w.id)}
                        disabled={cancelMutation.isPending}
                        className="btn-secondary mt-1 min-h-touch text-xs"
                      >
                        {locale === 'bn' ? 'অনুরোধ বাতিল করুন' : 'Cancel Request'}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
