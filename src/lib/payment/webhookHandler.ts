import { LatpeedProvider } from '@/lib/payment/latpeed';
import { markOrderPaidAndUnlockReport } from '@/lib/store/reportStore';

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

  const result = await markOrderPaidAndUnlockReport({
    externalTxId: verified.externalTxId,
    orderId: verified.orderId,
    reportId: verified.reportId,
    planType: verified.planType,
    amountKrw: verified.amountKrw,
    provider: 'LATPEED',
    buyerEmail: verified.buyerEmail,
  });

  return {
    status: 200,
    body: {
      ok: true,
      alreadyProcessed: result.alreadyProcessed,
      orderId: result.order.order_id,
      unlockedReportId: result.unlockedReportId,
    },
  };
}
