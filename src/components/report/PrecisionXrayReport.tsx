'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  FileText,
  MessageCircle,
  PhoneCall,
  Printer,
  Share2,
  ShieldAlert,
} from 'lucide-react';
import {
  OVERALL_VERDICT_META,
  STATUS_META,
  type PrecisionReportData,
  type PrecisionReportStatus,
  type TimelineComparison,
} from '@/lib/reports/reportModel';
import { trackFunnelEvent } from '@/lib/analytics/funnelClient';
import MultiOwnerStoryCard from '@/components/MultiOwnerStoryCard';

type FilterKey = 'ALL' | PrecisionReportStatus;
type DefenseTabKey = 'kakao' | 'lie' | 'clause' | 'call';
type KakaoToneKey = 'mild' | 'standard' | 'firm';

function StatusDotPill({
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

function HorizontalTimelineBar({ timeline }: { timeline: TimelineComparison }) {
  return (
    <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-[#111827]">사업유형별 법정 기준 시점 대조 타임라인</span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold font-mono-num ${
            timeline.isExceeded
              ? 'border-red-200 bg-[#FEF2F2] text-[#DC2626]'
              : 'border-[#E2E8F0] bg-white text-[#475569]'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              timeline.isExceeded ? 'bg-[#DC2626]' : 'bg-[#94A3B8]'
            }`}
          />
          {timeline.deltaText}
        </span>
      </div>

      {/* 가로 진행 바 (390px 모바일에서도 겹치지 않는 순수 flex 트랙) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-semibold">
          <span className="text-[#475569]">안전 구간 (기준일 이전)</span>
          <span className="text-[#DC2626]">입주권 탈락 구간 (기준일 이후)</span>
        </div>
        <div className="relative h-2.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden flex">
          <div className="h-full w-1/2 bg-[#94A3B8]" />
          <div className="h-full w-1/2 bg-[#FCA5A5]" />
          {/* 기준선 중앙 마커 */}
          <span
            aria-hidden="true"
            className="absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 bg-[#0F172A]"
          />
          {/* 충돌 지점 마커 */}
          {timeline.isExceeded && (
            <span
              aria-hidden="true"
              className="absolute left-[78%] top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#DC2626] ring-2 ring-white"
            />
          )}
        </div>
      </div>

      {/* 2열 시점 비교 박스 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-2.5">
          <p className="text-[11px] font-semibold text-[#64748B]">{timeline.cutoffLabel}</p>
          <p className="mt-0.5 text-sm font-extrabold text-[#111827] font-mono-num">
            {timeline.cutoffDate}
          </p>
        </div>
        <div
          className={`rounded-[10px] border px-3 py-2.5 ${
            timeline.isExceeded
              ? 'border-red-200 bg-[#FEF2F2]'
              : 'border-[#E2E8F0] bg-white'
          }`}
        >
          <p
            className={`text-[11px] font-semibold ${
              timeline.isExceeded ? 'text-[#DC2626]' : 'text-[#64748B]'
            }`}
          >
            {timeline.eventLabel}
          </p>
          <p
            className={`mt-0.5 text-sm font-extrabold font-mono-num ${
              timeline.isExceeded ? 'text-[#DC2626]' : 'text-[#111827]'
            }`}
          >
            {timeline.eventDate}{' '}
            <span className="text-xs font-bold">({timeline.deltaText})</span>
          </p>
          {timeline.subDetail && (
            <p className="mt-0.5 text-[11px] font-medium text-[#64748B] font-mono-num">
              {timeline.subDetail}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PrecisionXrayReport({ data }: { data: PrecisionReportData }) {
  const [tableFilter, setTableFilter] = useState<FilterKey>('ALL');
  const [activeDefenseTab, setActiveDefenseTab] = useState<DefenseTabKey>('kakao');
  const [kakaoTone, setKakaoTone] = useState<KakaoToneKey>('standard');
  const [openLieIds, setOpenLieIds] = useState<Record<string, boolean>>({ 'lie-1': true });
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [checklistState, setChecklistState] = useState<Record<string, boolean>>({
    multiProperty: false,
    districtCall: false,
    clauseAgreed: false,
  });

  const storageKey = `mtj_report_checklist_${data.reportId}`;

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as Record<string, boolean>;
        setChecklistState({
          multiProperty: Boolean(parsed.multiProperty),
          districtCall: Boolean(parsed.districtCall),
          clauseAgreed: Boolean(parsed.clauseAgreed),
        });
      }
    } catch {
      // 로컬 스토리지 접근 불가 환경 무시
    }
  }, [storageKey]);

  function toggleChecklist(key: string) {
    setChecklistState((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // 무시
      }
      return next;
    });
  }

  function showToast(message: string) {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === message ? null : curr));
    }, 2400);
  }

  async function copyToClipboard(text: string, doneLabel: string) {
    trackFunnelEvent('report_pdf_print_or_copy', {
      action: 'copy_kit',
      tab: activeDefenseTab,
      isSample: Boolean(data.isSample),
    });
    try {
      await navigator.clipboard.writeText(text);
      showToast(doneLabel);
    } catch {
      try {
        const area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
        showToast(doneLabel);
      } catch {
        showToast('브라우저에서 복사가 차단되었습니다. 문구를 직접 선택해 복사해 주세요.');
      }
    }
  }

  async function handleShareReport() {
    const shareVerdict = OVERALL_VERDICT_META[data.overallVerdict];
    const shareTitle = `물딱지 X-ray 정밀 진단서 · ${data.address}`;
    const shareText = `[물딱지 X-ray 정밀 진단서]\n대상 매물: ${data.address}${data.unitName ? ` ${data.unitName}` : ''} (${data.zoneName})\n종합 판정: ${shareVerdict.badge} (탈락 사유 ${data.counts.disqualified}건 · 현장 확인 ${data.counts.fieldVerify}건 · 조건 유의 ${data.counts.conditionNote}건 · 공부 결격 없음 ${data.counts.clear}건)\n핵심 결론: ${data.headlineConclusion}`;
    const shareUrl = typeof window !== 'undefined' ? window.location.href : 'https://jegaebaltester.vercel.app';

    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      }
    } catch {
      // 공유 취소 시 클립보드 복사로 대체하지 않고 종료
      return;
    }

    await copyToClipboard(`${shareText}\n확인 링크: ${shareUrl}`, '가족 공유 요약과 링크가 복사되었습니다.');
  }

  function handlePrintPdf() {
    trackFunnelEvent('report_pdf_print_or_copy', {
      action: 'print_pdf',
      isSample: Boolean(data.isSample),
    });
    if (typeof window !== 'undefined') {
      window.print();
    }
  }

  function jumpToDefenseTab(tab: DefenseTabKey) {
    setActiveDefenseTab(tab);
    const el = document.getElementById('defense-kit-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  const filtered17Items =
    tableFilter === 'ALL'
      ? data.all17Items
      : data.all17Items.filter((item) => item.status === tableFilter);

  const allClausesText = data.defenseKit.clauses
    .map((c, idx) => `${idx + 1}. ${c.title}\n${c.body}`)
    .join('\n\n');

  const verdictMeta = OVERALL_VERDICT_META[data.overallVerdict];
  const fullPropertyTitle = `${data.address}${data.unitName ? ` ${data.unitName}` : ''}`;
  const completedChecks = Object.values(checklistState).filter(Boolean).length;

  return (
    <div className="bg-[#F8FAFC] min-h-screen">
      {/* 복사/공유 완료 토스트 */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#0F172A] px-4 py-2.5 text-xs font-bold text-white shadow-lg flex items-center gap-2 no-print"
        >
          <Check className="h-3.5 w-3.5 text-white shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ===================== 화면용 5단 정밀 리포트 (인쇄 시 숨김) ===================== */}
      <div className="mx-auto max-w-[920px] px-4 py-6 sm:py-8 space-y-5 print:hidden">
        {/* [1단] 3초 결론 & 행동 지시 헤더 */}
        <section className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5">
          {/* 상단 유틸리티 바 */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F5F9] pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-extrabold text-[#111827]">
                물딱지 X-ray 정밀 진단서
              </span>
              {data.isSample && (
                <span className="inline-flex items-center rounded-full border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-bold text-[#334155]">
                  샘플
                </span>
              )}
              <span className="text-xs text-[#64748B] font-mono-num">
                검수 기준일 {data.auditDate}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePrintPdf}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                A4 진단서·확인서 PDF 저장
              </button>
              <button
                type="button"
                onClick={() => void handleShareReport()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-bold text-[#334155] hover:border-[#0F172A] hover:text-[#111827] transition-colors cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                가족에게 공유
              </button>
            </div>
          </div>

          {/* 대상 매물 식별줄 */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base sm:text-lg font-extrabold text-[#111827]">
                {fullPropertyTitle}
              </h1>
              <span className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-0.5 text-xs font-semibold text-[#334155]">
                {data.zoneName}
              </span>
              <span className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#64748B]">
                {data.projectTypeLabel}
              </span>
            </div>
            {data.stageDetailLabel && (
              <p className="text-[11.5px] font-medium text-[#64748B] font-mono-num">
                {data.stageDetailLabel}
              </p>
            )}
          </div>

          {/* 종합 판정 배지(좌) + 4칸 행동 판정 필(우) */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-semibold text-[#64748B]">종합 판정</span>
              <StatusDotPill status={verdictMeta.status} label={verdictMeta.badge} />
            </div>
            <div className="flex flex-wrap items-center gap-2 font-mono-num">
              <StatusDotPill status="DISQUALIFIED" label={`탈락 사유 ${data.counts.disqualified}건`} />
              <StatusDotPill status="FIELD_VERIFY" label={`현장 확인 ${data.counts.fieldVerify}건`} />
              <StatusDotPill status="CONDITION_NOTE" label={`조건 유의 ${data.counts.conditionNote}건`} />
              <StatusDotPill status="CLEAR" label={`공부 결격 없음 ${data.counts.clear}건`} />
            </div>
          </div>

          {/* 한 줄 핵심 결론 */}
          <p className="text-[18px] sm:text-[20px] font-bold leading-[1.45] text-[#111827]">
            {data.headlineConclusion}
          </p>

          {/* 지금 당장 해야 할 행동 1가지 */}
          <div
            className={`rounded-[12px] border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${verdictMeta.tintBoxClass}`}
          >
            <div className="space-y-1">
              <p className={`text-xs font-bold ${verdictMeta.textClass}`}>
                지금 당장 해야 할 행동 1가지
              </p>
              <p className="text-sm font-bold text-[#111827]">{data.immediateAction.title}</p>
              <p className="text-xs text-[#334155] leading-relaxed">{data.immediateAction.detail}</p>
            </div>
            <button
              type="button"
              onClick={() => jumpToDefenseTab(data.immediateAction.targetTab)}
              className="shrink-0 inline-flex items-center justify-center rounded-full border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-bold text-[#111827] hover:border-[#0F172A] transition-colors cursor-pointer whitespace-nowrap"
            >
              {data.immediateAction.ctaLabel}
            </button>
          </div>
        </section>

        {/* [2단] 치명 리스크 정밀 해부 카드 (탈락 사유·현장 확인·조건 유의 항목만 상단 집중) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <div className="space-y-0.5">
              <h2 className="text-[17px] sm:text-[18px] font-bold text-[#111827]">
                핵심 탈락 사유 · 확인 항목 정밀 해부
              </h2>
              <p className="text-xs text-[#64748B]">
                확인된 탈락 사유 {data.counts.disqualified}건 · 현장 확인 {data.counts.fieldVerify}건 · 조건 유의 {data.counts.conditionNote}건만 상단에 집중 정리했습니다. 나머지 항목은 아래 17대 전수 점검표에서 확인하세요.
              </p>
            </div>
          </div>

          {data.criticalItems.length === 0 ? (
            <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3">
              <StatusDotPill status="CLEAR" label="공부 결격 없음 (17개 항목)" />
              <p className="text-sm font-bold text-[#111827]">
                17대 법령·공부 대조에서 입주권 탈락 사유가 확인되지 않았습니다.
              </p>
              <p className="text-xs text-[#334155] leading-relaxed">
                다만 집 건물은 멀쩡해도 집주인이 같은 구역에 집을 여러 채 갖고 있으면 새 아파트 입주권이 1장만 나옵니다. 등기부에는 안 나오므로 아래 5초 설명과 2단계 확인서로 최종 확인하세요.
              </p>
              <MultiOwnerStoryCard compact showTaxCheckGuide />
            </div>
          ) : (
            <div className="space-y-4">
              {data.criticalItems.map((item) => (
                <article
                  key={item.id}
                  className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4"
                >
                  {/* 1) 카드 헤더 */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <StatusDotPill status={item.status} />
                      <h3 className="text-[16px] sm:text-[17px] font-bold text-[#111827]">
                        {item.title}
                      </h3>
                    </div>
                    <span className="text-xs font-medium text-[#64748B]">{item.lawRef}</span>
                  </div>

                  {/* 2) 시각 근거 요소 (권리산정기준일 충돌 항목) */}
                  {item.timeline && <HorizontalTimelineBar timeline={item.timeline} />}

                  {/* 3) 1:1 공부·법령 근거 대조표 */}
                  <div className="overflow-x-auto rounded-[12px] border border-[#E2E8F0]">
                    <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                          <th className="px-3.5 py-2.5 font-semibold">대조 항목</th>
                          <th className="px-3.5 py-2.5 font-semibold">이 집의 공부 추출값</th>
                          <th className="px-3.5 py-2.5 font-semibold">법령·고시 기준</th>
                          <th className="px-3.5 py-2.5 font-semibold text-right">대조 결과</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9] bg-white">
                        {item.comparisonRows.map((row) => (
                          <tr key={row.label}>
                            <td className="px-3.5 py-2.5 font-semibold text-[#111827]">
                              {row.label}
                            </td>
                            <td className="px-3.5 py-2.5 font-medium text-[#111827] font-mono-num">
                              {row.propertyValue}
                            </td>
                            <td className="px-3.5 py-2.5 text-[#334155] font-mono-num">
                              {row.legalStandard}
                            </td>
                            <td className="px-3.5 py-2.5 text-right">
                              <StatusDotPill status={row.status} label={row.verdict} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* 4) 쉬운 2줄 해석 */}
                  <div className="rounded-[12px] border border-[#F1F5F9] bg-[#F8FAFC] px-4 py-3.5 space-y-1.5 text-[14px] leading-relaxed text-[#334155]">
                    <p>{item.plainSummary[0]}</p>
                    <p>{item.plainSummary[1]}</p>
                  </div>

                  {/* 5) 실전 전문가 주석 (소급 판례·예외 리스크 등) */}
                  {item.expertNote && (
                    <div className="rounded-[10px] border border-[#E2E8F0] bg-white px-4 py-3 text-xs leading-relaxed text-[#475569]">
                      {item.expertNote}
                    </div>
                  )}

                  {/* 6) R06 다물권 카드 전용 초보자 5초 이해 + 과세증명서 보는 법 */}
                  {item.id === 'R06' && <MultiOwnerStoryCard compact showTaxCheckGuide />}
                </article>
              ))}
            </div>
          )}
        </section>

        {/* [2.5단] 법원 등기부 vs 구청 건축물대장 교차 대조표 (P0-3) */}
        {data.crossCheckRows && data.crossCheckRows.length > 0 && (
          <section
            data-testid="court-district-crosscheck-table"
            className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3.5"
          >
            <div className="space-y-1">
              <h2 className="text-[17px] sm:text-[18px] font-bold text-[#111827]">
                법원 등기부 vs 구청 건축물대장 교차 대조표
              </h2>
              <p className="text-xs sm:text-[13px] text-[#64748B]">
                등기부에 주택으로 보여도 구청 건축물대장이 비주거·위반건축물이면 입주권이 박탈될 수 있어 양 기관 공부를 1:1 교차 대조했습니다.
              </p>
            </div>

            <div className="overflow-x-auto rounded-[12px] border border-[#E2E8F0]">
              <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                    <th className="px-3.5 py-2.5 font-semibold">대조 항목</th>
                    <th className="px-3.5 py-2.5 font-semibold">법원 등기부등본</th>
                    <th className="px-3.5 py-2.5 font-semibold">구청 건축물대장</th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">대조 결과</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] bg-white">
                  {data.crossCheckRows.map((row) => (
                    <tr key={row.item}>
                      <td className="px-3.5 py-3 font-semibold text-[#111827] whitespace-nowrap">
                        {row.item}
                      </td>
                      <td className="px-3.5 py-3 text-[#334155] font-mono-num">
                        {row.courtValue}
                      </td>
                      <td className="px-3.5 py-3 text-[#111827] font-medium font-mono-num">
                        {row.districtValue}
                      </td>
                      <td className="px-3.5 py-3 text-right whitespace-nowrap">
                        {row.status === 'MATCH' ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-semibold text-[#475569]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#64748B]" />
                            {row.verdictLabel}
                          </span>
                        ) : (
                          <StatusDotPill
                            status={row.status === 'DISQUALIFIED' ? 'DISQUALIFIED' : 'FIELD_VERIFY'}
                            label={row.verdictLabel}
                          />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {data.crossCheckRows.some((r) => Boolean(r.note)) && (
              <div className="space-y-2">
                {data.crossCheckRows
                  .filter((r) => Boolean(r.note))
                  .map((r) => (
                    <div
                      key={`${r.item}-note`}
                      className={`rounded-[10px] border px-3.5 py-2.5 text-xs leading-relaxed ${
                        r.status === 'DISQUALIFIED'
                          ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#DC2626] font-semibold'
                          : 'border-amber-200 bg-[#FFFBEB] text-amber-950 font-medium'
                      }`}
                    >
                      <strong className="font-bold">{r.item}:</strong> {r.note}
                    </div>
                  ))}
              </div>
            )}
          </section>
        )}

        {/* [3단] 17대 법령·공부 전수 점검표 */}
        <section className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
          <div className="space-y-1">
            <h2 className="text-[17px] sm:text-[18px] font-bold text-[#111827]">
              17대 법령·공부 전수 점검표
            </h2>
            <p className="text-xs sm:text-[13px] text-[#64748B]">
              생성형 AI의 임의 추측이 아니라, 도시정비법·서울시 도시정비조례·구역별 고시에 따른 17개 고정 규칙으로 공부를 전수 대조했습니다.
            </p>
          </div>

          {/* 알약형 필터 탭 */}
          <div className="flex flex-wrap items-center gap-2 font-mono-num">
            {(
              [
                { key: 'ALL', label: `전체 ${data.all17Items.length}` },
                { key: 'DISQUALIFIED', label: `탈락 사유 ${data.counts.disqualified}` },
                { key: 'FIELD_VERIFY', label: `현장 확인 ${data.counts.fieldVerify}` },
                { key: 'CONDITION_NOTE', label: `조건 유의 ${data.counts.conditionNote}` },
                { key: 'CLEAR', label: `공부 결격 없음 ${data.counts.clear}` },
              ] as Array<{ key: FilterKey; label: string }>
            ).map((tab) => {
              const active = tableFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setTableFilter(tab.key)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'border-[#0F172A] bg-[#0F172A] text-white'
                      : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#94A3B8] hover:text-[#111827]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* 5열 전수 대조표 (모바일 가로 스크롤 지원) */}
          <div className="overflow-x-auto rounded-[12px] border border-[#E2E8F0]">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                  <th className="px-3.5 py-2.5 font-semibold">점검 영역</th>
                  <th className="px-3.5 py-2.5 font-semibold">대조 공부</th>
                  <th className="px-3.5 py-2.5 font-semibold">이 집에서 확인된 값</th>
                  <th className="px-3.5 py-2.5 font-semibold">근거 법령</th>
                  <th className="px-3.5 py-2.5 font-semibold text-right">판정</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] bg-white">
                {filtered17Items.map((row) => (
                  <tr
                    key={row.id}
                    className={
                      row.status === 'DISQUALIFIED'
                        ? 'bg-[#FEF2F2]/45'
                        : row.status === 'FIELD_VERIFY'
                          ? 'bg-[#FFFBEB]/45'
                          : row.status === 'CONDITION_NOTE'
                            ? 'bg-[#F1F5F9]/60'
                            : ''
                    }
                  >
                    <td className="px-3.5 py-3 font-bold text-[#111827]">{row.area}</td>
                    <td className="px-3.5 py-3 text-[#475569]">{row.sourceDoc}</td>
                    <td className="px-3.5 py-3 text-[#111827] font-mono-num">
                      {row.extractedValue}
                    </td>
                    <td className="px-3.5 py-3 text-[#64748B]">{row.lawRef}</td>
                    <td className="px-3.5 py-3 text-right">
                      <StatusDotPill status={row.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-[11px] leading-relaxed text-[#64748B]">
            ※ &lsquo;공부 결격 없음&rsquo;은 해당 공부 항목에 입주권 결격 사유가 없다는 객관적 사실 표기이며, 등기부에 나타나지 않는 집주인 다물권 여부는 2단계 현장 확인서로 최종 확인해야 합니다.
          </p>
        </section>

        {/* [4단] 결과 자동 연동 '계약 현장 방어 키트 4종' */}
        <section
          id="defense-kit-section"
          className="scroll-mt-20 rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5"
        >
          <div className="space-y-1">
            <h2 className="text-[17px] sm:text-[18px] font-bold text-[#111827]">
              계약 현장 방어 키트 4종
            </h2>
            <p className="text-xs sm:text-[13px] text-[#64748B]">
              이 매물의 주소({fullPropertyTitle}), 구역명({data.zoneName}), 관할 구청({data.defenseKit.districtCall.deptName})이 문장 안에 자동으로 채워져 있습니다.
            </p>
          </div>

          {/* 4종 탭 네비게이션 */}
          <div className="flex flex-wrap gap-2 border-b border-[#F1F5F9] pb-3.5">
            {(
              [
                { key: 'kakao', label: '중개사 카톡 3톤', icon: MessageCircle },
                { key: 'lie', label: '거부 멘트 거짓말 탐지기', icon: ShieldAlert },
                { key: 'clause', label: '계약서 복붙 방어 특약', icon: FileText },
                { key: 'call', label: '관할 구청 30초 전화 대본', icon: PhoneCall },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeDefenseTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveDefenseTab(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'border-[#0F172A] bg-[#0F172A] text-white'
                      : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#94A3B8] hover:text-[#111827]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* 탭 1: 중개사 카톡 3톤 */}
          {activeDefenseTab === 'kakao' && (
            <div className="space-y-4">
              <div className="inline-flex rounded-full border border-[#E2E8F0] bg-[#F8FAFC] p-1">
                {(
                  [
                    { key: 'mild', label: '순한맛' },
                    { key: 'standard', label: '표준' },
                    { key: 'firm', label: '단호한맛' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setKakaoTone(t.key)}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      kakaoTone === t.key
                        ? 'bg-[#0F172A] text-white'
                        : 'text-[#475569] hover:text-[#111827]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* 카톡 말풍선 미리보기 */}
              <div className="rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5">
                <div className="ml-auto max-w-[680px] rounded-[14px] rounded-tr-xs border border-[#E2E8F0] bg-white p-4 text-[14px] leading-relaxed text-[#111827] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  {data.defenseKit.kakaoTones[kakaoTone]}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    void copyToClipboard(
                      data.defenseKit.kakaoTones[kakaoTone],
                      '중개사 카톡 문구가 클립보드에 복사되었습니다.'
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  문구 원클릭 복사
                </button>
              </div>

              {/* 초보자용 과세증명서 실전 확인 3단계 */}
              <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2 text-xs text-[#334155]">
                <p className="font-extrabold text-[#111827]">
                  서류(지방세 세목별 과세증명서)를 받으면 딱 여기만 확인하세요 (10초 컷)
                </p>
                <ol className="space-y-1.5 leading-relaxed">
                  <li>
                    <strong className="text-[#111827]">① 발급 대상:</strong> 매도인 본인 것 +{' '}
                    <strong>주소가 다른 배우자</strong> 것까지 2장 모두 확인 (정부24에서 1분 무료 발급)
                  </li>
                  <li>
                    <strong className="text-[#111827]">② 과세물건지(주소) 칸:</strong> 이 재개발 구역 안 주소가{' '}
                    <strong>내가 살 집 딱 1줄만 적혀 있으면 안전</strong>, 같은 구역 주소가{' '}
                    <strong className="text-[#DC2626]">2줄 이상이면 다물권자(입주권 1장 합산) 위험!</strong>
                  </li>
                  <li>
                    <strong className="text-[#111827]">③ 마지막 구멍 봉쇄:</strong> 매년 6월 1일 이후 몰래 추가 매수한 집은 과세증명서에 아직 안 뜰 수 있으므로,{' '}
                    <strong>계약서 방어 특약 + A4 매도인 확인서 서명</strong>까지 세트로 받으세요.
                  </li>
                </ol>
              </div>
            </div>
          )}

          {/* 탭 2: 거부 멘트 거짓말 탐지기 */}
          {activeDefenseTab === 'lie' && (
            <div className="space-y-2.5">
              {data.defenseKit.lieDetectorItems.map((entry) => {
                const isOpen = Boolean(openLieIds[entry.id]);
                return (
                  <div
                    key={entry.id}
                    className="rounded-[12px] border border-[#E2E8F0] bg-white overflow-hidden"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() =>
                        setOpenLieIds((prev) => ({ ...prev, [entry.id]: !prev[entry.id] }))
                      }
                      className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-bold text-[#111827]">{entry.claim}</span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#64748B] shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-[#F1F5F9] bg-[#F8FAFC] px-4 py-3.5 space-y-2 text-[13px] leading-relaxed">
                        <p className="text-[#111827]">
                          <strong className="text-[#DC2626]">법적·사실 반박:</strong> {entry.factPoint}
                        </p>
                        <p className="text-[#334155]">
                          <strong className="text-[#111827]">현장 대응 문구:</strong> {entry.counterPoint}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* 탭 3: 계약서 복붙 방어 특약 */}
          {activeDefenseTab === 'clause' && (
            <div className="space-y-3.5">
              {data.defenseKit.clauses.map((clause, idx) => (
                <div
                  key={clause.title}
                  className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1.5"
                >
                  <p className="text-xs font-extrabold text-[#111827]">
                    {idx + 1}. {clause.title}
                  </p>
                  <p className="text-[13px] leading-relaxed text-[#334155]">{clause.body}</p>
                </div>
              ))}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    void copyToClipboard(
                      allClausesText,
                      '계약서 방어 특약 전체가 클립보드에 복사되었습니다.'
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  특약 전체 복사
                </button>
              </div>
            </div>
          )}

          {/* 탭 4: 관할 구청 30초 전화 대본 */}
          {activeDefenseTab === 'call' && (
            <div className="space-y-4">
              <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#111827]">
                  문의 부서: {data.defenseKit.districtCall.deptName}
                </span>
                <span className="text-xs text-[#64748B]">
                  예/아니오로 확답받는 순서대로 읽어주세요
                </span>
              </div>

              <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-3.5 text-[13px] leading-relaxed">
                <p className="text-[#334155]">
                  <strong className="text-[#111827]">첫인사:</strong> {data.defenseKit.districtCall.intro}
                </p>

                <ol className="space-y-3 border-t border-[#F1F5F9] pt-3">
                  {data.defenseKit.districtCall.questions.map((q) => (
                    <li
                      key={q.no}
                      className="rounded-[10px] border border-[#F1F5F9] bg-[#F8FAFC] p-3.5 space-y-1"
                    >
                      <p className="font-bold text-[#111827]">
                        질문 {q.no}. {q.question}
                      </p>
                      <p className="text-xs text-[#64748B]">확인 포인트: {q.checkPoint}</p>
                    </li>
                  ))}
                </ol>

                <p className="border-t border-[#F1F5F9] pt-3 text-[#334155]">
                  <strong className="text-[#111827]">마무리:</strong> {data.defenseKit.districtCall.closing}
                </p>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const scriptText = [
                      `[${data.defenseKit.districtCall.deptName} 30초 통화 대본]`,
                      data.defenseKit.districtCall.intro,
                      ...data.defenseKit.districtCall.questions.map(
                        (q) => `${q.no}. ${q.question}`
                      ),
                      data.defenseKit.districtCall.closing,
                    ].join('\n\n');
                    void copyToClipboard(scriptText, '구청 30초 전화 대본이 클립보드에 복사되었습니다.');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-bold text-[#111827] hover:border-[#0F172A] transition-colors cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  전화 대본 복사
                </button>
              </div>
            </div>
          )}
        </section>

        {/* [5단] 가계약 송금 전 최종 체크리스트 & A4 확인서 출력 */}
        <section className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <h2 className="text-[17px] sm:text-[18px] font-bold text-[#111827]">
                가계약 송금 전 최종 체크리스트
              </h2>
              <p className="text-xs text-[#64748B]">
                등기부등본에 나오지 않는 2단계 사각지대(매도인 다물권·구청 유권해석)를 체크한 뒤 계약에 나서세요.
              </p>
            </div>
            <span className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-bold text-[#111827] font-mono-num">
              {completedChecks} / {data.checklistItems.length} 완료
            </span>
          </div>

          <div className="space-y-2.5">
            {data.checklistItems.map((item) => {
              const checked = Boolean(checklistState[item.key]);
              return (
                <label
                  key={item.key}
                  className={`flex items-start gap-3 rounded-[12px] border px-4 py-3.5 text-sm cursor-pointer transition-colors ${
                    checked
                      ? 'border-[#0F172A] bg-[#F8FAFC] text-[#111827]'
                      : 'border-[#E2E8F0] bg-white text-[#334155] hover:border-[#CBD5E1]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleChecklist(item.key)}
                    className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] accent-[#0F172A] shrink-0"
                  />
                  <span className={checked ? 'font-bold text-[#111827]' : 'font-medium'}>
                    {item.label}
                  </span>
                </label>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handlePrintPdf}
            className="w-full inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#0F172A] px-5 py-4 text-sm sm:text-base font-extrabold text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Printer className="h-4 w-4 shrink-0" />
            A4 종합 진단서 + 도시정비법 제122조 매도인 확인서 PDF 저장
          </button>

          {data.isSample && (
            <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-sm font-bold text-[#111827]">
                이 샘플과 똑같은 리포트를 내 매물로 받아보세요
              </p>
              <Link
                href="/inspect/new"
                className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0F172A] px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <span>내 매물 1분 만에 검사하기 (29,000원)</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Link>
            </div>
          )}

          <p className="border-t border-[#F1F5F9] pt-4 text-xs leading-relaxed text-[#64748B]">
            본 리포트는 공개 법령·서울시보 고시 및 제출된 공부를 규칙 기반으로 대조한 참고 자료이며, 변호사법상 법률 감정이나 입주권 취득의 법적 확정을 보장하지 않습니다. 최종 계약 및 권리 판단은 관할 구청과 법률 전문가 확인을 거쳐 진행하시기 바랍니다.
          </p>
        </section>
      </div>

      {/* ===================== A4 전용 2장 인쇄 레이아웃 (화면에서는 숨김, 인쇄/PDF에서만 출력) ===================== */}
      <div className="hidden print:block bg-white text-[#111827] text-[10.5px] leading-[1.35]">
        {/* [1페이지] 물딱지 X-ray 종합 진단서 (요약) */}
        <article className="space-y-2.5">
          <div className="flex items-end justify-between border-b-2 border-[#111827] pb-1.5">
            <div>
              <p className="text-[9.5px] font-bold text-[#475569]">
                물딱지검사기 · 서울 정비사업 공부 대조 진단서 (1/2페이지)
              </p>
              <h1 className="text-[16px] font-extrabold text-[#111827]">
                물딱지 X-ray 종합 진단서 (요약)
              </h1>
            </div>
            <div className="text-right text-[9.5px] font-mono-num text-[#334155]">
              <p>검수 기준일: {data.auditDate}</p>
              <p>문서 번호: {data.reportId.slice(0, 12)}</p>
            </div>
          </div>

          {/* 매물 기본 정보 & 종합 판정 */}
          <div className="grid grid-cols-12 gap-2 border border-[#111827] rounded p-2.5">
            <div className="col-span-7 space-y-0.5">
              <p className="text-[9.5px] font-bold text-[#475569]">대상 매물 및 구역 정보</p>
              <p className="text-[12px] font-extrabold text-[#111827]">{fullPropertyTitle}</p>
              <p className="text-[9.5px] text-[#334155]">
                {data.zoneName} · 권리산정기준일 {data.rightsCutoffDate ?? '미고시(구청 확인 필요)'}
              </p>
            </div>
            <div className="col-span-5 border-l border-[#CBD5E1] pl-2.5 space-y-0.5">
              <p className="text-[9.5px] font-bold text-[#475569]">종합 판정 결과</p>
              <p className="text-[12px] font-extrabold text-[#111827]">
                [{verdictMeta.badge}]
              </p>
              <p className="text-[9px] font-bold font-mono-num">
                탈락 사유 {data.counts.disqualified}건 · 현장 확인 {data.counts.fieldVerify}건 · 조건 유의{' '}
                {data.counts.conditionNote}건 · 공부 결격 없음 {data.counts.clear}건
              </p>
            </div>
          </div>

          <p className="border border-[#94A3B8] bg-[#F8FAFC] px-2.5 py-1.5 font-bold text-[10px]">
            핵심 결론: {data.headlineConclusion}
          </p>

          {/* 치명 리스크 근거 대조표 */}
          {data.criticalItems.length > 0 && (
            <div className="space-y-1">
              <h2 className="text-[11px] font-extrabold border-b border-[#CBD5E1] pb-0.5">
                1. 핵심 탈락 사유 · 확인 항목 근거 대조 요약
              </h2>
              <table className="w-full border-collapse border border-[#94A3B8] text-[9px]">
                <thead>
                  <tr className="bg-[#F1F5F9]">
                    <th className="border border-[#CBD5E1] px-1.5 py-1 text-left whitespace-nowrap">구분</th>
                    <th className="border border-[#CBD5E1] px-1.5 py-1 text-left">점검 항목</th>
                    <th className="border border-[#CBD5E1] px-1.5 py-1 text-left">이 집 공부 추출값</th>
                    <th className="border border-[#CBD5E1] px-1.5 py-1 text-left">법령·고시 기준</th>
                    <th className="border border-[#CBD5E1] px-1.5 py-1 text-right whitespace-nowrap">판정</th>
                  </tr>
                </thead>
                <tbody>
                  {data.criticalItems.flatMap((item) =>
                    item.comparisonRows.slice(0, 2).map((row) => (
                      <tr key={`${item.id}-${row.label}`}>
                        <td className="border border-[#CBD5E1] px-1.5 py-0.5 font-extrabold whitespace-nowrap">
                          [{STATUS_META[item.status].shortLabel}]
                        </td>
                        <td className="border border-[#CBD5E1] px-1.5 py-0.5 font-semibold">
                          {row.label}
                        </td>
                        <td className="border border-[#CBD5E1] px-1.5 py-0.5 font-mono-num">
                          {row.propertyValue}
                        </td>
                        <td className="border border-[#CBD5E1] px-1.5 py-0.5">{row.legalStandard}</td>
                        <td className="border border-[#CBD5E1] px-1.5 py-0.5 text-right font-extrabold whitespace-nowrap">
                          {row.verdict}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* 17대 전수 점검 요약표 */}
          <div className="space-y-1">
            <h2 className="text-[11px] font-extrabold border-b border-[#CBD5E1] pb-0.5">
              2. 17대 법령·공부 전수 점검표
            </h2>
            <table className="w-full border-collapse border border-[#94A3B8] text-[8.5px]">
              <thead>
                <tr className="bg-[#F1F5F9]">
                  <th className="border border-[#CBD5E1] px-1.5 py-0.5 text-left">점검 영역</th>
                  <th className="border border-[#CBD5E1] px-1.5 py-0.5 text-left">대조 공부</th>
                  <th className="border border-[#CBD5E1] px-1.5 py-0.5 text-left">확인된 값</th>
                  <th className="border border-[#CBD5E1] px-1.5 py-0.5 text-left">근거 법령</th>
                  <th className="border border-[#CBD5E1] px-1.5 py-0.5 text-right whitespace-nowrap">판정</th>
                </tr>
              </thead>
              <tbody>
                {data.all17Items.map((row) => (
                  <tr key={row.id}>
                    <td className="border border-[#CBD5E1] px-1.5 py-0.5 font-semibold">{row.area}</td>
                    <td className="border border-[#CBD5E1] px-1.5 py-0.5">{row.sourceDoc}</td>
                    <td className="border border-[#CBD5E1] px-1.5 py-0.5 font-mono-num">
                      {row.extractedValue}
                    </td>
                    <td className="border border-[#CBD5E1] px-1.5 py-0.5">{row.lawRef}</td>
                    <td className="border border-[#CBD5E1] px-1.5 py-0.5 text-right font-extrabold whitespace-nowrap">
                      {row.status === 'CLEAR'
                        ? '공부 결격 없음'
                        : `[${STATUS_META[row.status].shortLabel}]`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="border-t border-[#CBD5E1] pt-1.5 text-[8.5px] text-[#475569]">
            ※ 법적 고지: 본 리포트는 공개 법령·서울시보 고시 및 제출된 공부를 규칙 기반으로 대조한 참고 자료이며, 변호사법상 법률 감정이나 입주권 취득의 법적 확정을 보장하지 않습니다. 최종 계약 및 권리 판단은 관할 구청과 법률 전문가 확인을 거쳐 진행하시기 바랍니다.
          </p>
        </article>

        {/* [2페이지] 매도인 다물권 부존재 확인서 및 방어 특약 (도시정비법 제122조 기준) */}
        <article className="print-page-break space-y-4">
          <div className="flex items-end justify-between border-b-2 border-[#111827] pb-2">
            <div>
              <p className="text-[10px] font-bold text-[#475569]">
                계약 당일 현장 서명·첨부용 서식 (2/2페이지)
              </p>
              <h1 className="text-[17px] font-extrabold text-[#111827]">
                매도인 다물권 부존재 확인서 및 방어 특약 (도시정비법 제122조 기준)
              </h1>
            </div>
            <p className="text-[10px] font-mono-num text-[#334155]">검수일: {data.auditDate}</p>
          </div>

          {/* 대상 부동산 정보 */}
          <table className="w-full border-collapse border border-[#111827] text-[10.5px]">
            <tbody>
              <tr>
                <th className="w-32 border border-[#94A3B8] bg-[#F1F5F9] px-2.5 py-1.5 text-left">
                  대상 부동산
                </th>
                <td className="border border-[#94A3B8] px-2.5 py-1.5 font-bold">
                  {fullPropertyTitle}
                </td>
              </tr>
              <tr>
                <th className="border border-[#94A3B8] bg-[#F1F5F9] px-2.5 py-1.5 text-left">
                  정비구역 및 기준일
                </th>
                <td className="border border-[#94A3B8] px-2.5 py-1.5">
                  {data.zoneName} · 권리산정기준일 {data.rightsCutoffDate ?? '구청 확인 필요'}
                </td>
              </tr>
              <tr>
                <th className="border border-[#94A3B8] bg-[#F1F5F9] px-2.5 py-1.5 text-left">
                  참조 법령 근거
                </th>
                <td className="border border-[#94A3B8] px-2.5 py-1.5">
                  {data.sellerDeclaration.legalBasis}
                </td>
              </tr>
            </tbody>
          </table>

          {/* 매도인 확인 조항 */}
          <div className="space-y-2">
            <h2 className="text-[12px] font-extrabold border-b border-[#CBD5E1] pb-1">
              1. 매도인 사실 확인 진술 (해당 사항 확인 후 표시)
            </h2>
            <ul className="space-y-2 border border-[#94A3B8] p-3 text-[10.5px]">
              {data.sellerDeclaration.statements.map((stmt, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="inline-block mt-0.5 h-3.5 w-3.5 border border-[#111827] shrink-0" />
                  <span>{stmt}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 방어 특약 원문 */}
          <div className="space-y-2">
            <h2 className="text-[12px] font-extrabold border-b border-[#CBD5E1] pb-1">
              2. 매매계약서 첨부 방어 특약 원문
            </h2>
            <div className="space-y-2 border border-[#94A3B8] p-3 text-[10px]">
              {data.defenseKit.clauses.map((clause, idx) => (
                <div key={clause.title} className="space-y-0.5">
                  <p className="font-extrabold">
                    {idx + 1}. {clause.title}
                  </p>
                  <p className="text-[#1F2937]">{clause.body}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 서명·날인란 (넉넉한 여백 확보) */}
          <div className="pt-3 space-y-3">
            <p className="text-center text-[11px] font-bold">
              위 사실 확인서 및 특약 사항의 내용을 정확히 확인하고 서명·날인합니다.
            </p>
            <p className="text-center text-[11px] font-mono-num">
              작성일자: 202&nbsp;&nbsp;&nbsp;&nbsp;년 &nbsp;&nbsp;&nbsp;&nbsp;월 &nbsp;&nbsp;&nbsp;&nbsp;일
            </p>

            <table className="w-full border-collapse border border-[#111827] text-[10.5px]">
              <thead>
                <tr className="bg-[#F1F5F9]">
                  <th className="w-28 border border-[#94A3B8] px-2.5 py-2 text-left">구분</th>
                  <th className="border border-[#94A3B8] px-2.5 py-2 text-left">성명 (또는 상호)</th>
                  <th className="border border-[#94A3B8] px-2.5 py-2 text-left">연락처 / 등록번호</th>
                  <th className="w-32 border border-[#94A3B8] px-2.5 py-2 text-center">서명 또는 날인</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-[#94A3B8] px-2.5 py-5 font-bold">매도인</td>
                  <td className="border border-[#94A3B8] px-2.5 py-5" />
                  <td className="border border-[#94A3B8] px-2.5 py-5" />
                  <td className="border border-[#94A3B8] px-2.5 py-5 text-center text-[#64748B]">
                    (인)
                  </td>
                </tr>
                <tr>
                  <td className="border border-[#94A3B8] px-2.5 py-5 font-bold">매수인</td>
                  <td className="border border-[#94A3B8] px-2.5 py-5" />
                  <td className="border border-[#94A3B8] px-2.5 py-5" />
                  <td className="border border-[#94A3B8] px-2.5 py-5 text-center text-[#64748B]">
                    (인)
                  </td>
                </tr>
                <tr>
                  <td className="border border-[#94A3B8] px-2.5 py-5 font-bold">공인중개사</td>
                  <td className="border border-[#94A3B8] px-2.5 py-5" />
                  <td className="border border-[#94A3B8] px-2.5 py-5" />
                  <td className="border border-[#94A3B8] px-2.5 py-5 text-center text-[#64748B]">
                    (인)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </article>
      </div>
    </div>
  );
}
