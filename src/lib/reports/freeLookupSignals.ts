import type { BuildingHubSpec } from '@/lib/external/buildingHub';
import type { ZoneLookupInfo } from '@/lib/external/lookupService';
import { resolveCutoffComparisonRule } from '@/lib/rules/engine';
import type { ProjectLaw, ProjectStage } from '@/lib/rules/types';

export interface FreeLookupSignalInput {
  zone:
    | (Pick<ZoneLookupInfo, 'rightsCutoffDate' | 'isToheoje'> &
        Partial<
          Pick<
            ZoneLookupInfo,
            | 'zoneName'
            | 'projectLaw'
            | 'currentStage'
            | 'isSpeculativeZone'
            | 'toheojeScope'
            | 'cutoffTriggerType'
            | 'baseDateCompareTarget'
            | 'hasConstructionStartException'
            | 'inclusionStatus'
            | 'verifiedStatus'
            | 'subType'
            | 'cleanupUrl'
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

export type HiddenRiskCheckSource = 'REGISTRY_PDF' | 'MANUAL_CHECK';

export interface FreeLookupHiddenRisk {
  id: string;
  checkSource: HiddenRiskCheckSource;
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

export interface CleanupSearchLinkInfo {
  url: string;
  keyword: string;
  isDirectLink: boolean;
  label: string;
}

export interface CutoffComparisonContext {
  tone: 'green' | 'red' | 'amber' | 'neutral';
  badge: string;
  summary: string;
  detail: string | null;
}

export interface TransferStageContext {
  tone: 'green' | 'red' | 'amber' | 'neutral';
  headline: string;
  stageLabel: string;
  explanation: string;
}

const SEOUL_CLEANUP_PROJECT_SEARCH_BASE =
  'https://cleanup.seoul.go.kr/cleanup/bsnssttus/lscrMainIndx.do';
const SEOUL_CLEANUP_INTEGRATED_SEARCH_BASE =
  'https://cleanup.seoul.go.kr/cleanup/datasearch/index.do';

const MOA_TRANSFER_RESTRICTED_STAGES: ReadonlySet<ProjectStage> = new Set([
  'UNION_OR_TRUST',
  'CONTRACTOR_SELECTED',
  'PROJECT_APPROVED',
  'MGMT_DISPOSAL',
]);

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

/**
 * 일수 차이를 초보자 친화적인 한국어 기간(예: "약 19년 8개월", "약 5개월", "14일")으로 변환한다.
 */
export function formatDateGapKorean(absDays: number): string {
  const safeDays = Math.max(0, Math.round(absDays));
  if (safeDays >= 365) {
    const years = Math.floor(safeDays / 365.25);
    const remainingMonths = Math.floor((safeDays - years * 365.25) / 30.4375);
    if (remainingMonths > 0) {
      return `약 ${years}년 ${remainingMonths}개월`;
    }
    return `약 ${years}년`;
  }
  if (safeDays >= 30) {
    const months = Math.floor(safeDays / 30.4375);
    return `약 ${months}개월`;
  }
  return `${safeDays}일`;
}

/**
 * DB 영문 sub_type 코드 + project_law를 일반인이 즉시 이해하는 구체적 사업 유형명으로 변환한다.
 */
export function getFriendlyProjectName(
  zone: Pick<ZoneLookupInfo, 'projectLaw' | 'subType' | 'zoneName'>
): string {
  const subRaw = (zone.subType ?? '').trim();
  const subUpper = subRaw.toUpperCase();
  const name = zone.zoneName;

  if (zone.projectLaw === 'NON_REDEV') {
    switch (subUpper) {
      case 'STATION_ACTIVATION':
        return '역세권 활성화 사업 (비정비)';
      case 'YOUTH_HOUSING':
        return '청년안심주택 (비정비)';
      case 'MIRINAEJIP':
        return '미리내집 (비정비)';
      case 'URBAN_REGEN_AREA':
        return '도시재생활성화지역 (비정비)';
      case 'REMODELING':
        return '리모델링 사업 (비정비)';
      case 'URBAN_DEV':
        return '도시개발사업 (비정비)';
      case 'PUBLIC_HOUSING_DISTRICT':
        return '공공주택지구 (비정비)';
      case 'MARKET_REDEV':
        return '시장정비사업 (비정비)';
      default:
        return '비정비사업 (입주권 비대상)';
    }
  }

  if (zone.projectLaw === 'PUBLIC_COMPLEX' || subUpper === 'PUBLIC_COMPLEX') {
    return '도심 공공주택 복합사업';
  }
  if (zone.projectLaw === 'PRIVATE_COMPLEX' || subUpper === 'PRIVATE_COMPLEX') {
    return '민간 도심복합개발';
  }
  if (zone.projectLaw === 'MOA_TOWN') {
    switch (subUpper) {
      case 'GARO':
        return '가로주택정비사업 (소규모)';
      case 'JAYUL':
        return '자율주택정비사업 (소규모)';
      case 'SMALL_RECON':
        return '소규모재건축';
      case 'SMALL_REDEV':
        return '소규모재개발';
      default:
        return '모아타운 (소규모 정비)';
    }
  }
  if (zone.projectLaw === 'PROMOTION_DISTRICT') {
    if (subUpper === 'RETENTION_REDEV' || subUpper === 'RETENTION_MGMT') {
      return '재정비촉진지구 존치구역';
    }
    return '재정비촉진지구 (뉴타운)';
  }

  // URBAN_REDEV 세부 유형 정확 분기 (DB 영문 코드 SHINTONG / PUBLIC_REDEV 포함)
  if (
    subUpper === 'SHINTONG' ||
    subRaw.includes('신통') ||
    subRaw.includes('신속통합') ||
    name.includes('신통') ||
    name.includes('신속통합')
  ) {
    return '신속통합기획 재개발';
  }
  if (
    subUpper === 'PUBLIC_REDEV' ||
    subRaw.includes('공공재개발') ||
    name.includes('공공재개발')
  ) {
    return '공공재개발';
  }
  if (subUpper === 'RECON_APT' || subUpper === 'RECON_DETACHED') {
    return '재건축 정비사업';
  }
  if (subUpper === 'URBAN_COMMERCIAL') {
    return '도시정비형 재개발';
  }
  if (subUpper === 'STATION_LONG_TERM') {
    return '역세권 장기전세 재개발';
  }
  if (subUpper === 'RESIDENTIAL_ENV') {
    return '주거환경개선사업';
  }
  return '일반 재개발';
}

export function getFriendlyStageLabel(
  zone: Pick<ZoneLookupInfo, 'zoneName' | 'currentStage'>
): string {
  if (zone.zoneName.includes('상도15') && zone.currentStage === 'PROJECT_APPROVED') {
    return '사업시행계획인가(공람) · 신탁방식';
  }
  switch (zone.currentStage) {
    case 'PRE_CANDIDATE':
      return '사전 검토·초기 단계';
    case 'CANDIDATE':
      return '후보지 선정 단계 (구역 지정 전)';
    case 'ZONE_DESIGNATED':
      return '정비구역 지정 완료';
    case 'UNION_OR_TRUST':
      return '조합설립·신탁지정 단계';
    case 'CONTRACTOR_SELECTED':
      return '시공사 선정 단계';
    case 'PROJECT_APPROVED':
      return '사업시행계획인가 단계';
    case 'MGMT_DISPOSAL':
      return '관리처분인가 완료 단계';
    default:
      return zone.currentStage;
  }
}

/**
 * 사업 진행 단계를 단순 라벨이 아닌 '지금 매수 시 입주권 승계(거래 가능 여부)' 맥락으로 번역한다.
 */
export function evaluateTransferStageContext(
  zone: Pick<
    ZoneLookupInfo,
    'zoneName' | 'projectLaw' | 'currentStage' | 'isSpeculativeZone' | 'rightsCutoffDate'
  > | null
): TransferStageContext {
  if (!zone) {
    return {
      tone: 'neutral',
      headline: '정비사업 미추진 (일반 주택 거래)',
      stageLabel: '지정 구역 없음',
      explanation:
        '현재 지정된 재개발·모아타운 구역이 아니므로 정비사업 조합원 지위 양도 제한이 적용되지 않습니다.',
    };
  }

  const stageLabel = getFriendlyStageLabel(zone);
  const isSpeculative = zone.isSpeculativeZone !== false;

  if (zone.projectLaw === 'NON_REDEV') {
    return {
      tone: 'red',
      headline: '조합원 입주권 비대상 구역',
      stageLabel,
      explanation:
        '일반 재개발처럼 조합원 입주권이 부여되는 방식이 아닙니다. 매수 전 관할 구청 도시계획과에서 사업 방식을 반드시 확인하세요.',
    };
  }

  if (zone.projectLaw === 'PUBLIC_COMPLEX') {
    const cutoffText = normalizeIsoDate(zone.rightsCutoffDate) ?? '우선공급기준일';
    return {
      tone: 'red',
      headline: '매수 취득일 제한 (현금청산 주의)',
      stageLabel,
      explanation: `도심 공공주택 복합사업은 진행 단계와 무관하게 기준일(${cutoffText}) 이후 매수하면 원칙적 현금청산입니다. 기준일 전 보유자 물건의 무주택자 1회 승계 예외만 허용됩니다.`,
    };
  }

  if (zone.projectLaw === 'MOA_TOWN') {
    const isRestricted = isSpeculative && MOA_TRANSFER_RESTRICTED_STAGES.has(zone.currentStage);
    if (isRestricted) {
      return {
        tone: 'red',
        headline: '입주권 승계 원칙적 제한 (거래 주의)',
        stageLabel: `${stageLabel} · 조합설립 이후`,
        explanation:
          '모아타운(소규모정비)은 일반 재개발과 달리 조합설립인가 이후부터 투기과열지구 지위 양도가 제한됩니다. 집주인 1주택 5년 소유·3년 거주 등 예외 요건을 반드시 확인하세요.',
      };
    }
    return {
      tone: 'green',
      headline: '지금 매수 시 입주권 승계 가능 구간',
      stageLabel: `${stageLabel} · 조합설립 전`,
      explanation:
        '모아타운은 조합설립인가 이후부터 매매 시 입주권 승계가 막힙니다. 아직 조합설립 전 단계이므로 거래 자체로 승계가 제한되지는 않습니다.',
    };
  }

  // 일반 재개발 · 신속통합기획 · 공공재개발 · 재정비촉진지구 · 민간 도심복합개발
  if (isSpeculative && zone.currentStage === 'MGMT_DISPOSAL') {
    return {
      tone: 'red',
      headline: '입주권 승계 원칙적 제한 (거래 주의)',
      stageLabel: `${stageLabel} · 관리처분 후`,
      explanation:
        '서울 전역(투기과열지구) 재개발은 관리처분인가 이후 매수 시 원칙적으로 조합원 입주권이 승계되지 않습니다. 집주인 1주택 10년 소유·5년 거주 등 법정 예외를 반드시 확인하세요.',
    };
  }

  if (zone.currentStage === 'PROJECT_APPROVED') {
    return {
      tone: 'green',
      headline: '지금 매수 시 입주권 승계 가능 (관리처분 전)',
      stageLabel: `${stageLabel} · 관리처분 전`,
      explanation:
        '서울 재개발은 관리처분인가 이후부터 입주권 승계가 막힙니다. 현재는 관리처분 전이라 승계 가능 구간이지만, 인가가 임박할 수 있으니 잔금·등기 일정을 꼭 맞추세요.',
    };
  }

  return {
    tone: 'green',
    headline: '지금 매수 시 입주권 승계 가능 (관리처분 전)',
    stageLabel: `${stageLabel} · 관리처분 전`,
    explanation:
      '서울 전역(투기과열지구) 재개발은 관리처분인가 이후부터 매매 시 입주권 승계가 막힙니다. 아직 관리처분 전 단계이므로 매수 자체로 입주권 승계가 제한되지는 않습니다.',
  };
}

/**
 * 구역 권리산정기준일과 이 건물의 준공일을 하나의 맥락으로 대조해 1줄 판정 요약을 만든다.
 */
export function evaluateCutoffBuildingComparison(params: {
  zone:
    | Pick<
        ZoneLookupInfo,
        | 'projectLaw'
        | 'rightsCutoffDate'
        | 'cutoffTriggerType'
        | 'baseDateCompareTarget'
        | 'hasConstructionStartException'
      >
    | null;
  approvalDate: string | null;
  isLedgerUnavailable: boolean;
  isUnassignedZone: boolean;
}): CutoffComparisonContext {
  const { zone, isLedgerUnavailable, isUnassignedZone } = params;
  const cutoffIso = normalizeIsoDate(zone?.rightsCutoffDate);
  const approvalIso = isLedgerUnavailable ? null : normalizeIsoDate(params.approvalDate);

  if (!zone || isUnassignedZone) {
    return {
      tone: 'neutral',
      badge: '정비구역 미지정',
      summary: '현재 적용 중인 정비구역 권리산정기준일이 없어 기준일 대조 대상이 아닙니다.',
      detail: approvalIso
        ? `이 건물은 ${approvalIso} 준공 건물이며, 추후 구역 후보지로 추진될 경우 과거 지분 분할 이력을 확인하는 것이 안전합니다.`
        : null,
    };
  }

  if (zone.projectLaw === 'NON_REDEV') {
    return {
      tone: 'red',
      badge: '비정비사업 · 입주권 기준일 미적용',
      summary: '일반 재개발·모아타운이 아니어서 조합원 입주권 권리산정기준일이 적용되지 않습니다.',
      detail: '건물 준공일과 무관하게 새 아파트 입주권 부여 사업인지 구청 도시계획과에 먼저 확인하세요.',
    };
  }

  if (!cutoffIso) {
    return {
      tone: 'amber',
      badge: '공식 기준일 미고시 · 소급 지정 주의',
      summary:
        '아직 공식 권리산정기준일이 고시되지 않았습니다. 추후 자치구 추천일 등으로 소급 지정될 수 있습니다.',
      detail: approvalIso
        ? `이 건물은 ${approvalIso} 준공 건물입니다. 신축·지분 쪼개기 이력이 없는지 등기부로 미리 확인해 두세요.`
        : '공공 건축물대장 준공일이 조회되지 않아 2단계에서 등기부·건축물대장 확인이 필요합니다.',
    };
  }

  if (isLedgerUnavailable || !approvalIso) {
    return {
      tone: 'amber',
      badge: '건물 준공일 미확인 · 2단계 대조 필요',
      summary: `구역 기준일(${cutoffIso})은 확인됐지만, 공공 건축물대장에서 이 건물의 준공일이 자동 조회되지 않았습니다.`,
      detail: '2단계에서 등기부등본과 건축물대장 PDF를 올려 기준일 전후 여부를 직접 대조해 주세요.',
    };
  }

  const diffDays = calcUtcDaysDiff(cutoffIso, approvalIso);
  if (diffDays === null) {
    return {
      tone: 'amber',
      badge: '날짜 대조 확인 필요',
      summary: `기준일(${cutoffIso})과 준공일(${approvalIso})의 선후 관계를 2단계에서 정밀 확인해 주세요.`,
      detail: null,
    };
  }

  const gapText = formatDateGapKorean(Math.abs(diffDays));

  if (zone.projectLaw === 'PUBLIC_COMPLEX') {
    if (diffDays <= 0) {
      return {
        tone: 'red',
        badge: '건물은 구축이나 매매 취득일 주의',
        summary: `이 건물은 우선공급기준일(${cutoffIso})보다 ${gapText} 먼저 준공됐지만, 도심 공공주택 복합사업은 건물 연식이 아니라 '매매 취득일'로 현금청산이 갈립니다.`,
        detail:
          '오래된 빌라라도 기준일 이후 매수하면 원칙적 현금청산이므로, 현 집주인의 취득일과 무주택자 1회 예외 여부를 반드시 확인하세요.',
      };
    }
    return {
      tone: 'red',
      badge: '기준일 이후 준공 · 현금청산 고위험',
      summary: `우선공급기준일(${cutoffIso})보다 ${gapText}(+${diffDays}일) 늦게 준공된 건물입니다.`,
      detail: '기준일 이후 신축·매수 물건으로 원칙적 현금청산 위험이 매우 높습니다.',
    };
  }

  if (diffDays <= 0) {
    const isSameDay = diffDays === 0;
    return {
      tone: 'green',
      badge: '1차 신축 기준 통과',
      summary: isSameDay
        ? `이 건물은 권리산정기준일(${cutoffIso}) 당일 준공된 건물로, 1차 신축 연식 기준은 통과했습니다.`
        : `이 건물은 권리산정기준일(${cutoffIso})보다 ${gapText} 먼저 준공되어, 1차 신축 연식 기준은 문제가 없습니다.`,
      detail:
        '다만 준공 이후 중간에 집을 쪼갠 기록(분할·다가구→다세대 전환 등)이 없는지는 아래 등기부 확인이 필요합니다.',
    };
  }

  const ruleSpec = resolveCutoffComparisonRule({
    projectLaw: zone.projectLaw,
    rightsCutoffDate: cutoffIso,
    cutoffTriggerType: zone.cutoffTriggerType,
    baseDateCompareTarget: zone.baseDateCompareTarget,
    hasConstructionStartException: zone.hasConstructionStartException,
  });

  return {
    tone: 'red',
    badge: `기준일보다 +${diffDays}일 늦은 준공 · 탈락 고위험`,
    summary: `이 건물은 권리산정기준일(${cutoffIso})보다 ${gapText}(+${diffDays}일) 늦게 준공되어 신축 입주권 탈락 위험이 매우 높습니다.`,
    detail:
      ruleSpec.mode === 'CONSTRUCTION_START_EXEMPTION'
        ? '기존 모아타운은 기준일까지 착공신고를 마쳤다면 예외 인정 가능성이 있으므로 2단계에서 착공일·등기부를 정밀 대조하세요.'
        : '기준일 이후 신축·보존등기 물건은 원칙적 현금청산 대상이므로 2단계 등기부 정밀 대조가 필수입니다.',
  };
}

/**
 * 구역명에서 서울시 정비사업 정보몽땅 사업장검색(asscNm)에 가장 정확히 매칭되는 핵심 키워드를 추출한다.
 */
export function extractCleanupSearchKeyword(zoneName: string): string {
  const raw = zoneName.trim();
  if (!raw) return '';

  const beforeParen = raw.split('(')[0]?.trim() ?? '';
  const cleanedPrimary = beforeParen
    .replace(/\s*(일대|일원|번지|모아타운|신통기획|신속통합기획|공공재개발|주택정비형|도시정비형|재개발사업|재건축사업|도심공공주택복합사업|정비구역)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleanedPrimary.length >= 2) {
    return cleanedPrimary;
  }

  const fallback = raw
    .replace(/[()]/g, ' ')
    .replace(/\s*(일대|일원|모아타운|신통기획|신속통합기획)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return fallback || raw;
}

/**
 * 서울시 정비사업 정보몽땅 링크를 해당 사업장이 바로 검색된 URL로 생성한다.
 * - DB에 개별 사업장 카페/상세 직통 URL이 이미 저장되어 있으면 최우선 사용
 * - 미저장 시: 일반 정비사업은 사업장검색(lscrMainIndx.do?scupBsnsSttus.asscNm=...),
 *   도심공공주택복합사업은 통합검색(datasearch/index.do?searchValue=...)으로 직결
 */
export function buildSeoulCleanupSearchUrl(
  zone: Pick<ZoneLookupInfo, 'zoneName' | 'projectLaw' | 'cleanupUrl'>
): CleanupSearchLinkInfo {
  const keyword = extractCleanupSearchKeyword(zone.zoneName);
  const direct = (zone.cleanupUrl ?? '').trim();

  if (
    direct &&
    /^https?:\/\//i.test(direct) &&
    !/^https?:\/\/cleanup\.seoul\.go\.kr\/?$/i.test(direct)
  ) {
    return {
      url: direct,
      keyword,
      isDirectLink: true,
      label: `정보몽땅 '${keyword || zone.zoneName}' 바로가기`,
    };
  }

  if (!keyword) {
    return {
      url: SEOUL_CLEANUP_PROJECT_SEARCH_BASE,
      keyword: '',
      isDirectLink: false,
      label: '서울시 정비사업 정보몽땅 사업장검색',
    };
  }

  if (zone.projectLaw === 'PUBLIC_COMPLEX') {
    return {
      url: `${SEOUL_CLEANUP_INTEGRATED_SEARCH_BASE}?searchValue=${encodeURIComponent(keyword)}`,
      keyword,
      isDirectLink: false,
      label: `정보몽땅에서 '${keyword}' 검색`,
    };
  }

  return {
    url: `${SEOUL_CLEANUP_PROJECT_SEARCH_BASE}?scupBsnsSttus.asscNm=${encodeURIComponent(keyword)}`,
    keyword,
    isDirectLink: false,
    label: `정보몽땅에서 '${keyword}' 검색`,
  };
}

export function evaluateFreeLookupSignals(
  input: FreeLookupSignalInput
): FreeLookupSignalSummary {
  const projectLaw: ProjectLaw = input.zone?.projectLaw ?? 'URBAN_REDEV';
  const isNonRedev = projectLaw === 'NON_REDEV';
  const isPublicComplex = projectLaw === 'PUBLIC_COMPLEX';
  const isMoaTown = projectLaw === 'MOA_TOWN';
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
  // 법령 주의: 2003.12.30 서울시 도시정비조례 부칙은 일반 재개발·촉진지구에 적용되며,
  // 모아타운(소규모주택정비법)은 구역 권리산정기준일 이후 전환만 문제됨.
  const isConversionWindowBuilding = Boolean(
    !isMoaTown &&
      !isNonRedev &&
      !isPublicComplex &&
      approvalYear !== null &&
      approvalYear >= 2000 &&
      approvalYear <= 2006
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
      projectLaw,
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

  // 경계선 인접 · 공간정보 미검수 · 기준일 미고시 등 진짜 예외 유의 안내만 유지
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

  // [2단] 주소만으로 못 보는 위험 — '등기부 PDF로 자동 검사 가능한 항목(REGISTRY_PDF)' vs
  //       '등기부에도 안 나와 계약 전 직접 확인해야 하는 항목(MANUAL_CHECK)'을 엄격히 분리
  if (isNonRedev) {
    hiddenRisks.push(
      {
        id: 'non-redev-registry',
        checkSource: 'REGISTRY_PDF',
        title: '등기부에 숨은 권리 하자(압류·신탁·근저당) 및 근생 개조 여부',
        description:
          '재개발 여부와 별개로 압류·가압류·신탁 등기나 주택으로 불법 개조한 근린생활시설인지 등기부등본과 건축물대장으로 바로 확인할 수 있습니다.',
      },
      {
        id: 'non-redev-verify',
        checkSource: 'MANUAL_CHECK',
        title: '관할 구청 도시계획과에서 입주권 부여 사업인지 직접 확인',
        description:
          '비정비사업 구역은 일반 재개발처럼 새 아파트 입주권이 자동 나오지 않습니다. 등기부만으로는 사업 추진 방식 변경 여부를 알 수 없으므로 구청 확인이 필요합니다.',
      }
    );
  } else {
    if (isPublicComplex) {
      hiddenRisks.push({
        id: 'public-complex-acquisition',
        checkSource: 'REGISTRY_PDF',
        title: `현재 집주인이 기준일(${cutoffIso ?? '고시 기준일'}) 이전부터 갖고 있던 집인지`,
        description:
          '도심 공공주택 복합사업은 집이 오래됐어도 기준일 이후 매매로 넘어온 집이면 입주권 승계가 막힐 수 있습니다. 등기부에 적힌 집주인의 매수 날짜를 대조해 드립니다.',
      });
    } else if (cutoffIso) {
      if (isApprovalAfterCutoff) {
        hiddenRisks.push({
          id: 'cutoff-registry-split',
          checkSource: 'REGISTRY_PDF',
          title: `등기부 첫 등기 날짜와 과거 변동 기록이 기준일(${cutoffIso}) 이후인지`,
          description:
            '건축물대장 준공일이 기준일보다 늦게 잡혔습니다. 등기부 원본의 첫 등기 날짜와 빨간 줄이 그어진 과거 기록(말소사항)을 읽어 입주권 예외 가능성을 정밀 확인합니다.',
        });
      } else {
        const yearPrefix = approvalYear ? `${approvalYear}년 준공된 ` : '';
        hiddenRisks.push({
          id: 'cutoff-registry-split',
          checkSource: 'REGISTRY_PDF',
          title: `준공 이후 집을 몰래 쪼갠 기록(지분 쪼개기)이 기준일(${cutoffIso}) 뒤에 없는지`,
          description: `겉으로는 ${yearPrefix}오래된 건물이라도, 나중에 집을 여러 세대로 쪼개거나 토지·건물을 분리해 새로 등기한 날짜가 기준일(${cutoffIso}) 이후라면 입주권이 안 나올 수 있습니다. 등기부의 빨간 줄이 그어진 과거 기록(말소사항)까지 확인해야 합니다.`,
        });
      }
    } else {
      hiddenRisks.push({
        id: 'future-retroactive-split',
        checkSource: 'REGISTRY_PDF',
        title: '향후 기준일이 소급 지정될 때 걸릴 수 있는 신축·지분 쪼개기 기록',
        description:
          '추후 정비구역으로 지정되면 과거 구청 추천일로 기준일이 소급될 수 있습니다. 등기부 과거 기록에 세대 분할이나 지분 쪼개기 흔적이 없는지 미리 확인해 드립니다.',
      });
    }

    if (isConversionWindowBuilding) {
      const cutoffContext = cutoffIso
        ? `구역 기준일(${cutoffIso})과 별개로, `
        : '';
      hiddenRisks.push({
        id: 'conversion-2003-window',
        checkSource: 'REGISTRY_PDF',
        title: '2003.12.30 이후 단독·다가구에서 빌라(다세대)로 쪼개진 집인지',
        description: `${cutoffContext}서울 일반 재개발은 서울시 조례에 따라 2003년 12월 30일 이후 다가구주택을 다세대 빌라로 바꾼 집도 입주권을 1개만 줍니다. 2000~2006년 지어진 빌라에서 가장 흔한 함정이므로 등기부와 건축물대장 변동 기록을 확인합니다.`,
      });
    }

    hiddenRisks.push({
      id: 'registry-rights-and-land-share',
      checkSource: 'REGISTRY_PDF',
      title: '등기부에 숨은 대지지분·압류·신탁·근저당 및 권리 하자 여부',
      description:
        '주소 조회만으로는 이 호수의 정확한 대지지분(토허제·과소필지 기준)과 신탁·압류·임차권등기 같은 권리 하자를 알 수 없습니다. 등기부 PDF를 올리면 17대 항목과 함께 자동 검사합니다.',
    });

    hiddenRisks.push({
      id: 'multi-owner-trap',
      checkSource: 'MANUAL_CHECK',
      title: '현재 집주인이 같은 구역에 집을 여러 채 가진 다물권자인지',
      description:
        '이 항목은 등기부등본 PDF를 올려도 알 수 없습니다(등기부에는 이 집 1채 정보만 나옵니다). 다물권자 집을 사면 입주권이 막히므로 계약 전 집주인의 지방세 세목별 과세증명서(재산세)를 직접 확인하고 계약서에 방어 특약을 넣어야 합니다.',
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
