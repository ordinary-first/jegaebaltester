import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  FileCheck2,
  Lock,
  MessageCircle,
  PhoneCall,
  Scale,
} from 'lucide-react';
import { getAuditReportById } from '@/lib/store/reportStore';
import { buildReportResponseDTO, type StoredAuditReport } from '@/lib/reports/paywallDto';
import {
  OVERALL_VERDICT_META,
  STATUS_META,
  adaptUnlockedReportToPrecisionData,
  mapSeverityToStatus,
  resolveOverallVerdict,
  sanitizeDisplayText,
  type OverallVerdictKey,
  type PrecisionReportStatus,
} from '@/lib/reports/reportModel';
import PaywallGateCard from '@/components/PaywallGateCard';
import PrecisionXrayReport from '@/components/report/PrecisionXrayReport';
import ReportRecoveryView from '@/components/report/ReportRecoveryView';
import XrayTimelinePreview from '@/components/xray/XrayTimelinePreview';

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

function LockedStatusPill({
  status,
  label,
}: {
  status: PrecisionReportStatus;
  label?: string;
}) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${meta.pillClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${meta.dotColor}`} />
      <span>{label ?? meta.shortLabel}</span>
    </span>
  );
}

function buildLockedHeadline(verdictKey: OverallVerdictKey): string {
  return OVERALL_VERDICT_META[verdictKey].headline;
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

  // 서버 사이드 페이월 강제: 잠금 상태에서는 Client Component로 상세 데이터가 단 1바이트도 전달되지 않음
  const dto = buildReportResponseDTO(stored);

  // 상태 B: 결제 완료(잠금 해제) → /sample-report와 100% 동일한 5단 정밀 X-ray 리포트
  if (dto.isUnlocked) {
    const precisionData = adaptUnlockedReportToPrecisionData(dto);
    return <PrecisionXrayReport data={precisionData} />;
  }

  // 상태 A: 결제 전 요약(잠금) → 데스크톱 60:40 2컬럼 + 우측 sticky 결제 박스
  const disqualifiedCount = dto.counts.red;
  const fieldVerifyCount = dto.counts.orange;
  const conditionNoteCount = dto.counts.yellow;
  const clearCount = dto.counts.pass;
  const flaggedCount = disqualifiedCount + fieldVerifyCount + conditionNoteCount;
  const overallVerdict = resolveOverallVerdict({
    disqualified: disqualifiedCount,
    fieldVerify: fieldVerifyCount,
    conditionNote: conditionNoteCount,
  });
  const verdictMeta = OVERALL_VERDICT_META[overallVerdict];
  const lockedHeadline = buildLockedHeadline(overallVerdict);

  return (
    <div className="bg-[#F8FAFC] min-h-screen">
      <div className="mx-auto max-w-6xl px-4 pt-6 pb-28 lg:pb-12 space-y-5">
        {/* 상단 내비게이션 */}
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* 좌측 60% (7/12): 종합 요약 + 핵심 검출 1건 맛보기 + 리포트 구성 안내 */}
          <div className="lg:col-span-7 space-y-5">
            {/* 종합 판정 요약 카드 */}
            <section className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3.5">
                <p className="text-xs font-semibold text-[#475569]">
                  {dto.meta.address} {dto.meta.unitName ?? ''} · {dto.meta.zoneName}
                </p>
                <LockedStatusPill status={verdictMeta.status} label={verdictMeta.badge} />
              </div>

              <h1 className="text-[18px] sm:text-[20px] font-bold leading-snug text-[#111827]">
                {lockedHeadline}
              </h1>

              {/* 4칸 행동 판정 요약 */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono-num">
                <div className="rounded-[12px] border border-[#E2E8F0] bg-[#FEF2F2]/60 p-3 text-center">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#DC2626]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                    탈락 사유
                  </div>
                  <p className="mt-1 text-xl sm:text-2xl font-extrabold text-[#DC2626]">
                    {disqualifiedCount}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[#E2E8F0] bg-[#FFFBEB]/70 p-3 text-center">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#B45309]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
                    현장 확인
                  </div>
                  <p className="mt-1 text-xl sm:text-2xl font-extrabold text-[#B45309]">
                    {fieldVerifyCount}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F1F5F9]/80 p-3 text-center">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#334155]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#64748B]" />
                    조건 유의
                  </div>
                  <p className="mt-1 text-xl sm:text-2xl font-extrabold text-[#334155]">
                    {conditionNoteCount}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#475569]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#94A3B8]" />
                    공부 결격 없음
                  </div>
                  <p className="mt-1 text-xl sm:text-2xl font-extrabold text-[#111827]">
                    {clearCount}
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-[#64748B] leading-relaxed">
                등기부에 나타나지 않는 집주인 다물권 여부는 2단계 현장 확인서로 최종 확인해야 합니다.
              </p>
            </section>

            {/* 실제 검출 항목 1건 맛보기 */}
            {dto.teaserHighlight && (
              <section className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#111827]">
                    핵심 검출 항목 1건 미리 보기
                  </span>
                  <span className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-semibold text-[#475569] font-mono-num">
                    17대 점검 항목 중 1건 공개
                  </span>
                </div>

                <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <LockedStatusPill status={mapSeverityToStatus(dto.teaserHighlight.severity)} />
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#475569]">
                      <Scale className="h-3 w-3 text-[#64748B]" />
                      {sanitizeDisplayText(dto.teaserHighlight.lawRef)}
                    </span>
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-[#111827]">
                    {sanitizeDisplayText(dto.teaserHighlight.title)}
                  </h2>

                  <div className="relative overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-white p-3.5">
                    <p
                      aria-hidden="true"
                      className="text-xs text-[#64748B] leading-relaxed select-none blur-[5px]"
                    >
                      해당 매물의 공부상 날짜·지목·권리관계와 서울시보 고시 기준을 대조한 상세 판정 근거 및 관할 구청 주거정비과 확인 포인트가 이곳에 표시됩니다.
                    </p>
                    <div className="absolute inset-0 flex items-center justify-center bg-white/60 backdrop-blur-[2px]">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-white px-3 py-1 text-[11px] font-bold text-[#111827] shadow-xs">
                        <Lock className="h-3 w-3 text-[#475569]" />
                        상세 근거 대조표 · 대응 대본 잠금됨
                      </span>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* 잠금 해제 시 열리는 5단 구성 안내 + 100% 공개 샘플 연결 */}
            <section className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm sm:text-base font-bold text-[#111827]">
                  잠금 해제 시 즉시 열리는 5단 정밀 리포트 구성
                </h2>
                <Link
                  href="/sample-report"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#111827] hover:text-[#475569] underline underline-offset-4"
                >
                  <span>100% 공개 샘플 먼저 보기</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div aria-hidden="true" className="space-y-3.5 select-none pointer-events-none">
                <XrayTimelinePreview
                  cutoffDate="YYYY.MM.DD"
                  cutoffLabel="구역 권리산정기준일"
                  eventDate="YYYY.MM.DD"
                  eventLabel="대상 물건 착공·준공일"
                  deltaBadge="시점 자동 대조"
                  lawChip="도시정비법 · 서울시보 기준"
                  theme="light"
                  compact
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1">
                    <p className="font-bold text-[#111827] flex items-center gap-1.5">
                      <MessageCircle className="h-3.5 w-3.5 text-[#475569]" />
                      중개사 카톡 3톤 · 거짓말 탐지기
                    </p>
                    <p className="text-[11px] text-[#64748B] leading-relaxed">
                      순한맛·표준·단호한맛 요청 카톡과 거부 멘트 4종 반박 포인트
                    </p>
                  </div>
                  <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1">
                    <p className="font-bold text-[#111827] flex items-center gap-1.5">
                      <FileCheck2 className="h-3.5 w-3.5 text-[#475569]" />
                      복붙 방어 특약 · A4 확인서 PDF
                    </p>
                    <p className="text-[11px] text-[#64748B] leading-relaxed">
                      단독 입주권 미부여 해제 특약과 도시정비법 제122조 서명 확인서 2장
                    </p>
                  </div>
                  <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1">
                    <p className="font-bold text-[#111827] flex items-center gap-1.5">
                      <PhoneCall className="h-3.5 w-3.5 text-[#475569]" />
                      관할 구청 30초 전화 대본
                    </p>
                    <p className="text-[11px] text-[#64748B] leading-relaxed">
                      담당 주무관에게 예/아니오로 확답받는 3단계 질문 순서
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* 우측 40% (5/12): 데스크톱 sticky 결제 박스 */}
          <div className="lg:col-span-5 lg:sticky lg:top-20">
            <PaywallGateCard
              reportId={dto.reportId}
              flaggedCount={flaggedCount}
              redCount={disqualifiedCount}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
