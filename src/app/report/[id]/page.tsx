import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getAuditReportById } from '@/lib/store/reportStore';
import { buildReportResponseDTO, type StoredAuditReport } from '@/lib/reports/paywallDto';
import { adaptUnlockedReportToPrecisionData } from '@/lib/reports/reportModel';
import LockedReportMosaicView from '@/components/report/LockedReportMosaicView';
import PrecisionXrayReport from '@/components/report/PrecisionXrayReport';
import ReportRecoveryView from '@/components/report/ReportRecoveryView';

export const dynamic = 'force-dynamic';

// Agent 02 필수 가드레일: 개인 진단 리포트는 검색엔진 색인 원천 차단
export const metadata: Metadata = {
  title: '17대 물딱지 정밀 X-ray 진단서',
  robots: {
    index: false,
    follow: false,
  },
};

const REPORT_FETCH_TIMEOUT_MS = 5000;

async function fetchReportSafely(
  reportId: string
): Promise<{ report: StoredAuditReport | null; timedOut: boolean; failed: boolean }> {
  if (!reportId || reportId.trim().length < 8) {
    return { report: null, timedOut: false, failed: false };
  }

  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  try {
    const result = await Promise.race<StoredAuditReport | null | 'TIMEOUT'>([
      getAuditReportById(reportId),
      new Promise<'TIMEOUT'>((resolve) => {
        timeoutId = setTimeout(() => resolve('TIMEOUT'), REPORT_FETCH_TIMEOUT_MS);
      }),
    ]);

    if (timeoutId) clearTimeout(timeoutId);

    if (result === 'TIMEOUT') {
      return { report: null, timedOut: true, failed: false };
    }
    return { report: result, timedOut: false, failed: false };
  } catch {
    if (timeoutId) clearTimeout(timeoutId);
    return { report: null, timedOut: false, failed: true };
  }
}

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { report: stored, timedOut, failed } = await fetchReportSafely(id);

  if (timedOut) {
    return (
      <ReportRecoveryView
        title="리포트를 불러오지 못했습니다"
        description="리포트 조회 응답이 5초 이상 지연되었습니다. 잠시 후 다시 시도하거나 무료 1차 조회로 돌아가 주세요."
      />
    );
  }

  if (failed) {
    return (
      <ReportRecoveryView
        title="리포트를 불러오지 못했습니다"
        description="일시적인 데이터 조회 오류가 발생했습니다. 다시 시도하거나 무료 1차 조회로 돌아가 새로 검사를 진행해 주세요."
      />
    );
  }

  if (!stored || !Array.isArray(stored.rule_results_json)) {
    return (
      <ReportRecoveryView
        title="리포트를 불러오지 못했습니다"
        description="요청하신 리포트 번호가 존재하지 않거나 만료되었습니다. 무료 1차 조회로 돌아가 새로 검사하거나 100% 공개 샘플 리포트를 확인해 주세요."
      />
    );
  }

  // 서버 사이드 페이월 강제: 잠금 상태에서는 Client Component로 상세 근거가 단 1바이트도 전달되지 않음
  const dto = buildReportResponseDTO(stored);

  // 상태 B: 결제 완료(잠금 해제) → /sample-report와 100% 동일한 5단 정밀 X-ray 리포트
  if (dto.isUnlocked) {
    const precisionData = adaptUnlockedReportToPrecisionData(dto);
    return <PrecisionXrayReport data={precisionData} />;
  }

  // 상태 A: 결제 전 요약(잠금) → 17대 항목별 모자이크 티저 + 인적 사항 방어 키트 미리보기 + 우측 Sticky 결제 박스
  return (
    <div className="bg-[#F8FAFC] min-h-screen">
      <div className="mx-auto max-w-6xl px-4 pt-6 pb-28 lg:pb-12 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#111827] no-print"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            다른 서울 물건 조회하기
          </Link>
          <span className="text-xs text-[#64748B] font-mono-num">
            기준 스냅샷 {dto.meta.lawSnapshotDate} · 리포트 번호 #{dto.reportId.slice(0, 8)}
          </span>
        </div>

        <LockedReportMosaicView dto={dto} />
      </div>
    </div>
  );
}
