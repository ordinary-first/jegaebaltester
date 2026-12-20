export type PlanType = 'SINGLE_49K' | 'PACK3_99K';

export const PLAN_CATALOG: Record<
  PlanType,
  { name: string; amountKrw: number; totalCredits: number; description: string }
> = {
  SINGLE_49K: {
    name: '단건 정밀 X-ray 리포트',
    amountKrw: 49000,
    totalCredits: 1,
    description: '1개 물건 14대 판정·타임라인·방어 특약·구청 대본·분담금 시뮬레이터',
  },
  PACK3_99K: {
    name: '임장 후보 3건 비교 패스',
    amountKrw: 99000,
    totalCredits: 3,
    description: '30일 내 3개 물건 정밀 X-ray 크레딧 (건당 33,000원, 33% 할인)',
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
  externalTxId: string;
  orderId?: string;
  reportId?: string;
  planType: PlanType;
  amountKrw: number;
  buyerEmail?: string;
  reason?: string;
}

export interface PaymentProvider {
  readonly name: 'LATPEED' | 'PORTONE_V2';
  createCheckoutSession(req: CheckoutSessionRequest): Promise<CheckoutSessionResponse>;
  verifyWebhook(rawBody: string, headers: Headers): Promise<VerifiedWebhookPayload>;
}
