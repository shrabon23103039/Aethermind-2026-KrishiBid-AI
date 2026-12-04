import type {
  BidDto,
  CourseProgressDto,
  DiagnosisDto,
  ListingDto,
  OrderDto,
  PostDto,
  WithdrawalDto,
} from '@krishibid/shared';
import { DEMO_USERS, getDemoAuthResult, useAuth } from './auth.js';
import {
  MOCK_ACCOUNT,
  MOCK_BIDS_BY_LISTING,
  MOCK_CATEGORIES,
  MOCK_CLAIMS,
  MOCK_CONTACT_MESSAGES,
  MOCK_COURSES,
  MOCK_COURSE_PROGRESS,
  MOCK_DELIVERY_QUEUE,
  MOCK_DIAGNOSIS_HISTORY,
  MOCK_DISEASES,
  MOCK_LISTINGS,
  MOCK_MANAGED_USERS,
  MOCK_MARKET_INSIGHTS,
  MOCK_MARKET_SNAPSHOT,
  MOCK_MY_BIDS,
  MOCK_ORDERS,
  MOCK_PAYMENTS,
  MOCK_POSTS,
  MOCK_REVIEWS,
  MOCK_REVIEW_QUEUE,
  MOCK_SAVED_SCHEMES,
  MOCK_SCHEMES,
  MOCK_WITHDRAWALS,
} from './mockData.js';
import { emitLocalBidUpdate } from './socket.js';

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

let accessToken: string | null = null;
export const setAccessToken = (token: string | null): void => {
  accessToken = token;
};
export const getAccessToken = (): string | null => accessToken;

const state = {
  categories: [...MOCK_CATEGORIES],
  listings: [...MOCK_LISTINGS],
  bidsByListing: { ...MOCK_BIDS_BY_LISTING } as Record<string, BidDto[]>,
  myBids: [...MOCK_MY_BIDS],
  orders: [...MOCK_ORDERS],
  payments: { ...MOCK_PAYMENTS },
  withdrawals: [...MOCK_WITHDRAWALS],
  diseases: [...MOCK_DISEASES],
  diagnosisHistory: [...MOCK_DIAGNOSIS_HISTORY],
  courses: [...MOCK_COURSES],
  courseProgress: [...MOCK_COURSE_PROGRESS],
  schemes: [...MOCK_SCHEMES],
  savedSchemes: [...MOCK_SAVED_SCHEMES],
  posts: [...MOCK_POSTS],
  account: { ...MOCK_ACCOUNT },
  reviews: [...MOCK_REVIEWS],
  claims: [...MOCK_CLAIMS],
  contactMessages: [...MOCK_CONTACT_MESSAGES],
  reviewQueue: [...MOCK_REVIEW_QUEUE],
  managedUsers: [...MOCK_MANAGED_USERS],
  deliveryQueue: [...MOCK_DELIVERY_QUEUE],
};

function parsePath(rawPath: string): { pathname: string; params: URLSearchParams } {
  const [pathname, qs = ''] = rawPath.split('?');
  return { pathname: pathname ?? '/', params: new URLSearchParams(qs) };
}

function paginate<T>(items: T[], params: URLSearchParams) {
  const page = Math.max(1, Number(params.get('page') ?? 1));
  const limit = Math.max(1, Number(params.get('limit') ?? 12));
  const start = (page - 1) * limit;
  const sliced = items.slice(start, start + limit);
  return {
    items: sliced,
    total: items.length,
    page,
    pageCount: Math.max(1, Math.ceil(items.length / limit)),
    nextCursor: null,
  };
}

function currentUser() {
  return useAuth.getState().user ?? DEMO_USERS.farmer;
}

async function handleGet<T>(rawPath: string): Promise<T> {
  const { pathname, params } = parsePath(rawPath);

  if (pathname === '/auth/me') return currentUser() as T;
  if (pathname === '/categories' || pathname === '/admin/categories') return state.categories as T;
  if (pathname === '/crops') {
    return state.categories.map((c) => ({ slug: c.slug, names: c.names })) as T;
  }

  if (pathname === '/marketplace/listings') {
    const saleMode = params.get('saleMode');
    const categorySlug = params.get('categorySlug');
    const district = params.get('district');
    const q = (params.get('q') ?? '').trim().toLowerCase();

    const filtered = state.listings.filter((l) => {
      if (saleMode && l.saleMode !== saleMode) return false;
      if (categorySlug && l.categorySlug !== categorySlug) return false;
      if (district && l.district.toLowerCase() !== district.toLowerCase()) return false;
      if (
        q &&
        !l.title.toLowerCase().includes(q) &&
        !l.categorySlug.toLowerCase().includes(q) &&
        !l.district.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    return paginate(filtered, params) as T;
  }

  if (pathname === '/marketplace/listings/mine') {
    const user = currentUser();
    return state.listings.filter((l) => l.farmerId === user.id || l.farmerId === 'demo-farmer-1') as T;
  }

  const listingBidsMatch = pathname.match(/^\/marketplace\/listings\/([^/]+)\/bids$/);
  if (listingBidsMatch) {
    return (state.bidsByListing[listingBidsMatch[1]!] ?? []) as T;
  }

  const listingMatch = pathname.match(/^\/marketplace\/listings\/([^/]+)$/);
  if (listingMatch) {
    const found = state.listings.find((l) => l.id === listingMatch[1]);
    if (!found) throw new ApiRequestError(404, 'not_found', 'Listing not found');
    return found as T;
  }

  if (pathname === '/marketplace/bids/mine/detailed') {
    const bids = state.myBids;
    const summary = {
      leading: bids.filter((b) => b.isLeading).length,
      outbid: bids.filter((b) => b.status === 'outbid').length,
      won: bids.filter((b) => b.status === 'won').length,
      activeCommitmentPoisha: bids.reduce((s, b) => s + b.amountPoisha, 0),
    };
    return { bids, summary } as T;
  }

  if (pathname === '/orders') return state.orders as T;
  if (pathname === '/orders/claims/mine' || pathname === '/admin/claims') return state.claims as T;
  if (pathname === '/orders/sales/mine') {
    return {
      settledNetPoisha: 2570500,
      settledGrossPoisha: 2650000,
      settledOrders: 1,
      pendingNetPoisha: 465600,
      pendingOrders: 1,
      thisMonthNetPoisha: 3036100,
      thisMonthOrders: 2,
      ordersByStatus: { completed: 1, in_transit: 1 },
      recent: state.orders.map((o) => ({
        orderId: o.id,
        productTitle: o.productTitle ?? 'Produce Lot',
        amountPoisha: o.agreedAmountPoisha,
        status: o.status,
        deliveryStatus: o.delivery.status,
        createdAt: o.createdAt,
      })),
    } as T;
  }

  const orderMatch = pathname.match(/^\/orders\/([^/]+)$/);
  if (orderMatch) {
    const found = state.orders.find((o) => o.id === orderMatch[1]);
    if (!found) throw new ApiRequestError(404, 'not_found', 'Order not found');
    return found as T;
  }

  const payOrderMatch = pathname.match(/^\/payments\/order\/([^/]+)$/);
  if (payOrderMatch) return (state.payments[payOrderMatch[1]!] ?? null) as T;

  if (pathname === '/payments/balance') {
    return {
      escrowPoisha: 480000,
      availablePoisha: 1850000,
      paidOutPoisha: 1500000,
      lifetimeEarnedPoisha: 4650000,
      pendingWithdrawalPoisha: 0,
      withdrawablePoisha: 1850000,
    } as T;
  }

  if (pathname === '/payments/withdrawals/mine') {
    return {
      balance: {
        escrowPoisha: 480000,
        availablePoisha: 1850000,
        paidOutPoisha: 1500000,
        lifetimeEarnedPoisha: 4650000,
        withdrawablePoisha: 1850000,
      },
      withdrawals: state.withdrawals,
    } as T;
  }

  if (pathname === '/admin/withdrawals') return state.withdrawals as T;
  if (pathname === '/diagnosis/health') return { ready: true, modelVersion: 'Round-1-Demo-UI-Mock' } as T;
  if (pathname === '/diagnosis/diseases') return state.diseases as T;
  if (pathname === '/diagnosis/sources') {
    return [
      {
        slug: 'bari',
        names: { bn: 'বাংলাদেশ কৃষি গবেষণা ইনস্টিটিউট (BARI)', en: 'Bangladesh Agricultural Research Institute' },
        kind: 'research',
        url: 'https://bari.gov.bd',
        about: { bn: 'ফসল ও সবজি রোগবালাই গবেষণা প্রতিষ্ঠান।', en: 'National crop research institute.' },
      },
      {
        slug: 'brri',
        names: { bn: 'বাংলাদেশ ধান গবেষণা ইনস্টিটিউট (BRRI)', en: 'Bangladesh Rice Research Institute' },
        kind: 'research',
        url: 'https://brri.gov.bd',
        about: { bn: 'ধানের জাত ও রোগ ব্যবস্থাপনা তথ্য।', en: 'National rice research institute.' },
      },
    ] as T;
  }
  if (pathname === '/diagnosis/history') return state.diagnosisHistory as T;

  if (pathname === '/market/snapshot') return MOCK_MARKET_SNAPSHOT as T;
  if (pathname === '/market/insights') return MOCK_MARKET_INSIGHTS as T;

  if (pathname === '/learning/courses') return state.courses as T;
  if (pathname === '/learning/progress') return state.courseProgress as T;
  if (pathname === '/learning/certificates') {
    return [
      {
        id: 'cert-1',
        verificationCode: 'KB-CERT-2026-DEMO',
        courseId: 'crs-1',
        courseSlug: 'safe-post-harvest-handling',
        courseTitle: { bn: 'ফসল সংগ্রহ-পরবর্তী গ্রেডিং ও সংরক্ষণ', en: 'Post-Harvest Grading & Cold Chain Basics' },
        recipientName: 'মোঃ রহিম উদ্দিন (Demo Farmer)',
        completedAt: new Date().toISOString(),
        issuedAt: new Date().toISOString(),
        status: 'active',
        disclaimer: { bn: 'রাউন্ড ১ ডেমো সার্টিফিকেট', en: 'Round 1 Demo Certificate' },
      },
    ] as T;
  }
  const courseMatch = pathname.match(/^\/learning\/courses\/([^/]+)$/);
  if (courseMatch) {
    const found = state.courses.find((c) => c.slug === courseMatch[1]);
    if (!found) throw new ApiRequestError(404, 'not_found', 'Course not found');
    return found as T;
  }
  const certMatch = pathname.match(/^\/learning\/certificates\/([^/]+)\/verify$/);
  if (certMatch) {
    return {
      valid: true,
      status: 'active',
      verificationCode: certMatch[1],
      recipientName: 'মোঃ রহিম উদ্দিন (Demo Farmer)',
      courseTitle: { bn: 'ফসল সংগ্রহ-পরবর্তী গ্রেডিং ও সংরক্ষণ', en: 'Post-Harvest Grading & Cold Chain Basics' },
      completedAt: new Date().toISOString(),
      issuedAt: new Date().toISOString(),
      disclaimer: { bn: 'রাউন্ড ১ ডেমো যাচাইকরণ', en: 'Round 1 Demo Verification' },
    } as T;
  }

  if (pathname === '/schemes' || pathname === '/schemes/admin') return state.schemes as T;
  if (pathname === '/schemes/saved/mine') return state.savedSchemes as T;
  const schemeMatch = pathname.match(/^\/schemes\/([^/]+)$/);
  if (schemeMatch) {
    const found = state.schemes.find((s) => s.slug === schemeMatch[1]);
    if (!found) throw new ApiRequestError(404, 'not_found', 'Scheme not found');
    return found as T;
  }

  if (pathname === '/content/posts') {
    const tag = params.get('tag');
    const items = tag ? state.posts.filter((p) => p.tags.includes(tag)) : state.posts;
    return paginate(items, params) as T;
  }
  const postMatch = pathname.match(/^\/content\/posts\/([^/]+)$/);
  if (postMatch) {
    const found = state.posts.find((p) => p.slug === postMatch[1]);
    if (!found) throw new ApiRequestError(404, 'not_found', 'Post not found');
    return found as T;
  }
  if (pathname === '/content/contact/messages') return state.contactMessages as T;

  if (pathname === '/account') return state.account as T;
  if (pathname === '/account/admin/review-queue') return state.reviewQueue as T;

  if (pathname === '/admin/overview') {
    return {
      pendingApprovals: state.reviewQueue.length,
      unreadMessages: state.contactMessages.length,
      awaitingDispatch: 1,
      listings: {
        auction: state.listings.filter((l) => l.saleMode === 'auction').length,
        fixed: state.listings.filter((l) => l.saleMode === 'fixed').length,
      },
      orders: { awaitingPayment: 0, confirmed: 0, inTransit: 1, completed: 1, disputed: 0 },
      escrowHeldPoisha: 480000,
      settledSalesPoisha: 2650000,
      settledOrderCount: 1,
      newUsersThisWeek: { farmer: 3, buyer: 5 },
    } as T;
  }
  if (pathname === '/admin/delivery') return state.deliveryQueue as T;
  if (pathname === '/admin/users') return state.managedUsers as T;

  const supplierMatch = pathname.match(/^\/suppliers\/([^/]+)$/);
  if (supplierMatch) {
    const id = supplierMatch[1]!;
    const sellerListings = state.listings.filter((l) => l.farmerId === id);
    const first = sellerListings[0];
    return {
      id,
      name: first?.farmerName ?? 'মোঃ রহিম উদ্দিন',
      supplierType: first?.supplierType ?? 'farmer',
      district: first?.district ?? 'Bogura',
      memberSince: '2025-06-15T00:00:00.000Z',
      verified: true,
      rating: { average: 4.8, count: 24, distribution: { '5': 20, '4': 4 } },
      activeListings: sellerListings.length,
      completedSales: 18,
      reviews: state.reviews,
    } as T;
  }

  if (pathname === '/reviews/pending') return [] as T;

  return {} as T;
}

async function handlePost<T>(rawPath: string, body?: unknown): Promise<T> {
  const { pathname } = parsePath(rawPath);
  const payload = (body ?? {}) as Record<string, unknown>;

  if (pathname === '/auth/login') {
    const id = String(payload.identifier ?? '');
    const role = id.includes('admin') ? 'admin' : id.includes('buyer') ? 'buyer' : 'farmer';
    return getDemoAuthResult(role) as T;
  }
  if (pathname === '/auth/demo') {
    const role = (payload.role as 'farmer' | 'buyer' | 'admin') ?? 'farmer';
    return getDemoAuthResult(role) as T;
  }
  if (pathname === '/auth/logout') return undefined as T;
  if (pathname === '/auth/register/start') {
    return {
      email: String(payload.email ?? 'demo@krishibid.demo'),
      expiresAt: new Date(Date.now() + 600_000).toISOString(),
      devCode: '123456',
      resumed: false,
      verificationRequired: true,
    } as T;
  }
  if (pathname === '/auth/register/verify') {
    return {
      signupToken: 'demo-signup-token',
      expiresAt: new Date(Date.now() + 600_000).toISOString(),
      state: {
        email: String(payload.email ?? 'demo@krishibid.demo'),
        phone: '01711000001',
        name: 'Demo User',
        district: 'Bogura',
        role: 'farmer',
        emailVerified: true,
        missingDocuments: [],
        expiresAt: new Date(Date.now() + 600_000).toISOString(),
      },
    } as T;
  }
  if (pathname === '/auth/register/complete') {
    return {
      role: 'farmer',
      status: 'pending_approval',
      next: 'awaiting_approval',
    } as T;
  }
  if (pathname === '/auth/password/forgot' || pathname === '/auth/status/request') {
    return { ok: true, message: 'Demo OTP: 123456 (Simulated)', devCode: '123456' } as T;
  }
  if (pathname === '/auth/password/reset') return undefined as T;
  if (pathname === '/auth/status/check') {
    return { status: 'active', name: 'Demo Applicant', role: 'farmer', submittedAt: new Date().toISOString() } as T;
  }

  if (pathname === '/marketplace/listings') {
    const user = currentUser();
    const newId = `lst-${Date.now()}`;
    const newListing: ListingDto = {
      id: newId,
      farmerId: user.id,
      farmerName: user.name,
      supplierType: 'farmer',
      categorySlug: String(payload.categorySlug ?? 'vegetables'),
      title: String(payload.title ?? 'নতুন ফসল লট (ডেমো)'),
      quantity: Number(payload.quantity ?? 100),
      unit: (payload.unit as ListingDto['unit']) ?? 'kg',
      qualityGrade: (payload.qualityGrade as ListingDto['qualityGrade']) ?? 'A',
      district: String(payload.district ?? user.district ?? 'Bogura'),
      description: String(payload.description ?? ''),
      photos: Array.isArray(payload.photos) && payload.photos.length > 0 ? (payload.photos as string[]) : ['/assets/agriculture/banners/fresh-produce-banner.webp'],
      status: 'open',
      saleMode: (payload.saleMode as 'auction' | 'fixed') ?? 'auction',
      reservePricePoisha: payload.reservePricePoisha ? Number(payload.reservePricePoisha) : 3000,
      pricePerUnitPoisha: payload.pricePerUnitPoisha ? Number(payload.pricePerUnitPoisha) : undefined,
      bidClosesAt: new Date(Date.now() + 24 * 3600_000).toISOString(),
      bidCount: 0,
      version: 1,
      createdAt: new Date().toISOString(),
    };
    state.listings.unshift(newListing);
    return { id: newId } as T;
  }

  const bidMatch = pathname.match(/^\/marketplace\/listings\/([^/]+)\/bids$/);
  if (bidMatch || pathname === '/marketplace/bids') {
    const listingId = bidMatch ? bidMatch[1]! : String(payload.listingId ?? '');
    const amountPoisha = Number(payload.amountPoisha ?? 0);
    const listing = state.listings.find((l) => l.id === listingId);
    if (listing) {
      const newBid: BidDto = {
        id: `bid-${Date.now()}`,
        listingId,
        buyerId: currentUser().id,
        buyerName: currentUser().name,
        amountPoisha,
        status: 'active',
        createdAt: new Date().toISOString(),
      };
      listing.highestBid = { bidId: newBid.id, buyerId: newBid.buyerId, amountPoisha, at: newBid.createdAt };
      listing.bidCount = (listing.bidCount ?? 0) + 1;
      state.bidsByListing[listingId] = [newBid, ...(state.bidsByListing[listingId] ?? [])];
      emitLocalBidUpdate(listingId, { highestBid: listing.highestBid, bidCount: listing.bidCount });
      return { bid: newBid, highestBid: listing.highestBid } as T;
    }
  }

  if (pathname === '/marketplace/buy' || pathname === '/marketplace/bids/accept') {
    const listingId = String(payload.listingId ?? state.listings[0]?.id ?? 'lst-103');
    const listing = state.listings.find((l) => l.id === listingId) ?? state.listings[0]!;
    const qty = Number(payload.quantity ?? listing.quantity);
    const unitPrice = listing.pricePerUnitPoisha ?? listing.highestBid?.amountPoisha ?? listing.reservePricePoisha ?? 3000;
    const agreedAmountPoisha = unitPrice * Math.max(1, Math.min(qty, 10));
    const orderId = `ord-${Date.now()}`;
    const newOrder: OrderDto = {
      id: orderId,
      listingId: listing.id,
      bidId: `demo-bid-${Date.now()}`,
      farmerId: listing.farmerId,
      buyerId: currentUser().id,
      cropSlug: listing.categorySlug,
      productTitle: listing.title,
      productPhoto: listing.photos[0],
      quantityKg: qty,
      agreedAmountPoisha,
      status: 'awaiting_payment',
      statusHistory: [{ status: 'awaiting_payment', at: new Date().toISOString(), by: currentUser().id }],
      delivery: {
        method: (payload.deliveryMethod as OrderDto['delivery']['method']) ?? 'platform',
        status: 'awaiting_dispatch',
        chargePoisha: 12000,
      },
      paymentStatus: 'pending',
      paymentDeadline: new Date(Date.now() + 24 * 3600_000).toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    state.orders.unshift(newOrder);
    return { orderId, totalPoisha: agreedAmountPoisha + 12000 } as T;
  }

  if (pathname === '/payments/initiate') {
    const orderId = String(payload.orderId ?? '');
    const txId = `DEMO-TXN-${Date.now()}`;
    return {
      gatewayUrl: `/payment/mock?orderId=${encodeURIComponent(orderId)}&tranId=${encodeURIComponent(txId)}`,
      tranId: txId,
      amountPoisha: 492000,
      expiresAt: new Date(Date.now() + 900_000).toISOString(),
    } as T;
  }

  if (pathname === '/payments/mock/complete') {
    const orderId = String(payload.orderId ?? '');
    const outcome = String(payload.outcome ?? 'success');
    const order = state.orders.find((o) => o.id === orderId);
    if (order && outcome === 'success') {
      order.status = 'confirmed';
      order.paymentStatus = 'held';
      state.payments[orderId] = {
        id: `pay-${Date.now()}`,
        purpose: 'order_full',
        orderId,
        buyerId: order.buyerId,
        farmerId: order.farmerId,
        amountPoisha: order.agreedAmountPoisha,
        commissionPoisha: Math.round(order.agreedAmountPoisha * 0.03),
        farmerNetPoisha: Math.round(order.agreedAmountPoisha * 0.97),
        status: 'held',
        method: 'bkash',
        tranId: `DEMO-TXN-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
    }
    return { status: outcome === 'success' ? 'confirmed' : 'cancelled', orderId } as T;
  }

  if (pathname === '/orders/ship') {
    const order = state.orders.find((o) => o.id === payload.orderId);
    if (order) order.status = 'in_transit';
    return { ok: true } as T;
  }
  if (pathname === '/payments/confirm-delivery') {
    const order = state.orders.find((o) => o.id === payload.orderId);
    if (order) order.status = 'completed';
    return { ok: true } as T;
  }
  if (pathname === '/payments/dispute') {
    const order = state.orders.find((o) => o.id === payload.orderId);
    if (order) order.status = 'disputed';
    return { ok: true } as T;
  }

  if (pathname === '/payments/withdrawals') {
    const wd: WithdrawalDto = {
      id: `wd-${Date.now()}`,
      farmerId: currentUser().id,
      farmerName: currentUser().name,
      amountPoisha: Number(payload.amountPoisha ?? 100000),
      method: (payload.method as WithdrawalDto['method']) ?? 'bkash',
      accountNumber: String(payload.accountNumber ?? '01711000001'),
      status: 'pending',
      payoutMode: 'manual_verified',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      history: [{ status: 'pending', at: new Date().toISOString(), by: currentUser().id }],
    };
    state.withdrawals.unshift(wd);
    return wd as T;
  }

  if (pathname === '/advisory/ask') {
    const q = String(payload.question ?? '');
    const locale = String(payload.locale ?? 'bn');
    const answer =
      locale === 'en'
        ? `[Demo Mode Simulation] Based on your question ("${q}"), recommended practice is to inspect leaf undersides early morning, maintain balanced NPK fertilization, and avoid waterlogging.`
        : `[ডেমো মোড সিমুলেশন] আপনার প্রশ্ন ("${q}") অনুযায়ী প্রাথমিক পরামর্শ: সকালে পাতার নিচের অংশ পরীক্ষা করুন, সুষম সার প্রয়োগ করুন এবং জমিতে জলাবদ্ধতা এড়িয়ে চলুন।`;
    return {
      sessionId: String(payload.sessionId ?? 'demo-session'),
      answer,
      citations: [
        {
          n: 1,
          title: 'DAE Integrated Pest Management Guide (Demo)',
          url: 'https://dae.gov.bd',
          section: 'General IPM',
          snippet: 'Balanced nutrient and moisture management reduces fungal spread.',
        },
      ],
      sufficient: true,
      degraded: false,
      cached: false,
      retrievedCount: 1,
      tokensUsed: 0,
      costUsd: 0,
      latencyMs: 85,
    } as T;
  }

  if (pathname === '/diagnosis/analyze') {
    const diag: DiagnosisDto = {
      id: `diag-${Date.now()}`,
      userId: currentUser().id,
      imageUrl: '/assets/agriculture/learning/cultivation.webp',
      predictions: [{ label: 'Leaf Spot / Early Blight (Demo Simulation)', diseaseSlug: 'tomato-late-blight', confidence: 0.89 }],
      uncertain: false,
      remedy: 'আক্রান্ত পাতাগুলো জমি থেকে সরিয়ে ফেলুন এবং অনুমোদিত ছত্রাকনাশক স্প্রে করুন। (Round 1 Demo Simulation)',
      modelVersion: 'Round-1-Demo-UI-Mock',
      latencyMs: 95,
      createdAt: new Date().toISOString(),
    };
    state.diagnosisHistory.unshift(diag);
    return diag as T;
  }

  if (pathname === '/market/ask') {
    const q = String(payload.question ?? '');
    return {
      answer: `[ডেমো মোড] "${q}" প্রশ্নের জন্য সিমুলেটেড বাজার বিশ্লেষণ: বগুড়ায় ফুলকপি ৩৪ টাকা/কেজি এবং রাজশাহীতে হিমসাগর আম ৮৮ টাকা/কেজি দরে লেনদেন হচ্ছে।`,
      snapshot: MOCK_MARKET_SNAPSHOT,
      degraded: false,
    } as T;
  }

  const lessonMatch = pathname.match(/^\/learning\/courses\/([^/]+)\/lessons\/([^/]+)\/complete$/);
  if (lessonMatch) {
    const slug = lessonMatch[1]!;
    const lessonId = lessonMatch[2]!;
    const course = state.courses.find((c) => c.slug === slug);
    let prog: CourseProgressDto | undefined = state.courseProgress.find((p) => p.courseSlug === slug);
    if (!prog && course) {
      prog = {
        courseId: course.id,
        courseSlug: slug,
        enrolledAt: new Date().toISOString(),
        completedLessonIds: [],
        completionPercent: 0,
        quizPassed: false,
        bestScorePercent: 0,
        attemptsUsed: 0,
        maxAttempts: 3,
        attempts: [],
        completedAt: null,
        certificateCode: null,
      };
      state.courseProgress.push(prog);
    }
    if (prog && course) {
      if (!prog.completedLessonIds.includes(lessonId)) prog.completedLessonIds.push(lessonId);
      prog.completionPercent = Math.round((prog.completedLessonIds.length / Math.max(1, course.lessons.length)) * 100);
    }
    return prog as T;
  }

  const quizMatch = pathname.match(/^\/learning\/courses\/([^/]+)\/quiz$/);
  if (quizMatch) {
    return {
      attempt: {
        attemptNumber: 1,
        scorePercent: 100,
        correctCount: 1,
        totalQuestions: 1,
        passed: true,
        submittedAt: new Date().toISOString(),
        feedback: [{ questionId: 'q-1', correct: true }],
      },
      progress: state.courseProgress[0],
      certificate: { verificationCode: 'KB-CERT-2026-DEMO' },
    } as T;
  }

  if (pathname === '/content/posts') {
    const post: PostDto = {
      id: `post-${Date.now()}`,
      slug: `demo-post-${Date.now()}`,
      title: String(payload.title ?? 'Demo Post'),
      excerpt: String(payload.excerpt ?? ''),
      body: String(payload.body ?? ''),
      status: 'published',
      locale: 'bn',
      tags: Array.isArray(payload.tags) ? (payload.tags as string[]) : ['news'],
      authorName: currentUser().name,
      publishedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    state.posts.unshift(post);
    return post as T;
  }

  if (pathname === '/content/contact') {
    state.contactMessages.unshift({
      id: `msg-${Date.now()}`,
      name: String(payload.name ?? ''),
      email: String(payload.email ?? ''),
      subject: String(payload.subject ?? ''),
      message: String(payload.message ?? ''),
      status: 'new',
      createdAt: new Date().toISOString(),
    });
    return { received: true } as T;
  }

  if (pathname === '/account/otp/request') {
    return { sentTo: 'f***@krishibid.demo', expiresAt: new Date(Date.now() + 600_000).toISOString(), devCode: '123456' } as T;
  }
  if (pathname === '/account/otp/verify') return { emailChanged: true } as T;

  return { ok: true } as T;
}

export async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; headers?: Record<string, string> } = {},
): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  if (method === 'GET') return handleGet<T>(path);
  if (method === 'DELETE') return Promise.resolve(undefined as T);
  return handlePost<T>(path, options.body);
}

export const api = {
  get: <T>(path: string) => handleGet<T>(path),
  post: <T>(path: string, body?: unknown) => handlePost<T>(path, body),
  patch: <T>(path: string, body?: unknown) => handlePost<T>(path, body),
  put: <T>(path: string, body?: unknown) => handlePost<T>(path, body),
  del: <T>(_path: string) => Promise.resolve(undefined as T),
  delete: <T>(_path: string) => Promise.resolve(undefined as T),
  refresh: () => Promise.resolve(false),
};
