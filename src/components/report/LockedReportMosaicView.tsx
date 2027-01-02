'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowRight,
  Building2,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  Lock,
  MessageCircle,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { LockedReportDTO, LockedRulePreviewItem } from '@/lib/reports/paywallDto';
import {
  STATUS_META,
  mapSeverityToStatus,
  sanitizeDisplayText,
  type PrecisionReportStatus,
} from '@/lib/reports/reportModel';
import type { RuleId } from '@/lib/rules/types';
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
 * 시안 A: 등기부 정밀 판독 잠금 항목(8건)의 순서와 매수인 친화적 1줄 설명·모자이크 버튼 문구.
 * 실제 판독 결과(통과/탈락)·날짜·취소선 수치는 서버에서 내려오지 않으므로 F12로도 유출 불가.
 */
const REGISTRY_RULE_PRIORITY: RuleId[] = [
  'R01',
  'R02',
  'R09',
  'R13',
  'R10',
  'R04',
  'R15',
  'R16',
];

function getRegistryLockedCopy(
  item: LockedRulePreviewItem,
  dto: LockedReportDTO
): {
  friendlyTitle: string;
  whatWeChecked: string;
  placeholderBlur: string;
  ctaLabel: string;
} {
  const cutoff = dto.meta.rightsCutoffDate ?? '구역 고시 기준일';
  const approval = dto.meta.buildingApprovalDate;

  switch (item.ruleId) {
    case 'R01':
      return {
        friendlyTitle: '권리산정기준일 4시점 · 등기부 소유권보존등기 및 말소(취소선) 이력',
        whatWeChecked: `${approval ? `건물 준공일(${approval}) 외에 ` : ''}실제 등기부 소유권보존등기일과 기준일(${cutoff}) 이후 쪼개기·증축 취소선을 대조했습니다.`,
        placeholderBlur:
          '표제부·갑구 스캔 결과 소유권보존등기일 및 기준일 이후 분할·취소선 이력 대조와 서울시 조례 제36조 적용 최종 판정이 여기에 표시됩니다.',
        ctaLabel: '통과/탈락 판정 · 취소선 판독 근거 보기',
      };
    case 'R02':
      return {
        friendlyTitle: `기준일(${cutoff}) 이후 다가구→다세대 전환(지분 쪼개기) 이력`,
        whatWeChecked:
          '구축 빌라에서 가장 흔한 물딱지 함정입니다. 등기부 표제부 변동 이력으로 단독·다가구에서 다세대로 전환된 시점을 판독했습니다.',
        placeholderBlur:
          '현행 서울시 도시정비조례 제36조 제2항 제1호 기준 표제부 변동 이력 스캔 결과 및 입주권 1인 합산 해당 여부 최종 판정이 여기에 표시됩니다.',
        ctaLabel: '전환 이력 판정 결과 · 조례 근거 보기',
      };
    case 'R09':
      return {
        friendlyTitle: '대지지분 정밀 산출 (토허제 6㎡ 기준 · 과소필지 여부)',
        whatWeChecked:
          '등기부 대지권비율에서 이 호수의 정확한 대지지분을 계산해 토지거래허가 기준(6㎡) 초과 및 과소필지 결격 여부를 판정했습니다.',
        placeholderBlur:
          '등기부 대지권비율 산출 결과 주거 대지지분 면적과 토지거래허가 대상 여부, 과소필지 예외 기준 대조 최종 판정이 여기에 표시됩니다.',
        ctaLabel: '대지지분 산출 결과 · 허가 대상 여부 보기',
      };
    case 'R13':
      return {
        friendlyTitle: '압류 · 신탁 · 경매 · 과거 임차권등기명령(취소선) 권리 하자',
        whatWeChecked:
          '등기부 갑구·을구의 현재 근저당·신탁뿐 아니라 말소된 취소선 속 과거 경매·전세사고 흔적까지 전수 스캔했습니다.',
        placeholderBlur:
          '갑구·을구 전 페이지 스캔 결과 현재 권리 침해 여부 및 말소된 취소선 이력 상세 검토 판정 결과가 여기에 표시됩니다.',
        ctaLabel: '권리 하자 · 말소 이력 판독 결과 보기',
      };
    case 'R10':
      return {
        friendlyTitle: '공유지분 · 공동명의 지분별 양도제한 및 증여 쪼개기',
        whatWeChecked:
          '등기부 갑구에서 현 소유자가 단독인지 공동명의인지, 과거 가족·지인 간 지분 증여로 대표 조합원 1인 합산 위험이 있는지 판독했습니다.',
        placeholderBlur:
          '등기부 갑구 소유자 지분 구조 및 과거 지분 이전·증여 이력 대조에 따른 단독 입주권 부여 가능 여부 판정이 여기에 표시됩니다.',
        ctaLabel: '공유지분 · 증여 이력 판정 결과 보기',
      };
    case 'R04':
      return {
        friendlyTitle: '기준일 이후 필지 분할 · 별도 도로(사도) 지분 혼재 여부',
        whatWeChecked:
          '등기부 표제부와 토지 분할 이력에서 기준일 이후 필지 쪼개기 또는 별도 사도 지분 혼재 여부를 판독했습니다.',
        placeholderBlur:
          '표제부 토지 분할 이력 및 사도 지분 혼재 여부 대조 결과와 도시정비법 제77조 적용 판정이 여기에 표시됩니다.',
        ctaLabel: '필지 분할 · 도로 지분 판정 결과 보기',
      };
    case 'R15':
      return {
        friendlyTitle: '토지 · 건축물 소유자 분리 취득 여부',
        whatWeChecked:
          '토지 소유자와 건물 소유자가 일치하는지, 기준일 이후 분리 취득으로 입주권이 막히는 사유가 없는지 대조했습니다.',
        placeholderBlur:
          '토지·건물 소유권 일치 여부 및 분리 취득 결격 해당 여부에 대한 최종 판정 결과가 여기에 표시됩니다.',
        ctaLabel: '토지·건물 소유 일치 판정 결과 보기',
      };
    default:
      return {
        friendlyTitle: sanitizeDisplayText(item.title),
        whatWeChecked:
          '제출하신 등기부등본과 서울시 고시·법령 기준을 정밀 대조해 최종 판정을 완료했습니다.',
        placeholderBlur:
          '해당 항목의 등기부 정밀 대조 결과와 적용 법령·조례 근거, 계약 전 확인 사항이 여기에 표시됩니다.',
        ctaLabel: '최종 판정 결과 · 상세 근거 보기',
      };
  }
}

/**
 * 시안 A: 공공대장 무료 공개 항목(7건)의 쉬운 1줄 요약 (이미 1단계 /lookup에서 공개된 데이터 기반).
 */
function getPublicFreeSummary(item: LockedRulePreviewItem, dto: LockedReportDTO): string {
  switch (item.ruleId) {
    case 'R05':
      return item.severity === 'PASS'
        ? '관리처분·제한 시점 전 단계로 매수 자체에 따른 입주권 승계 제한이 없습니다.'
        : '양도제한 적용 단계로 매도인 보유·거주 예외 요건 확인이 필요합니다.';
    case 'R14':
      if (dto.meta.isToheoje && dto.meta.toheojeScope === 'ALL') {
        return '전면 토지거래허가구역 · 주거 대지지분 6㎡ 초과 시 실거주 2년 필수(갭투자 불가).';
      }
      return item.severity === 'PASS'
        ? '전면 실거주 2년 의무 미지정 구역입니다.'
        : '구역 경계 인접 또는 최상층 등 현장 조건 유의가 필요합니다.';
    case 'R08':
      return item.severity === 'PASS'
        ? `건축물대장 주거용 확인${dto.meta.exclusiveAreaM2 ? ` (전용 ${dto.meta.exclusiveAreaM2}㎡)` : ''}.`
        : '근린생활시설·오피스텔 등 비주거 용도 위험이 감지되었습니다.';
    case 'R11':
      return item.severity === 'PASS'
        ? '공공 건축물대장에 정식 등재된 허가 건축물입니다.'
        : '무허가건축물 여부를 건축물대장으로 확인해야 합니다.';
    case 'R12':
      return dto.meta.hasViolationFlag || item.severity !== 'PASS'
        ? '건축물대장에 위반건축물 표기가 감지되었습니다.'
        : '건축물대장상 위반건축물 등재 표기가 없습니다.';
    case 'R03':
      return item.severity === 'PASS'
        ? '도심 공공주택 복합사업(매수 취득일 제한) 적용 구역이 아닙니다.'
        : '도심 공공주택 복합사업 우선공급기준일 적용 구역입니다.';
    case 'R17':
      return item.severity === 'PASS'
        ? `${dto.meta.zoneName} · 서울시 공식 정비사업 구역 확인.`
        : '비정비사업 또는 고시 기준일 수동 검수 전 구역으로 주의가 필요합니다.';
    default:
      return sanitizeDisplayText(item.lawRef);
  }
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
  const publicFreeRef = useRef<HTMLDivElement | null>(null);
  const registryLockedRef = useRef<HTMLDivElement | null>(null);
  const humanDefenseRef = useRef<HTMLDivElement | null>(null);

  const [focusedSection, setFocusedSection] = useState<
    'public' | 'registry' | 'human' | null
  >(null);
  const [paywallHighlight, setPaywallHighlight] = useState<PaywallHighlightRequest | null>(
    null
  );

  const allItems = dto.lockedRuleItems ?? [];
  const publicFreeItems = allItems.filter((item) => item.category === 'PUBLIC_FREE');
  const registryLockedItems = allItems
    .filter((item) => item.category === 'REGISTRY_LOCKED')
    .sort(
      (a, b) =>
        REGISTRY_RULE_PRIORITY.indexOf(a.ruleId) - REGISTRY_RULE_PRIORITY.indexOf(b.ruleId)
    );
  const humanBlindSpotItems = allItems.filter(
    (item) => item.category === 'HUMAN_BLIND_SPOT'
  );

  const publicPassCount = publicFreeItems.filter((i) => i.severity === 'PASS').length;
  const publicFlaggedCount = publicFreeItems.length - publicPassCount;
  const totalLockedCount = registryLockedItems.length + humanBlindSpotItems.length;

  function scrollToSection(target: 'public' | 'registry' | 'human') {
    const el =
      target === 'public'
        ? publicFreeRef.current
        : target === 'registry'
          ? registryLockedRef.current
          : humanDefenseRef.current;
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

  const primaryRegistryItems = registryLockedItems.slice(0, 5);
  const remainingRegistryItems = registryLockedItems.slice(5);

  const addressLabel = `${dto.meta.address}${dto.meta.unitName ? ` ${dto.meta.unitName}` : ''}`;

  const defenseTools = [
    {
      id: 'kakao',
      icon: MessageCircle,
      title: '중개사 과세증명서 요청 카톡 3톤 · 거짓말 탐지기',
      preview:
        '소장님, 계약 전 매도인·배우자 지방세 세목별 과세증명서(재산세)와 안전 특약 확인 가능할까요? 거부 멘트별 반박 시나리오 4종 포함.',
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

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 좌측 7/12: 시안 A — 공공대장 무료 7건 + 등기부 정밀 판독 8건 결과 잠금 + 집주인 방어 키트 2건 잠금 */}
        <div className="lg:col-span-7 space-y-5">
          {/* 1. 상단 종합 카드 (섣불리 '이상 없음 16' 합격 도장을 찍지 않고, 등기부 판독 완료·잠금 상태를 명확히 제시) */}
          <section
            data-testid="locked-mosaic-summary"
            className="rounded-[16px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_2px_8px_rgba(15,23,42,0.05)] space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
              <div className="space-y-0.5">
                <p className="text-[11px] font-extrabold text-[#047857]">
                  ● 등기부등본 PDF 스캔 · 17대 법령 정밀 대조 완료
                </p>
                <p className="text-xs font-semibold text-[#475569]">
                  {addressLabel} · {dto.meta.zoneName}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-3 py-1 text-[11px] font-extrabold text-white whitespace-nowrap">
                <Lock className="h-3 w-3" />
                <span>최종 판정 잠금됨</span>
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-[18px] sm:text-[21px] font-extrabold leading-snug text-[#111827]">
                공공대장 기본 {publicFreeItems.length}개 항목은 확인되었습니다.
                <br className="hidden sm:inline" /> 이제 등기부 핵심 지뢰{' '}
                <span className="text-[#1D4ED8]">{registryLockedItems.length}건</span>과 집주인 다물권{' '}
                <span className="text-[#C2410C]">{humanBlindSpotItems.length}건</span>의 결과를 확인하세요.
              </h2>
              <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed">
                제출하신 등기부등본의 표제부·갑구·을구 및 말소(취소선) 이력을 서울시 조례·대법원 판례와 대조 완료했습니다. 공공대장만으로 섣불리 안심하지 마시고, 등기부 정밀 판정 결과와 계약 방어 도구를 한 번에 열어보세요.
              </p>
            </div>

            {/* 시안 A 3칸 클릭 가능 KPI 카드 */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono-num">
              <button
                type="button"
                data-testid="summary-card-public-free"
                onClick={() => scrollToSection('public')}
                className="rounded-[12px] border border-[#A7F3D0] bg-[#ECFDF5]/80 p-3.5 text-center hover:border-[#059669] transition-all cursor-pointer"
              >
                <div className="text-[11px] font-extrabold text-[#047857]">
                  공공대장 무료 확인
                </div>
                <p className="mt-1 text-2xl font-black text-[#047857]">
                  {publicFreeItems.length}건
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-[#065F46] inline-flex items-center gap-0.5">
                  <span>
                    통과 {publicPassCount}
                    {publicFlaggedCount > 0 ? ` · 유의 ${publicFlaggedCount}` : ''}
                  </span>
                  <ArrowDown className="h-3 w-3" />
                </p>
              </button>

              <button
                type="button"
                data-testid="summary-card-registry-locked"
                onClick={() => scrollToSection('registry')}
                className="rounded-[12px] border-[1.5px] border-[#2563EB] bg-[#EFF6FF] p-3.5 text-center hover:bg-[#DBEAFE]/70 transition-all cursor-pointer"
              >
                <div className="text-[11px] font-extrabold text-[#1D4ED8]">
                  등기부 정밀 판독 (완료)
                </div>
                <p className="mt-1 text-2xl font-black text-[#1D4ED8] inline-flex items-center justify-center gap-1">
                  <Lock className="h-4 w-4" />
                  <span>{registryLockedItems.length}건</span>
                </p>
                <p className="mt-0.5 text-[11px] font-bold text-[#1E40AF] inline-flex items-center gap-0.5">
                  <span>통과/탈락 결과 잠금</span>
                  <ArrowDown className="h-3 w-3" />
                </p>
              </button>

              <button
                type="button"
                data-testid="summary-card-human-blindspot"
                onClick={() => scrollToSection('human')}
                className="rounded-[12px] border border-[#FDBA74] bg-[#FFF7ED] p-3.5 text-center hover:border-[#EA580C] transition-all cursor-pointer"
              >
                <div className="text-[11px] font-extrabold text-[#C2410C]">
                  집주인 사각지대 · 방어
                </div>
                <p className="mt-1 text-2xl font-black text-[#C2410C] inline-flex items-center justify-center gap-1">
                  <Lock className="h-4 w-4" />
                  <span>{humanBlindSpotItems.length}건</span>
                </p>
                <p className="mt-0.5 text-[11px] font-bold text-[#9A3412] inline-flex items-center gap-0.5">
                  <span>다물권·재당첨 방어 키트</span>
                  <ArrowDown className="h-3 w-3" />
                </p>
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

          {/* 2. 섹션 ①: 주소·공공 건축물대장으로 무료 확인된 항목 (100% 공개) */}
          <section
            ref={publicFreeRef}
            id="section-public-free"
            data-testid="public-free-section"
            className={`scroll-mt-24 rounded-[16px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3.5 transition-all ${
              focusedSection === 'public' ? 'ring-2 ring-[#059669] ring-offset-2' : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-extrabold text-[#111827] flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#059669]" />
                <span>① 주소 · 공공 건축물대장으로 무료 확인된 {publicFreeItems.length}개 항목</span>
              </h3>
              <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-extrabold text-[#047857]">
                무료 100% 공개
              </span>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {publicFreeItems.map((item) => {
                const isPass = item.severity === 'PASS';
                const status =
                  item.severity === 'LOCKED'
                    ? 'CLEAR'
                    : mapSeverityToStatus(item.severity, item.ruleId);
                return (
                  <li
                    key={item.ruleId}
                    data-testid={`public-free-rule-${item.ruleId}`}
                    className={`rounded-[10px] border px-3.5 py-3 space-y-1.5 ${
                      isPass
                        ? 'border-[#E2E8F0] bg-[#F8FAFC]'
                        : item.severity === 'RED'
                          ? 'border-[#FCA5A5] bg-[#FEF2F2]/70'
                          : 'border-[#FCD34D] bg-[#FFFBEB]/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-extrabold text-[#111827] leading-snug">
                        {sanitizeDisplayText(item.title)}
                      </p>
                      <StatusBadgePill
                        status={status}
                        label={isPass ? '이상 없음' : undefined}
                      />
                    </div>
                    <p className="text-[11.5px] text-[#475569] leading-relaxed">
                      {getPublicFreeSummary(item, dto)}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* 3. 섹션 ②: 등기부 PDF 정밀 판독 완료 (8건 — 통과/탈락 판정 결과 자체가 잠김) */}
          <section
            ref={registryLockedRef}
            id="section-registry-locked"
            data-testid="locked-mosaic-rule-list"
            className={`scroll-mt-24 rounded-[16px] border border-[#BFDBFE] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4 transition-all ${
              focusedSection === 'registry' ? 'ring-2 ring-[#2563EB] ring-offset-2' : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h3 className="text-sm sm:text-base font-extrabold text-[#111827] flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#1D4ED8]" />
                  <span>② 등기부 PDF 정밀 판독 완료 ({registryLockedItems.length}건)</span>
                </h3>
                <p className="text-xs text-[#475569]">
                  각 항목의 통과·탈락 최종 판정과 등기부 취소선·지분 판독 근거가 준비되었습니다. 누르면 바로 열어보실 수 있습니다.
                </p>
              </div>
              <span className="rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1D4ED8]">
                판독 완료 · 결과 잠금
              </span>
            </div>

            <ul className="space-y-3">
              {primaryRegistryItems.map((item, idx) => {
                const copy = getRegistryLockedCopy(item, dto);
                return (
                  <li
                    key={item.ruleId}
                    data-testid={`mosaic-rule-${item.ruleId}`}
                    className="rounded-[12px] border border-[#CBD5E1] bg-[#F8FAFC] p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="text-xs sm:text-[14px] font-extrabold text-[#0F172A] leading-snug">
                        {idx + 1}. {copy.friendlyTitle}
                      </p>
                      <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#0F172A] px-2.5 py-0.5 text-[10.5px] font-extrabold text-white">
                        <Lock className="h-2.5 w-2.5" />
                        <span>판정 결과 잠금</span>
                      </span>
                    </div>

                    <p className="text-xs text-[#475569] leading-relaxed">
                      {copy.whatWeChecked}
                    </p>

                    <button
                      type="button"
                      data-testid={`mosaic-cta-${item.ruleId}`}
                      onClick={() => triggerPaywallHighlight(copy.friendlyTitle)}
                      className="w-full text-left relative overflow-hidden rounded-[9px] border border-[#CBD5E1] bg-white px-3.5 py-2.5 hover:border-[#0F172A] hover:shadow-xs transition-all cursor-pointer group"
                    >
                      <p
                        aria-hidden="true"
                        className="text-xs text-[#64748B] leading-relaxed select-none blur-[4.5px] truncate"
                      >
                        {copy.placeholderBlur}
                      </p>
                      <div className="absolute inset-0 flex items-center justify-center bg-white/55 group-hover:bg-white/35 backdrop-blur-[1.5px] px-3 transition-colors">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0F172A] bg-white group-hover:bg-[#0F172A] group-hover:text-white px-3 py-1 text-[11px] font-extrabold text-[#0F172A] shadow-xs transition-colors">
                          <Lock className="h-3 w-3 shrink-0" />
                          <span>{copy.ctaLabel}</span>
                          <ArrowRight className="h-3 w-3 shrink-0" />
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}

              {/* 나머지 등기부 항목 통합 잠금 카드 */}
              {remainingRegistryItems.length > 0 && (
                <li
                  data-testid="mosaic-rule-remaining-bundle"
                  className="rounded-[12px] border border-[#CBD5E1] bg-[#F8FAFC] p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-xs sm:text-[14px] font-extrabold text-[#0F172A] leading-snug">
                      {primaryRegistryItems.length + 1}. 필지 분할 · 토지·건물 소유 일치 · 재정비촉진지구 합산 등 나머지 {remainingRegistryItems.length}건
                    </p>
                    <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#0F172A] px-2.5 py-0.5 text-[10.5px] font-extrabold text-white">
                      <Lock className="h-2.5 w-2.5" />
                      <span>{remainingRegistryItems.length}건 결과 잠금</span>
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    {remainingRegistryItems
                      .map((r) => sanitizeDisplayText(r.title))
                      .join(' · ')}{' '}
                    항목까지 등기부 원문 대조를 마쳤습니다.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      triggerPaywallHighlight(
                        `등기부 정밀 판독 ${registryLockedItems.length}건 전체 판정 결과`
                      )
                    }
                    className="w-full text-left relative overflow-hidden rounded-[9px] border border-[#CBD5E1] bg-white px-3.5 py-2.5 hover:border-[#0F172A] transition-all cursor-pointer group"
                  >
                    <p
                      aria-hidden="true"
                      className="text-xs text-[#64748B] select-none blur-[4.5px] truncate"
                    >
                      필지 분할 이력, 토지·건물 소유자 일치 여부, 촉진지구 존치구역 신축 합산 등 나머지 등기부 항목 판정 결과
                    </p>
                    <div className="absolute inset-0 flex items-center justify-center bg-white/55 group-hover:bg-white/35 px-3 transition-colors">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0F172A] bg-white group-hover:bg-[#0F172A] group-hover:text-white px-3 py-1 text-[11px] font-extrabold text-[#0F172A] shadow-xs transition-colors">
                        <Lock className="h-3 w-3 shrink-0" />
                        <span>나머지 {remainingRegistryItems.length}개 등기부 항목 판정 일괄 열기</span>
                        <ArrowRight className="h-3 w-3 shrink-0" />
                      </span>
                    </div>
                  </button>
                </li>
              )}
            </ul>
          </section>

          {/* 4. 섹션 ③: 등기부로 절대 못 잡는 집주인 사각지대 2건 + 방어 도구 4종 */}
          <section
            ref={humanDefenseRef}
            id="section-human-defense"
            data-testid="human-defense-section"
            className={`scroll-mt-24 rounded-[16px] border border-[#FDBA74] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4 transition-all ${
              focusedSection === 'human' ? 'ring-2 ring-[#EA580C] ring-offset-2' : ''
            }`}
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#C2410C]">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>
                    ③ 집주인 사각지대 {humanBlindSpotItems.length}건 (다물권·5년 재당첨) + 계약 현장 방어 도구 4종
                  </span>
                </p>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#FDBA74] bg-[#FFF7ED] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#C2410C]">
                  <UserCheck className="h-3 w-3" />
                  계약 전 필수 방어
                </span>
              </div>
              <p className="text-xs text-[#475569] leading-relaxed">
                등기부에는 이 집 1채만 나옵니다. 집주인(배우자·미혼 자녀 포함)이 <strong className="text-[#111827]">{dto.meta.zoneName}</strong>에 다른 집을 갖고 있으면 입주권이 막히므로, 계약 전 재산세 과세증명서 확인과 계약금 환불 특약이 필수입니다.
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

        {/* 우측 5/12: 시안 A 데스크톱 sticky 결제 카드 (단건 29,000원 1순위 · 모자이크 클릭 연동) */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <PaywallGateCard
            reportId={dto.reportId}
            flaggedCount={totalLockedCount}
            redCount={0}
            propertyLabel={addressLabel}
            registryLockedCount={registryLockedItems.length}
            highlightRequest={paywallHighlight}
          />
        </div>
      </div>
    </div>
  );
}
