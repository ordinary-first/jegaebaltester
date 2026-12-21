export type PlanType = 'SINGLE_29K' | 'PACK3_59K' | 'UPGRADE_30K' | 'CARE_99K';

export interface PlanSpec {
  name: string;
  anchorPriceKrw: number | null; // 취소선 정가 앵커
  amountKrw: number; // 실제 런칭 결제가 (VAT 포함)
  totalCredits: number;
  validityDays: number;
  badge?: string;
  description: string;
}

export const PLAN_CATALOG: Record<PlanType, PlanSpec> = {
  SINGLE_29K: {
    name: '단건 정밀 X-ray 리포트',
    anchorPriceKrw: 49000,
    amountKrw: 29000,
    totalCredits: 1,
    validityDays: 365,
    badge: '오픈 특가',
    description:
      '1개 물건 17대 정밀 X-ray + 타임라인 + 방어 특약 + 구청 대본 + 분담금 시뮬레이터',
  },
  PACK3_59K: {
    name: '임장 후보 3건 60일 패스',
    anchorPriceKrw: 99000,
    amountKrw: 59000,
    totalCredits: 3,
    validityDays: 60,
    badge: '2채 이상 비교 시 1,000원 차이 · 건당 19,667원',
    description:
      '60일 내 3개 물건 정밀 X-ray 크레딧 (건당 19,667원) + 3건 나란히 리스크·분담금 비교표',
  },
  UPGRADE_30K: {
    name: '3건 패스 차액 업그레이드',
    anchorPriceKrw: null,
    amountKrw: 30000,
    totalCredits: 2,
    validityDays: 60,
    badge: '7일 내 차액 전환',
    description:
      '단건(29,000원) 결제 후 7일 내 차액 30,000원만 결제해 2건 추가 검사 크레딧 전환',
  },
  CARE_99K: {
    name: '프리미엄 3건 패스 + 운영자 수동 크로스체크',
    anchorPriceKrw: null,
    amountKrw: 99000,
    totalCredits: 3,
    validityDays: 60,
    badge: '프리미엄 앵커',
    description:
      '3건 패스 전체 + 영업일 24시간 내 운영자 수동 공부·서울시보 고시문 크로스체크 코멘트 1건',
  },
};

export interface CheckoutSessionRequest {
  reportId: string;
  planType: PlanType;
  userId?: string | null;
  guestSessionHash?: string | null;
  returnUrl: string;
}

export interface CheckoutSessionResponse {
  mode: 'REDIRECT_URL' | 'IN_APP_SDK';
  checkoutUrl?: string;
  orderId: string;
  amountKrw: number;
  sdkParams?: Record<string, unknown>;
  isSandboxFallback?: boolean;
  sandboxNotice?: string;
}

export interface VerifiedWebhookPayload {
  valid: boolean;
  isCancellation?: boolean;
  externalTxId: string;
  orderId?: string;
  reportId?: string;
  planType: PlanType;
  amountKrw: number;
  buyerEmail?: string;
  buyerName?: string;
  reason?: string;
}

export interface PaymentProvider {
  readonly name: 'LATPEED' | 'PORTONE_V2';
  createCheckoutSession(req: CheckoutSessionRequest): Promise<CheckoutSessionResponse>;
  verifyWebhook(rawBody: string, headers: Headers): Promise<VerifiedWebhookPayload>;
}
