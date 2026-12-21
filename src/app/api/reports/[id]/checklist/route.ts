import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { GUEST_SESSION_COOKIE, hashGuestSessionToken } from '@/lib/security/session';
import {
  getAuditReportById,
  updateAuditReportChecklist,
} from '@/lib/store/reportStore';

const ChecklistPatchSchema = z
  .object({
    kakaoSent: z.boolean().optional(),
    callChecked: z.boolean().optional(),
    clauseInserted: z.boolean().optional(),
    declarationSigned: z.boolean().optional(),
  })
  .refine(
    (v) =>
      v.kakaoSent !== undefined ||
      v.callChecked !== undefined ||
      v.clauseInserted !== undefined ||
      v.declarationSigned !== undefined,
    { message: '변경할 체크리스트 항목을 1개 이상 전달해 주세요.' }
  );

/**
 * PATCH /api/reports/[id]/checklist
 * 계약 당일 2단계 집주인 방어 체크리스트(4개 항목) 상태를 검증 후 영구 저장한다.
 */
export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || id.length < 8) {
    return NextResponse.json(
      { error: 'INVALID_REPORT_ID', message: '유효하지 않은 리포트 ID입니다.' },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: 'INVALID_JSON', message: '올바른 JSON 요청 본문이 필요합니다.' },
      { status: 400 }
    );
  }

  const parsed = ChecklistPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? '체크리스트 입력 형식이 올바르지 않습니다.',
      },
      { status: 400 }
    );
  }

  const report = await getAuditReportById(id);
  if (!report) {
    return NextResponse.json(
      { error: 'REPORT_NOT_FOUND', message: '해당 정밀 리포트를 찾을 수 없습니다.' },
      { status: 404 }
    );
  }

  if (!report.is_unlocked) {
    return NextResponse.json(
      {
        error: 'REPORT_LOCKED',
        message: '결제 후 잠금 해제된 리포트에서만 2단계 체크리스트를 저장할 수 있습니다.',
      },
      { status: 403 }
    );
  }

  // 소유권 검증: guest_session_hash가 기록된 리포트는 동일 브라우저 세션에서만 변경 허용
  if (report.guest_session_hash) {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(GUEST_SESSION_COOKIE)?.value;
    const reqHash = rawToken ? hashGuestSessionToken(rawToken) : null;
    if (!reqHash || reqHash !== report.guest_session_hash) {
      return NextResponse.json(
        {
          error: 'FORBIDDEN_SESSION',
          message: '본인이 생성한 리포트 세션에서만 체크리스트 상태를 변경할 수 있습니다.',
        },
        { status: 403 }
      );
    }
  }

  const updated = await updateAuditReportChecklist(id, parsed.data);
  if (!updated) {
    return NextResponse.json(
      { error: 'UPDATE_FAILED', message: '체크리스트 상태 저장에 실패했습니다.' },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      reportId: id,
      checklist: updated.checklist,
      completedCount: updated.completedCount,
      totalCount: updated.totalCount,
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
