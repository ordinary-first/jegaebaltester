import { NextResponse } from 'next/server';
import { getAuditReportById } from '@/lib/store/reportStore';
import { buildReportResponseDTO } from '@/lib/reports/paywallDto';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || id.length < 8) {
    return NextResponse.json(
      { error: 'INVALID_REPORT_ID', message: '유효하지 않은 리포트 ID입니다.' },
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

  // 서버 사이드 페이월 강제: is_unlocked === false이면 상세 사유·특약을 JSON에서 원천 제거
  const dto = buildReportResponseDTO(report);
  return NextResponse.json(dto, {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
  });
}
