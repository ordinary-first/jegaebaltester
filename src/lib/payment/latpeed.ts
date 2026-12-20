import crypto from 'crypto';
import { createOrderRecord } from '@/lib/store/reportStore';
import {
  PLAN_CATALOG,
  type CheckoutSessionRequest,
  type CheckoutSessionResponse,
  type PaymentProvider,
  type PlanType,
  type VerifiedWebhookPayload,
} from './adapter';

function verifyHmacSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): boolean {
  if (!signatureHeader) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const provided = signatureHeader.replace(/^sha256=/i, '').trim();
  if (expected.length !== provided.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
}

function resolveLatpeedProductUrl(planType: PlanType): string | undefined {
  switch (planType) {
    case 'PACK3_59K':
      return process.env.LATPEED_PRODUCT_PACK3_URL;
    case 'UPGRADE_30K':
      return process.env.LATPEED_PRODUCT_UPGRADE_URL;
    case 'CARE_99K':
      return process.env.LATPEED_PRODUCT_CARE_URL;
    case 'SINGLE_29K':
    default:
      return process.env.LATPEED_PRODUCT_SINGLE_URL;
  }
}

function inferPlanTypeFromAmount(amountKrw: number): PlanType {
  if (amountKrw >= 99000) return 'CARE_99K';
  if (amountKrw >= 59000) return 'PACK3_59K';
  if (amountKrw >= 30000) return 'UPGRADE_30K';
  return 'SINGLE_29K';
}

/**
 * Phase 1: 초기비용 0원 래피드(Latpeed) 결제 Provider (v1.1 프라이싱 적용).
 */
export class LatpeedProvider implements PaymentProvider {
  readonly name = 'LATPEED' as const;

  async createCheckoutSession(
    req: CheckoutSessionRequest
  ): Promise<CheckoutSessionResponse> {
    const plan = PLAN_CATALOG[req.planType];
    const redeemCode = `MTJ-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const order = await createOrderRecord({
      user_id: req.userId ?? null,
      guest_session_hash: req.guestSessionHash ?? null,
      report_id: req.reportId,
      provider: 'LATPEED',
      external_tx_id: null,
      redeem_code: redeemCode,
      plan_type: req.planType,
      amount_krw: plan.amountKrw,
      status: 'PENDING',
      total_credits: plan.totalCredits,
      remaining_credits: plan.totalCredits,
      buyer_email: null,
      paid_at: null,
    });

    const baseUrl = resolveLatpeedProductUrl(req.planType);

    if (baseUrl && baseUrl.startsWith('http')) {
      const checkoutUrl = new URL(baseUrl);
      checkoutUrl.searchParams.set('orderId', order.order_id);
      checkoutUrl.searchParams.set('reportId', req.reportId);
      checkoutUrl.searchParams.set('returnUrl', req.returnUrl);

      return {
        mode: 'REDIRECT_URL',
        checkoutUrl: checkoutUrl.toString(),
        orderId: order.order_id,
        amountKrw: plan.amountKrw,
      };
    }

    return {
      mode: 'REDIRECT_URL',
      orderId: order.order_id,
      amountKrw: plan.amountKrw,
      isSandboxFallback: true,
      sandboxNotice:
        '래피드(Latpeed) 상품 URL이 아직 연결되지 않았습니다. 테스트 환경에서는 아래 [리딤 코드 입력]에 DEMO-UNLOCK 을 입력하거나 모의 웹훅으로 잠금 해제를 검증할 수 있습니다.',
    };
  }

  async verifyWebhook(
    rawBody: string,
    headers: Headers
  ): Promise<VerifiedWebhookPayload> {
    const secret = process.env.LATPEED_WEBHOOK_SECRET;
    if (secret) {
      const sig =
        headers.get('x-latpeed-signature') ??
        headers.get('x-webhook-signature') ??
        headers.get('x-signature');
      if (!verifyHmacSignature(rawBody, sig, secret)) {
        return {
          valid: false,
          externalTxId: '',
          planType: 'SINGLE_29K',
          amountKrw: 0,
          reason: '웹훅 서명 검증에 실패했습니다.',
        };
      }
    }

    try {
      const payload = JSON.parse(rawBody) as {
        transactionId?: string;
        externalTxId?: string;
        paymentId?: string;
        orderId?: string;
        reportId?: string;
        planType?: PlanType;
        amount?: number;
        amountKrw?: number;
        buyerEmail?: string;
        metadata?: { orderId?: string; reportId?: string; planType?: PlanType };
      };

      const externalTxId = String(
        payload.externalTxId ?? payload.transactionId ?? payload.paymentId ?? ''
      ).trim();

      if (!externalTxId) {
        return {
          valid: false,
          externalTxId: '',
          planType: 'SINGLE_29K',
          amountKrw: 0,
          reason: 'externalTxId가 누락되었습니다.',
        };
      }

      const amountKrw = Number(payload.amountKrw ?? payload.amount ?? 29000);
      const inferredPlan: PlanType =
        payload.planType ??
        payload.metadata?.planType ??
        inferPlanTypeFromAmount(amountKrw);

      const expectedAmount = PLAN_CATALOG[inferredPlan].amountKrw;
      if (amountKrw < expectedAmount) {
        return {
          valid: false,
          externalTxId,
          planType: inferredPlan,
          amountKrw,
          reason: `결제 금액(${amountKrw}원)이 상품 기준가(${expectedAmount}원)보다 적습니다.`,
        };
      }

      return {
        valid: true,
        externalTxId,
        orderId: payload.orderId ?? payload.metadata?.orderId,
        reportId: payload.reportId ?? payload.metadata?.reportId,
        planType: inferredPlan,
        amountKrw,
        buyerEmail: payload.buyerEmail,
      };
    } catch {
      return {
        valid: false,
        externalTxId: '',
        planType: 'SINGLE_29K',
        amountKrw: 0,
        reason: '웹훅 JSON 본문을 파싱할 수 없습니다.',
      };
    }
  }
}
