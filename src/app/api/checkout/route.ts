import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getActivePaymentProvider } from '@/lib/payment/portone';
import { getAuditReportById } from '@/lib/store/reportStore';
import { getOrCreateGuestSession } from '@/lib/security/session';

const CheckoutSchema = z.object({
  reportId: z.string().min(8),
  planType: z.enum(['SINGLE_29K', 'PACK3_59K', 'UPGRADE_30K', 'CARE_99K']),
  agreedToDisclaimer: z.literal(true, {
    errorMap: () => ({
      message: '면책 고지 및 디지털 리포트 청약철회 제한에 동의하셔야 결제를 진행할 수 있습니다.',
    }),
  }),
});

export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const parsed = CheckoutSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'VALIDATION_ERROR',
          message: parsed.error.issues[0]?.message ?? '결제 요청 정보가 올바르지 않습니다.',
        },
        { status: 400 }
      );
    }

    const report = await getAuditReportById(parsed.data.reportId);
    if (!report) {
      return NextResponse.json(
        { error: 'REPORT_NOT_FOUND', message: '결제할 대상 리포트를 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    if (report.is_unlocked) {
      return NextResponse.json({
        alreadyUnlocked: true,
        reportId: report.report_id,
      });
    }

    const guest = await getOrCreateGuestSession();
    const origin = req.headers.get('origin') ?? new URL(req.url).origin;
    const provider = getActivePaymentProvider();
    const session = await provider.createCheckoutSession({
      reportId: parsed.data.reportId,
      planType: parsed.data.planType,
      guestSessionHash: guest.sessionHash,
      returnUrl: `${origin}/report/${parsed.data.reportId}`,
    });

    return NextResponse.json({
      provider: provider.name,
      ...session,
    });
  } catch {
    return NextResponse.json(
      { error: 'CHECKOUT_ERROR', message: '결제 세션 생성 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
