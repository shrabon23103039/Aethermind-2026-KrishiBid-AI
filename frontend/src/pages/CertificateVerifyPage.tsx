import type { CertificateVerifyDto } from '@krishibid/shared';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { CardSkeleton, ErrorNote } from '../components/ui.js';
import { api } from '../lib/api.js';
import { formatDate } from '../lib/format.js';
import { currentLocale } from '../lib/i18n.js';

export default function CertificateVerifyPage() {
  const { code = '' } = useParams();
  const locale = currentLocale();

  const cert = useQuery({
    queryKey: ['certificate', 'verify', code],
    queryFn: () =>
      api.get<CertificateVerifyDto>(
        `/learning/certificates/${encodeURIComponent(code)}/verify`,
      ),
    enabled: Boolean(code),
  });

  if (cert.isLoading) return <CardSkeleton count={1} />;
  if (cert.isError) return <ErrorNote error={cert.error} onRetry={() => void cert.refetch()} />;
  if (!cert.data) return null;

  const d = cert.data;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link to="/learn" className="text-sm font-semibold text-brand-700 hover:underline">
          ← {locale === 'bn' ? 'শিক্ষা কেন্দ্রে ফিরুন' : 'Back to Learning Centre'}
        </Link>
        {d.valid && (
          <button type="button" onClick={() => window.print()} className="btn-secondary text-sm">
            {locale === 'bn' ? 'প্রিন্ট / সংরক্ষণ করুন' : 'Print / Save PDF'}
          </button>
        )}
      </div>

      {!d.valid ? (
        <div className="card space-y-2 border-red-200 bg-red-50 p-6 text-center">
          <h1 className="text-xl font-bold text-red-900">
            {d.status === 'revoked'
              ? locale === 'bn'
                ? 'এই সনদটি বাতিল করা হয়েছে'
                : 'Certificate Revoked'
              : locale === 'bn'
                ? 'সনদটি যাচাই করা যায়নি'
                : 'Certificate Not Found'}
          </h1>
          <p className="font-mono text-xs text-red-800">{d.verificationCode}</p>
        </div>
      ) : (
        <article className="card space-y-5 border-2 border-brand-200 bg-white p-8 text-center shadow-sm">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">
            KrishiBid AI · {locale === 'bn' ? 'প্ল্যাটফর্ম সনদ যাচাইকরণ' : 'Platform Certificate Verification'}
          </p>

          <h1 className="text-2xl font-bold text-brand-900">
            {locale === 'bn' ? 'কোর্স সম্পন্ন সনদ' : 'Certificate of Course Completion'}
          </h1>

          <p className="text-sm text-slate-600">
            {locale === 'bn' ? 'এই মর্মে প্রত্যয়ন করা যাচ্ছে যে' : 'This certifies that'}
          </p>

          <p className="text-2xl font-bold text-slate-900">{d.recipientName}</p>

          <p className="text-sm text-slate-600">
            {locale === 'bn'
              ? 'সফলভাবে নিম্নলিখিত কোর্সটি সম্পন্ন করেছেন:'
              : 'has successfully completed the learning course:'}
          </p>

          <p className="text-xl font-bold text-brand-800">{d.courseTitle?.[locale]}</p>

          <dl className="mx-auto grid max-w-md gap-2 rounded-xl bg-slate-50 p-4 text-left text-xs text-slate-700 sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">
                {locale === 'bn' ? 'যাচাইকরণ কোড' : 'Verification Code'}
              </dt>
              <dd className="font-mono font-bold text-slate-900">{d.verificationCode}</dd>
            </div>
            <div>
              <dt className="text-slate-500">{locale === 'bn' ? 'অবস্থা' : 'Status'}</dt>
              <dd className="font-bold text-brand-700">
                {locale === 'bn' ? 'সক্রিয় ও যাচাইকৃত' : 'Active & Verified'}
              </dd>
            </div>
            {d.completedAt && (
              <div>
                <dt className="text-slate-500">{locale === 'bn' ? 'সম্পন্নের তারিখ' : 'Completed'}</dt>
                <dd>{formatDate(d.completedAt, locale)}</dd>
              </div>
            )}
            {d.issuedAt && (
              <div>
                <dt className="text-slate-500">{locale === 'bn' ? 'প্রদানের তারিখ' : 'Issued'}</dt>
                <dd>{formatDate(d.issuedAt, locale)}</dd>
              </div>
            )}
          </dl>

          {d.disclaimer && (
            <p className="border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-600">
              {d.disclaimer[locale]}
            </p>
          )}
        </article>
      )}
    </div>
  );
}
