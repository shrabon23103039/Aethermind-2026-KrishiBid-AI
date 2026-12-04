import type {
  CreateSchemeInput,
  SchemeAdminDto,
  SchemeCategory,
  SchemeStatus,
  TransitionSchemeInput,
} from '@krishibid/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { CardSkeleton, EmptyState, ErrorNote } from './ui.js';
import { api } from '../lib/api.js';
import { formatDate } from '../lib/format.js';
import { currentLocale } from '../lib/i18n.js';
import { useToast } from '../lib/toast.js';

const STATUS_FILTERS: Array<{ value: '' | SchemeStatus; label: string }> = [
  { value: '', label: 'All' },
  { value: 'draft', label: 'Draft' },
  { value: 'pending_review', label: 'Pending Review' },
  { value: 'verified', label: 'Verified' },
  { value: 'published', label: 'Published' },
  { value: 'expired', label: 'Expired' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'archived', label: 'Archived' },
];

export default function AdminSchemesTab() {
  const locale = currentLocale();
  const queryClient = useQueryClient();
  const showSuccess = useToast((s) => s.showSuccess);
  const showError = useToast((s) => s.showError);

  const [statusFilter, setStatusFilter] = useState<'' | SchemeStatus>('');
  const [showCreate, setShowCreate] = useState(false);
  const [notesById, setNotesById] = useState<Record<string, string>>({});

  // Draft creation form state
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState<SchemeCategory>('subsidy');
  const [titleBn, setTitleBn] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [summaryBn, setSummaryBn] = useState('');
  const [summaryEn, setSummaryEn] = useState('');
  const [benefitBn, setBenefitBn] = useState('');
  const [benefitEn, setBenefitEn] = useState('');
  const [authorityBn, setAuthorityBn] = useState('');
  const [authorityEn, setAuthorityEn] = useState('');
  const [sourceUrl, setSourceUrl] = useState('https://moa.gov.bd');
  const [howToApplyBn, setHowToApplyBn] = useState('');
  const [howToApplyEn, setHowToApplyEn] = useState('');
  const [verificationNotes, setVerificationNotes] = useState('');

  const query = useQuery({
    queryKey: ['admin', 'schemes', statusFilter],
    queryFn: () =>
      api.get<SchemeAdminDto[]>(
        statusFilter ? `/schemes/admin/all?status=${statusFilter}` : '/schemes/admin/all',
      ),
  });

  const createMutation = useMutation({
    mutationFn: (input: CreateSchemeInput) => api.post<SchemeAdminDto>('/schemes/admin', input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'schemes'] });
      setShowCreate(false);
      setSlug('');
      setTitleBn('');
      setTitleEn('');
      setSummaryBn('');
      setSummaryEn('');
      setBenefitBn('');
      setBenefitEn('');
      setAuthorityBn('');
      setAuthorityEn('');
      setHowToApplyBn('');
      setHowToApplyEn('');
      setVerificationNotes('');
      showSuccess('created', locale === 'bn' ? 'খসড়া কর্মসূচি তৈরি হয়েছে' : 'Draft scheme created');
    },
    onError: (err) => {
      showError(err);
    },
  });

  const transitionMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: TransitionSchemeInput }) =>
      api.post<SchemeAdminDto>(`/schemes/admin/${id}/transition`, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'schemes'] });
      void queryClient.invalidateQueries({ queryKey: ['schemes'] });
      showSuccess('updated', locale === 'bn' ? 'অবস্থা হালনাগাদ হয়েছে' : 'Scheme status updated');
    },
    onError: (err) => {
      showError(err);
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      slug,
      category,
      title: { bn: titleBn, en: titleEn },
      summary: { bn: summaryBn, en: summaryEn },
      benefitDescription: { bn: benefitBn, en: benefitEn },
      sourceAuthority: { bn: authorityBn, en: authorityEn },
      sourceUrl,
      isOngoing: true,
      howToApply: { bn: howToApplyBn, en: howToApplyEn },
      requiredDocuments: { bn: ['জাতীয় পরিচয়পত্র (NID)'], en: ['National ID (NID)'] },
      officeContactNote: {
        bn: 'নিকটস্থ উপজেলা কৃষি অফিসে যোগাযোগ করুন।',
        en: 'Contact your nearest Upazila Agriculture Office.',
      },
      eligibility: {
        districts: [],
        crops: [],
        minFarmSizeAcres: null,
        maxFarmSizeAcres: null,
        supplierTypes: ['farmer', 'farm_owner'],
        requiresNid: true,
        requiresKrishiCard: false,
        notes: {
          bn: 'উপজেলা কৃষি অফিসের নির্ধারিত নীতিমালা প্রযোজ্য।',
          en: 'Subject to Upazila Agriculture Office guidelines.',
        },
      },
      verificationNotes,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value || 'all'}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={`min-h-touch rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === f.value
                  ? 'bg-brand-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="btn-primary min-h-touch text-xs"
        >
          {showCreate
            ? locale === 'bn'
              ? 'বাতিল করুন'
              : 'Cancel'
            : locale === 'bn'
              ? '+ নতুন কর্মসূচি (খসড়া)'
              : '+ New Draft Scheme'}
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="grid gap-3 rounded-2xl border border-brand-200 bg-white p-4 sm:grid-cols-2"
        >
          <input
            required
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="slug-e-g-dae-seed-2026"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as SchemeCategory)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="subsidy">Subsidy / Farmers Card</option>
            <option value="seed_input">Seeds & Inputs</option>
            <option value="credit_loan">Agricultural Credit</option>
            <option value="mechanization">Mechanization</option>
            <option value="storage_marketing">Storage & Marketing</option>
            <option value="training_advisory">Training & Advisory</option>
            <option value="disaster_rehab">Disaster Rehab</option>
          </select>
          <input
            required
            value={titleBn}
            onChange={(e) => setTitleBn(e.target.value)}
            placeholder="শিরোনাম (বাংলা)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            required
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            placeholder="Title (English)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <textarea
            required
            value={summaryBn}
            onChange={(e) => setSummaryBn(e.target.value)}
            placeholder="সংক্ষিপ্ত বিবরণ (বাংলা)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <textarea
            required
            value={summaryEn}
            onChange={(e) => setSummaryEn(e.target.value)}
            placeholder="Summary (English)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <textarea
            required
            value={benefitBn}
            onChange={(e) => setBenefitBn(e.target.value)}
            placeholder="সহায়তার ধরন ও সুবিধা (বাংলা)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <textarea
            required
            value={benefitEn}
            onChange={(e) => setBenefitEn(e.target.value)}
            placeholder="Benefit description (English)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            required
            value={authorityBn}
            onChange={(e) => setAuthorityBn(e.target.value)}
            placeholder="সংস্থা (বাংলা)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            required
            value={authorityEn}
            onChange={(e) => setAuthorityEn(e.target.value)}
            placeholder="Source Authority (English)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            required
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://moa.gov.bd/..."
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
          />
          <textarea
            required
            value={howToApplyBn}
            onChange={(e) => setHowToApplyBn(e.target.value)}
            placeholder="আবেদনের নিয়ম (বাংলা)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <textarea
            required
            value={howToApplyEn}
            onChange={(e) => setHowToApplyEn(e.target.value)}
            placeholder="How to apply (English)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={verificationNotes}
            onChange={(e) => setVerificationNotes(e.target.value)}
            placeholder="Verification notes / circular reference"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
          />
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="btn-primary min-h-touch text-sm"
            >
              {locale === 'bn' ? 'খসড়া সংরক্ষণ করুন' : 'Create Draft'}
            </button>
          </div>
        </form>
      )}

      {query.isLoading ? (
        <CardSkeleton />
      ) : query.isError ? (
        <ErrorNote error={query.error} />
      ) : !query.data || query.data.length === 0 ? (
        <EmptyState icon="advisor" title="No schemes found" />
      ) : (
        <div className="space-y-3">
          {query.data.map((scheme) => {
            const noteVal = notesById[scheme.id] ?? '';
            return (
              <div
                key={scheme.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                        {scheme.status}
                      </span>
                      <span className="text-xs text-slate-500">{scheme.slug}</span>
                    </div>
                    <h3 className="mt-1 text-base font-bold text-slate-900">
                      {locale === 'bn' ? scheme.title.bn : scheme.title.en}
                    </h3>
                    <p className="text-xs text-slate-600">
                      {locale === 'bn' ? scheme.sourceAuthority.bn : scheme.sourceAuthority.en} •{' '}
                      <a
                        href={scheme.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand-700 underline"
                      >
                        {scheme.sourceUrl}
                      </a>
                    </p>
                  </div>
                  <div className="text-right text-xs text-slate-500">
                    {scheme.lastVerifiedAt && (
                      <div>Verified: {formatDate(scheme.lastVerifiedAt)}</div>
                    )}
                    <div>Audit entries: {scheme.auditHistory.length}</div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  <input
                    type="text"
                    value={noteVal}
                    onChange={(e) =>
                      setNotesById((prev) => ({ ...prev, [scheme.id]: e.target.value }))
                    }
                    placeholder="Verification / rejection note..."
                    className="min-w-[200px] flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
                  />

                  {scheme.status === 'draft' && (
                    <button
                      type="button"
                      onClick={() =>
                        transitionMutation.mutate({
                          id: scheme.id,
                          input: { action: 'submit_review', note: noteVal },
                        })
                      }
                      className="btn-secondary min-h-touch text-xs"
                    >
                      Submit Review
                    </button>
                  )}
                  {scheme.status === 'pending_review' && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          transitionMutation.mutate({
                            id: scheme.id,
                            input: { action: 'verify', note: noteVal },
                          })
                        }
                        className="btn-primary min-h-touch text-xs"
                      >
                        Verify
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          transitionMutation.mutate({
                            id: scheme.id,
                            input: { action: 'reject', note: noteVal },
                          })
                        }
                        className="btn-secondary min-h-touch text-xs text-rose-700"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {scheme.status === 'verified' && (
                    <button
                      type="button"
                      onClick={() =>
                        transitionMutation.mutate({
                          id: scheme.id,
                          input: { action: 'publish', note: noteVal },
                        })
                      }
                      className="btn-primary min-h-touch text-xs"
                    >
                      Publish
                    </button>
                  )}
                  {scheme.status === 'published' && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          transitionMutation.mutate({
                            id: scheme.id,
                            input: { action: 'expire', note: noteVal },
                          })
                        }
                        className="btn-secondary min-h-touch text-xs text-amber-800"
                      >
                        Mark Expired
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          transitionMutation.mutate({
                            id: scheme.id,
                            input: { action: 'archive', note: noteVal },
                          })
                        }
                        className="btn-secondary min-h-touch text-xs"
                      >
                        Archive
                      </button>
                    </>
                  )}
                  {(scheme.status === 'expired' ||
                    scheme.status === 'rejected' ||
                    scheme.status === 'archived') && (
                    <button
                      type="button"
                      onClick={() =>
                        transitionMutation.mutate({
                          id: scheme.id,
                          input: { action: 'reopen_draft', note: noteVal },
                        })
                      }
                      className="btn-secondary min-h-touch text-xs"
                    >
                      Reopen Draft
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
