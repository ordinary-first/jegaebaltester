'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  Lock,
  MessageCircle,
  PhoneCall,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import type { LockedReportDTO, LockedRulePreviewItem } from '@/lib/reports/paywallDto';
import {
  OVERALL_VERDICT_META,
  STATUS_META,
  mapSeverityToStatus,
  resolveOverallVerdict,
  sanitizeDisplayText,
  type PrecisionReportStatus,
} from '@/lib/reports/reportModel';
import PaywallGateCard, {
  type PaywallHighlightRequest,
} from '@/components/PaywallGateCard';

function StatusBadgePill({
  status,
  label,
}: {
  status: PrecisionReportStatus;
  label?: string;
}) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${meta.pillClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${meta.dotColor}`} />
      <span>{label ?? meta.shortLabel}</span>
    </span>
  );
}

/**
 * 매수인이 3초 만에 이해하는 "왜 이 항목을 꼭 확인해야 하는지" 1줄 쉬운 설명 (서버 판정 상세 근거 미포함).
 */
function getPlainActionReason(item: LockedRulePreviewItem): string {
  if (item.ruleId === 'R06') {
    return '등기부에는 이 집 1채만 나옵니다. 집주인(배우자 포함)이 같은 구역에 집을 여러 채 가졌으면 새 아파트 입주권이 막히므로, 계약 전 재산세 서류 확인과 환불 방어 특약이 필수입니다.';
  }
  if (item.ruleId === 'R07') {
    return '최근 5년 내 투기과열지구 정비사업 분양 당첨 이력이 있으면 조합원 분양 신청이 제한됩니다. 본인·세대원 이력을 계약 전 반드시 확인하세요.';
  }
  if (item.severity === 'RED') {
    return '등기부·건축물대장·서울시 기준일 대조에서 입주권 탈락 위험 신호가 감지되었습니다. 가계약금 입금 전 상세 판독 날짜와 예외 가능 여부를 반드시 확인하세요.';
  }
  if (item.severity === 'ORANGE') {
    return '공부만으로 100% 확정할 수 없거나 경계 조건이 감지되었습니다. 계약 전 관할 구청·조합 확인과 방어 특약 삽입이 필요합니다.';
  }
  return '계약·대출·실거주 조건에 영향을 주는 유의사항이 감지되었습니다. 아래 상세 근거와 대응 가이드를 확인하세요.';
}

/**
 * 모자이크(블러) 영역에 표시되는 서버 무관 더미 텍스트.
 * 실제 판정 근거(summary·actionGuide·날짜·취소선)는 서버에서 내려오지 않으므로 F12로도 유출 불가.
 */
function getMosaicPlaceholderText(item: LockedRulePreviewItem): string {
  if (item.isHumanBlindSpot) {
    return '계약 전 매도인·배우자 지방세 세목별 과세증명서(재산세) 요청 카톡 문구 3톤과 거절 시 대응 멘트, 계약금 전액 반환 방어 특약 및 A4 사실확인서가 여기에 표시됩니다.';
  }
  if (item.severity === 'RED') {
    return '제출하신 등기부등본 취소선(말소) 이력과 서울시보 고시 기준일 및 건축물대장 원문을 대조한 상세 날짜 대조표와 가계약 보류·구청 확인 대본이 여기에 표시됩니다.';
  }
  return '해당 항목의 등기부 추출 날짜·대지지분·법령 조항 적용 근거와 관할 구청·조합 30초 확인 질문표가 잠금 해제 즉시 상세히 표시됩니다.';
}

function getMosaicCtaLabel(item: LockedRulePreviewItem): string {
  if (item.isHumanBlindSpot) {
    return '요청 카톡 · 과세증명서 확인법 · 계약서 방어 특약 열기';
  }
  if (item.severity === 'RED') {
    return '상세 탈락 날짜 증거 · 취소선 판독 · 대응 특약 열기';
  }
  return '상세 대조 근거 · 구청/조합 확인 대본 열기';
}

function buildActionHeadline(params: {
  disqualifiedCount: number;
  fieldVerifyCount: number;
  conditionNoteCount: number;
  clearCount: number;
}): { headline: string; subtext: string } {
  const { disqualifiedCount, fieldVerifyCount, conditionNoteCount, clearCount } = params;
  if (disqualifiedCount > 0) {
    return {
      headline: `계약금 보내기 전에 멈추세요! 입주권 탈락 위험 ${disqualifiedCount}건이 감지되었습니다.`,
      subtext:
        '아래 17대 항목별 결과를 무료로 먼저 확인하시고, 실제 등기부 날짜·취소선 증거와 계약 보류·예외 확인 대본을 열어 안전하게 판단하세요.',
    };
  }
  if (fieldVerifyCount > 0) {
    return {
      headline: `건물·등기부 ${clearCount}개 항목은 이상 없습니다. 다만 계약 전 꼭 막아야 할 ${fieldVerifyCount}가지가 남아 있습니다.`,
      subtext:
        '등기부만으로는 확인되지 않는 집주인 사각지대(다물권 등)와 상세 등기부 증거까지 확인해야 계약금을 안전하게 지킬 수 있습니다.',
    };
  }
  if (conditionNoteCount > 0) {
    return {
      headline: `핵심 입주권 탈락 사유는 없습니다. 실거주·조건 유의 ${conditionNoteCount}건만 확인하세요.`,
      subtext:
        '아래 17대 항목 결과를 확인하시고, 등기부 상세 날짜 증빙과 계약서 안전 특약으로 최종 안심하세요.',
    };
  }
  return {
    headline: '공부상 17대 항목에서 즉시 탈락 사유가 감지되지 않았습니다.',
    subtext:
      '등기부 상세 추출 날짜·취소선 증빙과 계약 전 최종 방어 특약을 열어 안심하고 계약하세요.',
  };
}

interface LockedReportMosaicViewProps {
  dto: LockedReportDTO;
  /** true이면 /lookup 페이지 내부에 인라인 확장으로 렌더링 */
  inline?: boolean;
}

export default function LockedReportMosaicView({
  dto,
  inline = false,
}: LockedReportMosaicViewProps) {
  const flaggedSectionRef = useRef<HTMLDivElement | null>(null);
  const clearSectionRef = useRef<HTMLDivElement | null>(null);

  const [focusedSection, setFocusedSection] = useState<'flagged' | 'clear' | null>(null);
  const [paywallHighlight, setPaywallHighlight] = useState<PaywallHighlightRequest | null>(null);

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
  const actionCopy = buildActionHeadline({
    disqualifiedCount,
    fieldVerifyCount,
    conditionNoteCount,
    clearCount,
  });

  const allItems = dto.lockedRuleItems ?? [];
  const flaggedItems = allItems.filter((item) => item.severity !== 'PASS');
  const clearItems = allItems.filter((item) => item.severity === 'PASS');

  function scrollToSection(target: 'flagged' | 'clear') {
    const el = target === 'flagged' ? flaggedSectionRef.current : clearSectionRef.current;
    if (!el) return;
    setFocusedSection(target);
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => {
      setFocusedSection((curr) => (curr === target ? null : curr));
    }, 1800);
  }

  function triggerPaywallHighlight(label: string) {
    setPaywallHighlight({
      nonce: Date.now(),
      label,
    });
  }

  const defenseTools = [
    {
      id: 'kakao',
      icon: MessageCircle,
      title: '중개사 과세증명서 요청 카톡 3톤 · 거짓말 탐지기',
      preview:
        '소장님, 이 매물 계약 전 매도인·배우자 지방세 세목별 과세증명서(재산세)와 안전 특약 확인이 가능할까요? 거부 멘트별 반박 시나리오 4종 포함.',
      pill: '순한맛·표준·단호한맛 3종 열기',
    },
    {
      id: 'call',
      icon: PhoneCall,
      title: '조합 사무실 · 관할 구청 30초 확답 전화 대본',
      preview:
        '안녕하세요, 지번 기준 권리산정기준일 적용 및 전 소유자 분양신청·다물권 합산 여부를 예/아니오로 확인하는 3단계 질문 순서 대본입니다.',
      pill: '3단계 확답 질문 대본 열기',
    },
    {
      id: 'clause',
      icon: FileCheck2,
      title: '계약서 복붙 환불 방어 특약 문구',
      preview:
        '제1특약: 매도인 다물권·기준일 위반 등으로 단독 입주권 미부여 확인 시 매수인은 계약을 해제하고 계약금 전액을 즉시 반환받는다.',
      pill: '원클릭 복붙 특약 조항 열기',
    },
    {
      id: 'affidavit',
      icon: Building2,
      title: '매도인 서명용 사실확인서 A4 인쇄본',
      preview:
        '도시정비법 제122조 기반 매도인 서명용 사실확인서 A4 2장 출력본과 이 집의 최종 확인 체크리스트가 함께 제공됩니다.',
      pill: 'A4 인쇄용 서명 확인서 열기',
    },
  ];

  const isTimelineDanger = disqualifiedCount > 0;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 좌측 7/12: 3초 행동 결론 + 실제 타임라인 + 17대 무료 전체표(모자이크 클릭→결제) + 집주인 방어 키트 */}
        <div className="lg:col-span-7 space-y-5">
          {/* 1. 3초 이해 종합 결론 + 클릭 가능한 4칸 요약 카드 */}
          <section
            data-testid="locked-mosaic-summary"
            className="rounded-[16px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_2px_8px_rgba(15,23,42,0.05)] space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
              <div className="space-y-0.5">
                <p className="text-[11px] font-extrabold text-[#047857]">
                  등기부 · 공공대장 17대 자동 분석 완료 (무료 요약)
                </p>
                <p className="text-xs font-semibold text-[#475569]">
                  {dto.meta.address} {dto.meta.unitName ?? ''} · {dto.meta.zoneName}
                </p>
              </div>
              <StatusBadgePill status={verdictMeta.status} label={verdictMeta.badge} />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-[18px] sm:text-[21px] font-extrabold leading-snug text-[#111827]">
                {actionCopy.headline}
              </h2>
              <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed">
                {actionCopy.subtext}
              </p>
            </div>

            {/* 4칸 클릭 가능 요약 카드 (누르면 해당 항목 섹션으로 즉시 스크롤) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono-num">
              <button
                type="button"
                data-testid="summary-card-red"
                onClick={() => scrollToSection('flagged')}
                className="rounded-[12px] border border-[#FCA5A5] bg-[#FEF2F2]/70 p-3 text-center hover:border-[#DC2626] hover:shadow-xs transition-all cursor-pointer"
              >
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#DC2626]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                  탈락 위험
                </div>
                <p className="mt-1 text-xl sm:text-2xl font-extrabold text-[#DC2626]">
                  {disqualifiedCount}
                </p>
                {disqualifiedCount > 0 && (
                  <p className="mt-0.5 text-[10px] font-bold text-[#DC2626] inline-flex items-center gap-0.5">
                    <span>바로 보기</span>
                    <ArrowDown className="h-2.5 w-2.5" />
                  </p>
                )}
              </button>

              <button
                type="button"
                data-testid="summary-card-orange"
                onClick={() => scrollToSection('flagged')}
                className="rounded-[12px] border border-[#FCD34D] bg-[#FFFBEB]/80 p-3 text-center hover:border-[#D97706] hover:shadow-xs transition-all cursor-pointer"
              >
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#B45309]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
                  현장 확인
                </div>
                <p className="mt-1 text-xl sm:text-2xl font-extrabold text-[#B45309]">
                  {fieldVerifyCount}
                </p>
                {fieldVerifyCount > 0 && (
                  <p className="mt-0.5 text-[10px] font-bold text-[#B45309] inline-flex items-center gap-0.5">
                    <span>바로 보기</span>
                    <ArrowDown className="h-2.5 w-2.5" />
                  </p>
                )}
              </button>

              <button
                type="button"
                data-testid="summary-card-yellow"
                onClick={() => scrollToSection('flagged')}
                className="rounded-[12px] border border-[#CBD5E1] bg-[#F1F5F9]/80 p-3 text-center hover:border-[#475569] hover:shadow-xs transition-all cursor-pointer"
              >
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#334155]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#64748B]" />
                  조건 유의
                </div>
                <p className="mt-1 text-xl sm:text-2xl font-extrabold text-[#334155]">
                  {conditionNoteCount}
                </p>
                {conditionNoteCount > 0 && (
                  <p className="mt-0.5 text-[10px] font-bold text-[#334155] inline-flex items-center gap-0.5">
                    <span>바로 보기</span>
                    <ArrowDown className="h-2.5 w-2.5" />
                  </p>
                )}
              </button>

              <button
                type="button"
                data-testid="summary-card-pass"
                onClick={() => scrollToSection('clear')}
                className="rounded-[12px] border border-[#A7F3D0] bg-[#ECFDF5]/60 p-3 text-center hover:border-[#059669] hover:shadow-xs transition-all cursor-pointer"
              >
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#047857]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
                  이상 없음
                </div>
                <p className="mt-1 text-xl sm:text-2xl font-extrabold text-[#047857]">
                  {clearCount}
                </p>
                {clearCount > 0 && (
                  <p className="mt-0.5 text-[10px] font-bold text-[#047857] inline-flex items-center gap-0.5">
                    <span>목록 보기</span>
                    <ArrowDown className="h-2.5 w-2.5" />
                  </p>
                )}
              </button>
            </div>

            {inline && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11.5px] text-[#64748B]">
                <span className="font-mono-num">
                  리포트 번호 #{dto.reportId.slice(0, 8)} · 법령 스냅샷 {dto.meta.lawSnapshotDate}
                </span>
                <Link
                  href={`/report/${dto.reportId}`}
                  className="inline-flex items-center gap-1 font-bold text-[#1D4ED8] hover:underline underline-offset-2"
                >
                  <span>이 진단 결과 전용 링크로 열기</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            )}
          </section>

          {/* 2. 이 집 실제 데이터 기반 기준일 타임라인 (가짜 YYYY.MM.DD 충돌 감지 일러스트 완전 제거) */}
          <section
            data-testid="cutoff-actual-timeline"
            className="rounded-[16px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#111827]">
                <Calendar className="h-4 w-4 text-[#0F172A]" />
                <span>이 집 기준일 · 등기부 판독 타임라인</span>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                  isTimelineDanger
                    ? 'bg-[#FEF2F2] text-[#DC2626] border border-[#FCA5A5]'
                    : 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]'
                }`}
              >
                {isTimelineDanger ? '기준일·결격 충돌 감지' : '공부 1차 기준 통과 · 상세 증거 잠금'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* 노드 1: 공개 건물 준공일 */}
              <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1">
                <p className="text-[11px] font-bold text-[#64748B]">① 건물 준공일 (공공대장)</p>
                <p className="text-base font-extrabold text-[#111827] font-mono-num">
                  {dto.meta.buildingApprovalDate ?? '대장 확인 필요'}
                </p>
                <p className="text-[11px] text-[#475569]">무료 조회 확인 완료</p>
              </div>

              {/* 노드 2: 공개 구역 기준일 */}
              <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1">
                <p className="text-[11px] font-bold text-[#64748B]">② 구역 권리산정기준일</p>
                <p className="text-base font-extrabold text-[#111827] font-mono-num">
                  {dto.meta.rightsCutoffDate ?? '미고시 (소급 주의)'}
                </p>
                <p className="text-[11px] text-[#475569] truncate">{dto.meta.zoneName}</p>
              </div>

              {/* 노드 3: 등기부 상세 추출 일자·취소선 (클릭 가능한 모자이크 버튼) */}
              <button
                type="button"
                data-testid="mosaic-click-timeline"
                onClick={() =>
                  triggerPaywallHighlight('등기부 보존등기일·취소선·대지지분 타임라인 상세 판독')
                }
                className="text-left rounded-[12px] border border-[#0F172A]/25 bg-[#F8FAFC] hover:border-[#0F172A] hover:bg-white p-3.5 space-y-1 transition-all cursor-pointer group"
              >
                <p className="text-[11px] font-bold text-[#0F172A] flex items-center justify-between gap-1">
                  <span>③ 등기부 보존일·취소선</span>
                  <Lock className="h-3 w-3 text-[#0F172A]" />
                </p>
                <p
                  aria-hidden="true"
                  className="text-sm font-extrabold text-[#64748B] font-mono-num select-none blur-[4px]"
                >
                  2002-06-14 · 말소 0건
                </p>
                <p className="text-[11px] font-extrabold text-[#1D4ED8] group-hover:underline inline-flex items-center gap-0.5">
                  <span>결제 후 정확한 날짜 확인</span>
                  <ArrowRight className="h-3 w-3" />
                </p>
              </button>
            </div>
          </section>

          {/* 3. 17대 법령 항목 전체 진단표 (무료로 17개 전부 펼침 + 상세 증거 모자이크 클릭 → 결제) */}
          <section
            data-testid="locked-mosaic-rule-list"
            className="rounded-[16px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h3 className="text-sm sm:text-base font-extrabold text-[#111827]">
                  이 집 17대 물딱지 항목별 진단 결과 (무료 전체 공개)
                </h3>
                <p className="text-xs text-[#475569]">
                  각 항목의 통과·확인 필요 여부는 지금 바로 확인하시고, 모자이크된 상세 증거·대응법을 누르면 바로 열 수 있습니다.
                </p>
              </div>
              <span className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-bold text-[#475569] font-mono-num">
                확인 필요 {flaggedItems.length}건 · 이상 없음 {clearItems.length}건
              </span>
            </div>

            {/* 3-A. 확인이 필요한 항목 (탈락 위험 · 현장 확인 · 조건 유의) */}
            <div
              ref={flaggedSectionRef}
              id="section-flagged"
              className={`scroll-mt-24 space-y-3 rounded-[14px] transition-all ${
                focusedSection === 'flagged' ? 'ring-2 ring-[#D97706] ring-offset-4' : ''
              }`}
            >
              <p className="text-xs font-extrabold text-[#B45309] flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>계약 전 반드시 확인해야 할 항목 ({flaggedItems.length}건)</span>
              </p>

              {flaggedItems.length > 0 ? (
                <ul className="space-y-3">
                  {flaggedItems.map((item) => {
                    const status = mapSeverityToStatus(item.severity, item.ruleId);
                    const cleanTitle = sanitizeDisplayText(item.title);
                    return (
                      <li
                        key={item.ruleId}
                        data-testid={`mosaic-rule-${item.ruleId}`}
                        className="rounded-[12px] border border-[#FCD34D] bg-[#FFFBEB]/40 p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadgePill status={status} />
                          {item.isHumanBlindSpot && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#FDBA74] bg-[#FFF7ED] px-2 py-0.5 text-[10.5px] font-extrabold text-[#C2410C]">
                              <UserCheck className="h-3 w-3" />
                              등기부로 확인 불가 · 계약 전 직접 확인
                            </span>
                          )}
                        </div>

                        <div className="space-y-1">
                          <p className="text-sm sm:text-[15px] font-extrabold text-[#111827] leading-snug">
                            {cleanTitle}
                          </p>
                          <p className="text-xs text-[#334155] leading-relaxed">
                            {getPlainActionReason(item)}
                          </p>
                        </div>

                        {/* 클릭 가능한 모자이크 잠금 버튼 */}
                        <button
                          type="button"
                          data-testid={`mosaic-cta-${item.ruleId}`}
                          onClick={() => triggerPaywallHighlight(cleanTitle)}
                          className="w-full text-left relative overflow-hidden rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 py-3 hover:border-[#0F172A] hover:shadow-xs transition-all cursor-pointer group"
                        >
                          <p
                            aria-hidden="true"
                            className="text-xs text-[#64748B] leading-relaxed select-none blur-[5px]"
                          >
                            {getMosaicPlaceholderText(item)}
                          </p>
                          <div className="absolute inset-0 flex items-center justify-center bg-white/55 group-hover:bg-white/40 backdrop-blur-[2px] px-3 transition-colors">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0F172A] bg-white group-hover:bg-[#0F172A] group-hover:text-white px-3.5 py-1.5 text-[11px] font-extrabold text-[#0F172A] shadow-xs transition-colors text-center">
                              <Lock className="h-3 w-3 shrink-0" />
                              <span>{getMosaicCtaLabel(item)}</span>
                              <ArrowRight className="h-3 w-3 shrink-0" />
                            </span>
                          </div>
                        </button>

                        <p className="text-[10.5px] text-[#64748B]">
                          적용 기준: {sanitizeDisplayText(item.lawRef)}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="rounded-[12px] border border-[#A7F3D0] bg-[#ECFDF5] p-4 flex items-start gap-2.5 text-xs text-[#065F46]">
                  <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
                  <p className="font-semibold leading-relaxed">
                    제출하신 등기부·공부 기준 17대 항목에서 즉시 탈락 사유가 감지되지 않았습니다.
                  </p>
                </div>
              )}
            </div>

            {/* 3-B. 이상 없음(통과) 항목 전체 즉시 펼침 (무료에서 항목이 한눈에 보이도록) */}
            {clearItems.length > 0 && (
              <div
                ref={clearSectionRef}
                id="section-clear"
                className={`scroll-mt-24 space-y-2.5 pt-2 border-t border-[#F1F5F9] rounded-[14px] transition-all ${
                  focusedSection === 'clear' ? 'ring-2 ring-[#059669] ring-offset-4' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-[#047857] flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>등기부 · 공공대장 확인 완료 — 이상 없음 ({clearItems.length}건)</span>
                  </p>
                </div>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {clearItems.map((item) => (
                    <li
                      key={item.ruleId}
                      data-testid={`clear-rule-${item.ruleId}`}
                      className="rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-bold text-[#111827] leading-snug">
                        {sanitizeDisplayText(item.title)}
                      </span>
                      <StatusBadgePill status="CLEAR" label="이상 없음" />
                    </li>
                  ))}
                </ul>

                {/* 통과 항목 상세 증빙도 모자이크 클릭으로 결제 이동 가능 */}
                <button
                  type="button"
                  onClick={() =>
                    triggerPaywallHighlight(`이상 없음 ${clearItems.length}건 상세 판독 증빙(날짜·면적·취소선)`)
                  }
                  className="w-full rounded-[10px] border border-dashed border-[#CBD5E1] bg-white hover:border-[#0F172A] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs transition-colors cursor-pointer group"
                >
                  <span className="text-[#475569] font-medium flex items-center gap-1.5 text-left">
                    <Lock className="h-3.5 w-3.5 text-[#0F172A] shrink-0" />
                    <span>
                      위 {clearItems.length}건이 왜 안전한지 보여주는{' '}
                      <strong className="text-[#111827]">등기부 추출 날짜·대지지분·취소선 원문 증빙</strong>은 리포트에 모두 포함됩니다.
                    </span>
                  </span>
                  <span className="text-[11px] font-extrabold text-[#1D4ED8] group-hover:underline inline-flex items-center gap-0.5 shrink-0">
                    <span>증빙 전체 열기</span>
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </button>
              </div>
            )}
          </section>

          {/* 4. 등기부로 절대 못 잡는 '집주인 사각지대' 방어 도구 4종 (전부 클릭 가능한 모자이크 버튼) */}
          <section className="rounded-[16px] border border-[#FED7AA] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
            <div className="space-y-1">
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#C2410C]">
                <ShieldAlert className="h-4 w-4" />
                <span>결제 시 바로 열어 쓰는 ‘집주인 숨은 집’ 차단 도구 4종</span>
              </p>
              <p className="text-xs text-[#475569] leading-relaxed">
                집 등기부가 깨끗해도 <strong className="text-[#111827]">집주인이 같은 구역에 집을 여러 채 가진 다물권자</strong>면 입주권이 막힙니다. 궁금한 도구를 누르면 이 집 맞춤 실전 문구를 바로 열어보실 수 있습니다.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {defenseTools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    data-testid={`mosaic-tool-${tool.id}`}
                    onClick={() => triggerPaywallHighlight(tool.title)}
                    className="text-left rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#0F172A] hover:bg-white p-3.5 space-y-2 transition-all cursor-pointer group"
                  >
                    <p className="font-extrabold text-[#111827] flex items-center gap-1.5">
                      <Icon className="h-3.5 w-3.5 text-[#0F172A] shrink-0" />
                      <span>{tool.title}</span>
                    </p>
                    <div className="relative overflow-hidden rounded-lg border border-[#E2E8F0] bg-white p-2.5">
                      <p
                        aria-hidden="true"
                        className="text-[11px] text-[#64748B] select-none blur-[4px] leading-relaxed"
                      >
                        {tool.preview}
                      </p>
                      <div className="absolute inset-0 flex items-center justify-center bg-white/55 group-hover:bg-white/35 transition-colors px-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white group-hover:bg-[#0F172A] group-hover:text-white border border-[#0F172A] px-2.5 py-1 text-[10.5px] font-extrabold text-[#0F172A] transition-colors">
                          <Lock className="h-2.5 w-2.5 shrink-0" />
                          <span>{tool.pill}</span>
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* 우측 5/12: 데스크톱 sticky 결제 카드 (단건 29,000원 1순위 · 모자이크 클릭 연동) */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <PaywallGateCard
            reportId={dto.reportId}
            flaggedCount={flaggedCount}
            redCount={disqualifiedCount}
            highlightRequest={paywallHighlight}
          />
        </div>
      </div>
    </div>
  );
}
