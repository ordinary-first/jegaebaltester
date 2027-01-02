'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  ExternalLink,
  FileSearch,
  GitBranch,
  Loader2,
  Lock,
  MapPin,
  Share2,
  ShieldAlert,
} from 'lucide-react';
import type { BuildingHubSpec, BuildingUnitOption } from '@/lib/external/buildingHub';
import type { VworldParcelInfo } from '@/lib/external/vworld';
import type { ZoneLookupInfo } from '@/lib/external/lookupService';
import {
  buildSeoulCleanupSearchUrl,
  evaluateCutoffBuildingComparison,
  evaluateFreeLookupSignals,
  evaluateTransferStageContext,
  getFriendlyProjectName,
} from '@/lib/reports/freeLookupSignals';
import { TOHEOJE_MIN_AREA_M2 } from '@/lib/rules/constants';
import { isRoadLandCategory } from '@/lib/rules/policies';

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

const BASIS_LABELS: Record<string, string> = {
  GU_RECOMMEND_RETRO: '자치구 추천일 소급 고시',
  BULK_20220128: '서울시 일괄 기준일',
  PUBLIC_20210629: '우선공급기준일',
  INDIVIDUAL_NOTICE: '구역 개별 고시 기준일',
  ZONE_NOTICE: '구역지정 고시일',
};

interface ZoneStatusBannerMeta {
  badgeText: string;
  summaryText: string;
  badgeClassName: string;
  dotClassName: string;
}

function resolveZoneStatusMeta(data: LookupSuccessData): ZoneStatusBannerMeta {
  const zone = data.zone;
  if (!zone || data.isUnassignedZone) {
    return {
      badgeText: '정비구역 미지정 (일반 주택지)',
      summaryText:
        '서울시 공식 정비구역 도면 기준 현재 지정된 재개발·모아타운 구역 밖입니다.',
      badgeClassName: 'bg-[#F1F5F9] text-[#334155] border border-[#CBD5E1]',
      dotClassName: 'bg-[#64748B]',
    };
  }

  const projectName = getFriendlyProjectName(zone);
  const isCandidate =
    zone.currentStage === 'CANDIDATE' || zone.currentStage === 'PRE_CANDIDATE';

  if (zone.projectLaw === 'NON_REDEV') {
    return {
      badgeText: `${projectName} · 입주권 비대상 주의`,
      summaryText:
        '일반 재개발·모아타운이 아닌 비정비사업 구역으로, 새 아파트 조합원 입주권이 자동으로 나오지 않을 수 있습니다.',
      badgeClassName: 'bg-[#FEF2F2] text-[#DC2626] border border-[#FCA5A5]',
      dotClassName: 'bg-[#DC2626]',
    };
  }

  if (zone.projectLaw === 'PUBLIC_COMPLEX') {
    return {
      badgeText: '도심 공공주택 복합사업 구역 · 취득일 주의',
      summaryText:
        '공공 주도 개발 구역입니다. 우선공급기준일 이후 매수한 집은 원칙적 현금청산 대상이므로 취득일 확인이 필수입니다.',
      badgeClassName: 'bg-[#FFF7ED] text-[#C2410C] border border-[#FDBA74]',
      dotClassName: 'bg-[#EA580C]',
    };
  }

  if (zone.projectLaw === 'MOA_TOWN') {
    const shortMoaName = projectName.replace(/\s*\(소규모[^)]*\)/, '');
    if (isCandidate) {
      return {
        badgeText: `${shortMoaName} 후보지 · 구역 지정 전`,
        summaryText:
          '소규모 정비 후보지로 선정된 구역입니다. 신축·분할 기준일과 도로(사도) 지분 여부를 꼭 확인해야 합니다.',
        badgeClassName: 'bg-[#FFFBEB] text-[#B45309] border border-[#FCD34D]',
        dotClassName: 'bg-[#D97706]',
      };
    }
    return {
      badgeText: `${shortMoaName} 구역`,
      summaryText:
        '서울시 소규모 정비(모아타운) 구역 안에 포함된 주소입니다. 기준일·착공 예외 및 조합설립 단계에 따라 입주권 여부가 갈립니다.',
      badgeClassName: 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]',
      dotClassName: 'bg-[#2563EB]',
    };
  }

  if (isCandidate) {
    return {
      badgeText: `${projectName} 후보지 · 구역 지정 전`,
      summaryText:
        '정비구역 지정 전 후보지 단계입니다. 소급 권리산정기준일과 토지거래허가 조건을 반드시 확인해야 합니다.',
      badgeClassName: 'bg-[#FFFBEB] text-[#B45309] border border-[#FCD34D]',
      dotClassName: 'bg-[#D97706]',
    };
  }

  return {
    badgeText: `${projectName} 구역`,
    summaryText:
      '서울시 공식 정비구역 안에 포함된 주소입니다. 구역에 속해 있어도 건물 연식·등기부 이력·진행 단계에 따라 입주권 여부가 갈립니다.',
    badgeClassName: 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]',
    dotClassName: 'bg-[#059669]',
  };
}

function getSpecialLandCategoryWarning(
  landCategory: string,
  isRoadParcelToheoje: boolean
): string | null {
  const cleaned = landCategory.trim();
  if (isRoadParcelToheoje || isRoadLandCategory(cleaned)) {
    return "이 땅은 주택용지가 아닌 '도로(사도)'로 등록되어 있습니다";
  }
  if (!cleaned || cleaned === '대' || cleaned === '미확인') {
    return null;
  }
  return `이 땅은 일반 주택용지(대)가 아닌 '${cleaned}'로 등록되어 있습니다`;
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

  // 1초 상태 판정 · 맥락 비교 · 진행 단계 승계 여부 · 신호 계산
  const statusMeta = resolveZoneStatusMeta(liveData);
  const signals = evaluateFreeLookupSignals({
    zone: liveData.zone,
    building: isLedgerUnavailable ? null : activeBuilding,
    isRoadParcelToheoje: liveData.isRoadParcelToheoje,
    isUnassignedZone: liveData.isUnassignedZone,
  });

  const cutoffComparison = evaluateCutoffBuildingComparison({
    zone: liveData.zone,
    approvalDate: activeBuilding?.approvalDate ?? null,
    isLedgerUnavailable,
    isUnassignedZone: liveData.isUnassignedZone,
  });

  const transferStage = evaluateTransferStageContext(liveData.zone);

  const cleanupLink = liveData.zone ? buildSeoulCleanupSearchUrl(liveData.zone) : null;

  const specialLandWarning = getSpecialLandCategoryWarning(
    liveData.parcel.landCategory,
    liveData.isRoadParcelToheoje
  );

  // [2단] 등기부 PDF로 자동 검사 가능한 항목 vs 등기부에도 안 나와 직접 확인해야 하는 항목 분리
  const registryRisks = signals.hiddenRisks.filter((r) => r.checkSource === 'REGISTRY_PDF');
  const manualRisks = signals.hiddenRisks.filter((r) => r.checkSource === 'MANUAL_CHECK');

  // 토허제 × 이 집 면적 맥락 문구 생성 (TOHEOJE_MIN_AREA_M2 SSOT 참조)
  const toheojeThresholdM2 =
    liveData.zone?.toheojeAreaThresholdM2 ?? TOHEOJE_MIN_AREA_M2.RESIDENTIAL;
  const toheojeAreaContextText = (() => {
    if (!signals.isFullToheoje) return null;
    if (!isUnitLocked && activeBuilding?.exclusiveAreaM2) {
      const area = activeBuilding.exclusiveAreaM2;
      if (area >= 20) {
        return `주거 대지지분 ${toheojeThresholdM2}㎡ 초과 시 적용됩니다. 이 호수(전용 ${area}㎡)는 허가 대상일 가능성이 높으며, 정확한 대지지분은 등기부에서 확인합니다.`;
      }
      return `주거 대지지분 ${toheojeThresholdM2}㎡ 초과 시 적용됩니다. 이 호수(전용 ${area}㎡)는 소형 면적이므로 등기부상 대지지분이 ${toheojeThresholdM2}㎡를 넘는지 꼭 확인하세요.`;
    }
    return `주거 대지지분 ${toheojeThresholdM2}㎡(상업·공업 ${TOHEOJE_MIN_AREA_M2.COMMERCIAL_INDUSTRIAL}㎡) 초과 시 적용되며, 정확한 대지지분은 등기부에서 확인합니다.`;
  })();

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
          `입력하신 '${cleaned}'에 해당하는 전유부 정보를 건축물대장에서 찾지 못했습니다. 정확한 호수(예: 201호)를 확인하거나 다음 단계에서 등기부·건축물대장 PDF를 올려주세요.`
        );
      }
    } catch {
      setInlineError('네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setInlineLoading(false);
    }
  }

  async function handleShareSummary() {
    const shareParams = new URLSearchParams();
    shareParams.set('address', liveData.parcel.fullAddress);
    if (effectiveUnit) {
      shareParams.set('unitName', effectiveUnit);
    }
    const shareUrl = `https://jegaebaltester.vercel.app/lookup?${shareParams.toString()}`;
    const cutoffText = liveData.zone?.rightsCutoffDate ?? '미고시(소급 확인 필요)';
    const toheojeText = signals.isFullToheoje
      ? '실거주 2년 필수 (갭투자 불가)'
      : signals.isRoadOnlyToheoje
        ? '일반 주택 미지정 (도로 필지 한정)'
        : '전면 토허제 미지정';
    const summaryText = `[물딱지검사기 1단계 무료 조회]\n· 구역 유형: ${statusMeta.badgeText}\n· 주소: ${liveData.parcel.fullAddress}${effectiveUnit ? ` ${effectiveUnit}` : ''}\n· 구역명: ${liveData.zone?.zoneName ?? '정비구역 미지정'}\n· 기준일 대조: ${cutoffText} (${cutoffComparison.badge})\n· 입주권 승계: ${transferStage.headline}\n· 토지거래허가구역: ${toheojeText}\n· 결과 바로 보기: ${shareUrl}`;

    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: '물딱지검사기 1단계 무료 조회 결과',
          text: summaryText,
          url: shareUrl,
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

  const comparisonBoxClass =
    cutoffComparison.tone === 'green'
      ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
      : cutoffComparison.tone === 'red'
        ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
        : cutoffComparison.tone === 'amber'
          ? 'border-[#FCD34D] bg-[#FFFBEB] text-[#92400E]'
          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]';

  const comparisonBadgeClass =
    cutoffComparison.tone === 'green'
      ? 'bg-[#059669] text-white'
      : cutoffComparison.tone === 'red'
        ? 'bg-[#DC2626] text-white'
        : cutoffComparison.tone === 'amber'
          ? 'bg-[#D97706] text-white'
          : 'bg-[#475569] text-white';

  const transferHeadlineClass =
    transferStage.tone === 'green'
      ? 'text-[#047857]'
      : transferStage.tone === 'red'
        ? 'text-[#DC2626]'
        : transferStage.tone === 'amber'
          ? 'text-[#B45309]'
          : 'text-[#334155]';

  const transferBadgeClass =
    transferStage.tone === 'green'
      ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
      : transferStage.tone === 'red'
        ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#DC2626]'
        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]';

  return (
    <section className="rounded-[16px] border border-[#E2E8F0] bg-white overflow-hidden shadow-[0_2px_8px_rgba(15,23,42,0.05)]">
      {/* [헤더] 구체적 사업 유형 배지 + 구역명 + 주소 */}
      <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-5 text-[#111827] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              data-testid="zone-status-badge"
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${statusMeta.badgeClassName}`}
            >
              <span className={`h-2 w-2 rounded-full ${statusMeta.dotClassName}`} />
              {statusMeta.badgeText}
            </span>
            {liveData.zone?.inclusionStatus === 'BORDER_TOUCH' && (
              <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                구역 경계 10m 인접 · 지번 재확인
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => void handleShareSummary()}
            className="inline-flex items-center gap-1 rounded-full border border-[#CBD5E1] bg-white px-3 py-1 text-xs font-semibold text-[#334155] hover:border-[#0F172A] hover:text-[#111827] cursor-pointer"
          >
            {sharedCopied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#059669]" />
                결과 링크 복사됨
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                카톡·가족 공유
              </>
            )}
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-start gap-2">
            <MapPin className="h-5 w-5 text-[#0F172A] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h1 className="text-lg sm:text-xl font-extrabold text-[#111827] leading-snug">
                {liveData.zone
                  ? liveData.zone.zoneName
                  : `${liveData.parcel.fullAddress}${effectiveUnit ? ` ${effectiveUnit}` : ''}`}
              </h1>
              <p className="text-xs sm:text-[13.5px] font-medium text-[#334155] leading-relaxed">
                {statusMeta.summaryText}
              </p>
            </div>
          </div>

          <div className="pl-7 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-[#475569]">
            <span className="font-semibold text-[#111827]">
              {liveData.parcel.fullAddress}
              {effectiveUnit ? ` ${effectiveUnit}` : ''}
            </span>
            {liveData.parcel.totalLandAreaM2 ? (
              <>
                <span className="text-[#CBD5E1]">·</span>
                <span className="font-mono-num text-[#64748B]">
                  건물 전체 땅 {liveData.parcel.totalLandAreaM2}㎡
                </span>
              </>
            ) : null}
          </div>

          {specialLandWarning && (
            <div className="pl-7 pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-2.5 py-1 text-xs font-bold text-[#DC2626]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                {specialLandWarning}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 최상단 빨간 이상 신호 배너 (준공일 > 기준일 · 근생 감지 · 비정비 · 도심복합 · 사도) */}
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
                도로(사도) 필지 긴급 경보: 주택 대지가 아닌 도로 땅은 서울시 전역 사도 토지거래허가제 및 도로 지분 쪼개기 현금청산 대상입니다.
              </span>
            </div>
          )}
        </div>
      )}

      {/* 집합건물 호수 미선택 시: 근생 혼재 주의 배지 + 실제 동·호수 선택 드롭다운 (투명 select 오버레이로 이중 화살표 원천 차단) */}
      {isCollective && isUnitLocked && (
        <div
          data-testid="unit-selector-panel"
          className="border-b border-amber-200 bg-[#FFFBEB] px-5 py-4 space-y-3"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#111827]">
              <Lock className="h-3 w-3 text-[#D97706]" />
              내 호수를 선택해야 개별 용도·면적이 열립니다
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
            같은 건물이라도 층·호수에 따라 근린생활시설(현금청산)과 주택이 섞여 있을 수 있습니다. 내 호수를 선택하면 바로 확인됩니다.
          </p>

          {availableUnits.length > 0 ? (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="relative flex-1 max-w-sm">
                <label htmlFor="free-lookup-unit-select" className="sr-only">
                  내 동·호수 선택
                </label>
                <div className="flex items-center justify-between gap-2 rounded-[10px] border-[1.5px] border-[#0F172A] bg-white py-2.5 px-3.5 text-sm font-bold text-[#111827] shadow-xs font-mono-num">
                  <span className="truncate">
                    {selectedUnitOption
                      ? selectedUnitOption.label
                      : `내 호수 선택하기 (총 ${availableUnits.length}개 호수 조회됨)`}
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#111827]" />
                </div>
                <select
                  id="free-lookup-unit-select"
                  value={selectedUnitKey}
                  onChange={(e) => setSelectedUnitKey(e.target.value)}
                  className="absolute inset-0 h-full w-full opacity-0 cursor-pointer"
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

      {/* 구역 미지정 안내 */}
      {liveData.isUnassignedZone && liveData.unassignedZoneNotice && (
        <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5 text-xs sm:text-[13px] text-[#334155] flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 text-[#D97706] shrink-0 mt-0.5" />
          <p className="leading-relaxed">{liveData.unassignedZoneNotice}</p>
        </div>
      )}

      {/* [1단 핵심 ① — 최우선 풀와이드] 권리산정기준일 ↔ 이 건물 준공일·기본 정보 직접 대조 */}
      <div className="p-5 space-y-4 border-b border-[#E2E8F0]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0F172A]">
            <ArrowLeftRight className="h-4 w-4 text-[#0F172A]" />
            <span>입주권 기준 날짜 × 이 건물 비교</span>
          </div>

          {/* 호수 변경 셀렉터 (투명 select 오버레이 → 이중 화살표 원천 불가능) */}
          {isCollective && !isUnitLocked && availableUnits.length > 1 && (
            <div className="relative inline-flex">
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 text-xs font-bold text-[#111827] hover:border-[#0F172A] transition-colors font-mono-num">
                <span>{selectedUnitOption?.label || effectiveUnit || '호수 변경'}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#475569]" />
              </div>
              <select
                aria-label="다른 호수 변경"
                value={selectedUnitKey}
                onChange={(e) => setSelectedUnitKey(e.target.value)}
                className="absolute inset-0 h-full w-full opacity-0 cursor-pointer"
              >
                {availableUnits.map((unit) => (
                  <option key={unit.key} value={unit.key}>
                    {unit.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* 기준일 ↔ 건물 준공일 나란히 비교 박스 */}
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-stretch gap-3">
          {/* 왼쪽: 구역 권리산정기준일 */}
          <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-[#475569]">
              <Calendar className="h-3.5 w-3.5 text-[#64748B]" />
              <span>이 구역의 기준 날짜 (권리산정기준일)</span>
            </div>
            <p className="text-xl font-extrabold text-[#111827] font-mono-num">
              {liveData.zone?.rightsCutoffDate ?? '미지정 (소급 주의)'}
            </p>
            <p className="text-xs font-semibold text-[#475569]">
              {liveData.zone?.cutoffBasisType
                ? (BASIS_LABELS[liveData.zone.cutoffBasisType] ?? liveData.zone.cutoffBasisType)
                : liveData.zone
                  ? '서울시보 고시 전 단계'
                  : '정비구역 미지정'}
            </p>
          </div>

          {/* 중앙 연결 배지 */}
          <div className="flex items-center justify-center">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#CBD5E1] bg-white text-[10px] font-extrabold text-[#475569]">
              VS
            </span>
          </div>

          {/* 오른쪽: 이 건물의 준공일 및 기본 스펙 */}
          <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-[#475569]">
              <Building2 className="h-3.5 w-3.5 text-[#64748B]" />
              <span>이 건물의 날짜·기본 정보</span>
            </div>

            {isLedgerUnavailable ? (
              <>
                <p className="text-base font-extrabold text-amber-800">건축물대장 미확인</p>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  공공 건축물대장 자동 조회가 되지 않아 2단계에서 등기부·건축물대장 확인이 필요합니다.
                </p>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-1.5">
                  <p
                    className={`text-xl font-extrabold font-mono-num ${
                      signals.isApprovalAfterCutoff ? 'text-[#DC2626]' : 'text-[#111827]'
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
                    className="rounded-lg border border-dashed border-[#CBD5E1] bg-white px-2.5 py-2 space-y-0.5 text-[11.5px] text-[#475569]"
                  >
                    <p className="flex items-center gap-1 font-bold text-[#111827]">
                      <Lock className="h-3 w-3 text-[#64748B]" />
                      <span>개별 호수 용도·전용면적·위반 표기</span>
                    </p>
                    <p className="font-semibold text-[#D97706]">위에서 호수 선택 시 즉시 확인</p>
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-[#334155]">
                      <span className={signals.isGeunsaeng ? 'font-bold text-[#DC2626]' : ''}>
                        {activeBuilding?.mainPurposeName || '용도 확인 필요'}
                      </span>
                      {activeBuilding?.exclusiveAreaM2
                        ? ` · 전용 ${activeBuilding.exclusiveAreaM2}㎡`
                        : activeBuilding?.totalFloorAreaM2
                          ? ` · 연면적 ${activeBuilding.totalFloorAreaM2.toLocaleString()}㎡`
                          : ''}
                      {activeBuilding?.isTopFloor ? ' · 최상층' : ''}
                    </p>
                    <p className="text-[11.5px] text-[#64748B]">
                      {activeBuilding?.hasViolationFlag ? (
                        <span className="font-bold text-[#DC2626]">위반건축물 등재됨</span>
                      ) : (
                        <span>건축물대장상 위반건축물 표기 없음</span>
                      )}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* 맥락 비교 1줄 결론 박스 */}
        <div
          data-testid="cutoff-comparison-summary"
          className={`rounded-[12px] border px-4 py-3 space-y-1 ${comparisonBoxClass}`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${comparisonBadgeClass}`}
            >
              {cutoffComparison.tone === 'green' ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <AlertTriangle className="h-3 w-3" />
              )}
              {cutoffComparison.badge}
            </span>
          </div>
          <p className="text-xs sm:text-[13.5px] font-bold leading-relaxed">
            {cutoffComparison.summary}
          </p>
          {cutoffComparison.detail && (
            <p className="text-[11.5px] sm:text-xs opacity-90 leading-relaxed">
              {cutoffComparison.detail}
            </p>
          )}
        </div>

        {/* 공식 근거 및 서울시 정보몽땅 사업장 자동 검색 링크 */}
        {liveData.zone && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11.5px]">
            <span className="text-[#64748B] font-medium">
              {liveData.zone.sourceNoticeNo
                ? `고시 근거: ${liveData.zone.sourceNoticeNo}`
                : '공식 고시 근거는 서울시 정비사업 정보몽땅에서 확인하세요.'}
            </span>
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
              {cleanupLink && (
                <a
                  href={cleanupLink.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-[#1D4ED8] hover:underline underline-offset-2"
                >
                  <span>{cleanupLink.label}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              )}
              {liveData.zone.zoneSlug && (
                <Link
                  href={`/zones/${liveData.zone.zoneSlug}`}
                  className="inline-flex items-center gap-0.5 font-bold text-[#334155] hover:text-[#0F172A] hover:underline underline-offset-2"
                >
                  <span>구역 상세 보기</span>
                  <ArrowRight className="h-3 w-3 shrink-0" />
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      {/* [1단 핵심 ② — 2열 대칭] 거래·투자 가능 핵심 조건 2대장 (위계 격상: 관리처분 전/후 승계 + 토허제 실거주) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0]">
        {/* 좌측: 입주권 승계 가능 여부 × 현재 진행 단계 */}
        <div
          data-testid="transfer-stage-card"
          className="p-5 space-y-2"
        >
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#334155]">
            <GitBranch className="h-3.5 w-3.5 text-[#475569]" />
            <span>입주권 승계 가능 여부 · 진행 단계</span>
          </div>

          <p className={`text-base sm:text-[17px] font-extrabold leading-snug ${transferHeadlineClass}`}>
            {transferStage.headline}
          </p>

          <div>
            <span
              className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-[11.5px] font-bold ${transferBadgeClass}`}
            >
              현재: {transferStage.stageLabel}
            </span>
          </div>

          <p className="text-xs text-[#475569] leading-relaxed">
            {transferStage.explanation}
          </p>
        </div>

        {/* 우측: 토지거래허가구역 × 이 집 면적·실거주 조건 */}
        <div className="p-5 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#334155]">
            <ShieldAlert className="h-3.5 w-3.5 text-[#475569]" />
            <span>실거주 의무 · 토지거래허가구역</span>
          </div>

          {signals.isFullToheoje ? (
            <>
              <p className="text-base sm:text-[17px] font-extrabold text-[#DC2626] leading-snug">
                실거주 2년 필수 (갭투자 불가)
              </p>
              <p className="text-xs font-semibold text-[#334155] leading-relaxed">
                전세를 끼고 매수하는 갭투자가 원칙적으로 불가하며, 계약 전 구청 토지거래허가를 받아야 합니다.
              </p>
              <p className="text-[11.5px] text-[#64748B] leading-relaxed font-mono-num">
                {toheojeAreaContextText}{' '}
                {liveData.zone?.toheojeUntil
                  ? `(~${liveData.zone.toheojeUntil} 지정)`
                  : '(만료일 최신 고시 확인 필요)'}
              </p>
            </>
          ) : signals.isRoadOnlyToheoje ? (
            <>
              <p className="text-base sm:text-[17px] font-extrabold text-[#047857] leading-snug">
                일반 주택 실거주 의무 없음
              </p>
              <div>
                <span className="inline-flex items-center rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11.5px] font-bold text-[#475569]">
                  도로(사도) 필지 한정 허가 구역
                </span>
              </div>
              <p className="text-xs text-[#475569] leading-relaxed">
                {liveData.isRoadParcelToheoje
                  ? '이 필지는 도로(사도) 지목이므로 토지거래허가 대상입니다.'
                  : '이 집은 일반 주택 대지라 전면 실거주 2년 의무가 없습니다. 단, 골목길(사도) 지분이 섞여 있으면 허가가 필요합니다.'}
              </p>
            </>
          ) : (
            <>
              <p className="text-base sm:text-[17px] font-extrabold text-[#334155] leading-snug">
                전면 토지거래허가구역 미지정
              </p>
              <p className="text-xs text-[#475569] leading-relaxed">
                구역 전면 실거주 2년 의무가 없어 갭투자 제한 구역은 아닙니다. 단, 지목이 도로(사도)인 필지는 서울시 별도 허가 대상입니다.
              </p>
            </>
          )}
        </div>
      </div>

      {/* 경계선 인접 · 공간정보 미검수 · 기준일 미고시 등 진짜 예외 유의 안내 */}
      {signals.amberNotices.length > 0 && (
        <div className="border-t border-[#E2E8F0] bg-[#FFFBEB]/60 px-5 py-3 space-y-2">
          {signals.amberNotices.map((notice) => (
            <div
              key={notice.id}
              className="flex items-start gap-2 text-xs sm:text-[13px] font-semibold text-amber-950 leading-relaxed"
            >
              <AlertTriangle className="h-4 w-4 text-[#D97706] shrink-0 mt-0.5" />
              <span>{notice.text}</span>
            </div>
          ))}
        </div>
      )}

      {/* [2단] 주소만으로는 알 수 없는 위험 — 등기부 자동 검사 가능 vs 직접 확인 필요 투명 분리 */}
      <div className="border-t border-[#E2E8F0] bg-white px-5 py-5 space-y-4">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#DC2626]">
            <FileSearch className="h-4 w-4" />
            <span>하지만 주소만으로는 알 수 없는 위험 ({signals.hiddenRisks.length}가지)</span>
          </p>
          <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed">
            위 1단계 결과만 보고 계약했다가 현금청산되는 사례가 가장 많습니다.{' '}
            <strong className="text-[#111827]">등기부 PDF로 바로 검사되는 항목</strong>과{' '}
            <strong className="text-[#111827]">등기부에도 안 나와 계약 전 직접 확인해야 하는 항목</strong>을 나눠 알려드립니다.
          </p>
        </div>

        {/* 그룹 A: 등기부등본 PDF 업로드 시 2단계에서 자동 검사되는 항목 */}
        {registryRisks.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#0F172A] px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                <FileSearch className="h-3 w-3" />
                등기부 PDF 올리면 2단계에서 자동 검사
              </span>
            </div>
            <ul className="space-y-2">
              {registryRisks.map((risk, index) => (
                <li
                  key={risk.id}
                  className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 flex items-start gap-3"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-[11px] font-extrabold text-white font-mono-num">
                    {index + 1}
                  </span>
                  <div className="space-y-0.5">
                    <p className="text-xs sm:text-[13.5px] font-extrabold text-[#111827] leading-snug">
                      {risk.title}
                    </p>
                    <p className="text-xs text-[#475569] leading-relaxed">
                      {risk.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* 그룹 B: 등기부 PDF로도 알 수 없어 계약 전 직접 확인 + 방어 특약이 필요한 항목 */}
        {manualRisks.length > 0 && (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#FDBA74] bg-[#FFF7ED] px-2.5 py-0.5 text-[11px] font-extrabold text-[#C2410C]">
                <ClipboardCheck className="h-3 w-3" />
                등기부에도 안 나옴 · 계약 전 직접 확인 + 특약 필수
              </span>
            </div>
            <ul className="space-y-2">
              {manualRisks.map((risk) => (
                <li
                  key={risk.id}
                  className="rounded-[12px] border border-[#FED7AA] bg-[#FFFBEB]/60 px-4 py-3 flex items-start gap-3"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EA580C] text-[11px] font-extrabold text-white">
                    !
                  </span>
                  <div className="space-y-1">
                    <p className="text-xs sm:text-[13.5px] font-extrabold text-[#111827] leading-snug">
                      {risk.title}
                    </p>
                    <p className="text-xs text-[#475569] leading-relaxed">
                      {risk.description}
                    </p>
                    <p className="text-[11.5px] font-semibold text-[#C2410C]">
                      → 2단계 정밀 진단에서는 집주인 확인 질문(과세증명서 요청법)과 계약서 복붙용 방어 특약 문구를 자동 생성해 드립니다.
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* [3단] 다음 행동 유도(CTA) — 무료 vs 유료 경계 투명화 */}
      <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-[12px] border border-[#E2E8F0] bg-white px-3.5 py-3 space-y-1">
            <p className="font-extrabold text-[#047857]">
              무료 · 1분 자동 진단
            </p>
            <p className="text-[#334155] leading-relaxed">
              등기부 PDF 업로드 → 17대 법령 자동 대조 후{' '}
              <strong className="text-[#111827]">탈락 사유·조건 유의 건수 요약까지 무료</strong> 확인
            </p>
          </div>
          <div className="rounded-[12px] border border-[#CBD5E1] bg-white px-3.5 py-3 space-y-1">
            <p className="font-extrabold text-[#111827] font-mono-num">
              유료 정밀 리포트 · 단건 29,000원 (3건 패스 59,000원)
            </p>
            <p className="text-[#334155] leading-relaxed">
              항목별 상세 판정 근거 · 등기부 취소선 판독 ·{' '}
              <strong className="text-[#111827]">계약서 복붙 방어 특약 · 구청 30초 전화 대본</strong> 전체 열람
            </p>
          </div>
        </div>

        <Link
          href={inspectHref}
          className="w-full inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#0F172A] px-5 py-3.5 text-sm sm:text-base font-extrabold text-white hover:bg-slate-800 transition-colors"
        >
          <span>이 집 등기부 올리고 17대 위험 무료 진단하기 (1분)</span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
          <Link
            href="/sample-report"
            className="inline-flex items-center gap-1 font-bold text-[#334155] underline underline-offset-4 hover:text-[#0F172A] transition-colors"
          >
            <span>유료 정밀 리포트에는 뭐가 나오나요? (실제 예시 보기)</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </Link>

          <Link
            href="/#pricing"
            className="inline-flex items-center gap-1 font-bold text-[#475569] hover:text-[#111827] transition-colors font-mono-num"
          >
            <span>임장 후보 3채 비교 · 3건 60일 패스 (건당 19,667원)</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </Link>
        </div>
      </div>
    </section>
  );
}
