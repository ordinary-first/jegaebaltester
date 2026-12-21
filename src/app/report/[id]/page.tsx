import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  FileCheck2,
  Lock,
  MessageCircle,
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
import DualShieldHeader from '@/components/DualShieldHeader';
import MultiOwnerStoryCard from '@/components/MultiOwnerStoryCard';
import KakaoRequestGenerator, {
  buildKakaoRequestMessages,
} from '@/components/KakaoRequestGenerator';
import LieDetectorGuide from '@/components/LieDetectorGuide';
import type { OverallGrade, Severity } from '@/lib/rules/types';

export const dynamic = 'force-dynamic';

// Agent 02 필수 가드레일: 개인 진단 리포트는 검색엔진 색인 원천 차단
export const metadata: Metadata = {
  title: '17대 물딱지 정밀 X-ray · 듀얼 실드 리포트',
  robots: {
    index: false,
    follow: false,
  },
};

const GRADE_BANNER_STYLE: Record<OverallGrade, { bg: string; border: string; text: string }> = {
  RED: { bg: 'bg-red-50', border: 'border-red-300', text: 'text-[#DC2626]' },
  ORANGE: { bg: 'bg-orange-50', border: 'border-orange-300', text: 'text-[#EA580C]' },
  YELLOW: { bg: 'bg-yellow-50', border: 'border-yellow-300', text: 'text-yellow-800' },
  PROPERTY_CLEAR: { bg: 'bg-blue-50', border: 'border-blue-300', text: 'text-[#1D4ED8]' },
};

const SEVERITY_CHIP_STYLE: Record<Severity, string> = {
  RED: 'bg-[#DC2626] text-white',
  ORANGE: 'bg-[#EA580C] text-white',
  YELLOW: 'bg-yellow-600 text-white',
  PASS: 'bg-[#1D4ED8] text-white',
};

function buildDynamicGradeHeadline(
  grade: OverallGrade,
  counts: { red: number; orange: number; yellow: number }
): string {
  const total = counts.red + counts.orange + counts.yellow;
  if (grade === 'RED') {
    return `🔴 가계약 보류 권고 — 치명적 현금청산·합산 위험(RED) ${counts.red}건 포함 총 ${total}건의 주의 신호가 감지되었습니다`;
  }
  if (grade === 'ORANGE') {
    return `🟠 계약 전 구청·현장 확인 필수 — 서류·예외 검증이 필요한 신호 ${counts.orange}건이 감지되었습니다`;
  }
  if (grade === 'YELLOW') {
    return `🟡 대출·감평·하자 조건 점검 필요 — 주의 신호(YELLOW) ${counts.yellow}건이 감지되었습니다`;
  }
  return '🔵 1단계 집 검사 통과 (공부상 17대 결격 신호 0건) — 단, 등기부에 안 나오는 집주인의 숨은 집(다물권자) 2단계 현장 방어가 필수입니다';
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

  const allClausesText =
    dto.isUnlocked && dto.defenseKit
      ? dto.defenseKit.contractClauses
          .map((c, idx) => `${idx + 1}. ${c.title}\n${c.body}`)
          .join('\n\n')
      : '';

  const defaultKakaoText = buildKakaoRequestMessages({
    fullAddress: dto.meta.address,
    unitName: dto.meta.unitName,
    guName: dto.meta.guName,
    zoneName: dto.meta.zoneName,
  }).standard;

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

      {/* 상태 분기: A (결제 전 잠금 — 데스크톱 60:40 2컬럼 + 첫 화면 결제 구조) vs B (결제 후 전체 공개 — 듀얼 실드 OS) */}
      {!dto.isUnlocked ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* 좌측 60% (7/12): 1단계 집 X-ray 요약 + 검출 1건 맛보기 + 초보자 5초 이해 카드 + 실제 리포트 서식 티저 */}
          <div className="lg:col-span-7 space-y-5">
            {/* 종합 신호등 요약 히어로 (단일 PASS 배지 영구 폐기 → PROPERTY_CLEAR 적용) */}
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
                <div className="rounded-xl border border-blue-200 bg-white p-2.5 sm:p-3 text-center">
                  <p className="text-[11px] font-bold text-[#1D4ED8]">미검출</p>
                  <p className="mt-0.5 text-xl sm:text-2xl font-extrabold text-[#1D4ED8]">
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
                    1단계 집(물건) 핵심 검출 항목 1건 맛보기 공개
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
                      {dto.teaserHighlight.ruleId} ·{' '}
                      {dto.teaserHighlight.severity === 'PASS'
                        ? '미검출'
                        : dto.teaserHighlight.severity}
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

            {/* 초보자 5초 이해 1컷 스토리 카드 (왜 2단계 집주인 방어 키트가 필수인지 직관 설명) */}
            <MultiOwnerStoryCard defaultOpen={false} compact />

            {/* 실제 리포트 서식 티저 (1단계 타임라인 X-ray + 2단계 집주인 방어 현장 무기 4종) */}
            <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900">
                  잠금 해제 시 즉시 열리는 2단계 듀얼 실드 리포트 구성
                </h2>
                <span className="text-[11px] font-semibold text-slate-500">
                  1단계 {totalRuleCount}대 판정 + 2단계 현장 무기 4종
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

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
                    <p className="font-bold text-slate-900 flex items-center gap-1.5">
                      <MessageCircle className="h-3.5 w-3.5 text-amber-600" />
                      중개사 카톡 3종 &amp; 거짓말 탐지기
                    </p>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      순한맛·표준·단호한맛 재산세 서류 요청 카톡과 상대방 거부 반응 4대 대처 멘트...
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
                    <p className="font-bold text-slate-900 flex items-center gap-1.5">
                      <FileCheck2 className="h-3.5 w-3.5 text-[#1D4ED8]" />
                      계약서 안전 특약 &amp; 확인서 PDF
                    </p>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      숨은 집 귀책 시 계약 해제·전액 반환 특약과 도정법 제122조 집주인 날인 확인서...
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
                    <p className="font-bold text-slate-900 flex items-center gap-1.5">
                      <PhoneCall className="h-3.5 w-3.5 text-[#059669]" />
                      관할 구청·조합 30초 전화 대본
                    </p>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      1) 구역 경계·기준일 소급 확인 · 2) 분양신청 접수 확인 · 3) 다물권 체크 질문...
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
                    1단계 집 {totalRuleCount}대 판정 + 2단계 집주인 거짓말 탐지기 대기 중
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    우측(모바일 하단)에서 이용권을 선택하시면 결제 즉시 모든 항목과 복사 가능한 카톡·특약·확인서 전문이 열립니다.
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* 우측 40% (5/12): 데스크톱 sticky 결제 박스 */}
          <div className="lg:col-span-5 lg:sticky lg:top-20">
            <PaywallGateCard
              reportId={dto.reportId}
              flaggedCount={flaggedCount}
              redCount={dto.counts.red}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* v2.1 듀얼 실드(Dual-Shield) 헤더 & 계약 당일 4단계 체크모드 */}
          <DualShieldHeader
            reportId={dto.reportId}
            address={dto.meta.address}
            unitName={dto.meta.unitName}
            guName={dto.meta.guName}
            zoneName={dto.meta.zoneName}
            lawSnapshotDate={dto.meta.lawSnapshotDate}
            ruleEngineVersion={dto.meta.ruleEngineVersion}
            overallGrade={dto.overallGrade}
            counts={dto.counts}
            outcomeCounts={{
              cashLiquidationCount: outcomeBreakdown?.cashLiquidation.length ?? 0,
              mergedAllocationCount: outcomeBreakdown?.mergedAllocation.length ?? 0,
              partialLiquidationCount: outcomeBreakdown?.partialLiquidation.length ?? 0,
            }}
            initialChecklist={dto.humanDefenseChecklist}
            allClausesText={allClausesText}
            defaultKakaoText={defaultKakaoText}
          />

          {/* 5초 이해 초보자용 1컷 스토리 카드 (접이식) */}
          <MultiOwnerStoryCard defaultOpen={false} compact />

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

          {/* 1단계: 집(물건) 타임라인 충돌 X-ray & 17대 판정표 */}
          <TimelineXrayChart input={dto.normalizedInput} />
          <RuleResultAccordion results={dto.ruleResults} />

          {/* 2단계: 집주인 숨은 집 차단 실전 무기 1 & 2 (카톡 생성기 + 거짓말 탐지기) */}
          <KakaoRequestGenerator
            fullAddress={dto.meta.address}
            unitName={dto.meta.unitName}
            guName={dto.meta.guName}
            zoneName={dto.meta.zoneName}
          />
          <LieDetectorGuide guName={dto.meta.guName} dongName={dto.meta.dongName} />

          {/* 2단계: 집주인 방어 무기 3 (자동 주입 계약서 안전 특약 · 구청 30초 대본 · 도정법 제122조 확인서) */}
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

          {/* RED 검출 시 물딱지 적발 보상 50% 쿠폰 안내 */}
          {dto.overallGrade === 'RED' && (
            <section className="rounded-xl border border-red-200 bg-red-50/70 p-5 space-y-2 no-print">
              <p className="text-sm font-bold text-[#DC2626]">
                물딱지(RED) 적발 보상 — 다음 후보 매물 50% 할인 안내
              </p>
              <p className="text-xs text-slate-700 leading-relaxed">
                치명적 위험 신호가 검출되어 가계약을 보류하신 경우, 다른 후보 매물을 부담 없이 다시 검증하실 수 있도록 50% 할인 코드(14,500원)를 지원합니다. 결제 확인 이메일 또는 문의 채널에 본 리포트 ID(
                <strong>#{dto.reportId.slice(0, 8)}</strong>)를 남겨주세요.
              </p>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
