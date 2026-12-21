'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  MapPin,
  Share2,
  ShieldAlert,
} from 'lucide-react';
import type { BuildingHubSpec } from '@/lib/external/buildingHub';
import type { VworldParcelInfo } from '@/lib/external/vworld';
import type { ZoneLookupInfo } from '@/lib/external/lookupService';

export interface LookupSuccessData {
  parcel: VworldParcelInfo;
  zone: ZoneLookupInfo | null;
  isUnassignedZone: boolean;
  unassignedZoneNotice: string | null;
  hasRecentUnverifiedDraftInDong: boolean;
  isRoadParcelToheoje: boolean;
  building: BuildingHubSpec | null;
  requiresManualBuildingLedger: boolean;
  manualBuildingLedgerReason: string | null;
  lawSnapshotDate: string;
}

const LAW_LABELS: Record<string, string> = {
  URBAN_REDEV: '도시정비법 (재개발)',
  MOA_TOWN: '소규모주택정비법 (모아타운)',
  PUBLIC_COMPLEX: '공공주택특별법 (도심공공복합)',
  PRIVATE_COMPLEX: '도심복합개발법 (민간복합)',
  PROMOTION_DISTRICT: '도시재정비촉진법 (재정비촉진지구)',
};

const STAGE_LABELS: Record<string, string> = {
  PRE_CANDIDATE: '사전 검토/초기',
  CANDIDATE: '후보지 선정',
  ZONE_DESIGNATED: '정비구역 지정',
  UNION_OR_TRUST: '조합설립·신탁지정',
  CONTRACTOR_SELECTED: '시공사 선정',
  PROJECT_APPROVED: '사업시행인가',
  MGMT_DISPOSAL: '관리처분인가',
};

const BASIS_LABELS: Record<string, string> = {
  GU_RECOMMEND_RETRO: '자치구 추천일 소급 고시',
  BULK_20220128: '서울시 일괄 기준일',
  PUBLIC_20210629: '우선공급기준일',
  INDIVIDUAL_NOTICE: '구역 개별 고시 기준일',
  ZONE_NOTICE: '구역지정 고시일',
};

export default function FreeLookupResultCard({
  data,
  unitName,
}: {
  data: LookupSuccessData;
  unitName: string;
}) {
  const [sharedCopied, setSharedCopied] = useState(false);
  const effectiveUnit = unitName.trim() || data.building?.hoName || '';
  const inspectHref = `/inspect/new?address=${encodeURIComponent(data.parcel.fullAddress)}&unitName=${encodeURIComponent(effectiveUnit)}`;

  // P1 치명 버그 수정: 건축물대장 표제부 미조회 상태 판별
  const isLedgerUnavailable =
    !data.building ||
    data.building.source === 'UNAVAILABLE' ||
    !data.building.approvalDate;

  async function handleShareSummary() {
    const cutoffText = data.zone?.rightsCutoffDate ?? '미고시(소급 주의)';
    const toheojeText = data.zone?.isToheoje
      ? data.zone.toheojeScope === 'ALL'
        ? '토허제 실거주 2년 필수'
        : '사도(도로) 토허제'
      : '전면 토허제 미지정';
    const summaryText = `[물딱지검사기 1차 무료 조회]\n· 대상: ${data.parcel.fullAddress}${effectiveUnit ? ` ${effectiveUnit}` : ''}\n· 구역: ${data.zone?.zoneName ?? '공식 구역 미지정'}\n· 권리산정기준일: ${cutoffText}\n· 토허제: ${toheojeText}\n· 조회 링크: https://jegaebaltester.vercel.app`;

    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: '물딱지검사기 무료 1차 조회 결과',
          text: summaryText,
          url: 'https://jegaebaltester.vercel.app',
        });
        return;
      }
      await navigator.clipboard.writeText(summaryText);
      setSharedCopied(true);
      setTimeout(() => setSharedCopied(false), 2500);
    } catch {
      // 사용자가 공유 창을 닫은 경우 무시
    }
  }

  return (
    <section className="rounded-[14px] border border-[#E2E8F0] bg-white overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      {/* 상단 라이트 인스펙션 헤더 */}
      <div className="border-b border-[#F1F5F9] bg-[#F8FAFC] px-5 py-4 text-[#111827]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#111827] shrink-0" />
            <h2 className="text-base font-extrabold text-[#111827]">
              {data.zone ? data.zone.zoneName : `${data.parcel.fullAddress} (공식 구역 미지정)`}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {data.zone && (
              <span className="inline-flex items-center rounded-full bg-white border border-[#E2E8F0] px-2.5 py-0.5 text-xs font-semibold text-[#334155]">
                {LAW_LABELS[data.zone.projectLaw] ?? data.zone.projectLaw} ·{' '}
                {STAGE_LABELS[data.zone.currentStage] ?? data.zone.currentStage}
              </span>
            )}
            <button
              type="button"
              onClick={() => void handleShareSummary()}
              className="inline-flex items-center gap-1 rounded-full border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#334155] hover:border-[#0F172A] hover:text-[#111827] cursor-pointer"
            >
              {sharedCopied ? (
                <>
                  <Check className="h-3 w-3 text-[#111827]" />
                  요약 복사됨
                </>
              ) : (
                <>
                  <Share2 className="h-3 w-3" />
                  카톡·가족 공유
                </>
              )}
            </button>
          </div>
        </div>
        <p className="mt-1.5 text-xs text-[#64748B] font-mono-num">
          조회 지번: {data.parcel.fullAddress}
          {effectiveUnit ? ` ${effectiveUnit}` : ''} · 지목: {data.parcel.landCategory}
          {data.parcel.totalLandAreaM2 ? ` · 토지면적 ${data.parcel.totalLandAreaM2}㎡` : ''} · PNU{' '}
          {data.parcel.pnu}
        </p>
      </div>

      {/* 경고 배너들 */}
      <div className="divide-y divide-[#F1F5F9]">
        {data.isRoadParcelToheoje && (
          <div className="bg-[#FEF2F2] px-5 py-3 text-xs sm:text-sm text-[#DC2626] flex items-start gap-2.5">
            <ShieldAlert className="h-4 w-4 text-[#DC2626] shrink-0 mt-0.5" />
            <p>
              <strong>사도(지목: 도로) 긴급 경보:</strong> 지목상 도로 필지는 서울시 전역 사도 토지거래허가제 및 도로 지분 쪼개기 현금청산 위험 대상입니다.
            </p>
          </div>
        )}

        {data.isUnassignedZone && data.unassignedZoneNotice && (
          <div className="bg-amber-50 px-5 py-3.5 text-xs sm:text-sm text-amber-950 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">{data.unassignedZoneNotice}</p>
            </div>
            <Link
              href={inspectHref}
              className="inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-[#0F172A] px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 transition-colors shrink-0"
            >
              <span>등기부 17대 항목 바로 검사</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </Link>
          </div>
        )}

        {data.requiresManualBuildingLedger && data.manualBuildingLedgerReason && (
          <div className="bg-orange-50 px-5 py-3 text-xs text-orange-900 flex items-start gap-2">
            <Building2 className="h-4 w-4 text-[#EA580C] shrink-0 mt-0.5" />
            <p>{data.manualBuildingLedgerReason}</p>
          </div>
        )}
      </div>

      {/* 3칸 핵심 스펙 그리드 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-t border-slate-200">
        <div className="p-4 sm:p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Calendar className="h-3.5 w-3.5" />
            권리산정기준일
          </div>
          <p className="text-lg font-extrabold text-slate-900 font-mono-num">
            {data.zone?.rightsCutoffDate ?? '미지정(소급 주의)'}
          </p>
          <p className="text-xs text-slate-500">
            {data.zone?.cutoffBasisType
              ? (BASIS_LABELS[data.zone.cutoffBasisType] ?? data.zone.cutoffBasisType)
              : '서울시보 고시 전 단계'}
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <ShieldAlert className="h-3.5 w-3.5" />
            토지거래허가구역
          </div>
          {data.zone?.isToheoje ? (
            <>
              <p className="text-base font-extrabold text-[#DC2626]">
                {data.zone.toheojeScope === 'ALL'
                  ? '실거주 2년 필수 (전면)'
                  : '도로(사도) 필지 한정'}
              </p>
              <p className="text-xs text-slate-500 font-mono-num">
                {data.zone.toheojeUntil ? `~${data.zone.toheojeUntil} 지정` : '지정 기간 구청 확인'}
              </p>
            </>
          ) : (
            <>
              <p className="text-base font-extrabold text-[#059669]">전면 토허제 미지정</p>
              <p className="text-xs text-slate-500">단, 사도(도로) 필지는 별도 허가 필요</p>
            </>
          )}
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Building2 className="h-3.5 w-3.5" />
            건축HUB 자동 조회
          </div>
          {isLedgerUnavailable ? (
            <>
              <p className="text-sm font-extrabold text-amber-800">
                표제부 미확인
              </p>
              <p className="text-xs font-semibold text-amber-700">
                등기부·건축물대장 교차 필요
              </p>
            </>
          ) : (
            <>
              <p className="text-base font-extrabold text-slate-900 font-mono-num">
                {data.building?.approvalDate} 준공
              </p>
              <p className="text-xs text-slate-600 font-mono-num">
                {data.building?.hasViolationFlag ? (
                  <span className="font-bold text-[#DC2626]">위반건축물 등재</span>
                ) : (
                  <span className="text-[#059669] font-semibold">위반표기 없음</span>
                )}
                {' · '}
                {data.building?.exclusiveAreaM2
                  ? `전용 ${data.building.exclusiveAreaM2}㎡`
                  : data.building?.mainPurposeName ?? '용도 확인'}
                {data.building?.isTopFloor ? ' · 최상층' : ''}
              </p>
            </>
          )}
        </div>
      </div>

      {/* Section 3.2 동적 위험 태그(Dynamic Risk Hook) 조건부 경고 스트립 */}
      {(() => {
        const dynamicHooks: Array<{ level: 'red' | 'amber'; text: string }> = [];
        const mainPurpose = data.building?.mainPurposeName ?? '';
        const isGeunsaeng =
          mainPurpose.includes('근린생활시설') ||
          mainPurpose.includes('근생') ||
          data.building?.exclusiveUsage === 'NEIGHBORHOOD_FACILITY';
        if (isGeunsaeng) {
          dynamicHooks.push({
            level: 'red',
            text: '근린생활시설(근생) 표기 감지: 주거용 무단 변경·입주권 결격 여부를 2단계 등기부·건축물대장 정밀 X-ray로 반드시 대조하세요.',
          });
        }
        if (data.zone?.isToheoje) {
          dynamicHooks.push({
            level: 'amber',
            text: '토허제 실거주 2년 필수 구역: 갭투자(전세 승계) 불가 조건 및 허가 요건 충돌을 2단계에서 점검합니다.',
          });
        }
        const approvalYear = data.building?.approvalDate
          ? Number(data.building.approvalDate.slice(0, 4))
          : null;
        if (approvalYear && (approvalYear <= 2003 || approvalYear >= 2021)) {
          dynamicHooks.push({
            level: 'amber',
            text: '전환·신축 시점 정밀 대조 필요: 서울시 도시정비조례 전환 부칙 및 권리산정기준일 전후 지분 쪼개기 이력을 등기부로 확인하세요.',
          });
        }

        const cueParts: string[] = [];
        if (mainPurpose) cueParts.push(mainPurpose);
        if (data.zone?.isToheoje) cueParts.push('토허제 실거주 2년');
        if (approvalYear) cueParts.push(`${approvalYear}년 준공`);
        const dynamicCueText =
          cueParts.length > 0 ? cueParts.join(' · ') : '건축물대장·구역 기본 정보';

        return (
          <>
            {dynamicHooks.length > 0 && (
              <div className="border-t border-[#E2E8F0] bg-[#FEF2F2]/40 px-5 py-3.5 space-y-2">
                {dynamicHooks.map((hook) => (
                  <div
                    key={hook.text}
                    className={`rounded-[12px] border px-3.5 py-2.5 flex items-start gap-2.5 text-xs sm:text-[13px] font-bold leading-snug ${
                      hook.level === 'red'
                        ? 'border-red-200 bg-[#FEF2F2] text-[#DC2626]'
                        : 'border-amber-200 bg-[#FFFBEB] text-amber-950'
                    }`}
                  >
                    <AlertTriangle
                      className={`h-4 w-4 shrink-0 mt-0.5 ${
                        hook.level === 'red' ? 'text-[#DC2626]' : 'text-[#D97706]'
                      }`}
                    />
                    <span>{hook.text}</span>
                  </div>
                ))}
              </div>
            )}

            {/* 2단계 정밀 X-ray 대기 유도 영역 (라이트 경량화 · NEXT STEP 영문 제거) */}
            <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-5 space-y-3.5">
              <div className="space-y-1 text-xs sm:text-sm">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#111827]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
                  2단계 정밀 X-ray 대기 중
                </p>
                <p className="text-[#334155] leading-relaxed">
                  방금 조회된 <strong className="text-[#111827]">&lsquo;{dynamicCueText}&rsquo;</strong>만으로는 입주권 생존 여부를 확정할 수 없습니다. 등기부 취소선·지분 쪼개기 17대 대조는 <strong className="text-[#111827]">요약까지 무료</strong>로 확인됩니다.
                </p>
              </div>
              <Link
                href={inspectHref}
                className="w-full inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#0F172A] px-5 py-3.5 text-sm sm:text-base font-extrabold text-white hover:bg-slate-800 transition-colors"
              >
                <span>등기부 PDF 올리고 입주권 탈락 사유 무료 확인하기 (1분)</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
            </div>
          </>
        );
      })()}
    </section>
  );
}
