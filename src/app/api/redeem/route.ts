import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  consumeRedeemOrderCredit,
  findOrderByRedeemCode,
  getAuditReportById,
  unlockAuditReport,
} from '@/lib/store/reportStore';
import { recordServerFunnelEvent } from '@/lib/analytics/funnelServer';

const RedeemSchema = z.object({
  reportId: z.string().min(8),
  redeemCode: z.string().min(4, '리딤 코드를 입력해 주세요.').max(64),
});

export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const parsed = RedeemSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'VALIDATION_ERROR',
          message: parsed.error.issues[0]?.message ?? '리딤 코드 입력이 올바르지 않습니다.',
        },
        { status: 400 }
      );
    }

    const { reportId, redeemCode } = parsed.data;
    const normalizedCode = redeemCode.trim().toUpperCase();

    const report = await getAuditReportById(reportId);
    if (!report) {
      return NextResponse.json(
        { error: 'REPORT_NOT_FOUND', message: '해당 리포트를 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    if (report.is_unlocked) {
      return NextResponse.json({
        ok: true,
        alreadyUnlocked: true,
        reportId,
      });
    }

    // 테스트 전용 체험 코드(DEMO-UNLOCK): 실운영에서는 완전 차단 (ALLOW_DEMO_UNLOCK=true 명시 시에만 허용)
    const allowDemoUnlock =
      process.env.ALLOW_DEMO_UNLOCK === 'true' &&
      !process.env.LATPEED_WEBHOOK_SECRET &&
      normalizedCode === 'DEMO-UNLOCK';

    if (allowDemoUnlock) {
      await unlockAuditReport(reportId);
      return NextResponse.json({
        ok: true,
        unlocked: true,
        mode: 'DEMO_REDEEM',
        reportId,
      });
    }

    const order = await findOrderByRedeemCode(normalizedCode);
    if (!order || order.remaining_credits <= 0) {
      return NextResponse.json(
        {
          error: 'INVALID_REDEEM_CODE',
          message: '유효하지 않거나 이미 사용이 완료된 리딤 코드입니다.',
        },
        { status: 400 }
      );
    }

    const consumed = await consumeRedeemOrderCredit(order.order_id, reportId);
    if (!consumed) {
      return NextResponse.json(
        {
          error: 'REDEEM_CONSUME_FAILED',
          message: '결제 완료 상태가 아니거나 사용 가능한 크레딧이 부족합니다.',
        },
        { status: 400 }
      );
    }

    await recordServerFunnelEvent({
      eventName: 'payment_complete',
      path: '/api/redeem',
      meta: {
        provider: 'REDEEM_CREDIT',
        planType: order.plan_type,
      },
    });

    return NextResponse.json({
      ok: true,
      unlocked: true,
      remainingCredits: Math.max(0, order.remaining_credits - 1),
      reportId,
    });
  } catch {
    return NextResponse.json(
      { error: 'REDEEM_ERROR', message: '리딤 코드 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
