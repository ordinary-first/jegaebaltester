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
  timestampHeader: string | null,
  secret: string
): { ok: boolean; reason?: string } {
  if (!signatureHeader) {
    return { ok: false, reason: '웹훅 서명 헤더(X-Latpeed-Signature)가 누락되었습니다.' };
  }

  const provided = signatureHeader.replace(/^sha256=/i, '').trim();

  // 래피드 공식 스펙: X-Latpeed-Timestamp가 존재하면 timestamp + "." + rawBody로 서명 검증 (5분 허용 오차)
  if (timestampHeader) {
    const tsMs = Number(timestampHeader.trim());
    if (Number.isNaN(tsMs) || Math.abs(Date.now() - tsMs) > 5 * 60 * 1000) {
      return { ok: false, reason: '웹훅 타임스탬프가 유효 범위를 초과했습니다.' };
    }
    const signedPayload = `${timestampHeader.trim()}.${rawBody}`;
    const expected = crypto.createHmac('sha256', secret).update(signedPayload).digest('hex');
    if (expected.length === provided.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(provided))) {
      return { ok: true };
    }
    return { ok: false, reason: '래피드 웹훅 HMAC-SHA256 서명이 일치하지 않습니다.' };
  }

  // 레거시/내부 테스트 호환: 타임스탬프 헤더가 없을 때 rawBody 단독 서명 검증
  const expectedLegacy = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  if (
    expectedLegacy.length === provided.length &&
    crypto.timingSafeEqual(Buffer.from(expectedLegacy), Buffer.from(provided))
  ) {
    return { ok: true };
  }
  return { ok: false, reason: '웹훅 서명 검증에 실패했습니다.' };
}

const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

function extractUuidFromForms(
  forms?: Array<{ question?: string; answer?: string }>
): string | undefined {
  if (!Array.isArray(forms)) return undefined;
  for (const f of forms) {
    const match = String(f.answer ?? '').match(UUID_RE);
    if (match?.[0]) return match[0];
  }
  return undefined;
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
      checkoutUrl.searchParams.set('planType', req.planType);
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
        '결제 페이지 연결 준비 중입니다. 이미 발급받으신 리딤 코드가 있다면 아래 [리딤 코드 입력]을 이용해 주세요.',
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
      const ts = headers.get('x-latpeed-timestamp');
      const sigCheck = verifyHmacSignature(rawBody, sig, ts, secret);
      if (!sigCheck.ok) {
        return {
          valid: false,
          externalTxId: '',
          planType: 'SINGLE_29K',
          amountKrw: 0,
          reason: sigCheck.reason ?? '웹훅 서명 검증에 실패했습니다.',
        };
      }
    }

    try {
      const payload = JSON.parse(rawBody) as {
        // 래피드 공식 스펙 (NORMAL_PAYMENT / MEMBERSHIP_PAYMENT)
        type?: string;
        subtype?: string;
        eventId?: string;
        payment?: {
          orderId?: string;
          name?: string;
          email?: string;
          phoneNumber?: string;
          amount?: number;
          status?: string;
          forms?: Array<{ question?: string; answer?: string }>;
          customParams?: Record<string, string>;
          canceledReason?: string;
        };
        // 레거시/테스트 호환 최상위 필드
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

      // 1) 래피드 공식 스펙 (payment 객체 포함)
      if (payload.payment) {
        const p = payload.payment;
        const isCancel =
          payload.subtype === 'PAYMENT_CANCEL' || p.status === 'CANCEL';
        const externalTxId = String(p.orderId ?? payload.eventId ?? '').trim();
        if (!externalTxId) {
          return {
            valid: false,
            externalTxId: '',
            planType: 'SINGLE_29K',
            amountKrw: 0,
            reason: '래피드 payment.orderId가 누락되었습니다.',
          };
        }

        const amountKrw = Number(p.amount ?? 0);
        const customPlan = p.customParams?.planType as PlanType | undefined;
        const inferredPlan: PlanType =
          customPlan && customPlan in PLAN_CATALOG
            ? customPlan
            : inferPlanTypeFromAmount(amountKrw);

        if (isCancel) {
          return {
            valid: true,
            isCancellation: true,
            externalTxId,
            orderId: p.customParams?.orderId,
            reportId: p.customParams?.reportId ?? extractUuidFromForms(p.forms),
            planType: inferredPlan,
            amountKrw,
            buyerEmail: p.email,
            buyerName: p.name,
            reason: p.canceledReason ?? '결제 취소 이벤트',
          };
        }

        if (p.status && p.status !== 'SUCCESS') {
          return {
            valid: false,
            externalTxId,
            planType: inferredPlan,
            amountKrw,
            reason: `결제 성공 상태가 아닙니다(${p.status}).`,
          };
        }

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
          orderId: p.customParams?.orderId,
          reportId: p.customParams?.reportId ?? extractUuidFromForms(p.forms),
          planType: inferredPlan,
          amountKrw,
          buyerEmail: p.email,
          buyerName: p.name,
        };
      }

      // 2) 레거시/단위테스트 호환 페이로드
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
