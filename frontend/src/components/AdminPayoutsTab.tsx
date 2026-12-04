import type { ProcessWithdrawalInput, WithdrawalDto, WithdrawalStatus } from '@krishibid/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../lib/api.js';
import { formatBdt, formatDate } from '../lib/format.js';
import { currentLocale } from '../lib/i18n.js';
import { CardSkeleton, EmptyState, ErrorNote, StatusBadge } from './ui.js';

export default function AdminPayoutsTab() {
  const locale = currentLocale();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<string>('');
  const [refs, setRefs] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});

  const query = useQuery({
    queryKey: ['admin', 'withdrawals', statusFilter],
    queryFn: () =>
      api.get<WithdrawalDto[]>(
        statusFilter ? `/admin/withdrawals?status=${statusFilter}` : '/admin/withdrawals',
      ),
  });

  const process = useMutation({
    mutationFn: ({ id, input }: { id: string; input: ProcessWithdrawalInput }) =>
      api.post<WithdrawalDto>(`/admin/withdrawals/${id}/process`, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'withdrawals'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
    },
  });

  const filters: { value: string; label: string }[] = [
    { value: '', label: locale === 'bn' ? 'সব' : 'All' },
    { value: 'pending', label: locale === 'bn' ? 'অপেক্ষমাণ' : 'Pending' },
    { value: 'approved', label: locale === 'bn' ? 'অনুমোদিত' : 'Approved' },
    { value: 'paid', label: locale === 'bn' ? 'পরিশোধিত' : 'Paid' },
    { value: 'failed', label: locale === 'bn' ? 'ব্যর্থ' : 'Failed' },
    { value: 'rejected', label: locale === 'bn' ? 'প্রত্যাখ্যাত' : 'Rejected' },
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
        {locale === 'bn'
          ? 'ম্যানুয়াল যাচাইকৃত পে-আউট: ব্যাংক বা মোবাইল ফিন্যান্সিয়াল সার্ভিসে প্রকৃত অর্থ পাঠানোর পর রেফারেন্স নম্বরসহ পরিশোধিত হিসেবে চিহ্নিত করুন।'
          : 'Manual Verified Payout Recording: Send funds externally via bKash/Nagad/Bank, then record the verified payout reference here to post the ledger entry.'}
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.value || 'all'}
            type="button"
            onClick={() => setStatusFilter(f.value)}
            className={`min-h-touch rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              statusFilter === f.value
                ? 'bg-brand-700 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {query.isLoading && <CardSkeleton count={2} />}
      {query.isError && <ErrorNote error={query.error} onRetry={() => void query.refetch()} />}
      {process.isError && <ErrorNote error={process.error} />}

      {query.data && query.data.length === 0 && (
        <EmptyState
          icon="orders"
          title={locale === 'bn' ? 'কোনো উত্তোলন অনুরোধ পাওয়া যায়নি' : 'No withdrawal requests'}
        />
      )}

      <div className="space-y-3">
        {query.data?.map((w) => {
          const refVal = refs[w.id] ?? '';
          const noteVal = notes[w.id] ?? '';
          const canApprove = w.status === 'pending' || w.status === 'failed';
          const canPay = w.status === 'approved';
          const canReject =
            w.status === 'pending' || w.status === 'approved' || w.status === 'failed';

          return (
            <div key={w.id} className="card space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-lg font-bold text-brand-900">
                    {formatBdt(w.amountPoisha, locale)}
                  </p>
                  <p className="text-sm font-medium text-slate-700">
                    {w.farmerName || w.farmerId} · {w.method.toUpperCase()} · {w.accountNumber}
                    {w.accountName ? ` (${w.accountName})` : ''}
                  </p>
                  <p className="text-xs text-slate-600">{formatDate(w.createdAt, locale)}</p>
                </div>
                <StatusBadge status={w.status as WithdrawalStatus} label={w.status} />
              </div>

              {w.payoutReference && (
                <p className="text-xs font-medium text-brand-800">
                  Verified Payout Ref: <span className="font-mono">{w.payoutReference}</span>
                </p>
              )}

              {(canApprove || canPay || canReject) && (
                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    {canPay && (
                      <input
                        type="text"
                        value={refVal}
                        onChange={(e) => setRefs((s) => ({ ...s, [w.id]: e.target.value }))}
                        placeholder={
                          locale === 'bn'
                            ? 'যাচাইকৃত পে-আউট রেফারেন্স (আবশ্যক)'
                            : 'Verified payout reference (required)'
                        }
                        aria-label="Verified payout reference"
                        className="field text-sm"
                      />
                    )}
                    <input
                      type="text"
                      value={noteVal}
                      onChange={(e) => setNotes((s) => ({ ...s, [w.id]: e.target.value }))}
                      placeholder={
                        locale === 'bn'
                          ? 'মন্তব্য / প্রত্যাখ্যানের কারণ'
                          : 'Note / rejection reason'
                      }
                      aria-label="Admin payout note"
                      className="field text-sm"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {canApprove && (
                      <button
                        type="button"
                        disabled={process.isPending}
                        onClick={() =>
                          process.mutate({
                            id: w.id,
                            input: { action: 'approve', note: noteVal || undefined },
                          })
                        }
                        className="btn-primary text-sm"
                      >
                        {locale === 'bn' ? 'অনুমোদন করুন' : 'Approve'}
                      </button>
                    )}
                    {canPay && (
                      <button
                        type="button"
                        disabled={process.isPending || refVal.trim().length < 2}
                        onClick={() =>
                          process.mutate({
                            id: w.id,
                            input: {
                              action: 'mark_paid',
                              payoutReference: refVal.trim(),
                              note: noteVal || undefined,
                            },
                          })
                        }
                        className="btn-primary text-sm"
                      >
                        {locale === 'bn' ? 'পরিশোধিত চিহ্নিত করুন' : 'Record Verified Payout'}
                      </button>
                    )}
                    {canPay && (
                      <button
                        type="button"
                        disabled={process.isPending}
                        onClick={() =>
                          process.mutate({
                            id: w.id,
                            input: { action: 'mark_failed', note: noteVal || 'payout attempt failed' },
                          })
                        }
                        className="btn-secondary text-sm"
                      >
                        {locale === 'bn' ? 'ব্যর্থ চিহ্নিত করুন' : 'Mark Failed'}
                      </button>
                    )}
                    {canReject && (
                      <button
                        type="button"
                        disabled={process.isPending || noteVal.trim().length < 2}
                        onClick={() =>
                          process.mutate({
                            id: w.id,
                            input: { action: 'reject', note: noteVal.trim() },
                          })
                        }
                        className="btn-secondary text-sm text-red-700"
                      >
                        {locale === 'bn' ? 'প্রত্যাখ্যান করুন' : 'Reject'}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
