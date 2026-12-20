import { createOrderRecord } from '@/lib/store/reportStore';
import { LatpeedProvider } from './latpeed';
import {
  PLAN_CATALOG,
  type CheckoutSessionRequest,
  type CheckoutSessionResponse,
  type PaymentProvider,
  type PlanType,
  type VerifiedWebhookPayload,
} from './adapter';

/**
 * Phase 2: 포트원 V2 추천패키지 인앱 결제 Provider (환경변수 PAYMENT_PROVIDER=portone 으로 1줄 전환).
 * 클라이언트 콜백을 신뢰하지 않고 반드시 서버에서 PortOne V2 REST API로 실결제 금액·상태를 이중 검증한다.
 */
export class PortOneV2Provider implements PaymentProvider {
  readonly name = 'PORTONE_V2' as const;

  async createCheckoutSession(
    req: CheckoutSessionRequest
  ): Promise<CheckoutSessionResponse> {
    const plan = PLAN_CATALOG[req.planType];
    const order = await createOrderRecord({
      user_id: req.userId ?? null,
      guest_session_hash: req.guestSessionHash ?? null,
      report_id: req.reportId,
      provider: 'PORTONE_V2',
      external_tx_id: null,
      redeem_code: null,
      plan_type: req.planType,
      amount_krw: plan.amountKrw,
      status: 'PENDING',
      total_credits: plan.totalCredits,
      remaining_credits: plan.totalCredits,
      buyer_email: null,
      paid_at: null,
    });

    return {
      mode: 'IN_APP_SDK',
      orderId: order.order_id,
      amountKrw: plan.amountKrw,
      sdkParams: {
        storeId: process.env.NEXT_PUBLIC_PORTONE_STORE_ID ?? '',
        paymentId: `mtj_${order.order_id}`,
        orderName: plan.name,
        totalAmount: plan.amountKrw,
        currency: 'CURRENCY_KRW',
        customData: { orderId: order.order_id, reportId: req.reportId, planType: req.planType },
      },
    };
  }

  async verifyWebhook(rawBody: string): Promise<VerifiedWebhookPayload> {
    const apiSecret = process.env.PORTONE_API_SECRET;
    if (!apiSecret) {
      return {
        valid: false,
        externalTxId: '',
        planType: 'SINGLE_29K',
        amountKrw: 0,
        reason: 'PORTONE_API_SECRET이 설정되어 있지 않습니다.',
      };
    }

    try {
      const body = JSON.parse(rawBody) as { payment_id?: string; data?: { paymentId?: string } };
      const paymentId = body.payment_id ?? body.data?.paymentId ?? '';
      if (!paymentId) {
        return {
          valid: false,
          externalTxId: '',
          planType: 'SINGLE_29K',
          amountKrw: 0,
          reason: 'paymentId가 누락되었습니다.',
        };
      }

      const res = await fetch(
        `https://api.portone.io/payments/${encodeURIComponent(paymentId)}`,
        {
          headers: { Authorization: `PortOne ${apiSecret}` },
        }
      );
      if (!res.ok) {
        return {
          valid: false,
          externalTxId: paymentId,
          planType: 'SINGLE_29K',
          amountKrw: 0,
          reason: `포트원 결제 조회 실패 (HTTP ${res.status})`,
        };
      }

      const payment = (await res.json()) as {
        status?: string;
        amount?: { total?: number };
        customData?: string;
        customer?: { email?: string };
      };
      const amountKrw = Number(payment.amount?.total ?? 0);
      const custom = payment.customData
        ? (JSON.parse(payment.customData) as {
            orderId?: string;
            reportId?: string;
            planType?: PlanType;
          })
        : {};
      const planType: PlanType =
        custom.planType ??
        (amountKrw >= 99000
          ? 'CARE_99K'
          : amountKrw >= 59000
            ? 'PACK3_59K'
            : amountKrw >= 30000
              ? 'UPGRADE_30K'
              : 'SINGLE_29K');

      if (payment.status !== 'PAID' || amountKrw < PLAN_CATALOG[planType].amountKrw) {
        return {
          valid: false,
          externalTxId: paymentId,
          planType,
          amountKrw,
          reason: '결제 완료 상태 또는 금액이 일치하지 않습니다.',
        };
      }

      return {
        valid: true,
        externalTxId: paymentId,
        orderId: custom.orderId,
        reportId: custom.reportId,
        planType,
        amountKrw,
        buyerEmail: payment.customer?.email,
      };
    } catch {
      return {
        valid: false,
        externalTxId: '',
        planType: 'SINGLE_29K',
        amountKrw: 0,
        reason: '포트원 웹훅 검증 처리 중 오류가 발생했습니다.',
      };
    }
  }
}

export function getActivePaymentProvider(): PaymentProvider {
  if (process.env.PAYMENT_PROVIDER === 'portone') {
    return new PortOneV2Provider();
  }
  return new LatpeedProvider();
}
