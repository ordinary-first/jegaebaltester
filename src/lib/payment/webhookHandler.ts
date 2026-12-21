import { LatpeedProvider } from '@/lib/payment/latpeed';
import { markOrderPaidAndUnlockReport } from '@/lib/store/reportStore';
import { sendTelegramAlert } from '@/lib/external/telegram';
import { recordServerFunnelEvent } from '@/lib/analytics/funnelServer';

export async function handleLatpeedWebhook(rawBody: string, headers: Headers) {
  const provider = new LatpeedProvider();
  const verified = await provider.verifyWebhook(rawBody, headers);

  if (!verified.valid) {
    return {
      status: 401,
      body: {
        error: 'INVALID_WEBHOOK',
        message: verified.reason ?? '유효하지 않은 래피드 웹훅 요청입니다.',
      },
    };
  }

  if (verified.isCancellation) {
    await sendTelegramAlert(
      `⚠️ [물딱지검사기 결제 취소 알림]\n래피드 주문번호: ${verified.externalTxId}\n금액: ${verified.amountKrw.toLocaleString()}원\n구매자: ${verified.buyerName ?? ''} (${verified.buyerEmail ?? '미상'})\n사유: ${verified.reason ?? '구매자 요청'}`
    );
    return {
      status: 200,
      body: {
        ok: true,
        canceled: true,
        externalTxId: verified.externalTxId,
      },
    };
  }

  const result = await markOrderPaidAndUnlockReport({
    externalTxId: verified.externalTxId,
    orderId: verified.orderId,
    reportId: verified.reportId,
    planType: verified.planType,
    amountKrw: verified.amountKrw,
    provider: 'LATPEED',
    buyerEmail: verified.buyerEmail,
  });

  if (!result.alreadyProcessed) {
    await Promise.all([
      recordServerFunnelEvent({
        eventName: 'payment_complete',
        path: '/api/webhooks/latpeed',
        meta: {
          provider: 'LATPEED',
          planType: verified.planType,
          amountKrw: verified.amountKrw,
        },
      }),
      sendTelegramAlert(
        `💰 [물딱지검사기 신규 결제 · 자동 해제 완료]\n상품: ${verified.planType} (${verified.amountKrw.toLocaleString()}원)\n구매자: ${verified.buyerName ?? ''} (${verified.buyerEmail ?? '미상'})\n리포트 자동 해제: ${result.unlockedReportId ?? '미지정 (관리자 확인 필요)'}\n전용 리딤코드: ${result.order.redeem_code ?? '없음'} (잔여 ${result.order.remaining_credits}건)`
      ),
    ]);
  }

  return {
    status: 200,
    body: {
      ok: true,
      alreadyProcessed: result.alreadyProcessed,
      orderId: result.order.order_id,
      unlockedReportId: result.unlockedReportId,
      redeemCode: result.order.redeem_code,
    },
  };
}
