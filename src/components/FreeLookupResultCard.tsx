'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  Loader2,
  Lock,
  MapPin,
  Share2,
  ShieldAlert,
} from 'lucide-react';
import type { BuildingHubSpec, BuildingUnitOption } from '@/lib/external/buildingHub';
import type { VworldParcelInfo } from '@/lib/external/vworld';
import type { ZoneLookupInfo } from '@/lib/external/lookupService';
import { evaluateFreeLookupSignals } from '@/lib/reports/freeLookupSignals';

export interface LookupSuccessData {
  parcel: VworldParcelInfo;
  zone: ZoneLookupInfo | null;
  isUnassignedZone: boolean;
  unassignedZoneNotice: string | null;
  unmappedDongCandidates?: string[];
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
  NON_REDEV: '비정비사업 (입주권 비대상 주의)',
};

const STAGE_LABELS: Record<string, string> = {
  PRE_CANDIDATE: '사전 검토/초기',
  CANDIDATE: '후보지 선정',
  ZONE_DESIGNATED: '정비구역 지정',
  UNION_OR_TRUST: '조합설립·신탁지정',
  CONTRACTOR_SELECTED: '시공사 선정',
  PROJECT_APPROVED: '사업시행계획인가',
  MGMT_DISPOSAL: '관리처분인가',
};

const BASIS_LABELS: Record<string, string> = {
  GU_RECOMMEND_RETRO: '자치구 추천일 소급 고시',
  BULK_20220128: '서울시 일괄 기준일',
  PUBLIC_20210629: '우선공급기준일',
  INDIVIDUAL_NOTICE: '구역 개별 고시 기준일',
  ZONE_NOTICE: '구역지정 고시일',
};

function resolveZoneStageBadge(zone: ZoneLookupInfo): string {
  if (zone.zoneName.includes('상도15') && zone.currentStage === 'PROJECT_APPROVED') {
    return '사업시행계획인가(공람) 단계 · 신탁방식';
  }
  return STAGE_LABELS[zone.currentStage] ?? zone.currentStage;
}

function applySelectedUnitToBuilding(
  base: BuildingHubSpec,
  unit: BuildingUnitOption
): BuildingHubSpec {
  const resolvedPurpose = unit.mainPurposeName || base.buildingMainPurposeName || '용도 확인 필요';
  const isTopFloor = Boolean(
    base.groundFloorCount && unit.floorNo && unit.floorNo >= base.groundFloorCount
  );

  return {
    ...base,
    dongName: unit.dongName,
    hoName: unit.hoName,
    mainPurposeName: resolvedPurpose,
    exclusiveUsage: unit.exclusiveUsage,
    exclusiveAreaM2: unit.exclusiveAreaM2,
    unitFloorNo: unit.floorNo,
    isTopFloor,
    hasViolationFlag: unit.hasViolationFlag,
    requiresUnitSelection: false,
  };
}

export default function FreeLookupResultCard({
  data,
  unitName,
}: {
  data: LookupSuccessData;
  unitName: string;
}) {
  const [liveData, setLiveData] = useState<LookupSuccessData>(data);
  const [selectedUnitKey, setSelectedUnitKey] = useState<string>(() => {
    if (!data.building || data.building.requiresUnitSelection) return '';
    const matched = data.building.availableUnits?.find(
      (u) =>
        u.hoName === data.building?.hoName &&
        (u.dongName ?? null) === (data.building?.dongName ?? null)
    );
    return matched?.key ?? '';
  });
  const [inlineUnitInput, setInlineUnitInput] = useState('');
  const [inlineLoading, setInlineLoading] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [sharedCopied, setSharedCopied] = useState(false);

  const baseBuilding = liveData.building;
  const availableUnits = baseBuilding?.availableUnits ?? [];
  const selectedUnitOption =
    availableUnits.find((u) => u.key === selectedUnitKey) ?? null;

  const activeBuilding: BuildingHubSpec | null =
    baseBuilding && selectedUnitOption
      ? applySelectedUnitToBuilding(baseBuilding, selectedUnitOption)
      : baseBuilding;

  // 건축물대장 표제부 미조회 상태 판별
  const isLedgerUnavailable =
    !activeBuilding ||
    activeBuilding.source === 'UNAVAILABLE' ||
    !activeBuilding.approvalDate;

  // 집합건축물에서 호수 미선택(전유부 잠금) 상태
  const isCollective = Boolean(!isLedgerUnavailable && activeBuilding?.isCollectiveBuilding);
  const isUnitLocked = Boolean(isCollective && activeBuilding?.requiresUnitSelection);

  // 대표 호수 fallback 전면 금지: 호수 미선택 상태에서는 지번 뒤에 임의 호수를 절대 붙이지 않음
  const effectiveUnit = isUnitLocked
    ? ''
    : selectedUnitOption?.label ||
      (activeBuilding?.hoName
        ? activeBuilding.dongName && !activeBuilding.hoName.includes(activeBuilding.dongName)
          ? `${activeBuilding.dongName} ${activeBuilding.hoName}`
          : activeBuilding.hoName
        : unitName.trim());

  const inspectHref = `/inspect/new?address=${encodeURIComponent(liveData.parcel.fullAddress)}&unitName=${encodeURIComponent(effectiveUnit)}`;

  // 준공일 > 권리산정기준일 자동 날짜 비교 및 이상 신호 판별
  const signals = evaluateFreeLookupSignals({
    zone: liveData.zone,
    building: isLedgerUnavailable ? null : activeBuilding,
    isRoadParcelToheoje: liveData.isRoadParcelToheoje,
    isUnassignedZone: liveData.isUnassignedZone,
  });

  const approvalYear = signals.approvalIso ? Number(signals.approvalIso.slice(0, 4)) : null;
  const cueParts: string[] = [];
  if (!isUnitLocked && activeBuilding?.mainPurposeName) {
    cueParts.push(activeBuilding.mainPurposeName);
  }
  if (liveData.zone?.isToheoje) cueParts.push('토허제 실거주 2년');
  if (approvalYear) cueParts.push(`${approvalYear}년 준공`);
  const dynamicCueText =
    cueParts.length > 0 ? cueParts.join(' · ') : '건축물대장·구역 기본 정보';

  async function handleInlineUnitSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = inlineUnitInput.trim();
    if (!cleaned) {
      setInlineError('확인할 동·호수를 입력해 주세요 (예: 201호).');
      return;
    }
    setInlineError(null);
    setInlineLoading(true);
    try {
      const res = await fetch('/api/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address: liveData.parcel.fullAddress,
          unitName: cleaned,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setInlineError(json.message ?? '호수 조회에 실패했습니다.');
        return;
      }
      const next = json as LookupSuccessData;
      setLiveData(next);
      if (next.building && !next.building.requiresUnitSelection) {
        const matched = next.building.availableUnits?.find(
          (u) => u.hoName === next.building?.hoName
        );
        if (matched) setSelectedUnitKey(matched.key);
      } else {
        setInlineError(
          `입력하신 '${cleaned}'에 해당하는 전유부 정보를 건축물대장에서 찾지 못했습니다. 정확한 호수(예: 101호)를 확인하거나 다음 단계에서 등기부·건축물대장 PDF를 올려주세요.`
        );
      }
    } catch {
      setInlineError('네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setInlineLoading(false);
    }
  }

  async function handleShareSummary() {
    const cutoffText = liveData.zone?.rightsCutoffDate ?? '미고시(소급 확인 필요)';
    const toheojeText = liveData.zone?.isToheoje
      ? liveData.zone.toheojeScope === 'ALL'
        ? '토허제 실거주 2년 필수'
        : '사도(도로) 토허제'
      : '전면 토허제 미지정';
    const summaryText = `[물딱지검사기 1차 무료 조회]\n· 대상: ${liveData.parcel.fullAddress}${effectiveUnit ? ` ${effectiveUnit}` : ''}\n· 구역: ${liveData.zone?.zoneName ?? '공식 구역 미지정'}\n· 권리산정기준일: ${cutoffText}\n· 토허제: ${toheojeText}\n· 조회 링크: https://jegaebaltester.vercel.app`;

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
              {liveData.zone
                ? liveData.zone.zoneName
                : `${liveData.parcel.fullAddress} (공식 구역 미지정)`}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {liveData.zone && (
              <span className="inline-flex items-center rounded-full bg-white border border-[#E2E8F0] px-2.5 py-0.5 text-xs font-semibold text-[#334155]">
                {LAW_LABELS[liveData.zone.projectLaw] ?? liveData.zone.projectLaw} ·{' '}
                {resolveZoneStageBadge(liveData.zone)}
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
          조회 지번: {liveData.parcel.fullAddress}
          {effectiveUnit ? ` ${effectiveUnit}` : ''} · 지목: {liveData.parcel.landCategory}
          {liveData.parcel.totalLandAreaM2 ? ` · 토지면적 ${liveData.parcel.totalLandAreaM2}㎡` : ''} · PNU{' '}
          {liveData.parcel.pnu}
        </p>
      </div>

      {/* 최상단 빨간 이상 신호 배너 (준공일 > 기준일 · 근생 감지 · 사도) */}
      {(signals.topRedBanners.length > 0 || liveData.isRoadParcelToheoje) && (
        <div className="border-b border-[#FCA5A5] bg-[#FEF2F2]/60 px-5 py-3.5 space-y-2">
          {signals.topRedBanners.map((banner) => (
            <div
              key={banner.id}
              role="alert"
              className="rounded-[12px] border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-3 flex items-start gap-2.5 text-xs sm:text-[13px] font-bold text-[#DC2626] leading-relaxed"
            >
              <span className="mt-1.5 h-2 w-2 rounded-full bg-[#DC2626] shrink-0" />
              <span>{banner.text}</span>
            </div>
          ))}
          {liveData.isRoadParcelToheoje && (
            <div
              role="alert"
              className="rounded-[12px] border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-3 flex items-start gap-2.5 text-xs sm:text-[13px] font-bold text-[#DC2626] leading-relaxed"
            >
              <span className="mt-1.5 h-2 w-2 rounded-full bg-[#DC2626] shrink-0" />
              <span>
                사도(지목: 도로) 긴급 경보: 지목상 도로 필지는 서울시 전역 사도 토지거래허가제 및 도로 지분 쪼개기 현금청산 대상입니다.
              </span>
            </div>
          )}
        </div>
      )}

      {/* 집합건물 호수 미선택 시: 근생 혼재 주의 배지 + 실제 동·호수 선택 드롭다운 (잠금 항목 바로 위) */}
      {isCollective && isUnitLocked && (
        <div
          data-testid="unit-selector-panel"
          className="border-b border-amber-200 bg-[#FFFBEB] px-5 py-4 space-y-3"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#111827]">
              <Lock className="h-3 w-3 text-[#D97706]" />
              집합건물 전유부 확인 필요
            </span>
            {activeBuilding?.hasMixedGeunsaeng && (
              <span
                data-testid="mixed-geunsaeng-badge"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#FCA5A5] bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-bold text-[#DC2626]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                이 건물 내 근린생활시설 혼재 감지 · 내 호수 선택 필수
              </span>
            )}
          </div>

          <p className="text-xs sm:text-[13px] font-medium text-[#334155] leading-relaxed">
            같은 건물이라도 층·호수에 따라 근린생활시설(현금청산)과 주택이 섞여 있을 수 있습니다. 내 호수를 선택하면 개별 용도와 면적이 바로 열립니다.
          </p>

          {availableUnits.length > 0 ? (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="relative flex-1 max-w-sm">
                <label htmlFor="free-lookup-unit-select" className="sr-only">
                  내 동·호수 선택
                </label>
                <select
                  id="free-lookup-unit-select"
                  value={selectedUnitKey}
                  onChange={(e) => setSelectedUnitKey(e.target.value)}
                  className="w-full appearance-none rounded-[10px] border-[1.5px] border-[#0F172A] bg-white py-2.5 pl-3.5 pr-9 text-sm font-bold text-[#111827] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#0F172A]/20 cursor-pointer font-mono-num"
                >
                  <option value="">
                    내 호수 선택하기 (총 {availableUnits.length}개 호수 조회됨)
                  </option>
                  {availableUnits.map((unit) => (
                    <option key={unit.key} value={unit.key}>
                      {unit.label}
                      {unit.floorNo !== null
                        ? ` (${unit.floorNo < 0 ? `지하${Math.abs(unit.floorNo)}` : `${unit.floorNo}`}층)`
                        : ''}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#111827]" />
              </div>
              <span className="text-[11.5px] font-medium text-[#64748B]">
                탭 한 번으로 전유부 용도·면적 즉시 열람
              </span>
            </div>
          ) : (
            <form onSubmit={handleInlineUnitSubmit} className="space-y-2">
              <div className="flex items-center gap-2 max-w-sm">
                <label htmlFor="inline-unit-input" className="sr-only">
                  확인할 동·호수 입력
                </label>
                <input
                  id="inline-unit-input"
                  type="text"
                  value={inlineUnitInput}
                  onChange={(e) => setInlineUnitInput(e.target.value)}
                  placeholder="예: 201호 입력"
                  className="flex-1 rounded-[10px] border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#94A3B8] focus:border-[#0F172A] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={inlineLoading}
                  className="inline-flex items-center gap-1 rounded-[10px] bg-[#0F172A] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer shrink-0"
                >
                  {inlineLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  <span>확인</span>
                </button>
              </div>
              {inlineError && (
                <p className="text-xs font-medium text-[#DC2626]">{inlineError}</p>
              )}
            </form>
          )}
        </div>
      )}

      {/* 미지정 구역·수동 대장 안내 배너 */}
      {(liveData.isUnassignedZone || liveData.requiresManualBuildingLedger) && (
        <div className="divide-y divide-[#F1F5F9]">
          {liveData.isUnassignedZone && liveData.unassignedZoneNotice && (
            <div className="bg-amber-50 px-5 py-3.5 text-xs sm:text-sm text-amber-950 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">{liveData.unassignedZoneNotice}</p>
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

          {liveData.requiresManualBuildingLedger && liveData.manualBuildingLedgerReason && (
            <div className="bg-orange-50 px-5 py-3 text-xs text-orange-900 flex items-start gap-2">
              <Building2 className="h-4 w-4 text-[#EA580C] shrink-0 mt-0.5" />
              <p>{liveData.manualBuildingLedgerReason}</p>
            </div>
          )}
        </div>
      )}

      {/* 3칸 핵심 스펙 그리드 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-t border-slate-200">
        <div className="p-4 sm:p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Calendar className="h-3.5 w-3.5" />
            권리산정기준일
          </div>
          <p className="text-lg font-extrabold text-slate-900 font-mono-num">
            {liveData.zone?.rightsCutoffDate ?? '미지정(소급 확인 필요)'}
          </p>
          <p className="text-xs text-slate-500">
            {liveData.zone?.cutoffBasisType
              ? (BASIS_LABELS[liveData.zone.cutoffBasisType] ?? liveData.zone.cutoffBasisType)
              : '서울시보 고시 전 단계'}
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <ShieldAlert className="h-3.5 w-3.5" />
            토지거래허가구역
          </div>
          {liveData.zone?.isToheoje ? (
            <>
              <p className="text-base font-extrabold text-[#DC2626]">
                {liveData.zone.toheojeScope === 'ALL'
                  ? '실거주 2년 필수 (전면)'
                  : '도로(사도) 필지 한정'}
              </p>
              <p className="text-xs text-slate-500 font-mono-num">
                {liveData.zone.toheojeUntil
                  ? `~${liveData.zone.toheojeUntil} 지정`
                  : '지정 구역 · 만료일 최신 고시 확인 필요'}
              </p>
            </>
          ) : (
            <>
              <p className="text-base font-extrabold text-[#334155]">전면 토허제 미지정</p>
              <p className="text-xs text-slate-500">단, 사도(도로) 필지는 별도 허가 필요</p>
            </>
          )}
        </div>

        <div className="p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Building2 className="h-3.5 w-3.5" />
              건축HUB 자동 조회
            </div>
            {isCollective && !isUnitLocked && availableUnits.length > 1 && (
              <select
                aria-label="다른 호수 변경"
                value={selectedUnitKey}
                onChange={(e) => setSelectedUnitKey(e.target.value)}
                className="rounded-md border border-[#CBD5E1] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#334155] focus:border-[#0F172A] focus:outline-none cursor-pointer font-mono-num"
              >
                {availableUnits.map((unit) => (
                  <option key={unit.key} value={unit.key}>
                    {unit.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          {isLedgerUnavailable ? (
            <>
              <p className="text-sm font-extrabold text-amber-800">표제부 미확인</p>
              <p className="text-xs font-semibold text-amber-700">
                등기부·건축물대장 교차 필요
              </p>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-1.5">
                <p
                  className={`text-base font-extrabold font-mono-num ${
                    signals.isApprovalAfterCutoff ? 'text-[#DC2626]' : 'text-slate-900'
                  }`}
                >
                  {activeBuilding?.approvalDate} 준공
                </p>
                {signals.isApprovalAfterCutoff && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#FCA5A5] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-bold text-[#DC2626] whitespace-nowrap">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                    기준일 이후 준공
                  </span>
                )}
              </div>

              {isUnitLocked ? (
                <div
                  data-testid="unit-locked-details"
                  className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2 space-y-1 text-[11.5px] text-[#475569]"
                >
                  <p className="flex items-center gap-1 font-bold text-[#111827]">
                    <Lock className="h-3 w-3 text-[#64748B]" />
                    <span>전유부 용도·전용면적·호수별 위반 표기</span>
                  </p>
                  <p className="font-semibold text-[#D97706]">호수 선택 시 즉시 확인</p>
                </div>
              ) : (
                <p className="text-xs text-[#64748B] font-mono-num leading-relaxed">
                  {activeBuilding?.hasViolationFlag ? (
                    <span className="font-bold text-[#DC2626]">위반건축물 등재</span>
                  ) : (
                    <span className="text-[#64748B] font-medium">위반표기 없음</span>
                  )}
                  {' · '}
                  <span
                    className={
                      signals.isGeunsaeng
                        ? 'font-bold text-[#DC2626]'
                        : 'font-semibold text-[#334155]'
                    }
                  >
                    {activeBuilding?.mainPurposeName || '용도 확인'}
                  </span>
                  {activeBuilding?.exclusiveAreaM2
                    ? ` · 전용 ${activeBuilding.exclusiveAreaM2}㎡`
                    : activeBuilding?.totalFloorAreaM2
                      ? ` · 연면적 ${activeBuilding.totalFloorAreaM2.toLocaleString()}㎡`
                      : ''}
                  {activeBuilding?.isTopFloor ? ' · 최상층' : ''}
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {/* 보조 유의 안내 스트립 (토허제 실거주 · 전환/소급 확인) */}
      {signals.amberNotices.length > 0 && (
        <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5 space-y-2">
          {signals.amberNotices.map((notice) => (
            <div
              key={notice.id}
              className="rounded-[12px] border border-amber-200 bg-[#FFFBEB] px-3.5 py-2.5 flex items-start gap-2.5 text-xs sm:text-[13px] font-bold text-amber-950 leading-snug"
            >
              <AlertTriangle className="h-4 w-4 text-[#D97706] shrink-0 mt-0.5" />
              <span>{notice.text}</span>
            </div>
          ))}
        </div>
      )}

      {/* 2단계 정밀 X-ray 전환 영역 (빨간 신호 포착 시 단건 + 3건 60일 패스 이중 전환) */}
      {signals.hasRedSignal ? (
        <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-5 space-y-3.5">
          <div className="space-y-1 text-xs sm:text-sm">
            <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#DC2626]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
              2단계 정밀 X-ray로 최종 확인하세요
            </p>
            <p className="text-[#334155] leading-relaxed">
              방금 포착된 이상 신호의 예외 가능성과 등기부 숨은 함정 16개, 계약서 방어 특약까지 1분 만에 확인합니다.
            </p>
          </div>

          <Link
            href={inspectHref}
            className="w-full inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#0F172A] px-5 py-3.5 text-sm sm:text-base font-extrabold text-white hover:bg-slate-800 transition-colors"
          >
            <span>이 집 등기부로 예외 가능성·17대 함정 확인하기 (1분)</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </Link>

          <div className="rounded-[10px] border border-[#E2E8F0] bg-white px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
            <p className="text-[#475569] leading-snug">
              이 집을 거르시더라도 다음 후보 빌라가 안전한지 모릅니다. 임장 후보 3채를 한 번에 비교해 걸러내세요 →
            </p>
            <Link
              href="/#pricing"
              className="inline-flex items-center gap-1 font-extrabold text-[#111827] underline underline-offset-4 hover:text-[#DC2626] transition-colors shrink-0 whitespace-nowrap font-mono-num"
            >
              3건 60일 패스 보기 (건당 19,667원)
            </Link>
          </div>
        </div>
      ) : (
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
      )}
    </section>
  );
}
