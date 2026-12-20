import { NextResponse } from 'next/server';
import { PortOneV2Provider } from '@/lib/payment/portone';
import { markOrderPaidAndUnlockReport } from '@/lib/store/reportStore';

export async function POST(req: Request) {
  const rawBody = await req.text();
  const provider = new PortOneV2Provider();
  const verified = await provider.verifyWebhook(rawBody);

  if (!verified.valid) {
    return NextResponse.json(
      {
        error: 'INVALID_PORTONE_WEBHOOK',
        message: verified.reason ?? '포트원 결제 검증에 실패했습니다.',
      },
      { status: 401 }
    );
  }

  const result = await markOrderPaidAndUnlockReport({
    externalTxId: verified.externalTxId,
    orderId: verified.orderId,
    reportId: verified.reportId,
    planType: verified.planType,
    amountKrw: verified.amountKrw,
    provider: 'PORTONE_V2',
    buyerEmail: verified.buyerEmail,
  });

  return NextResponse.json({
    ok: true,
    alreadyProcessed: result.alreadyProcessed,
    orderId: result.order.order_id,
    unlockedReportId: result.unlockedReportId,
  });
}
