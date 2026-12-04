export * from './roles.js';
import type { Role, SupplierType } from './roles.js';

// --- Common ---
export type Locale = 'bn' | 'en';
export type Unit = 'kg' | 'litre' | 'piece' | 'dozen' | 'sack' | 'maund';
export type SaleMode = 'auction' | 'fixed';
export type QualityGrade = 'A' | 'B' | 'C';

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
  total?: number;
  page?: number;
  pageCount?: number;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

// --- Auth & Account ---
export type AccountStatus = 'active' | 'pending_approval' | 'rejected' | 'suspended';
export type KycStatus = 'not_started' | 'pending_review' | 'approved' | 'rejected';
export type BuyerTier = 'basic' | 'verified' | 'trusted';
export type BuyerType = 'trader' | 'wholesaler' | 'retailer' | 'processor' | 'exporter' | 'other';
export type OtpPurpose = 'verify_email' | 'change_email' | 'reset_password' | 'signup_verify' | 'status_lookup';
export const KYC_DOCUMENT_KINDS = ['nid_front', 'nid_back', 'selfie', 'certificate'] as const;
export type KycDocumentKind = (typeof KYC_DOCUMENT_KINDS)[number];
export const REQUIRED_KYC_DOCUMENTS: readonly KycDocumentKind[] = ['nid_front', 'nid_back', 'selfie'];

export const OTP_LENGTH = 6;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;
export const BID_CEILING_POISHA: Record<BuyerTier, number> = {
  basic: 25_000_00,
  verified: 250_000_00,
  trusted: 10_000_000_00,
};

export interface UserDto {
  id: string;
  phone: string;
  name: string;
  role: Role;
  district: string;
  locale: Locale;
  createdAt: string;
}

export interface AuthResult {
  user: UserDto;
  accessToken: string;
  expiresIn: number;
}

export interface OtpRequestResult {
  sentTo: string;
  expiresAt: string;
  devCode?: string;
}

export interface KycDocumentDto {
  kind: KycDocumentKind;
  uploadedAt: string;
  viewUrl?: string;
}

export interface FaceSimilarityDto {
  score: number;
  threshold: number;
  passed: boolean;
  computedAt: string;
  unavailableReason?: string;
}

export interface KycApplicationDto {
  status: KycStatus;
  submittedAt?: string;
  decidedAt?: string;
  rejectionReason?: string;
  nidNumberMasked?: string;
  fullNameOnNid?: string;
  documents: KycDocumentDto[];
  faceSimilarity?: FaceSimilarityDto;
  missingDocuments: KycDocumentKind[];
}

export interface ReviewQueueItemDto {
  userId: string;
  name: string;
  phone: string;
  district: string;
  submittedAt: string;
  application: KycApplicationDto;
}

export interface VerificationStateDto {
  phoneVerified: boolean;
  emailVerified: boolean;
  email?: string;
}

export interface AccountDto {
  id: string;
  phone: string;
  name: string;
  role: 'farmer' | 'buyer' | 'admin';
  district: string;
  locale: Locale;
  accountStatus: AccountStatus;
  suspensionReason?: string;
  verification: VerificationStateDto;
  kyc?: KycApplicationDto;
  farmSizeAcres?: number;
  cropsGrown?: string[];
  canListProduce?: boolean;
  cannotListReason?: string;
  buyerTier?: BuyerTier;
  bidCeilingPoisha?: number;
  businessName?: string;
  buyerType?: BuyerType;
  cleanCompletedOrders?: number;
  nextTierRequirement?: string;
  notifyOutbid: boolean;
  notifyNewListings: boolean;
  createdAt: string;
}

export interface UpdateProfileInput {
  name?: string;
  district?: string;
  locale?: Locale;
  farmSizeAcres?: number;
  cropsGrown?: string[];
  businessName?: string;
  buyerType?: BuyerType;
  notifyOutbid?: boolean;
  notifyNewListings?: boolean;
}

export interface RegistrationStateDto {
  email: string;
  phone: string;
  name: string;
  district: string;
  role: 'farmer' | 'buyer';
  emailVerified: boolean;
  missingDocuments: string[];
  expiresAt: string;
}

export interface StartRegistrationResult {
  email: string;
  expiresAt: string;
  devCode?: string;
  resumed: boolean;
  verificationRequired: boolean;
  signupToken?: string;
}

export interface VerifyRegistrationResult {
  signupToken: string;
  expiresAt: string;
  state: RegistrationStateDto;
}

export interface CompleteRegistrationResult {
  role: 'farmer' | 'buyer';
  status: 'active' | 'pending_approval';
  accessToken?: string;
  expiresIn?: number;
  next: 'app' | 'awaiting_approval';
}

export interface OpaqueRequestResult {
  ok: boolean;
  message?: string;
  devCode?: string;
}

export interface ApprovalStatusDto {
  status: AccountStatus;
  name?: string;
  role?: 'farmer' | 'buyer';
  rejectionReason?: string;
  submittedAt?: string;
  decidedAt?: string;
}

// --- Catalogue & Listings ---
export interface CategoryDto {
  slug: string;
  names: { bn: string; en: string };
  units: Unit[];
  perishable: boolean;
  order: number;
  active?: boolean;
  image?: string;
}

export const MAX_LISTING_PHOTOS = 5;

export interface ListingPhotoUploadResult {
  urls: string[];
}

export interface HighestBidSummary {
  bidId: string;
  buyerId: string;
  amountPoisha: number;
  at: string;
}

export interface ListingDto {
  id: string;
  farmerId: string;
  farmerName: string;
  supplierType?: SupplierType;
  supplierRating?: { average: number; count: number };
  categorySlug: string;
  title: string;
  quantity: number;
  unit: Unit;
  qualityGrade: QualityGrade;
  district: string;
  description?: string;
  photos: string[];
  status: 'open' | 'sold' | 'expired' | 'cancelled';
  saleMode: SaleMode;
  reservePricePoisha?: number;
  bidClosesAt?: string;
  highestBid?: HighestBidSummary | null;
  bidCount?: number;
  pricePerUnitPoisha?: number;
  stock?: number;
  version: number;
  createdAt: string;
}

export function displayPricePoisha(listing: ListingDto): number {
  if (listing.saleMode === 'fixed') return listing.pricePerUnitPoisha ?? 0;
  return listing.highestBid?.amountPoisha ?? listing.reservePricePoisha ?? 0;
}

// --- Bids ---
export type BidStatus = 'pending_payment' | 'active' | 'outbid' | 'won' | 'lost' | 'withdrawn';

export interface BidDto {
  id: string;
  listingId: string;
  buyerId: string;
  buyerName: string;
  amountPoisha: number;
  status: BidStatus;
  createdAt: string;
}

export interface MyBidDto extends BidDto {
  cropSlug: string;
  title: string;
  quantity: number;
  unit: Unit;
  district: string;
  bidClosesAt: string;
  listingStatus: 'open' | 'sold' | 'expired' | 'cancelled';
  highestAmountPoisha: number;
  isLeading: boolean;
}

export interface BidSummaryDto {
  leading: number;
  outbid: number;
  won: number;
  activeCommitmentPoisha: number;
}

// --- Delivery & Orders ---
export type DeliveryMethod = 'pickup' | 'platform' | 'courier';
export type DeliveryStatus =
  | 'not_required'
  | 'awaiting_dispatch'
  | 'collected'
  | 'processing'
  | 'dispatched'
  | 'delivered';

export const DELIVERY_TRANSITIONS: Readonly<Record<DeliveryStatus, readonly DeliveryStatus[]>> = {
  not_required: [],
  awaiting_dispatch: ['collected'],
  collected: ['processing'],
  processing: ['dispatched'],
  dispatched: ['delivered'],
  delivered: [],
} as const;

export const deliveryChargeFor = (method: DeliveryMethod): number => {
  switch (method) {
    case 'platform':
      return 120_00;
    case 'courier':
      return 80_00;
    case 'pickup':
      return 0;
  }
};

export interface DeliveryDto {
  method: DeliveryMethod;
  status: DeliveryStatus;
  addressLine?: string;
  district?: string;
  contactPhone?: string;
  note?: string;
  chargePoisha: number;
  agentName?: string;
  agentPhone?: string;
  trackingNote?: string;
  collectedAt?: string;
  processedAt?: string;
  dispatchedAt?: string;
  deliveredAt?: string;
}

export type OrderStatus =
  | 'awaiting_payment'
  | 'confirmed'
  | 'in_transit'
  | 'completed'
  | 'disputed'
  | 'refunded'
  | 'cancelled';

export interface OrderStatusEvent {
  status: OrderStatus;
  at: string;
  by: string | null;
  note?: string;
}

export interface OrderDto {
  id: string;
  listingId: string;
  bidId: string;
  farmerId: string;
  buyerId: string;
  cropSlug: string;
  productTitle?: string;
  productPhoto?: string;
  quantityKg: number;
  agreedAmountPoisha: number;
  depositPoisha?: number;
  status: OrderStatus;
  statusHistory: OrderStatusEvent[];
  delivery: DeliveryDto;
  paymentStatus: string | null;
  paymentDeadline: string | null;
  createdAt: string;
  updatedAt: string;
}

// --- Payments & Withdrawals ---
export type PaymentPurpose = 'order_full' | 'bid_deposit' | 'order_balance';
export type PaymentStatus =
  | 'created'
  | 'pending'
  | 'held'
  | 'released'
  | 'refunded'
  | 'forfeited'
  | 'failed'
  | 'cancelled'
  | 'disputed';
export type PaymentMethod = 'bkash' | 'nagad' | 'rocket' | 'card' | 'internet_banking' | 'unknown';

export interface InitiatePaymentResult {
  gatewayUrl: string;
  tranId: string;
  amountPoisha: number;
  expiresAt: string;
}

export interface PaymentDto {
  id: string;
  purpose: PaymentPurpose;
  orderId: string | null;
  bidId?: string | null;
  listingId?: string | null;
  buyerId: string;
  farmerId: string;
  amountPoisha: number;
  commissionPoisha: number;
  farmerNetPoisha: number;
  status: PaymentStatus;
  method: PaymentMethod;
  tranId: string;
  bankTranId?: string;
  heldAt?: string;
  releasedAt?: string;
  refundedAt?: string;
  autoReleaseAt?: string;
  createdAt: string;
}

export interface BalanceDto {
  escrowPoisha: number;
  availablePoisha: number;
  paidOutPoisha: number;
  lifetimeEarnedPoisha: number;
  pendingWithdrawalPoisha?: number;
  withdrawablePoisha?: number;
}

export type PayoutMethod = 'bkash' | 'nagad' | 'rocket' | 'bank';
export type WithdrawalStatus = 'pending' | 'approved' | 'paid' | 'rejected' | 'failed' | 'cancelled';

export interface WithdrawalEventDto {
  status: WithdrawalStatus;
  at: string;
  by: string | null;
  note?: string;
}

export interface WithdrawalDto {
  id: string;
  farmerId: string;
  farmerName?: string;
  amountPoisha: number;
  method: PayoutMethod;
  accountNumber: string;
  accountName?: string;
  status: WithdrawalStatus;
  payoutMode: 'manual_verified';
  payoutReference?: string;
  reviewNote?: string;
  reviewedBy?: string | null;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
  history: WithdrawalEventDto[];
}

export interface ProcessWithdrawalInput {
  action: 'approve' | 'mark_paid' | 'mark_failed' | 'reject';
  note?: string;
  payoutReference?: string;
}

// --- Claims & Reviews ---
export type ClaimReason = 'not_delivered' | 'wrong_item' | 'quantity_short' | 'quality_poor' | 'damaged' | 'other';
export type ClaimStatus = 'open' | 'reviewing' | 'upheld' | 'rejected';

export interface ClaimDto {
  id: string;
  orderId: string;
  reason: ClaimReason;
  detail: string;
  photos: string[];
  status: ClaimStatus;
  adminNote?: string;
  buyerName: string;
  supplierName: string;
  productTitle: string;
  amountPoisha: number;
  escrowStillHeld: boolean;
  createdAt: string;
  resolvedAt?: string;
}

export interface CreateClaimInput {
  orderId: string;
  reason: ClaimReason;
  detail: string;
  photos?: string[];
}

export interface ResolveClaimInput {
  decision: 'upheld' | 'rejected';
  adminNote?: string;
}

export interface SalesReportDto {
  settledNetPoisha: number;
  settledGrossPoisha: number;
  settledOrders: number;
  pendingNetPoisha: number;
  pendingOrders: number;
  thisMonthNetPoisha: number;
  thisMonthOrders: number;
  ordersByStatus: Record<string, number>;
  recent: {
    orderId: string;
    productTitle: string;
    amountPoisha: number;
    status: string;
    deliveryStatus: string;
    createdAt: string;
  }[];
}

export interface ReviewDto {
  id: string;
  orderId: string;
  rating: number;
  comment: string;
  buyerName: string;
  productTitle: string;
  createdAt: string;
}

export interface CreateReviewInput {
  orderId: string;
  rating: number;
  comment?: string;
}

export interface ReviewableOrderDto {
  orderId: string;
  supplierId: string;
  supplierName: string;
  productTitle: string;
  completedAt: string;
}

export interface RatingSummary {
  average: number;
  count: number;
  distribution: Record<string, number>;
}

export interface SupplierProfileDto {
  id: string;
  name: string;
  supplierType?: SupplierType;
  district: string;
  memberSince: string;
  verified: boolean;
  rating: RatingSummary;
  activeListings: number;
  completedSales: number;
  reviews: ReviewDto[];
}

// --- Diagnosis & Advisory ---
export interface AdvisorySourceDto {
  slug: string;
  names: { bn: string; en: string };
  kind: 'helpline' | 'government' | 'research';
  url: string;
  phone?: string;
  about: { bn: string; en: string };
}

export interface DiseaseDto {
  slug: string;
  cropSlug: string;
  names: { bn: string; en: string };
  pathogen?: string;
  severity: 'low' | 'moderate' | 'severe';
  season: { bn: string; en: string };
  symptoms: { bn: string[]; en: string[] };
  cause: { bn: string; en: string };
  treatment: { bn: string[]; en: string[] };
  prevention: { bn: string[]; en: string[] };
  sources: string[];
}

export interface Prediction {
  label: string;
  diseaseSlug?: string;
  confidence: number;
}

export interface DiagnosisDto {
  id: string;
  userId: string;
  imageUrl: string;
  predictions: Prediction[];
  uncertain: boolean;
  remedy: string | null;
  modelVersion: string;
  latencyMs: number;
  createdAt: string;
}

export interface Citation {
  n: number;
  title: string;
  url: string;
  section?: string;
  snippet?: string;
}

export interface AnswerDto {
  sessionId: string;
  answer: string;
  citations: Citation[];
  sufficient: boolean;
  degraded: boolean;
  cached: boolean;
  retrievedCount: number;
  tokensUsed: number;
  costUsd: number;
  latencyMs: number;
}

// --- Market Intelligence ---
export interface MarketSnapshotDto {
  takenAt: string;
  categories: {
    name: string;
    slug: string;
    liveListings: number;
    lowPoisha: number;
    highPoisha: number;
    avgPoisha: number;
    unit: string;
  }[];
  closingSoon: { title: string; district: string; currentPoisha: number; closesAt: string }[];
  recentSales: { title: string; district: string; pricePoisha: number; at: string }[];
  totals: {
    liveListings: number;
    auctions: number;
    fixed: number;
    suppliers: number;
    districts: number;
  };
}

export interface MarketAnswerDto {
  answer: string;
  snapshot: MarketSnapshotDto;
  degraded: boolean;
}

export type TrendDirection = 'up' | 'down' | 'flat' | 'insufficient_data';

export interface MarketInsightSeriesDto {
  cropSlug: string;
  cropNameBn: string;
  cropNameEn: string;
  unit: string;
  qualityGrade: string;
  sampleSize: number;
  sufficient: boolean;
  medianPoishaPerUnit: number | null;
  minPoishaPerUnit: number | null;
  maxPoishaPerUnit: number | null;
  trendPct: number | null;
  trendDirection: TrendDirection;
}

export interface MarketInsightsDto {
  generatedAt: string;
  windowDays: 7 | 30 | 90;
  minSampleSize: number;
  filters: {
    cropSlug: string | null;
    district: string | null;
    unit: string | null;
  };
  availableCrops: { slug: string; bn: string; en: string }[];
  availableDistricts: string[];
  totalSettledOrders: number;
  series: MarketInsightSeriesDto[];
}

// --- Learning & Schemes ---
export type LearningCategory = 'soil_health' | 'seed_crop' | 'pest_disease' | 'post_harvest' | 'market_readiness';

export interface LocalizedText {
  bn: string;
  en: string;
}

export interface LessonSectionDto {
  heading: LocalizedText;
  body: LocalizedText;
}

export interface LessonDto {
  id: string;
  order: number;
  title: LocalizedText;
  summary: LocalizedText;
  objectives: { bn: string[]; en: string[] };
  sections: LessonSectionDto[];
  durationMinutes: number;
  sourceAttribution?: string;
}

export interface QuizOptionPublicDto {
  id: string;
  label: LocalizedText;
  text?: LocalizedText;
}

export interface QuizQuestionPublicDto {
  id: string;
  prompt: LocalizedText;
  options: QuizOptionPublicDto[];
}

export interface QuizPublicDto {
  passPercent: number;
  maxAttempts: number;
  questions: QuizQuestionPublicDto[];
}

export interface CourseSummaryDto {
  id: string;
  slug: string;
  category: LearningCategory;
  title: LocalizedText;
  description: LocalizedText;
  level: 'beginner' | 'intermediate';
  durationMinutes: number;
  lessonCount: number;
  questionCount: number;
  passPercent: number;
  sourceNote: LocalizedText;
}

export interface CourseDetailDto extends CourseSummaryDto {
  lessons: LessonDto[];
  quiz: QuizPublicDto;
}

export interface QuizQuestionFeedbackDto {
  questionId: string;
  correct: boolean;
}

export interface QuizAttemptDto {
  attemptNumber: number;
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  submittedAt: string;
  feedback: QuizQuestionFeedbackDto[];
}

export interface CourseProgressDto {
  courseId: string;
  courseSlug: string;
  enrolledAt: string;
  completedLessonIds: string[];
  completionPercent: number;
  quizPassed: boolean;
  bestScorePercent: number;
  attemptsUsed: number;
  maxAttempts: number;
  attempts: QuizAttemptDto[];
  completedAt: string | null;
  certificateCode: string | null;
}

export interface CertificateOwnerDto {
  id: string;
  verificationCode: string;
  courseId: string;
  courseSlug: string;
  courseTitle: LocalizedText;
  recipientName: string;
  completedAt: string;
  issuedAt: string;
  status: 'active' | 'revoked';
  disclaimer: LocalizedText;
}

export interface CertificateVerifyDto {
  valid: boolean;
  status: 'active' | 'revoked' | 'not_found';
  verificationCode: string;
  recipientName?: string;
  courseTitle?: LocalizedText;
  completedAt?: string;
  issuedAt?: string;
  disclaimer?: LocalizedText;
}

export type SchemeCategory =
  | 'subsidy'
  | 'credit_loan'
  | 'mechanization'
  | 'seed_input'
  | 'storage_marketing'
  | 'training_advisory'
  | 'disaster_rehab';

export type SchemeStatus =
  | 'draft'
  | 'pending_review'
  | 'verified'
  | 'published'
  | 'expired'
  | 'archived'
  | 'rejected';

export type SavedSchemeStatus =
  | 'interested'
  | 'preparing_documents'
  | 'applied_independently'
  | 'awaiting_response'
  | 'approved'
  | 'rejected'
  | 'withdrawn';

export type MatchLevel = 'eligible' | 'potentially_relevant' | 'insufficient_profile' | 'not_eligible';

export interface SchemeLocalizedText {
  bn: string;
  en: string;
}

export interface SchemeLocalizedList {
  bn: string[];
  en: string[];
}

export interface SchemeEligibilityRules {
  districts: string[];
  crops: string[];
  minFarmSizeAcres: number | null;
  maxFarmSizeAcres: number | null;
  supplierTypes: SupplierType[];
  requiresNid: boolean;
  requiresKrishiCard: boolean;
  notes: SchemeLocalizedText;
}

export interface SchemeMatchDto {
  level: MatchLevel;
  reasons: SchemeLocalizedList;
  missingProfileFields: ('district' | 'cropsGrown' | 'farmSizeAcres' | 'supplierType' | 'auth')[];
  disclaimer: SchemeLocalizedText;
}

export interface SavedSchemeDto {
  id: string;
  schemeId: string;
  status: SavedSchemeStatus;
  personalNote: string;
  appliedAt: string | null;
  updatedAt: string;
  isSelfReported: true;
}

export interface SchemePublicDto {
  id: string;
  slug: string;
  category: SchemeCategory;
  status: SchemeStatus;
  title: SchemeLocalizedText;
  summary: SchemeLocalizedText;
  benefitDescription: SchemeLocalizedText;
  sourceAuthority: SchemeLocalizedText;
  sourceUrl: string;
  sourceUpdatedAt: string | null;
  lastVerifiedAt: string | null;
  applicationDeadline: string | null;
  isOngoing: boolean;
  isExpired: boolean;
  howToApply: SchemeLocalizedText;
  requiredDocuments: SchemeLocalizedList;
  officeContactNote: SchemeLocalizedText;
  eligibility: SchemeEligibilityRules;
  match?: SchemeMatchDto;
  saved?: SavedSchemeDto | null;
}

export interface SchemeAuditEntryDto {
  action: string;
  fromStatus: SchemeStatus | null;
  toStatus: SchemeStatus;
  actorId: string;
  actorName: string;
  note: string;
  at: string;
}

export interface SchemeAdminDto extends SchemePublicDto {
  verificationNotes: string;
  verifiedBy: { id: string; name: string } | null;
  publishedBy: { id: string; name: string } | null;
  publishedAt: string | null;
  createdBy: { id: string; name: string } | null;
  auditHistory: SchemeAuditEntryDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateSchemeInput {
  slug?: string;
  title: SchemeLocalizedText;
  summary: SchemeLocalizedText;
  benefitDescription: SchemeLocalizedText;
  sourceAuthority: SchemeLocalizedText;
  sourceUrl: string;
  category: SchemeCategory;
  isOngoing?: boolean;
  applicationDeadline?: string | null;
  howToApply?: SchemeLocalizedText;
  officeContactNote?: SchemeLocalizedText;
  requiredDocuments?: SchemeLocalizedList;
  eligibility?: Partial<SchemeEligibilityRules>;
  verificationNotes?: string;
}

export interface TransitionSchemeInput {
  action: string;
  note?: string;
}

export interface SaveSchemeTrackingInput {
  status: SavedSchemeStatus;
  personalNote?: string;
}

// --- Content & Admin ---
export type PostStatus = 'draft' | 'published';
export type ContactStatus = 'new' | 'read' | 'archived';

export interface PostDto {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body?: string;
  coverImage?: string;
  status: PostStatus;
  locale: Locale;
  tags: string[];
  authorName: string;
  publishedAt?: string;
  updatedAt: string;
}

export interface CreatePostInput {
  title: string;
  excerpt?: string;
  body: string;
  coverImage?: string;
  tags: string[];
  locale?: Locale;
  status?: PostStatus;
}

export interface UpdatePostInput extends Partial<CreatePostInput> {}

export interface ContactMessageInput {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactMessageDto extends ContactMessageInput {
  id: string;
  status: ContactStatus;
  createdAt: string;
}

export interface DeliveryQueueItemDto {
  orderId: string;
  productName: string;
  quantity: number;
  buyerName: string;
  buyerPhone: string;
  supplierName: string;
  supplierDistrict: string;
  orderStatus: OrderStatus;
  createdAt: string;
  delivery: DeliveryDto;
}

export interface AssignDeliveryInput {
  agentName: string;
  agentPhone: string;
  trackingNote?: string;
}

export interface AdminOverviewDto {
  pendingApprovals: number;
  unreadMessages: number;
  awaitingDispatch: number;
  listings: { auction: number; fixed: number };
  orders: {
    awaitingPayment: number;
    confirmed: number;
    inTransit: number;
    completed: number;
    disputed: number;
  };
  escrowHeldPoisha: number;
  settledSalesPoisha: number;
  settledOrderCount: number;
  newUsersThisWeek: { farmer: number; buyer: number };
}

export interface ManagedUserDto {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: Role;
  supplierType?: SupplierType;
  accountStatus: AccountStatus;
  kycStatus: KycStatus;
  district: string;
  createdAt: string;
}
