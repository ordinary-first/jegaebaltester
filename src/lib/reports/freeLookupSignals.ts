import type { BuildingHubSpec } from '@/lib/external/buildingHub';
import type { ZoneLookupInfo } from '@/lib/external/lookupService';
import { resolveCutoffComparisonRule } from '@/lib/rules/engine';

export interface FreeLookupSignalInput {
  zone:
    | (Pick<ZoneLookupInfo, 'rightsCutoffDate' | 'isToheoje'> &
        Partial<
          Pick<
            ZoneLookupInfo,
            | 'projectLaw'
            | 'cutoffTriggerType'
            | 'baseDateCompareTarget'
            | 'hasConstructionStartException'
            | 'inclusionStatus'
            | 'verifiedStatus'
            | 'subType'
          >
        >)
    | null;
  building:
    | (Pick<
        BuildingHubSpec,
        'approvalDate' | 'mainPurposeName' | 'exclusiveUsage' | 'hasViolationFlag'
      > & {
        requiresUnitSelection?: boolean;
      })
    | null;
  isRoadParcelToheoje?: boolean;
  isUnassignedZone?: boolean;
}

export interface FreeLookupBanner {
  id: string;
  level: 'red' | 'amber';
  text: string;
}

export interface FreeLookupSignalSummary {
  cutoffIso: string | null;
  approvalIso: string | null;
  exceededDays: number | null;
  isApprovalAfterCutoff: boolean;
  isGeunsaeng: boolean;
  hasRedSignal: boolean;
  topRedBanners: FreeLookupBanner[];
  amberNotices: FreeLookupBanner[];
}

export function normalizeIsoDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const hyphenMatch = /^(\d{4})[-./](\d{1,2})[-./](\d{1,2})$/.exec(trimmed);
  if (hyphenMatch && hyphenMatch[1] && hyphenMatch[2] && hyphenMatch[3]) {
    return `${hyphenMatch[1]}-${hyphenMatch[2].padStart(2, '0')}-${hyphenMatch[3].padStart(2, '0')}`;
  }
  const compactMatch = /^(\d{4})(\d{2})(\d{2})$/.exec(trimmed);
  if (compactMatch && compactMatch[1] && compactMatch[2] && compactMatch[3]) {
    return `${compactMatch[1]}-${compactMatch[2]}-${compactMatch[3]}`;
  }
  return null;
}

export function calcUtcDaysDiff(fromIso: string, toIso: string): number | null {
  const fromNorm = normalizeIsoDate(fromIso);
  const toNorm = normalizeIsoDate(toIso);
  if (!fromNorm || !toNorm) return null;

  const fromParts = fromNorm.split('-').map(Number);
  const toParts = toNorm.split('-').map(Number);
  const [fy, fm, fd] = fromParts;
  const [ty, tm, td] = toParts;
  if (
    fy === undefined ||
    fm === undefined ||
    fd === undefined ||
    ty === undefined ||
    tm === undefined ||
    td === undefined
  ) {
    return null;
  }
  const fromMs = Date.UTC(fy, fm - 1, fd);
  const toMs = Date.UTC(ty, tm - 1, td);
  if (Number.isNaN(fromMs) || Number.isNaN(toMs)) return null;

  return Math.round((toMs - fromMs) / 86_400_000);
}

export function evaluateFreeLookupSignals(
  input: FreeLookupSignalInput
): FreeLookupSignalSummary {
  const isNonRedev = input.zone?.projectLaw === 'NON_REDEV';
  const isPublicComplex = input.zone?.projectLaw === 'PUBLIC_COMPLEX';
  const cutoffIso = normalizeIsoDate(input.zone?.rightsCutoffDate);
  const approvalIso = normalizeIsoDate(input.building?.approvalDate);
  const exceededDays =
    !isNonRedev && cutoffIso && approvalIso ? calcUtcDaysDiff(cutoffIso, approvalIso) : null;
  const isApprovalAfterCutoff = exceededDays !== null && exceededDays > 0;

  const isUnitPending = Boolean(input.building?.requiresUnitSelection);
  const mainPurpose = isUnitPending ? '' : (input.building?.mainPurposeName ?? '').trim();
  const isGeunsaeng =
    !isUnitPending &&
    (mainPurpose.includes('근린생활') ||
      mainPurpose.includes('근생') ||
      input.building?.exclusiveUsage === 'NEIGHBORHOOD_FACILITY');

  const topRedBanners: FreeLookupBanner[] = [];
  const amberNotices: FreeLookupBanner[] = [];

  if (isNonRedev) {
    topRedBanners.push({
      id: 'non-redev-zone',
      level: 'red',
      text: '비정비사업 구역 감지: 이 구역은 일반 재개발·모아타운(조합원 입주권 부여 방식)이 아닌 비정비사업(지구단위계획·역세권 활성화·청년안심주택 등)으로 분류됩니다. 매수해도 새 아파트 조합원 입주권이 자동으로 나오지 않으므로 구청 도시계획과에서 사업 방식을 반드시 확인하세요.',
    });
  }

  if (isPublicComplex) {
    topRedBanners.push({
      id: 'public-complex-zone',
      level: 'red',
      text: `도심 공공주택 복합사업(공공주택 특별법) 구역 감지: 일반 재개발과 달리 오래된 구축 빌라라도 우선공급기준일(${cutoffIso ?? '고시 기준일'}) 이후 매매로 취득하면 원칙적 현금청산(1세대 1주택 무주택 매수자 등 법정 예외 요건 충족 시에만 입주권 승계) 대상입니다. 2단계 정밀 X-ray에서 등기부 갑구 취득일과 예외 승계 가능성을 반드시 대조하세요.`,
    });
  }

  if (isApprovalAfterCutoff && cutoffIso && exceededDays !== null) {
    const ruleSpec = resolveCutoffComparisonRule({
      projectLaw: input.zone?.projectLaw ?? 'URBAN_REDEV',
      rightsCutoffDate: cutoffIso,
      cutoffTriggerType: input.zone?.cutoffTriggerType ?? null,
      baseDateCompareTarget: input.zone?.baseDateCompareTarget ?? null,
      hasConstructionStartException: input.zone?.hasConstructionStartException,
    });
    const basisDetail =
      ruleSpec.mode === 'CONSTRUCTION_START_EXEMPTION'
        ? '기존 모아타운은 기준일까지 착공신고를 마쳤다면 고시문 단서 예외(조합설립인가 전 소유권 확보 조건) 대상일 수 있으므로, 2단계 등기부 정밀 X-ray로 착공신고일과 숨은 함정 16개를 대조하세요.'
        : ruleSpec.isNewMoaReform
          ? '2026년 10월 모아통합기획 개편 구역은 소유권보존등기 접수일 기준으로 강화되었으므로, 2단계 등기부 정밀 X-ray로 소유권보존등기일과 숨은 함정 16개를 반드시 대조하세요.'
          : '일반 재개발·신속통합기획은 소유권보존등기일(구분소유 확보) 기준으로 분양자격을 산정하므로, 2단계 등기부 정밀 X-ray로 소유권보존등기일·예외 여부와 숨은 함정 16개를 반드시 대조하세요.';

    topRedBanners.push({
      id: 'cutoff-exceeded',
      level: 'red',
      text: `입주권 탈락 사유 의심: 구역 권리산정기준일(${cutoffIso})보다 +${exceededDays}일 늦은 준공 이력이 포착되었습니다. ${basisDetail}`,
    });
  }

  if (isGeunsaeng) {
    const purposeLabel = mainPurpose || '근린생활시설(근생)';
    topRedBanners.push({
      id: 'geunsaeng-detected',
      level: 'red',
      text: `${purposeLabel} 표기 감지: 주거용 무단 변경·입주권 탈락 사유 해당 여부를 2단계 등기부·건축물대장 정밀 X-ray로 반드시 대조하세요.`,
    });
  }

  if (input.zone?.inclusionStatus === 'BORDER_TOUCH') {
    amberNotices.push({
      id: 'border-touch-caution',
      level: 'amber',
      text: '구역 경계선 10m 인접 필지: 서울플랜+ 공간정보(참고 도면) 기준 구역 경계에 맞닿아 있어 제척·편입 변동 가능성이 있습니다. 관할 구청 최종 고시 도면에서 지번 포함 여부를 반드시 확인하세요.',
    });
  }

  if (input.zone?.isToheoje) {
    amberNotices.push({
      id: 'toheoje-live-in',
      level: 'amber',
      text: '토허제 실거주 2년 필수 구역: 갭투자(전세 승계) 불가 조건 및 허가 대상 대지지분(주거 6㎡·상업/공업 15㎡ 초과) 요건을 2단계에서 점검합니다.',
    });
  }

  if (input.zone?.verifiedStatus === 'MASTER_SYNCED' && !cutoffIso && !isNonRedev) {
    amberNotices.push({
      id: 'master-synced-layer2-pending',
      level: 'amber',
      text: '서울플랜+ 공간 경계 매칭 완료(고시 기준일 개별 확인 필요): 공식 공간정보 구역계 안에 위치하지만, 개별 서울시보 고시 기준일·토허제 세부 항목이 아직 수동 검수 전이므로 관할 구청 주거정비과와 서울시보 원문을 함께 확인하세요.',
    });
  }

  const approvalYear = approvalIso ? Number(approvalIso.slice(0, 4)) : null;
  if (!isApprovalAfterCutoff && !isNonRedev) {
    if (cutoffIso && approvalIso) {
      if (approvalYear && (approvalYear <= 2003 || approvalYear >= 2021)) {
        amberNotices.push({
          id: 'conversion-check',
          level: 'amber',
          text: '전환·신축 시점 정밀 대조 필요: 서울시 도시정비조례 전환 부칙 및 권리산정기준일 전후 지분 쪼개기·다가구→다세대 전환 이력을 등기부로 확인하세요.',
        });
      }
    } else if (!cutoffIso && !input.isUnassignedZone && input.zone?.verifiedStatus !== 'MASTER_SYNCED') {
      amberNotices.push({
        id: 'retroactive-cutoff-caution',
        level: 'amber',
        text: '소급 기준일 지정 주의: 권리산정기준일이 아직 고시되지 않았거나 건축HUB 준공일이 확인되지 않아 2단계 등기부 정밀 X-ray와 구청 확인이 필요합니다.',
      });
    }
  }

  const hasRedSignal =
    isNonRedev ||
    isPublicComplex ||
    isApprovalAfterCutoff ||
    isGeunsaeng ||
    Boolean(input.isRoadParcelToheoje);

  return {
    cutoffIso,
    approvalIso,
    exceededDays,
    isApprovalAfterCutoff,
    isGeunsaeng,
    hasRedSignal,
    topRedBanners,
    amberNotices,
  };
}
