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
  ExternalLink,
  FileSearch,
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
import { resolveCutoffComparisonRule } from '@/lib/rules/engine';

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

const SEOUL_CLEANUP_HOME_URL = 'https://cleanup.seoul.go.kr';

const BASIS_LABELS: Record<string, string> = {
  GU_RECOMMEND_RETRO: '자치구 추천일 소급 고시',
  BULK_20220128: '서울시 일괄 기준일',
  PUBLIC_20210629: '우선공급기준일',
  INDIVIDUAL_NOTICE: '구역 개별 고시 기준일',
  ZONE_NOTICE: '구역지정 고시일',
};

const CLEAN_SELECT_STYLE = {
  WebkitAppearance: 'none' as const,
  MozAppearance: 'none' as const,
  appearance: 'none' as const,
  backgroundImage: 'none',
};

function getFriendlyProjectName(zone: ZoneLookupInfo): string {
  const sub = (zone.subType ?? '').trim();
  const name = zone.zoneName;
  if (zone.projectLaw === 'NON_REDEV') {
    return '비정비사업 (입주권 비대상)';
  }
  if (zone.projectLaw === 'PUBLIC_COMPLEX') {
    return '도심 공공주택 복합사업';
  }
  if (zone.projectLaw === 'PRIVATE_COMPLEX') {
    return '민간 도심복합개발';
  }
  if (zone.projectLaw === 'MOA_TOWN') {
    return '모아타운 (소규모 정비)';
  }
  if (zone.projectLaw === 'PROMOTION_DISTRICT') {
    return '재정비촉진지구 재개발';
  }
  if (sub.includes('신통') || sub.includes('신속통합') || name.includes('신통')) {
    return '신속통합기획 재개발';
  }
  if (sub.includes('공공재개발') || name.includes('공공재개발')) {
    return '공공재개발';
  }
  return '일반 재개발';
}

function getFriendlyStageLabel(zone: ZoneLookupInfo): string {
  if (zone.zoneName.includes('상도15') && zone.currentStage === 'PROJECT_APPROVED') {
    return '사업시행계획인가(공람) 단계 · 신탁방식';
  }
  switch (zone.currentStage) {
    case 'PRE_CANDIDATE':
      return '사전 검토·초기 단계';
    case 'CANDIDATE':
      return '후보지 선정 단계 (구역 지정 전)';
    case 'ZONE_DESIGNATED':
      return '정비구역 지정 완료';
    case 'UNION_OR_TRUST':
      return '조합설립·신탁지정 단계 (관리처분 전)';
    case 'CONTRACTOR_SELECTED':
      return '시공사 선정 단계 (관리처분 전)';
    case 'PROJECT_APPROVED':
      return '사업시행계획인가 단계 (관리처분 전)';
    case 'MGMT_DISPOSAL':
      return '관리처분인가 단계 (거래 제한 주의)';
    default:
      return zone.currentStage;
  }
}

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

  if (zone.projectLaw === 'NON_REDEV') {
    return {
      badgeText: '재개발 아님 · 입주권 비대상 주의',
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

  const isCandidate =
    zone.currentStage === 'CANDIDATE' || zone.currentStage === 'PRE_CANDIDATE';

  if (zone.projectLaw === 'MOA_TOWN') {
    if (isCandidate) {
      return {
        badgeText: '모아타운 후보지 · 구역 지정 전',
        summaryText:
          '모아타운 후보지로 선정된 구역입니다. 사업이 초기 단계이며 신축·분할 기준일과 사도 여부를 꼭 확인해야 합니다.',
        badgeClassName: 'bg-[#FFFBEB] text-[#B45309] border border-[#FCD34D]',
        dotClassName: 'bg-[#D97706]',
      };
    }
    return {
      badgeText: '모아타운 구역 포함',
      summaryText:
        '서울시 모아타운 정비구역 안에 포함된 주소입니다. 권리산정기준일과 건축 이력에 따라 입주권 여부가 갈립니다.',
      badgeClassName: 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]',
      dotClassName: 'bg-[#2563EB]',
    };
  }

  if (isCandidate) {
    return {
      badgeText: '재개발 후보지 · 구역 지정 전',
      summaryText:
        '정비구역 지정 전 후보지 단계입니다. 소급 권리산정기준일과 토지거래허가 조건을 반드시 확인해야 합니다.',
      badgeClassName: 'bg-[#FFFBEB] text-[#B45309] border border-[#FCD34D]',
      dotClassName: 'bg-[#D97706]',
    };
  }

  return {
    badgeText: '재개발 정비구역 포함',
    summaryText:
      '서울시 공식 정비구역 안에 포함된 주소입니다. 구역에 속해 있어도 집별 등기부·건축 이력에 따라 입주권 여부가 갈립니다.',
    badgeClassName: 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]',
    dotClassName: 'bg-[#059669]',
  };
}

function getCutoffMeaningText(zone: ZoneLookupInfo | null): string {
  if (!zone) {
    return '정비구역 미지정 지역으로 적용 중인 공식 기준일이 없습니다.';
  }
  if (zone.projectLaw === 'NON_REDEV') {
    return '일반 재개발 입주권 기준일이 적용되지 않는 비정비사업 구역입니다.';
  }
  if (!zone.rightsCutoffDate) {
    return '아직 기준일이 고시되지 않았으나, 추후 자치구 추천일로 소급 지정될 수 있습니다.';
  }
  if (zone.projectLaw === 'PUBLIC_COMPLEX') {
    return '이 날짜 이후 매매로 사면 원칙적으로 현금청산 대상입니다.';
  }
  const ruleSpec = resolveCutoffComparisonRule({
    projectLaw: zone.projectLaw,
    rightsCutoffDate: zone.rightsCutoffDate,
    cutoffTriggerType: zone.cutoffTriggerType,
    baseDateCompareTarget: zone.baseDateCompareTarget,
    hasConstructionStartException: zone.hasConstructionStartException,
  });
  if (ruleSpec.mode === 'CONSTRUCTION_START_EXEMPTION') {
    return '이 날짜 이후 신축·분할된 집은 입주권이 안 나올 수 있습니다. (단, 기준일 전 착공 예외 확인 필요)';
  }
  if (ruleSpec.isNewMoaReform) {
    return '이 날짜 이후 소유권보존등기가 접수된 신축·분할 집은 입주권이 안 나올 수 있습니다.';
  }
  return '이 날짜 이후 새로 짓거나 지분을 쪼갠 집은 입주권이 안 나올 수 있습니다.';
}

function getSpecialLandCategoryWarning(
  landCategory: string,
  isRoadParcelToheoje: boolean
): string | null {
  const cleaned = landCategory.trim();
  if (isRoadParcelToheoje || cleaned === '도' || cleaned === '도로') {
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

  // 1초 상태 판정 메타 & 이상 신호·숨은 위험 체크리스트 계산
  const statusMeta = resolveZoneStatusMeta(liveData);
  const signals = evaluateFreeLookupSignals({
    zone: liveData.zone,
    building: isLedgerUnavailable ? null : activeBuilding,
    isRoadParcelToheoje: liveData.isRoadParcelToheoje,
    isUnassignedZone: liveData.isUnassignedZone,
  });

  const specialLandWarning = getSpecialLandCategoryWarning(
    liveData.parcel.landCategory,
    liveData.isRoadParcelToheoje
  );

  const officialSourceUrl =
    liveData.zone?.cleanupUrl && /^https?:\/\//i.test(liveData.zone.cleanupUrl)
      ? liveData.zone.cleanupUrl
      : SEOUL_CLEANUP_HOME_URL;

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
    const summaryText = `[물딱지검사기 1단계 무료 조회]\n· 상태: ${statusMeta.badgeText}\n· 주소: ${liveData.parcel.fullAddress}${effectiveUnit ? ` ${effectiveUnit}` : ''}\n· 구역: ${liveData.zone?.zoneName ?? '정비구역 미지정'}\n· 권리산정기준일: ${cutoffText}\n· 토지거래허가구역: ${toheojeText}\n· 결과 바로 보기: ${shareUrl}`;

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

  return (
    <section className="rounded-[16px] border border-[#E2E8F0] bg-white overflow-hidden shadow-[0_2px_8px_rgba(15,23,42,0.05)]">
      {/* [1단] 최상단 1초 상태 판정 헤더 (외계어 법률명·PNU·정상 지목 대 완전 제거) */}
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

          {/* 쉬운 사업명 · 진행 단계 + 깔끔한 주소 줄 (PNU·지목: 대 미노출) */}
          <div className="pl-7 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-[#475569]">
            <span className="font-semibold text-[#111827]">
              {liveData.parcel.fullAddress}
              {effectiveUnit ? ` ${effectiveUnit}` : ''}
            </span>
            {liveData.zone && (
              <>
                <span className="text-[#CBD5E1]">·</span>
                <span className="inline-flex items-center rounded-md bg-white border border-[#E2E8F0] px-2 py-0.5 text-[11.5px] font-bold text-[#334155]">
                  {getFriendlyProjectName(liveData.zone)}
                </span>
                <span className="text-[11.5px] font-medium text-[#475569]">
                  현재 {getFriendlyStageLabel(liveData.zone)}
                </span>
              </>
            )}
            {liveData.parcel.totalLandAreaM2 ? (
              <>
                <span className="text-[#CBD5E1]">·</span>
                <span className="font-mono-num text-[#64748B]">
                  건물 전체 땅 {liveData.parcel.totalLandAreaM2}㎡
                </span>
              </>
            ) : null}
          </div>

          {/* 위험·특수 지목일 때만 쉬운 경고 배지로 노출 (정상 대지 '대'는 숨김) */}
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

      {/* 집합건물 호수 미선택 시: 근생 혼재 주의 배지 + 실제 동·호수 선택 드롭다운 (이중 화살표 제거) */}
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
                <select
                  id="free-lookup-unit-select"
                  value={selectedUnitKey}
                  onChange={(e) => setSelectedUnitKey(e.target.value)}
                  style={CLEAN_SELECT_STYLE}
                  className="w-full appearance-none bg-none rounded-[10px] border-[1.5px] border-[#0F172A] bg-white py-2.5 pl-3.5 pr-9 text-sm font-bold text-[#111827] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#0F172A]/20 cursor-pointer font-mono-num"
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

      {/* 구역 미지정 안내 (참고: 2000~2006 건축물대장 PDF 권장 배너는 1단계에서 제거 → /inspect/new에서만 노출) */}
      {liveData.isUnassignedZone && liveData.unassignedZoneNotice && (
        <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5 text-xs sm:text-[13px] text-[#334155] flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 text-[#D97706] shrink-0 mt-0.5" />
          <p className="leading-relaxed">{liveData.unassignedZoneNotice}</p>
        </div>
      )}

      {/* [1단 본문] 주소만으로 확정된 3대 핵심 사실 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0]">
        {/* 카드 1: 권리산정기준일 + 의미 번역 + 서울시 공식 출처 링크 */}
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-2.5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#475569]">
              <Calendar className="h-3.5 w-3.5 text-[#64748B]" />
              <span>권리산정기준일</span>
            </div>
            <p className="text-lg font-extrabold text-[#111827] font-mono-num">
              {liveData.zone?.rightsCutoffDate ?? '미지정 (소급 주의)'}
            </p>
            <p className="text-xs font-semibold text-[#475569]">
              {liveData.zone?.cutoffBasisType
                ? (BASIS_LABELS[liveData.zone.cutoffBasisType] ?? liveData.zone.cutoffBasisType)
                : liveData.zone
                  ? '서울시보 고시 전 단계'
                  : '정비구역 미지정'}
            </p>
            <p className="text-[11.5px] text-[#64748B] leading-relaxed">
              {getCutoffMeaningText(liveData.zone)}
            </p>
          </div>

          {liveData.zone && (
            <div className="pt-2 border-t border-[#F1F5F9] space-y-1.5 text-[11px]">
              {liveData.zone.sourceNoticeNo && (
                <p className="text-[#64748B] font-medium">
                  고시 근거: {liveData.zone.sourceNoticeNo}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <a
                  href={officialSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-[#1D4ED8] hover:underline underline-offset-2"
                >
                  <span>서울시 정비사업 정보몽땅 확인</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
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

        {/* 카드 2: 토지거래허가구역 (중복 노란 박스 제거 · 범위별 단정 표기) */}
        <div className="p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#475569]">
            <ShieldAlert className="h-3.5 w-3.5 text-[#64748B]" />
            <span>토지거래허가구역</span>
          </div>

          {signals.isFullToheoje ? (
            <>
              <p className="text-base font-extrabold text-[#DC2626]">
                실거주 2년 필수
              </p>
              <p className="text-xs font-semibold text-[#334155] leading-relaxed">
                전세 끼고 사는 갭투자가 원칙적으로 불가합니다.
              </p>
              <p className="text-[11.5px] text-[#64748B] leading-relaxed font-mono-num">
                대지지분 기준(주거 6㎡·상업/공업 15㎡ 초과) 적용 ·{' '}
                {liveData.zone?.toheojeUntil
                  ? `~${liveData.zone.toheojeUntil} 지정`
                  : '만료일 최신 고시 확인 필요'}
              </p>
            </>
          ) : signals.isRoadOnlyToheoje ? (
            <>
              <p className="text-base font-extrabold text-[#334155]">
                일반 주택 미지정
              </p>
              <p className="text-xs font-semibold text-[#475569] leading-relaxed">
                도로(사도) 필지 한정 허가 구역입니다.
              </p>
              <p className="text-[11.5px] text-[#64748B] leading-relaxed">
                일반 주택 대지에는 전면 실거주 2년 의무가 없으나, 도로 지분이 섞여 있으면 허가가 필요합니다.
              </p>
            </>
          ) : (
            <>
              <p className="text-base font-extrabold text-[#334155]">전면 토허제 미지정</p>
              <p className="text-xs font-semibold text-[#475569] leading-relaxed">
                구역 전면 실거주 2년 의무가 없는 지역입니다.
              </p>
              <p className="text-[11.5px] text-[#64748B] leading-relaxed">
                단, 지목이 도로(사도)인 필지는 서울시 별도 허가 대상입니다.
              </p>
            </>
          )}
        </div>

        {/* 카드 3: 건물 기본 정보 (건축물대장 · 호수 변경 셀렉트 단일 화살표) */}
        <div className="p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#475569]">
              <Building2 className="h-3.5 w-3.5 text-[#64748B]" />
              <span>건물 기본 정보</span>
            </div>
            {isCollective && !isUnitLocked && availableUnits.length > 1 && (
              <div className="relative">
                <select
                  aria-label="다른 호수 변경"
                  value={selectedUnitKey}
                  onChange={(e) => setSelectedUnitKey(e.target.value)}
                  style={CLEAN_SELECT_STYLE}
                  className="appearance-none bg-none rounded-md border border-[#CBD5E1] bg-white pl-2.5 pr-6 py-0.5 text-[11px] font-bold text-[#334155] focus:border-[#0F172A] focus:outline-none cursor-pointer font-mono-num"
                >
                  {availableUnits.map((unit) => (
                    <option key={unit.key} value={unit.key}>
                      {unit.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-[#475569]" />
              </div>
            )}
          </div>

          {isLedgerUnavailable ? (
            <>
              <p className="text-sm font-extrabold text-amber-800">건축물대장 미확인</p>
              <p className="text-xs text-[#64748B] leading-relaxed">
                공공 건축물대장 자동 조회가 되지 않아 2단계에서 등기부·건축물대장 교차가 필요합니다.
              </p>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-1.5">
                <p
                  className={`text-base font-extrabold font-mono-num ${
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
                  className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2 space-y-1 text-[11.5px] text-[#475569]"
                >
                  <p className="flex items-center gap-1 font-bold text-[#111827]">
                    <Lock className="h-3 w-3 text-[#64748B]" />
                    <span>개별 호수 용도·전용면적·위반 표기</span>
                  </p>
                  <p className="font-semibold text-[#D97706]">위에서 호수 선택 시 즉시 확인</p>
                </div>
              ) : (
                <div className="space-y-1">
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

      {/* [2단] 하지만 주소만으로는 절대 알 수 없는 위험 (이 집 맞춤 체크리스트) */}
      <div className="border-t border-[#E2E8F0] bg-white px-5 py-5 space-y-3.5">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#DC2626]">
            <FileSearch className="h-4 w-4" />
            <span>하지만 주소만으로는 절대 알 수 없는 위험 ({signals.hiddenRisks.length}가지)</span>
          </p>
          <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed">
            위 기본 정보만 보고 계약했다가 현금청산되는 사례가 가장 많습니다. 아래 항목은{' '}
            <strong className="text-[#111827]">이 집의 등기부등본을 열어보지 않으면 절대 확인할 수 없습니다.</strong>
          </p>
        </div>

        <ul className="space-y-2.5">
          {signals.hiddenRisks.map((risk, index) => (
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
