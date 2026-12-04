import { currentLocale } from './i18n.js';

export type MessageTone = 'error' | 'warning' | 'info';

export interface ResolvedMessage {
  tone: MessageTone;
  title: string;
  hint?: string;
}

const CATALOGUE: Record<'bn' | 'en', Record<string, ResolvedMessage>> = {
  bn: {
    network_error: {
      tone: 'info',
      title: 'ডেমো মোড (অফলাইন সিমুলেশন)',
      hint: 'সমস্ত তথ্য লোকাল ব্রাউজার স্টেটে সংরক্ষিত হচ্ছে।',
    },
    internal_error: {
      tone: 'error',
      title: 'কিছু একটা সমস্যা হয়েছে',
      hint: 'দয়া করে আবার চেষ্টা করুন।',
    },
    unauthorized: {
      tone: 'warning',
      title: 'অনুগ্রহ করে ডেমো অ্যাকাউন্টে লগইন করুন',
    },
  },
  en: {
    network_error: {
      tone: 'info',
      title: 'Demo Mode (Local Simulation)',
      hint: 'All interactions run locally in your browser without a backend.',
    },
    internal_error: {
      tone: 'error',
      title: 'Something went wrong',
      hint: 'Please try again.',
    },
    unauthorized: {
      tone: 'warning',
      title: 'Please sign in with a demo account',
    },
  },
};

export async function loadMessages(): Promise<void> {
  // Static Round 1 demo uses built-in bilingual messages; no network call needed.
  return Promise.resolve();
}

export function resolveError(code: string, serverMessage?: string): ResolvedMessage {
  const locale = currentLocale();
  const known = CATALOGUE[locale][code];
  if (known) return known;
  return {
    tone: 'error',
    title: serverMessage ?? CATALOGUE[locale].internal_error!.title,
  };
}

export function hasCopyFor(code: string): boolean {
  const locale = currentLocale();
  return Boolean(CATALOGUE[locale][code]);
}

export function resolveSuccess(code: string, fallback?: string): ResolvedMessage {
  return {
    tone: 'info',
    title: fallback ?? code,
  };
}
