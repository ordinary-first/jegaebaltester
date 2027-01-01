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
            | 'toheojeScope'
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

export interface FreeLookupHiddenRisk {
  id: string;
  title: string;
  description: string;
}

export interface FreeLookupSignalSummary {
  cutoffIso: string | null;
  approvalIso: string | null;
  exceededDays: number | null;
  isApprovalAfterCutoff: boolean;
  isGeunsaeng: boolean;
  isFullToheoje: boolean;
  isRoadOnlyToheoje: boolean;
  isConversionWindowBuilding: boolean;
  hasRedSignal: boolean;
  topRedBanners: FreeLookupBanner[];
  amberNotices: FreeLookupBanner[];
  hiddenRisks: FreeLookupHiddenRisk[];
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
  const approvalYear = approvalIso ? Number(approvalIso.slice(0, 4)) : null;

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

  // 토허제 범위 정확 분기: ROAD_ONLY(도로 필지 한정)를 전면 실거주 2년 필수로 오표기하지 않음
  const isRoadOnlyToheoje = Boolean(
    input.zone?.isToheoje && input.zone.toheojeScope === 'ROAD_ONLY'
  );
  const isFullToheoje = Boolean(
    input.zone?.isToheoje && input.zone.toheojeScope !== 'ROAD_ONLY'
  );

  // 2000~2006년 사용승인 구축(2003.12.30 다가구→다세대 전환 집중 구간) 판별
  const isConversionWindowBuilding = Boolean(
    approvalYear !== null && approvalYear >= 2000 && approvalYear <= 2006
  );

  const topRedBanners: FreeLookupBanner[] = [];
  const amberNotices: FreeLookupBanner[] = [];
  const hiddenRisks: FreeLookupHiddenRisk[] = [];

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
      text: `도심 공공주택 복합사업 구역 감지: 일반 재개발과 달리 오래된 구축 빌라라도 우선공급기준일(${cutoffIso ?? '고시 기준일'}) 이후 매매로 취득하면 원칙적 현금청산 대상입니다. 2단계 등기부 정밀 X-ray에서 이전 소유자 취득일과 1회 예외 승계 가능성을 반드시 확인하세요.`,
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
      text: `${purposeLabel} 표기 감지: 주택이 아닌 근린생활시설로 등록되어 있어 주거용 무단 변경·현금청산 위험이 큽니다. 2단계 등기부·건축물대장 교차 검증으로 반드시 확인하세요.`,
    });
  }

  // 경계선 인접 · 공간정보 미검수 · 기준일 미고시 등 실제 예외 유의사항만 간결히 유지 (토허제/전환 중복 박스 제거)
  if (input.zone?.inclusionStatus === 'BORDER_TOUCH') {
    amberNotices.push({
      id: 'border-touch-caution',
      level: 'amber',
      text: '구역 경계선 10m 인접 필지: 서울시 공식 공간정보 도면상 구역 경계에 맞닿아 있어 제척·편입 변동 가능성이 있습니다. 관할 구청 최종 고시 도면에서 지번 포함 여부를 꼭 재확인하세요.',
    });
  }

  if (input.zone?.verifiedStatus === 'MASTER_SYNCED' && !cutoffIso && !isNonRedev) {
    amberNotices.push({
      id: 'master-synced-layer2-pending',
      level: 'amber',
      text: '서울시 공식 구역 도면에는 포함되지만, 개별 서울시보 고시 기준일과 토지거래허가 세부 조건은 아직 수동 검수 전입니다. 관할 구청 주거정비과와 서울시보 원문을 함께 확인하세요.',
    });
  }

  if (
    !isNonRedev &&
    !cutoffIso &&
    !input.isUnassignedZone &&
    input.zone?.verifiedStatus !== 'MASTER_SYNCED'
  ) {
    amberNotices.push({
      id: 'retroactive-cutoff-caution',
      level: 'amber',
      text: '아직 공식 권리산정기준일이 고시되지 않았습니다. 추후 자치구 추천일로 소급 지정될 수 있으므로 신축·지분 분할 이력을 미리 점검하세요.',
    });
  }

  // [2단] 주소만으로는 절대 알 수 없는 위험 체크리스트 (이 집 맞춤 2~3개)
  if (isNonRedev) {
    hiddenRisks.push(
      {
        id: 'non-redev-verify',
        title: '관할 구청 도시계획과에서 입주권 부여 사업 여부 확인',
        description:
          '비정비사업 구역은 일반 재개발처럼 새 아파트 입주권이 자동 나오지 않습니다. 실제 사업 추진 방식과 매수 목적을 반드시 확인해야 합니다.',
      },
      {
        id: 'non-redev-registry',
        title: '등기부 말소 이력·권리하자 및 건축물대장 불일치 여부',
        description:
          '정비사업 여부와 별개로 압류·근저당·근생 불법 개조·위반건축물 여부를 등기부와 건축물대장으로 교차 확인해야 안전합니다.',
      }
    );
  } else {
    if (isPublicComplex) {
      hiddenRisks.push({
        id: 'public-complex-acquisition',
        title: `현 집주인의 매수 취득일이 기준일(${cutoffIso ?? '고시 기준일'}) 이전인지`,
        description:
          '도심 공공주택 복합사업은 집이 오래됐어도 기준일 이후 매매된 물건이면 입주권 승계가 막힐 수 있습니다. 등기부 갑구 취득일과 무주택 1회 승계 요건을 대조해야 합니다.',
      });
    } else if (cutoffIso) {
      hiddenRisks.push({
        id: 'cutoff-registry-split',
        title: `등기부 소유권보존등기일·지분 쪼개기가 기준일(${cutoffIso}) 이후인지`,
        description:
          '건축물대장 준공일만으로는 안심할 수 없습니다. 등기부의 소유권보존등기일과 말소된 취소선 이력에 기준일 이후 분할·신축 흔적이 숨어 있는지 확인해야 합니다.',
      });
    } else {
      hiddenRisks.push({
        id: 'future-retroactive-split',
        title: '향후 기준일 소급 시 걸릴 수 있는 신축·지분 쪼개기 이력',
        description:
          '추후 정비구역으로 지정되면 과거 추천일로 기준일이 소급될 수 있습니다. 등기부상 분할·전환 시점을 미리 확인해 두어야 합니다.',
      });
    }

    if (isConversionWindowBuilding) {
      hiddenRisks.push({
        id: 'conversion-2003-window',
        title: '2003.12.30 이후 다가구에서 다세대로 쪼개진 집인지',
        description:
          '2000~2006년 지어진 구축 빌라는 원래 단독·다가구였다가 기준일 이후 다세대로 전환된 사례가 많습니다. 등기부 말소 이력과 건축물대장 변동사항 확인이 필요합니다.',
      });
    }

    hiddenRisks.push({
      id: 'multi-owner-trap',
      title: '현재 집주인이 같은 구역에 집을 여러 채 가진 다물권자인지',
      description:
        '등기부등본에는 집주인이 같은 구역에 숨겨둔 다른 빌라가 나오지 않습니다. 다물권자 집을 사면 입주권이 막히므로 계약 전 재산세 과세증명서 확인과 방어 특약이 필수입니다.',
    });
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
    isFullToheoje,
    isRoadOnlyToheoje,
    isConversionWindowBuilding,
    hasRedSignal,
    topRedBanners,
    amberNotices,
    hiddenRisks,
  };
}
