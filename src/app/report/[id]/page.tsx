import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { getAuditReportById } from '@/lib/store/reportStore';
import { buildReportResponseDTO } from '@/lib/reports/paywallDto';
import PaywallGateCard from '@/components/PaywallGateCard';
import TimelineXrayChart from '@/components/TimelineXrayChart';
import RuleResultAccordion from '@/components/RuleResultAccordion';
import DefenseKitCard from '@/components/DefenseKitCard';
import ContributionSimulator from '@/components/ContributionSimulator';
import PrintReportButton from '@/components/PrintReportButton';
import type { Severity } from '@/lib/rules/types';

export const dynamic = 'force-dynamic';

// Agent 02 필수 가드레일: 개인 진단 리포트는 검색엔진 색인 원천 차단
export const metadata: Metadata = {
  title: '14대 물딱지 정밀 X-ray 리포트',
  robots: {
    index: false,
    follow: false,
  },
};

const GRADE_BANNER_STYLE: Record<Severity, { bg: string; border: string; text: string }> = {
  RED: { bg: 'bg-red-50', border: 'border-red-300', text: 'text-red-700' },
  ORANGE: { bg: 'bg-orange-50', border: 'border-orange-300', text: 'text-orange-700' },
  YELLOW: { bg: 'bg-yellow-50', border: 'border-yellow-300', text: 'text-yellow-800' },
  PASS: { bg: 'bg-emerald-50', border: 'border-emerald-300', text: 'text-emerald-700' },
};

function buildDynamicGradeHeadline(
  grade: Severity,
  counts: { red: number; orange: number; yellow: number }
): string {
  const total = counts.red + counts.orange + counts.yellow;
  if (grade === 'RED') {
    return `가계약 보류 권고 — 치명적 현금청산 위험(RED) ${counts.red}건 포함 총 ${total}건의 주의 신호가 감지되었습니다`;
  }
  if (grade === 'ORANGE') {
    return `계약 전 구청 확인 필수 — 현장·서류 검증이 필요한 신호 ${counts.orange}건이 감지되었습니다`;
  }
  if (grade === 'YELLOW') {
    return `대출·감평·하자 조건 점검 필요 — 주의 신호(YELLOW) ${counts.yellow}건이 감지되었습니다`;
  }
  return '공부상 14대 결격 신호 미검출 — 단, PDF 사각지대(다물권자 등) 방어 특약과 구청 확인이 필요합니다';
}

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const stored = await getAuditReportById(id);
  if (!stored) {
    notFound();
  }

  // 서버 사이드 페이월 강제: 잠금 상태에서는 Client Component로 상세 데이터가 단 1바이트도 전달되지 않음
  const dto = buildReportResponseDTO(stored);
  const banner = GRADE_BANNER_STYLE[dto.overallGrade];
  const dynamicHeadline = buildDynamicGradeHeadline(dto.overallGrade, dto.counts);
  const flaggedCount = dto.counts.red + dto.counts.orange + dto.counts.yellow;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
      {/* 상단 내비게이션 & 감사 배너 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 no-print"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          다른 서울 물건 조회하기
        </Link>
        {dto.isUnlocked && <PrintReportButton />}
      </div>

      {/* 감사 추적 배너 (스펙 01번 4.3절) */}
      <div className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[11px] sm:text-xs text-slate-600 tabular-nums">
        분석 기준: <strong>{dto.meta.lawSnapshotDate}</strong> 국가법령 및 서울시보 검증 스냅샷 | 룰 엔진{' '}
        <strong>{dto.meta.ruleEngineVersion}</strong> | 리포트 ID #{dto.reportId.slice(0, 8)} | 최종 입주권 자격은 반드시 관할 구청 주거정비과 및 조합 정관을 통해 재확인하세요.
      </div>

      {/* 종합 신호등 요약 히어로 (Locked / Unlocked 공용) */}
      <section className={`rounded-2xl border ${banner.border} ${banner.bg} p-5 sm:p-6 space-y-4`}>
        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-600">
            {dto.meta.address} {dto.meta.unitName ?? ''} · {dto.meta.zoneName}
          </p>
          <div className="flex items-start gap-2.5">
            <ShieldAlert className={`h-6 w-6 shrink-0 mt-0.5 ${banner.text}`} />
            <h1 className={`text-lg sm:text-2xl font-extrabold leading-snug ${banner.text}`}>
              {dynamicHeadline}
            </h1>
          </div>
        </div>

        {/* 4칸 카운터 */}
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          <div className="rounded-xl border border-red-200 bg-white p-3 text-center">
            <p className="text-[11px] font-bold text-red-700">RED</p>
            <p className="mt-0.5 text-2xl font-extrabold text-red-600 tabular-nums">
              {dto.counts.red}
            </p>
          </div>
          <div className="rounded-xl border border-orange-200 bg-white p-3 text-center">
            <p className="text-[11px] font-bold text-orange-700">ORANGE</p>
            <p className="mt-0.5 text-2xl font-extrabold text-orange-600 tabular-nums">
              {dto.counts.orange}
            </p>
          </div>
          <div className="rounded-xl border border-yellow-200 bg-white p-3 text-center">
            <p className="text-[11px] font-bold text-yellow-800">YELLOW</p>
            <p className="mt-0.5 text-2xl font-extrabold text-yellow-600 tabular-nums">
              {dto.counts.yellow}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-white p-3 text-center">
            <p className="text-[11px] font-bold text-emerald-700">PASS</p>
            <p className="mt-0.5 text-2xl font-extrabold text-emerald-600 tabular-nums">
              {dto.counts.pass}
            </p>
          </div>
        </div>
      </section>

      {/* 상태 분기: A (결제 전 잠금) vs B (결제 후 전체 공개) */}
      {!dto.isUnlocked ? (
        <div className="relative">
          {/* 더미 스켈레톤 블러 영역 (실제 데이터 미포함!) */}
          <div
            aria-hidden="true"
            className="space-y-4 select-none pointer-events-none blur-md opacity-60"
          >
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
              <div className="h-4 w-48 rounded bg-slate-200" />
              <div className="grid grid-cols-4 gap-3">
                <div className="h-16 rounded-lg bg-slate-100" />
                <div className="h-16 rounded-lg bg-slate-100" />
                <div className="h-16 rounded-lg bg-slate-100" />
                <div className="h-16 rounded-lg bg-slate-100" />
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-2.5">
              {dto.lockedRuleHeadlines.map((headline, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-xs text-slate-400"
                >
                  <span>{headline}</span>
                  <span>상세 사유 및 법령 근거 잠금됨</span>
                </div>
              ))}
            </div>
          </div>

          {/* 중앙 결제 게이트 카드 */}
          <div className="-mt-48 sm:-mt-56 relative z-10 px-1">
            <PaywallGateCard reportId={dto.reportId} flaggedCount={flaggedCount} />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 핵심 3줄 브리핑 카드 */}
          {dto.defenseKit && (
            <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3 print-break-inside-avoid">
              <h2 className="text-base font-bold text-slate-900">
                핵심 3줄 브리핑
              </h2>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-800 leading-relaxed">
                {dto.defenseKit.executiveSummary.map((line, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white shrink-0 mt-0.5 tabular-nums">
                      {idx + 1}
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 타임라인 충돌 X-ray */}
          <TimelineXrayChart input={dto.normalizedInput} />

          {/* 14대 판정표 아코디언 */}
          <RuleResultAccordion results={dto.ruleResults} />

          {/* Stage 3 실전 방어 키트 */}
          {dto.defenseKit && <DefenseKitCard kit={dto.defenseKit} />}

          {/* 공사비별 추가분담금 시뮬레이터 */}
          <ContributionSimulator
            landShareM2={dto.normalizedInput.landShareM2}
            estTotalUnits={
              typeof dto.zoneSnapshot.estTotalUnits === 'number'
                ? dto.zoneSnapshot.estTotalUnits
                : null
            }
            estOwnersCount={
              typeof dto.zoneSnapshot.estOwnersCount === 'number'
                ? dto.zoneSnapshot.estOwnersCount
                : null
            }
          />

          {/* v1.1 리스크 리버설: RED 적발 축하 50% 할인 쿠폰 */}
          {dto.overallGrade === 'RED' && (
            <section className="rounded-xl border border-orange-300 bg-orange-50 p-5 space-y-2 no-print">
              <p className="text-sm font-extrabold text-orange-900">
                치명적 위험(RED) 신호를 사전에 발견하셨습니다 — 다음 후보 물건 50% 할인 쿠폰 발급
              </p>
              <p className="text-xs text-orange-800 leading-relaxed">
                가계약 전 물딱지 위험을 걸러내신 고객님께 다음 임장 후보 매물 1건 50% 할인 코드를 드립니다. 결제 시 쿠폰란에 아래 코드를 입력해 주세요.
              </p>
              <div className="inline-flex items-center gap-2 rounded-lg border border-orange-300 bg-white px-3.5 py-2 text-xs font-extrabold text-slate-900 tabular-nums">
                RED-SAVE50-{dto.reportId.slice(0, 6).toUpperCase()}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
