import {
  LAW_SOURCE_URLS,
  MOA_TRANSFER_EXCEPTION_YEARS,
  REDEV_TRANSFER_EXCEPTION_YEARS,
  SEOUL_ORDINANCE_DATES,
} from './constants';
import type {
  BaseDateCompareTarget,
  CutoffTriggerType,
  ExclusiveUsage,
  ProjectLaw,
  ProjectStage,
} from './types';

export const MOA_TRANSFER_RESTRICTED_STAGES: ReadonlySet<ProjectStage> = new Set([
  'UNION_OR_TRUST',
  'CONTRACTOR_SELECTED',
  'PROJECT_APPROVED',
  'MGMT_DISPOSAL',
]);

/**
 * YYYY-MM-DD / YYYY.MM.DD / YYYY/MM/DD / YYYYMMDD 날짜 문자열을 타임존 오차 없는 ISO(YYYY-MM-DD)로 정규화한다.
 */
export function normalizeIsoDateSSOT(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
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

export function compareIsoDateSSOT(a: string, b: string): -1 | 0 | 1 {
  if (a > b) return 1;
  if (a < b) return -1;
  return 0;
}

/**
 * 지목이 도로(사도) 필지인지 단일 기준으로 판별한다.
 */
export function isRoadLandCategory(landCategory?: string | null): boolean {
  const cleaned = (landCategory ?? '').trim();
  return cleaned === '도' || cleaned === '도로';
}

/**
 * 비주거(근린생활시설·상가·사무소·업무시설·오피스텔) 용도 텍스트를 단일 기준으로 판별한다.
 */
export function isGeunsaengPurposeLabel(purposeName?: string | null): boolean {
  const name = (purposeName ?? '').trim();
  if (!name) return false;
  return (
    name.includes('근린생활') ||
    name.includes('근생') ||
    name.includes('소매점') ||
    name.includes('사무소') ||
    name.includes('일반음식점') ||
    name.includes('휴게음식점') ||
    name.includes('음식점') ||
    name.includes('종교집회장') ||
    name.includes('판매시설') ||
    name.includes('상가')
  );
}

export function isNonResidentialPurposeLabelSSOT(purposeName?: string | null): boolean {
  const name = (purposeName ?? '').trim();
  if (!name) return false;
  return (
    isGeunsaengPurposeLabel(name) ||
    name.includes('오피스텔') ||
    name.includes('업무시설')
  );
}

export function isResidentialPurposeLabelSSOT(purposeName?: string | null): boolean {
  const name = (purposeName ?? '').trim();
  if (!name) return false;
  if (isNonResidentialPurposeLabelSSOT(name)) return false;
  return (
    name.includes('다세대') ||
    name.includes('연립') ||
    name.includes('공동주택') ||
    name.includes('아파트') ||
    name.includes('도시형생활주택') ||
    name.includes('단독') ||
    name.includes('다가구') ||
    name.includes('주택')
  );
}

export function classifyPurposeUsage(purposeName?: string | null): ExclusiveUsage {
  const name = (purposeName ?? '').trim();
  if (!name) return 'OTHER';
  if (isGeunsaengPurposeLabel(name)) return 'NEIGHBORHOOD_FACILITY';
  if (name.includes('오피스텔') || name.includes('업무시설')) return 'OFFICETEL';
  if (name.includes('단독') || name.includes('다가구')) return 'DETACHED_HOUSE';
  if (
    name.includes('다세대') ||
    name.includes('연립') ||
    name.includes('공동주택') ||
    name.includes('아파트') ||
    name.includes('도시형생활주택')
  ) {
    return 'RESIDENTIAL_VILLA';
  }
  return 'OTHER';
}

export interface CutoffComparisonPolicySpec {
  mode: 'PRESERVATION_REG' | 'CONSTRUCTION_START_EXEMPTION';
  isNewMoaReform: boolean;
  basisLabel: string;
  shortDateLabel: string;
  lawRef: string;
  lawUrl: string;
}

/**
 * 사업 유형·고시 시점별 권리산정기준일 법정 비교 시점 단일 진실 원천 (SSOT).
 * - 일반 재개발 / 신속통합기획 / 촉진지구 / 민간 도심복합개발(제28조): 소유권보존등기일
 * - 기존 모아타운 (2026.10 이전): 착공신고일 단서 예외
 * - 신규 모아타운 (2026.10 모아통합기획 개편 이후): 소유권보존등기 접수일
 */
export function resolveCutoffComparisonPolicy(input: {
  projectLaw: ProjectLaw;
  rightsCutoffDate?: string | null;
  cutoffTriggerType?: CutoffTriggerType | string | null;
  baseDateCompareTarget?: BaseDateCompareTarget | null;
  hasConstructionStartException?: boolean;
}): CutoffComparisonPolicySpec {
  const cutoff = normalizeIsoDateSSOT(input.rightsCutoffDate);
  const trigger = (input.cutoffTriggerType ?? '').trim().toUpperCase();
  const compareTarget = (input.baseDateCompareTarget ?? '').trim().toUpperCase();

  if (
    input.hasConstructionStartException === true ||
    compareTarget === 'CONSTRUCTION_START' ||
    trigger === 'CONSTRUCTION_START_EXEMPTION'
  ) {
    return {
      mode: 'CONSTRUCTION_START_EXEMPTION',
      isNewMoaReform: false,
      basisLabel: '착공신고일 (기존 모아타운 고시 단서 예외)',
      shortDateLabel: '착공신고일',
      lawRef: '소규모주택정비법 제24조 · 제28조의2 / 서울시 모아타운 권리산정기준일 고시 단서',
      lawUrl: LAW_SOURCE_URLS.MOA_ACT,
    };
  }

  if (input.projectLaw === 'MOA_TOWN') {
    const isNewMoaReform =
      compareTarget === 'PRESERVATION_REG' ||
      trigger === 'PRESERVATION_REG' ||
      Boolean(
        cutoff &&
          compareIsoDateSSOT(cutoff, SEOUL_ORDINANCE_DATES.MOA_REFORM_2026_10) >= 0
      );

    if (isNewMoaReform) {
      return {
        mode: 'PRESERVATION_REG',
        isNewMoaReform: true,
        basisLabel: '소유권보존등기 접수일 (2026.10 모아통합기획 강화 기준)',
        shortDateLabel: '소유권보존등기일',
        lawRef:
          '소규모주택정비법 제24조 · 제28조의2 / 서울시 모아통합기획 권리산정기준일 강화 기준(2026.10)',
        lawUrl: LAW_SOURCE_URLS.MOA_ACT,
      };
    }

    return {
      mode: 'CONSTRUCTION_START_EXEMPTION',
      isNewMoaReform: false,
      basisLabel: '착공신고일 (기존 모아타운 고시 단서 예외)',
      shortDateLabel: '착공신고일',
      lawRef: '소규모주택정비법 제24조 · 제28조의2 / 서울시 모아타운 권리산정기준일 고시 단서',
      lawUrl: LAW_SOURCE_URLS.MOA_ACT,
    };
  }

  if (input.projectLaw === 'PROMOTION_DISTRICT') {
    return {
      mode: 'PRESERVATION_REG',
      isNewMoaReform: false,
      basisLabel: '소유권보존등기일 (구분소유 확보 기준)',
      shortDateLabel: '소유권보존등기일',
      lawRef: '도시재정비촉진법 제33조 / 도시정비법 제77조 (권리산정기준일)',
      lawUrl: LAW_SOURCE_URLS.DOCHOK_ACT,
    };
  }

  if (input.projectLaw === 'PRIVATE_COMPLEX') {
    return {
      mode: 'PRESERVATION_REG',
      isNewMoaReform: false,
      basisLabel: '소유권보존등기일 (도심복합개발법 제28조 기준)',
      shortDateLabel: '소유권보존등기일',
      lawRef: '도심복합개발법 제28조 (권리산정기준일) / 서울시보 고시',
      lawUrl: LAW_SOURCE_URLS.PRIVATE_COMPLEX_ACT,
    };
  }

  return {
    mode: 'PRESERVATION_REG',
    isNewMoaReform: false,
    basisLabel: '소유권보존등기일 (구분소유 확보 기준)',
    shortDateLabel: '소유권보존등기일',
    lawRef: '도시정비법 제77조 제1항 제4호 / 서울시보 권리산정기준일 고시',
    lawUrl: LAW_SOURCE_URLS.DOJUNG_ACT,
  };
}

export interface ConversionPolicySpec {
  applicable: boolean;
  /** true이면 2010.07.16 이전 구 조례 부칙(2003-12-30) 적용 구역, false이면 현행 조례(구역 권리산정기준일) 적용 */
  usesLegacy2003Cutoff: boolean;
  effectiveCutoffDate: string | null;
  ruleTitle: string;
  lawRef: string;
  lawUrl: string;
}

/**
 * R02·X04·1단계 안내 단일 진실 원천 (SSOT):
 * - 현행 서울시 도시정비조례 제36조 제2항 제1호: "단독주택 또는 다가구주택을 권리산정기준일 후 다세대주택으로 전환한 경우"
 * - 2003-12-30 구 조례 부칙은 2010.07.16 개정 전 기본계획이 수립된 옛 구역(isPre20100716OrdinanceZone === true)에만 적용
 * - 모아타운(서울시 빈집조례 제37조 제2항 제1호), 민간 도심복합개발(제28조), 현행 신통기획·재개발은 구역 권리산정기준일 기준 적용
 */
export function resolveConversionPolicy(input: {
  projectLaw: ProjectLaw;
  rightsCutoffDate?: string | null;
  isPre20100716OrdinanceZone?: boolean;
}): ConversionPolicySpec {
  const cutoff = normalizeIsoDateSSOT(input.rightsCutoffDate);

  if (input.projectLaw === 'NON_REDEV' || input.projectLaw === 'PUBLIC_COMPLEX') {
    return {
      applicable: false,
      usesLegacy2003Cutoff: false,
      effectiveCutoffDate: null,
      ruleTitle: '다가구→다세대 전환 (권리산정기준일 기준)',
      lawRef:
        input.projectLaw === 'PUBLIC_COMPLEX'
          ? '공공주택 특별법 제40조의10 (우선공급기준일)'
          : '국토의 계획 및 이용에 관한 법률 / 서울시 도시계획사업 현황',
      lawUrl:
        input.projectLaw === 'PUBLIC_COMPLEX'
          ? LAW_SOURCE_URLS.PUBLIC_HOUSING_ACT
          : LAW_SOURCE_URLS.LAND_PLANNING_ACT,
    };
  }

  if (input.projectLaw === 'MOA_TOWN') {
    return {
      applicable: true,
      usesLegacy2003Cutoff: false,
      effectiveCutoffDate: cutoff,
      ruleTitle: '다가구→다세대 전환 (권리산정기준일 기준)',
      lawRef: '서울시 빈집 및 소규모주택 정비에 관한 조례 제37조 제2항 제1호',
      lawUrl: LAW_SOURCE_URLS.SEOUL_MOA_ORD,
    };
  }

  if (input.projectLaw === 'PRIVATE_COMPLEX') {
    return {
      applicable: true,
      usesLegacy2003Cutoff: false,
      effectiveCutoffDate: cutoff,
      ruleTitle: '다가구→다세대 전환 (권리산정기준일 기준)',
      lawRef: '도심복합개발법 제28조 (권리산정기준일 후 다세대 전환)',
      lawUrl: LAW_SOURCE_URLS.PRIVATE_COMPLEX_ACT,
    };
  }

  if (input.isPre20100716OrdinanceZone === true) {
    return {
      applicable: true,
      usesLegacy2003Cutoff: true,
      effectiveCutoffDate: SEOUL_ORDINANCE_DATES.CONVERSION_AND_SMALL_LOT,
      ruleTitle: '다가구→다세대 전환 (구 조례 2003.12.30 부칙)',
      lawRef:
        '서울시 도시정비조례 제36조 제2항 제1호 및 구 조례(2010.07.15 개정 전) 부칙 제5조(2003.12.30)',
      lawUrl: LAW_SOURCE_URLS.SEOUL_DOJUNG_ORD,
    };
  }

  return {
    applicable: true,
    usesLegacy2003Cutoff: false,
    effectiveCutoffDate: cutoff,
    ruleTitle: '다가구→다세대 전환 (권리산정기준일 기준)',
    lawRef: '서울시 도시정비조례 제36조 제2항 제1호 / 도시정비법 제77조 제1항 제2호',
    lawUrl: LAW_SOURCE_URLS.SEOUL_DOJUNG_ORD,
  };
}

/**
 * 구 조례(2003.12.30) 적용 구역에서 2000~2006년 사용승인 구축의 전환 사각지대 여부 판별 (SSOT).
 */
export function isLegacy2003ConversionRiskWindow(params: {
  projectLaw: ProjectLaw;
  isPre20100716OrdinanceZone?: boolean;
  approvalDate?: string | null;
}): boolean {
  const policy = resolveConversionPolicy({
    projectLaw: params.projectLaw,
    isPre20100716OrdinanceZone: params.isPre20100716OrdinanceZone,
  });
  if (!policy.usesLegacy2003Cutoff) return false;
  const iso = normalizeIsoDateSSOT(params.approvalDate);
  if (!iso) return false;
  const year = Number(iso.slice(0, 4));
  return year >= 2000 && year <= 2006;
}

export interface TransferRestrictionPolicySpec {
  applicable: boolean;
  isRestrictedNow: boolean;
  restrictTriggerStageLabel: string;
  minHoldYears: number;
  minResideYears: number;
  supports2018PreAppExemption: boolean;
  lawRef: string;
  exceptionLawRef: string;
  delayLawRef: string;
  lawUrl: string;
}

/**
 * R05·R10·1단계 진행단계 판정·BlindSpotQuestions Q4 단일 진실 원천 (SSOT).
 * - 일반 재개발·재정비촉진지구: 도시정비법 제39조 제2항 · 시행령 제37조 (관리처분인가 후, 10년 소유·5년 거주)
 * - 민간 도심복합개발: 도심복합개발법 제15조 제2항 · 시행령 제13조 (관리처분인가 후, 10년 소유·5년 거주)
 * - 모아타운·가로주택: 소규모주택정비법 제24조 제2항 · 시행령 제22조 (조합설립·사업시행자 지정 후, 5년 소유·3년 거주)
 */
export function resolveTransferRestrictionPolicy(input: {
  projectLaw: ProjectLaw;
  currentStage: ProjectStage;
  isSpeculativeZone: boolean;
}): TransferRestrictionPolicySpec {
  if (input.projectLaw === 'NON_REDEV' || input.projectLaw === 'PUBLIC_COMPLEX') {
    return {
      applicable: false,
      isRestrictedNow: false,
      restrictTriggerStageLabel: '',
      minHoldYears: REDEV_TRANSFER_EXCEPTION_YEARS.HOLD,
      minResideYears: REDEV_TRANSFER_EXCEPTION_YEARS.RESIDE,
      supports2018PreAppExemption: false,
      lawRef:
        input.projectLaw === 'PUBLIC_COMPLEX'
          ? '공공주택 특별법 제40조의10 (우선공급기준일 취득 제한)'
          : '국토의 계획 및 이용에 관한 법률 / 서울시 도시계획사업 현황',
      exceptionLawRef: '',
      delayLawRef: '',
      lawUrl:
        input.projectLaw === 'PUBLIC_COMPLEX'
          ? LAW_SOURCE_URLS.PUBLIC_HOUSING_ACT
          : LAW_SOURCE_URLS.LAND_PLANNING_ACT,
    };
  }

  if (input.projectLaw === 'MOA_TOWN') {
    return {
      applicable: true,
      isRestrictedNow:
        input.isSpeculativeZone && MOA_TRANSFER_RESTRICTED_STAGES.has(input.currentStage),
      restrictTriggerStageLabel: '조합설립인가·사업시행자 지정',
      minHoldYears: MOA_TRANSFER_EXCEPTION_YEARS.HOLD,
      minResideYears: MOA_TRANSFER_EXCEPTION_YEARS.RESIDE,
      supports2018PreAppExemption: false,
      lawRef: '소규모주택정비법 제24조 제2항 (조합설립인가·사업시행자 지정 후 양도제한)',
      exceptionLawRef:
        '소규모주택정비법 제24조 제2항 및 시행령 제22조 제1항 (5년 소유·3년 거주 예외)',
      delayLawRef:
        '소규모주택정비법 제24조 제2항 및 시행령 제22조 제3항 (조합 2년·사업시행 2년·착공 3년 지연 예외)',
      lawUrl: LAW_SOURCE_URLS.MOA_ACT,
    };
  }

  if (input.projectLaw === 'PRIVATE_COMPLEX') {
    return {
      applicable: true,
      isRestrictedNow: input.isSpeculativeZone && input.currentStage === 'MGMT_DISPOSAL',
      restrictTriggerStageLabel: '관리처분계획인가',
      minHoldYears: REDEV_TRANSFER_EXCEPTION_YEARS.HOLD,
      minResideYears: REDEV_TRANSFER_EXCEPTION_YEARS.RESIDE,
      supports2018PreAppExemption: false,
      lawRef: '도심복합개발법 제15조 제2항 (투기과열지구 관리처분인가 후 양도제한)',
      exceptionLawRef:
        '도심복합개발법 제15조 제2항 및 시행령 제13조 (10년 소유·5년 거주 예외)',
      delayLawRef: '도심복합개발법 제15조 제2항 및 시행령 제13조 (법정 양도 예외)',
      lawUrl: LAW_SOURCE_URLS.PRIVATE_COMPLEX_ACT,
    };
  }

  return {
    applicable: true,
    isRestrictedNow: input.isSpeculativeZone && input.currentStage === 'MGMT_DISPOSAL',
    restrictTriggerStageLabel: '관리처분계획인가',
    minHoldYears: REDEV_TRANSFER_EXCEPTION_YEARS.HOLD,
    minResideYears: REDEV_TRANSFER_EXCEPTION_YEARS.RESIDE,
    supports2018PreAppExemption: true,
    lawRef: '도시정비법 제39조 제2항 (관리처분인가 후 양도제한 및 법정 예외)',
    exceptionLawRef:
      '도시정비법 제39조 제2항 제4호 및 시행령 제37조 (10년 소유·5년 거주 예외)',
    delayLawRef:
      '도시정비법 제39조 제2항 제7호 및 시행령 제37조 제3항 제3호 (착공 후 3년 미준공·3년 소유 예외, 준공인가 전 한정)',
    lawUrl: LAW_SOURCE_URLS.DOJUNG_ACT,
  };
}

export interface ReWinningPolicySpec {
  mode: 'DIRECT_RED' | 'VERIFY_ORANGE' | 'NOT_APPLICABLE';
  lawRef: string;
  lawUrl: string;
}

/**
 * R07 투기과열지구 5년 재당첨 제한 단일 진실 원천 (SSOT).
 * - 도시정비법 제72조 제6항은 도시정비법상 정비사업(재개발·재건축·촉진구역) 상호 간에 직접 적용(RED)
 * - 모아타운(소규모주택정비법)은 국토부 유권해석상 도시정비법 제72조 제6항 미적용, 단 주택공급규칙 제54조 및 조합 정관 확인(ORANGE)
 */
export function resolveReWinningPolicy(projectLaw: ProjectLaw): ReWinningPolicySpec {
  if (projectLaw === 'NON_REDEV') {
    return {
      mode: 'NOT_APPLICABLE',
      lawRef: '국토의 계획 및 이용에 관한 법률 / 서울시 도시계획사업 현황',
      lawUrl: LAW_SOURCE_URLS.LAND_PLANNING_ACT,
    };
  }
  if (projectLaw === 'MOA_TOWN') {
    return {
      mode: 'VERIFY_ORANGE',
      lawRef:
        '주택공급에 관한 규칙 제54조 / 국토교통부 유권해석 (소규모주택정비법 조합원 분양은 도시정비법 제72조 제6항 미적용)',
      lawUrl: LAW_SOURCE_URLS.HOUSING_SUPPLY_RULE,
    };
  }
  if (projectLaw === 'PUBLIC_COMPLEX' || projectLaw === 'PRIVATE_COMPLEX') {
    return {
      mode: 'VERIFY_ORANGE',
      lawRef: '주택공급에 관한 규칙 제54조 (투기과열지구 재당첨 제한 확인)',
      lawUrl: LAW_SOURCE_URLS.HOUSING_SUPPLY_RULE,
    };
  }
  return {
    mode: 'DIRECT_RED',
    lawRef: '도시정비법 제72조 제6항 (투기과열지구 정비사업 5년 재당첨 제한)',
    lawUrl: LAW_SOURCE_URLS.DOJUNG_ACT,
  };
}

/**
 * 법정 대지지분 기준면적 기본값 (서울시 10% 하향 공고 기준: 주거 6㎡, 상업/공업 15㎡) 및 실거주 의무 연한.
 */
export const LEGAL_NUMERIC_THRESHOLDS = {
  TOHEOJE_LIVE_IN_YEARS: 2,
  REWINNING_LIMIT_YEARS: 5,
  MOA_NEW_BUILD_EXCLUSION_YEARS: 10,
} as const;
