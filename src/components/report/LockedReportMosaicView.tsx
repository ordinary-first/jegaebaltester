'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileCheck2,
  Lock,
  MessageCircle,
  PhoneCall,
  Scale,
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
import PaywallGateCard from '@/components/PaywallGateCard';
import XrayTimelinePreview from '@/components/xray/XrayTimelinePreview';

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
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-bold whitespace-nowrap ${meta.pillClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${meta.dotColor}`} />
      <span>{label ?? meta.shortLabel}</span>
    </span>
  );
}

/**
 * 모자이크(블러) 영역에 표시되는 서버 무관 더미 텍스트.
 * 실제 판정 근거(summary·actionGuide·날짜·취소선)는 서버에서 내려오지 않으므로 F12로도 유출 불가.
 */
function getMosaicPlaceholderText(item: LockedRulePreviewItem): string {
  if (item.isHumanBlindSpot) {
    return '등기부등본 PDF 자동화만으로는 확인할 수 없는 인적 사항 항목입니다. 계약 전 매도인·배우자 서류 요청 카톡과 구청·조합 확인 절차, 계약서 해제 방어 특약 문구가 잠금 해제 시 즉시 제공됩니다.';
  }
  if (item.severity === 'RED') {
    return '제출하신 등기부등본 취소선(말소) 이력과 서울시보 고시 기준일 및 건축물대장 원문을 대조한 결과 핵심 결격 사유가 검출되었습니다. 상세 날짜 대조표와 가계약 보류·구청 확인 대본이 여기에 표시됩니다.';
  }
  if (item.severity === 'ORANGE') {
    return '공부상 경계 조건 또는 추가 현장 확인이 필요한 사유가 감지되었습니다. 관할 구청 주거정비과 및 조합 사무실에 예/아니오로 확답받는 30초 질문 대본과 필수 서류 목록이 여기에 표시됩니다.';
  }
  return '해당 항목의 공부 대조 수치, 적용 법령 조항, 매수 전 유의사항 및 계약서 특약 반영 포인트가 잠금 해제 즉시 상세히 표시됩니다.';
}

function getMosaicLockLabel(item: LockedRulePreviewItem): string {
  if (item.isHumanBlindSpot) {
    return '등기부 자동화 불가 · 요청 카톡·과세증명서 확인법·방어 특약 잠금됨';
  }
  if (item.severity === 'RED') {
    return '상세 탈락 근거 · 등기부 취소선 판독 · 대응 특약 잠금됨';
  }
  return '상세 대조 근거 · 구청/조합 확인 대본 잠금됨';
}

interface LockedReportMosaicViewProps {
  dto: LockedReportDTO;
  /** true이면 /lookup 페이지 내부에 인라인 확장으로 렌더링 (외부 래퍼·상단 뒤로가기 생략) */
  inline?: boolean;
}

export default function LockedReportMosaicView({
  dto,
  inline = false,
}: LockedReportMosaicViewProps) {
  const [showClearItems, setShowClearItems] = useState(false);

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

  const allItems = dto.lockedRuleItems ?? [];
  const flaggedItems = allItems.filter((item) => item.severity !== 'PASS');
  const clearItems = allItems.filter((item) => item.severity === 'PASS');

  return (
    <div className={inline ? 'space-y-5' : 'space-y-5'}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 좌측 60% (7/12): 종합 요약 + 17대 항목별 판정 & 모자이크 + 인적 사항 방어 키트 미리보기 */}
        <div className="lg:col-span-7 space-y-5">
          {/* 1. 종합 판정 요약 카드 */}
          <section
            data-testid="locked-mosaic-summary"
            className="rounded-[16px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_2px_8px_rgba(15,23,42,0.05)] space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3.5">
              <div className="space-y-0.5">
                <p className="text-[11px] font-extrabold text-[#047857]">
                  등기부·공부 17대 자동 진단 완료 (무료 요약)
                </p>
                <p className="text-xs font-semibold text-[#475569]">
                  {dto.meta.address} {dto.meta.unitName ?? ''} · {dto.meta.zoneName}
                </p>
              </div>
              <StatusBadgePill status={verdictMeta.status} label={verdictMeta.badge} />
            </div>

            <h2 className="text-[18px] sm:text-[20px] font-extrabold leading-snug text-[#111827]">
              {verdictMeta.headline}
            </h2>

            {/* 4칸 행동 판정 요약 */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono-num">
              <div className="rounded-[12px] border border-[#FCA5A5] bg-[#FEF2F2]/70 p-3 text-center">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#DC2626]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                  탈락 사유
                </div>
                <p className="mt-1 text-xl sm:text-2xl font-extrabold text-[#DC2626]">
                  {disqualifiedCount}
                </p>
              </div>
              <div className="rounded-[12px] border border-[#FCD34D] bg-[#FFFBEB]/80 p-3 text-center">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#B45309]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
                  현장 확인
                </div>
                <p className="mt-1 text-xl sm:text-2xl font-extrabold text-[#B45309]">
                  {fieldVerifyCount}
                </p>
              </div>
              <div className="rounded-[12px] border border-[#CBD5E1] bg-[#F1F5F9]/80 p-3 text-center">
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
                  <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
                  공부 결격 없음
                </div>
                <p className="mt-1 text-xl sm:text-2xl font-extrabold text-[#111827]">
                  {clearCount}
                </p>
              </div>
            </div>

            {inline && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11.5px] text-[#64748B]">
                <span className="font-mono-num">
                  리포트 번호 #{dto.reportId.slice(0, 8)} · 기준 스냅샷 {dto.meta.lawSnapshotDate}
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

          {/* 2. 17대 항목별 판정 목록 + 상세 판정 근거 모자이크(블러) 티저 */}
          <section
            data-testid="locked-mosaic-rule-list"
            className="rounded-[16px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h3 className="text-sm sm:text-base font-extrabold text-[#111827]">
                  17대 법령 항목별 진단 결과 · 상세 근거 모자이크
                </h3>
                <p className="text-xs text-[#475569]">
                  항목별 통과·주의·탈락 판정은 무료로 바로 확인하시고, 상세 판정 증거와 대응 대본은 결제 후 열람됩니다.
                </p>
              </div>
              <span className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-bold text-[#475569] font-mono-num">
                확인 필요 {flaggedItems.length}건 · 결격 없음 {clearItems.length}건
              </span>
            </div>

            {/* 2-A. 위험·확인 필요 항목 (즉시 펼침 + 항목별 상세 근거 모자이크) */}
            {flaggedItems.length > 0 ? (
              <ul className="space-y-3">
                {flaggedItems.map((item) => {
                  const status = mapSeverityToStatus(item.severity, item.ruleId);
                  return (
                    <li
                      key={item.ruleId}
                      data-testid={`mosaic-rule-${item.ruleId}`}
                      className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadgePill status={status} />
                        {item.isHumanBlindSpot && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#FDBA74] bg-[#FFF7ED] px-2 py-0.5 text-[10.5px] font-extrabold text-[#C2410C]">
                            <UserCheck className="h-3 w-3" />
                            자동화 확인 불가 · 인적 사항
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white px-2.5 py-0.5 text-[10.5px] font-medium text-[#475569]">
                          <Scale className="h-3 w-3 text-[#64748B]" />
                          {sanitizeDisplayText(item.lawRef)}
                        </span>
                      </div>

                      <p className="text-sm font-extrabold text-[#111827] leading-snug">
                        {sanitizeDisplayText(item.title)}
                      </p>

                      {/* 모자이크(블러) 잠금 박스 — 실제 판정 데이터 미포함 더미 블러 */}
                      <div className="relative overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-white px-3.5 py-3">
                        <p
                          aria-hidden="true"
                          className="text-xs text-[#64748B] leading-relaxed select-none blur-[5px]"
                        >
                          {getMosaicPlaceholderText(item)}
                        </p>
                        <div className="absolute inset-0 flex items-center justify-center bg-white/55 backdrop-blur-[2px] px-3">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-white px-3 py-1 text-[11px] font-bold text-[#111827] shadow-xs text-center">
                            <Lock className="h-3 w-3 text-[#475569] shrink-0" />
                            <span>{getMosaicLockLabel(item)}</span>
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="rounded-[12px] border border-[#A7F3D0] bg-[#ECFDF5] p-4 flex items-start gap-2.5 text-xs text-[#065F46]">
                <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
                <p className="font-semibold leading-relaxed">
                  제출하신 등기부·공부 기준 17대 항목에서 즉시 탈락 사유가 감지되지 않았습니다. 단, 아래 등기부로 확인 불가한 인적 사항(집주인 다물권 등)은 계약 전 현장 확인서로 반드시 막아야 합니다.
                </p>
              </div>
            )}

            {/* 2-B. 공부 결격 없음(PASS) 항목 접힘/펼침 목록 */}
            {clearItems.length > 0 && (
              <div className="rounded-[12px] border border-[#E2E8F0] bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowClearItems((v) => !v)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left bg-[#F8FAFC] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-extrabold text-[#334155]">
                    <CheckCircle2 className="h-4 w-4 text-[#059669]" />
                    <span>공부 결격 없음(통과) 항목 {clearItems.length}건 모두 보기</span>
                  </span>
                  {showClearItems ? (
                    <ChevronUp className="h-4 w-4 text-[#475569]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#475569]" />
                  )}
                </button>

                {showClearItems && (
                  <ul className="divide-y divide-[#F1F5F9] px-4 py-1">
                    {clearItems.map((item) => (
                      <li
                        key={item.ruleId}
                        className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <p className="font-bold text-[#111827]">
                            {sanitizeDisplayText(item.title)}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {sanitizeDisplayText(item.lawRef)}
                          </p>
                        </div>
                        <StatusBadgePill status="CLEAR" label="결격 없음" />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>

          {/* 3. 인적 사항 사각지대 솔직 안내 + 결제 시 열리는 현장 방어 무기 4종 모자이크 */}
          <section className="rounded-[16px] border border-[#FED7AA] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#C2410C]">
                  <ShieldAlert className="h-4 w-4" />
                  <span>등기부 자동화로 절대 확인할 수 없는 인적 사항 방어 키트 (결제 시 즉시 제공)</span>
                </p>
                <p className="text-xs text-[#475569] leading-relaxed">
                  <strong className="text-[#111827]">집주인이 같은 구역에 숨겨둔 다른 집(다물권자), 배우자·미혼 자녀 보유분, 전 소유자 분양신청 여부</strong>는 어떤 자동화 프로그램도 등기부만으로 알 수 없습니다. 결제 해제 시 계약 현장에서 바로 써먹는 4종 실전 시나리오를 이 집 맞춤으로 열어드립니다.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2">
                <p className="font-extrabold text-[#111827] flex items-center gap-1.5">
                  <MessageCircle className="h-3.5 w-3.5 text-[#0F172A]" />
                  <span>중개사 카톡 요청 3톤 · 거짓말 탐지기</span>
                </p>
                <div className="relative overflow-hidden rounded-lg border border-[#E2E8F0] bg-white p-2.5">
                  <p aria-hidden="true" className="text-[11px] text-[#64748B] select-none blur-[4px] leading-relaxed">
                    소장님, 이 매물 계약 전 매도인·배우자 지방세 세목별 과세증명서(재산세)와 안전 특약 확인이 가능할까요? 거부 멘트별 반박 시나리오 4종 포함.
                  </p>
                  <div className="absolute inset-0 flex items-center justify-center bg-white/50">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#CBD5E1] px-2.5 py-0.5 text-[10px] font-bold text-[#111827]">
                      <Lock className="h-2.5 w-2.5" />
                      순한맛·표준·단호한맛 3종
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2">
                <p className="font-extrabold text-[#111827] flex items-center gap-1.5">
                  <PhoneCall className="h-3.5 w-3.5 text-[#0F172A]" />
                  <span>조합 사무실 · 관할 구청 30초 전화 대본</span>
                </p>
                <div className="relative overflow-hidden rounded-lg border border-[#E2E8F0] bg-white p-2.5">
                  <p aria-hidden="true" className="text-[11px] text-[#64748B] select-none blur-[4px] leading-relaxed">
                    안녕하세요, 지번 기준 권리산정기준일 적용 및 전 소유자 분양신청·다물권 합산 여부를 예/아니오로 확인하는 3단계 질문 순서 대본입니다.
                  </p>
                  <div className="absolute inset-0 flex items-center justify-center bg-white/50">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#CBD5E1] px-2.5 py-0.5 text-[10px] font-bold text-[#111827]">
                      <Lock className="h-2.5 w-2.5" />
                      3단계 확답 질문 대본
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2">
                <p className="font-extrabold text-[#111827] flex items-center gap-1.5">
                  <FileCheck2 className="h-3.5 w-3.5 text-[#0F172A]" />
                  <span>계약서 복붙 방어 특약 문구</span>
                </p>
                <div className="relative overflow-hidden rounded-lg border border-[#E2E8F0] bg-white p-2.5">
                  <p aria-hidden="true" className="text-[11px] text-[#64748B] select-none blur-[4px] leading-relaxed">
                    제1특약: 매도인 다물권·기준일 위반 등으로 단독 입주권 미부여 확인 시 매수인은 계약을 해제하고 계약금 전액을 즉시 반환받는다.
                  </p>
                  <div className="absolute inset-0 flex items-center justify-center bg-white/50">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#CBD5E1] px-2.5 py-0.5 text-[10px] font-bold text-[#111827]">
                      <Lock className="h-2.5 w-2.5" />
                      원클릭 복붙 특약 조항
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2">
                <p className="font-extrabold text-[#111827] flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-[#0F172A]" />
                  <span>매도인 사실확인서 A4 PDF · 기준일 타임라인</span>
                </p>
                <div className="relative overflow-hidden rounded-lg border border-[#E2E8F0] bg-white p-2.5">
                  <p aria-hidden="true" className="text-[11px] text-[#64748B] select-none blur-[4px] leading-relaxed">
                    도시정비법 제122조 기반 매도인 서명용 사실확인서 A4 2장 출력본과 이 집의 4시점 기준일 타임라인 대조표가 함께 제공됩니다.
                  </p>
                  <div className="absolute inset-0 flex items-center justify-center bg-white/50">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#CBD5E1] px-2.5 py-0.5 text-[10px] font-bold text-[#111827]">
                      <Lock className="h-2.5 w-2.5" />
                      A4 인쇄용 서명 확인서
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div aria-hidden="true" className="select-none pointer-events-none pt-1">
              <XrayTimelinePreview
                cutoffDate="YYYY.MM.DD"
                cutoffLabel="구역 권리산정기준일"
                eventDate="YYYY.MM.DD"
                eventLabel="대상 물건 등기·준공일"
                deltaBadge="시점 자동 대조"
                lawChip="17대 법령 · 서울시보 기준"
                theme="light"
                compact
              />
            </div>

            <div className="flex justify-end">
              <Link
                href="/sample-report"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#111827] hover:text-[#475569] underline underline-offset-4"
              >
                <span>유료 잠금 해제 시 화면 예시 (100% 공개 샘플 보기)</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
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
  );
}
