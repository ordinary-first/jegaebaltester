import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  FileCheck2,
  Lock,
  PhoneCall,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import { getAuditReportById } from '@/lib/store/reportStore';
import { buildReportResponseDTO } from '@/lib/reports/paywallDto';
import { classifyOutcomeRisks } from '@/lib/ai/defenseKit';
import PaywallGateCard from '@/components/PaywallGateCard';
import TimelineXrayChart from '@/components/TimelineXrayChart';
import RuleResultAccordion from '@/components/RuleResultAccordion';
import DefenseKitCard from '@/components/DefenseKitCard';
import ContributionSimulator from '@/components/ContributionSimulator';
import PrintReportButton from '@/components/PrintReportButton';
import XrayTimelinePreview from '@/components/xray/XrayTimelinePreview';
import type { Severity } from '@/lib/rules/types';

export const dynamic = 'force-dynamic';

// Agent 02 필수 가드레일: 개인 진단 리포트는 검색엔진 색인 원천 차단
export const metadata: Metadata = {
  title: '17대 물딱지 정밀 X-ray 리포트',
  robots: {
    index: false,
    follow: false,
  },
};

const GRADE_BANNER_STYLE: Record<Severity, { bg: string; border: string; text: string }> = {
  RED: { bg: 'bg-red-50', border: 'border-red-300', text: 'text-[#DC2626]' },
  ORANGE: { bg: 'bg-orange-50', border: 'border-orange-300', text: 'text-[#EA580C]' },
  YELLOW: { bg: 'bg-yellow-50', border: 'border-yellow-300', text: 'text-yellow-800' },
  PASS: { bg: 'bg-emerald-50', border: 'border-emerald-300', text: 'text-[#059669]' },
};

const SEVERITY_CHIP_STYLE: Record<Severity, string> = {
  RED: 'bg-[#DC2626] text-white',
  ORANGE: 'bg-[#EA580C] text-white',
  YELLOW: 'bg-yellow-600 text-white',
  PASS: 'bg-[#059669] text-white',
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
  return '공부상 17대 결격 신호 미검출 — 단, PDF 사각지대(다물권자·분양신청 등) 방어 특약과 구청 확인이 필요합니다';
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
  const totalRuleCount =
    dto.counts.red + dto.counts.orange + dto.counts.yellow + dto.counts.pass;
  const outcomeBreakdown = dto.isUnlocked ? classifyOutcomeRisks(dto.ruleResults) : null;

  return (
    <div
      className={`mx-auto px-4 pt-6 ${
        dto.isUnlocked ? 'max-w-4xl pb-12' : 'max-w-6xl pb-28 lg:pb-12'
      } space-y-5`}
    >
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
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[11px] sm:text-xs text-slate-600 font-mono-num">
        분석 기준: <strong>{dto.meta.lawSnapshotDate}</strong> 국가법령 및 서울시보 검증 스냅샷 | 룰 엔진{' '}
        <strong>{dto.meta.ruleEngineVersion}</strong> | 리포트 ID #{dto.reportId.slice(0, 8)} | 최종 입주권 자격은 반드시 관할 구청 주거정비과 및 조합 정관을 통해 재확인하세요.
      </div>

      {/* 상태 분기: A (결제 전 잠금 — 데스크톱 60:40 2컬럼 + 첫 화면 결제 구조) vs B (결제 후 전체 공개) */}
      {!dto.isUnlocked ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* 좌측 60% (7/12): 위험 등급 요약 + 검출 1건 맛보기 + 실제 리포트 서식 반투명 티저 */}
          <div className="lg:col-span-7 space-y-5">
            {/* 종합 신호등 요약 히어로 */}
            <section className={`rounded-2xl border ${banner.border} ${banner.bg} p-5 space-y-4`}>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-600">
                  {dto.meta.address} {dto.meta.unitName ?? ''} · {dto.meta.zoneName}
                </p>
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className={`h-6 w-6 shrink-0 mt-0.5 ${banner.text}`} />
                  <h1 className={`text-lg sm:text-xl font-extrabold leading-snug ${banner.text}`}>
                    {dynamicHeadline}
                  </h1>
                </div>
              </div>

              {/* 4칸 카운터 */}
              <div className="grid grid-cols-4 gap-2 sm:gap-3 font-mono-num">
                <div className="rounded-xl border border-red-200 bg-white p-2.5 sm:p-3 text-center">
                  <p className="text-[11px] font-bold text-[#DC2626]">RED</p>
                  <p className="mt-0.5 text-xl sm:text-2xl font-extrabold text-[#DC2626]">
                    {dto.counts.red}
                  </p>
                </div>
                <div className="rounded-xl border border-orange-200 bg-white p-2.5 sm:p-3 text-center">
                  <p className="text-[11px] font-bold text-[#EA580C]">ORANGE</p>
                  <p className="mt-0.5 text-xl sm:text-2xl font-extrabold text-[#EA580C]">
                    {dto.counts.orange}
                  </p>
                </div>
                <div className="rounded-xl border border-yellow-200 bg-white p-2.5 sm:p-3 text-center">
                  <p className="text-[11px] font-bold text-yellow-800">YELLOW</p>
                  <p className="mt-0.5 text-xl sm:text-2xl font-extrabold text-yellow-600">
                    {dto.counts.yellow}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-white p-2.5 sm:p-3 text-center">
                  <p className="text-[11px] font-bold text-[#059669]">PASS</p>
                  <p className="mt-0.5 text-xl sm:text-2xl font-extrabold text-[#059669]">
                    {dto.counts.pass}
                  </p>
                </div>
              </div>
            </section>

            {/* 실제 검출 항목 1건 제목·위험 등급·근거 법령명 맛보기 선명 공개 */}
            {dto.teaserHighlight && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                    <AlertTriangle className="h-4 w-4 text-[#EA580C]" />
                    핵심 검출 항목 1건 맛보기 공개
                  </span>
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-[#1D4ED8]">
                    실제 판정 결과 {totalRuleCount}건 중 1건
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-extrabold font-mono-num ${
                        SEVERITY_CHIP_STYLE[dto.teaserHighlight.severity]
                      }`}
                    >
                      {dto.teaserHighlight.ruleId} · {dto.teaserHighlight.severity}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      <Scale className="h-3 w-3 text-slate-400" />
                      {dto.teaserHighlight.lawRef}
                    </span>
                  </div>
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                    {dto.teaserHighlight.title}
                  </h2>

                  {/* 상세 사유 부분만 반투명 블러 잠금 */}
                  <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-white p-3.5">
                    <p
                      aria-hidden="true"
                      className="text-xs text-slate-600 leading-relaxed select-none blur-[5px]"
                    >
                      해당 매물의 공부상 날짜·지목·권리관계와 서울시보 고시 기준을 대조한 상세 판정 근거 및 관할 구청 주거정비과 확인 포인트가 이곳에 표시됩니다.
                    </p>
                    <div className="absolute inset-0 flex items-center justify-center bg-white/50 backdrop-blur-[2px]">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1 text-[11px] font-bold text-slate-800 shadow-xs">
                        <Lock className="h-3 w-3 text-[#1D4ED8]" />
                        상세 판정 사유 · 대응 가이드 잠금됨
                      </span>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* 실제 리포트 서식 티저 (타임라인 X-ray + 계약서 방어 특약 서식 위에 backdrop-blur-md + 자물쇠 오버레이) */}
            <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900">
                  잠금 해제 시 즉시 열람되는 실제 리포트 구성
                </h2>
                <span className="text-[11px] font-semibold text-slate-500">
                  총 {totalRuleCount}대 판정 · 타임라인 · 특약 · 전화 대본
                </span>
              </div>

              {/* 실제 서식 UI (템플릿 샘플 — 서버 민감 데이터 미포함) */}
              <div aria-hidden="true" className="space-y-4 select-none pointer-events-none">
                <XrayTimelinePreview
                  cutoffDate="YYYY-MM-DD"
                  cutoffLabel="구역 권리산정기준일"
                  eventDate="YYYY-MM-DD"
                  eventLabel="대상 물건 착공·취득일"
                  deltaBadge="타임라인 자동 대조"
                  lawChip="도정법 · 서울시보 기준"
                  theme="dark"
                  compact
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
                    <p className="font-bold text-slate-900 flex items-center gap-1.5">
                      <FileCheck2 className="h-3.5 w-3.5 text-[#1D4ED8]" />
                      계약서 복붙 맞춤 방어 특약 3~5조항
                    </p>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      [계약 해제 및 원상회복 특약] 잔금 전 구청 확인 결과 분양자격 제한 사유 판명 시 매수인은 위약금 없이 해제하며 매도인은 계약금 전액을 즉시 반환한다...
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
                    <p className="font-bold text-slate-900 flex items-center gap-1.5">
                      <PhoneCall className="h-3.5 w-3.5 text-[#059669]" />
                      관할 구청 30초 확인 전화 대본 &amp; 확인서
                    </p>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      1) 구역 경계 내부 포함 여부 확인 · 2) 권리산정기준일 소급 고시 확인 · 3) 매도인 다물권 미보유 확인서 서식 포함...
                    </p>
                  </div>
                </div>
              </div>

              {/* 반투명 backdrop-blur-md 자물쇠 오버레이 */}
              <div className="absolute inset-x-0 bottom-0 top-14 flex flex-col items-center justify-center bg-slate-900/20 backdrop-blur-md p-6 text-center">
                <div className="max-w-sm rounded-2xl border border-white/60 bg-white/95 p-5 shadow-xl space-y-2">
                  <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#0B1220] text-sky-400">
                    <Lock className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-extrabold text-slate-900">
                    {totalRuleCount}대 상세 판정 · 타임라인 · 맞춤 방어 키트 대기 중
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    우측(모바일 하단)에서 이용권을 선택하시면 결제 즉시 모든 항목과 복사 가능한 특약 전문이 열립니다.
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* 우측 40% (5/12): 데스크톱 sticky 결제 박스 */}
          <div className="lg:col-span-5 lg:sticky lg:top-20">
            <PaywallGateCard reportId={dto.reportId} flaggedCount={flaggedCount} />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 잠금 해제 상태 상단 신호등 히어로 */}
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

            <div className="grid grid-cols-4 gap-2 sm:gap-3 font-mono-num">
              <div className="rounded-xl border border-red-200 bg-white p-3 text-center">
                <p className="text-[11px] font-bold text-[#DC2626]">RED</p>
                <p className="mt-0.5 text-2xl font-extrabold text-[#DC2626]">
                  {dto.counts.red}
                </p>
              </div>
              <div className="rounded-xl border border-orange-200 bg-white p-3 text-center">
                <p className="text-[11px] font-bold text-[#EA580C]">ORANGE</p>
                <p className="mt-0.5 text-2xl font-extrabold text-[#EA580C]">
                  {dto.counts.orange}
                </p>
              </div>
              <div className="rounded-xl border border-yellow-200 bg-white p-3 text-center">
                <p className="text-[11px] font-bold text-yellow-800">YELLOW</p>
                <p className="mt-0.5 text-2xl font-extrabold text-yellow-600">
                  {dto.counts.yellow}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-white p-3 text-center">
                <p className="text-[11px] font-bold text-[#059669]">PASS</p>
                <p className="mt-0.5 text-2xl font-extrabold text-[#059669]">
                  {dto.counts.pass}
                </p>
              </div>
            </div>

            {/* v2.0 결과 유형 3분화 배지 스트립 */}
            {outcomeBreakdown && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs">
                <div
                  className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between ${
                    outcomeBreakdown.cashLiquidation.length > 0
                      ? 'border-red-300 bg-red-100/80 text-red-900'
                      : 'border-slate-200 bg-white/80 text-slate-500'
                  }`}
                >
                  <span className="font-bold">현금청산 위험 (권리 0)</span>
                  <span className="font-extrabold font-mono-num">
                    {outcomeBreakdown.cashLiquidation.length}건
                  </span>
                </div>
                <div
                  className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between ${
                    outcomeBreakdown.mergedAllocation.length > 0
                      ? 'border-purple-300 bg-purple-100/80 text-purple-900'
                      : 'border-slate-200 bg-white/80 text-slate-500'
                  }`}
                >
                  <span className="font-bold">합산 분양 위험 (N명→1채 공유)</span>
                  <span className="font-extrabold font-mono-num">
                    {outcomeBreakdown.mergedAllocation.length}건
                  </span>
                </div>
                <div
                  className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between ${
                    outcomeBreakdown.partialLiquidation.length > 0
                      ? 'border-amber-300 bg-amber-100/80 text-amber-900'
                      : 'border-slate-200 bg-white/80 text-slate-500'
                  }`}
                >
                  <span className="font-bold">일부 지분 청산 위험</span>
                  <span className="font-extrabold font-mono-num">
                    {outcomeBreakdown.partialLiquidation.length}건
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* 핵심 3줄 브리핑 카드 */}
          {dto.defenseKit && (
            <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3 print-break-inside-avoid">
              <h2 className="text-base font-bold text-slate-900">핵심 3줄 브리핑</h2>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-800 leading-relaxed">
                {dto.defenseKit.executiveSummary.map((line, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white shrink-0 mt-0.5 font-mono-num">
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
              <div className="inline-flex items-center gap-2 rounded-lg border border-orange-300 bg-white px-3.5 py-2 text-xs font-extrabold text-slate-900 font-mono-num">
                RED-SAVE50-{dto.reportId.slice(0, 6).toUpperCase()}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
