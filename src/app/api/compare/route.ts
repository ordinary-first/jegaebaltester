import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { GUEST_SESSION_COOKIE, hashGuestSessionToken } from '@/lib/security/session';
import {
  getAuditReportsByIds,
  listAuditReportsByGuestSession,
} from '@/lib/store/reportStore';
import { buildReportResponseDTO } from '@/lib/reports/paywallDto';

/**
 * 임장 후보 최대 3건 비교 API (/api/compare).
 * 서버 사이드 페이월 강제: 모든 리포트는 반드시 buildReportResponseDTO()를 통과시켜
 * 잠금 상태 리포트의 상세 판정·방어 키트가 유출되지 않도록 보장한다.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const idsParam = url.searchParams.get('ids');

  if (idsParam) {
    const ids = idsParam
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3);
    const reports = await getAuditReportsByIds(ids);
    return NextResponse.json(
      { reports: reports.map((r) => buildReportResponseDTO(r)) },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(GUEST_SESSION_COOKIE)?.value;
  if (!rawToken) {
    return NextResponse.json({ reports: [] });
  }

  const sessionHash = hashGuestSessionToken(rawToken);
  const myReports = await listAuditReportsByGuestSession(sessionHash);

  return NextResponse.json(
    { reports: myReports.map((r) => buildReportResponseDTO(r)) },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
