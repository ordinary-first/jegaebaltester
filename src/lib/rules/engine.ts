import {
  CONVERSION_SMALL_AREA_M2,
  LAW_SOURCE_URLS,
  MIN_LAND_ONLY_ABSOLUTE_M2,
  MIN_LAND_ONLY_AREA_M2,
  MOA_EXCLUSION_NEW_YEARS,
  PROMOTION_RENTAL_MIN_AREA_M2,
  RULE_ENGINE_VERSION,
  SEOUL_ORDINANCE_DATES,
  SEVERITY_WEIGHT,
} from './constants';
import {
  compareIsoDateSSOT,
  isLegacy2003ConversionRiskWindow,
  isNonResidentialPurposeLabelSSOT,
  isResidentialPurposeLabelSSOT,
  isRoadLandCategory,
  normalizeIsoDateSSOT,
  resolveConversionPolicy,
  resolveCutoffComparisonPolicy,
  resolveReWinningPolicy,
  resolveTransferRestrictionPolicy,
} from './policies';
import type {
  CrossCheckResult,
  OutcomeType,
  OverallGrade,
  RuleCounts,
  RuleEngineOutput,
  RuleInput,
  RuleResult,
  RuleSubFlag,
  Severity,
} from './types';

/**
 * YYYY-MM-DD 형식의 날짜 문자열을 타임존 오차 없이 정규화한다. (SSOT 위임)
 */
export function normalizeIsoDate(value?: string | null): string | null {
  return normalizeIsoDateSSOT(value);
}

/**
 * 두 YYYY-MM-DD 문자열의 대소를 순수 문자열 비교로 판정한다. (SSOT 위임)
 * 반환: a > b 이면 1, a === b 이면 0, a < b 이면 -1
 */
export function compareIsoDate(a: string, b: string): -1 | 0 | 1 {
  return compareIsoDateSSOT(a, b);
}

/**
 * 두 YYYY-MM-DD 날짜 사이의 연수 차이를 계산한다 (referenceDate - targetDate).
 */
export function diffYearsIso(targetDate: string, referenceDate: string): number {
  const [ty, tm, td] = targetDate.split('-').map(Number);
  const [ry, rm, rd] = referenceDate.split('-').map(Number);
  if (!ty || !tm || !td || !ry || !rm || !rd) return Number.POSITIVE_INFINITY;
  const targetUtc = Date.UTC(ty, tm - 1, td);
  const refUtc = Date.UTC(ry, rm - 1, rd);
  return (refUtc - targetUtc) / (1000 * 60 * 60 * 24 * 365.25);
}

function getTodayKstIso(): string {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

function maxSeverity(a: Severity, b: Severity): Severity {
  return SEVERITY_WEIGHT[a] >= SEVERITY_WEIGHT[b] ? a : b;
}

function isTransferRestrictedStage(input: RuleInput): boolean {
  return resolveTransferRestrictionPolicy({
    projectLaw: input.projectLaw,
    currentStage: input.currentStage,
    isSpeculativeZone: input.isSpeculativeZone,
  }).isRestrictedNow;
}

export interface CutoffComparisonRuleSpec {
  mode: 'PRESERVATION_REG' | 'CONSTRUCTION_START_EXEMPTION';
  isNewMoaReform: boolean;
  basisLabel: string;
  shortDateLabel: string;
  lawRef: string;
}

/**
 * 사업 유형 및 고시 시점(2026년 10월 모아통합기획 개편 전/후)에 따른
 * 권리산정기준일 법정 비교 시점을 단일 기준(policies.ts SSOT)으로 결정한다.
 */
export function resolveCutoffComparisonRule(
  input: Pick<
    RuleInput,
    | 'projectLaw'
    | 'rightsCutoffDate'
    | 'cutoffTriggerType'
    | 'baseDateCompareTarget'
    | 'hasConstructionStartException'
  >
): CutoffComparisonRuleSpec {
  const spec = resolveCutoffComparisonPolicy(input);
  return {
    mode: spec.mode,
    isNewMoaReform: spec.isNewMoaReform,
    basisLabel: spec.basisLabel,
    shortDateLabel: spec.shortDateLabel,
    lawRef: spec.lawRef,
  };
}

/**
 * R01 (v2.3): 사업 유형·고시 시점별 권리산정기준일 4시점(허가·착공·사용승인·소유권보존등기) 정밀 대조.
 * 1) 일반 재개발 / 신속통합기획 / 촉진지구 / 민간 도심복합개발(제28조): 소유권보존등기일 기준
 * 2) 기존 모아타운 (2026.10 이전 · 착공 예외 단서): 착공신고일 기준 (기준일 전 착공·후 보존등기 시 조합설립인가 전 소유권 확보 조건 확인)
 * 3) 신규 모아타운 (2026.10 모아통합기획 개편 이후): 소유권보존등기 접수일 기준으로 통합 강화
 * 4) 비정비사업(NON_REDEV): 정비사업 조합원 입주권 비대상이므로 사업유형 점검 항목으로 분리 안내
 */
function evaluateR01(input: RuleInput): RuleResult {
  const cutoff = normalizeIsoDate(input.rightsCutoffDate);
  const permitDate = normalizeIsoDate(input.permitDate);
  const constructionStartDate = normalizeIsoDate(input.constructionStartDate);
  const approvalDate = normalizeIsoDate(input.approvalDate);
  const preservationRegDate = normalizeIsoDate(input.preservationRegDate);

  if (input.projectLaw === 'NON_REDEV') {
    return {
      ruleId: 'R01',
      title: '권리산정기준일 4시점(허가·착공·승인·보존등기) 대조',
      severity: 'PASS',
      outcomeType: 'NONE',
      summary:
        '정비사업(조합원 입주권 부여 방식)이 아닌 비정비사업 구역으로 분류되어 정비사업 권리산정기준일 대조 대상에 해당하지 않습니다. 사업 단계·유형 점검 항목의 비정비사업 경고를 반드시 확인하세요.',
      actionGuide:
        '비정비사업(지구단위계획·역세권 활성화 등)은 일반 재개발처럼 매수 시 조합원 입주권이 부여되지 않으므로 구청 도시계획과에서 사업 방식을 먼저 확인하세요.',
      lawRef: '국토의 계획 및 이용에 관한 법률 / 서울시 도시계획사업 현황',
      lawUrl: LAW_SOURCE_URLS.LAND_PLANNING_ACT,
    };
  }

  const isTargetLaw =
    input.projectLaw === 'URBAN_REDEV' ||
    input.projectLaw === 'MOA_TOWN' ||
    input.projectLaw === 'PROMOTION_DISTRICT' ||
    input.projectLaw === 'PRIVATE_COMPLEX';

  const ruleSpec = resolveCutoffComparisonRule(input);
  const baseLawRef = ruleSpec.lawRef;
  const lawUrl =
    input.projectLaw === 'MOA_TOWN'
      ? LAW_SOURCE_URLS.MOA_ACT
      : input.projectLaw === 'PROMOTION_DISTRICT'
        ? LAW_SOURCE_URLS.DOCHOK_ACT
        : input.projectLaw === 'PRIVATE_COMPLEX'
          ? LAW_SOURCE_URLS.PRIVATE_COMPLEX_ACT
          : LAW_SOURCE_URLS.DOJUNG_ACT;

  const hasAnyDate = Boolean(
    permitDate || constructionStartDate || approvalDate || preservationRegDate
  );

  if (!isTargetLaw || !cutoff || !hasAnyDate) {
    return {
      ruleId: 'R01',
      title: '권리산정기준일 4시점(허가·착공·승인·보존등기) 대조',
      severity: 'PASS',
      outcomeType: 'NONE',
      summary: cutoff
        ? `공부상 확인 가능한 건축 4시점(허가·착공·사용승인·보존등기일)이 권리산정기준일 위반 대상에 해당하지 않습니다(적용 기준: ${ruleSpec.basisLabel}).`
        : '현재 구역에 고시된 권리산정기준일이 없어 기준일 초과 신축 신호가 감지되지 않았습니다.',
      actionGuide:
        '향후 자치구 추천일 소급 고시 여부를 관할 구청 주거정비과에서 최종 확인하세요.',
      lawRef: baseLawRef,
      lawUrl,
    };
  }

  const permitAfter = Boolean(permitDate && compareIsoDate(permitDate, cutoff) > 0);
  const constructionAfter = Boolean(
    constructionStartDate && compareIsoDate(constructionStartDate, cutoff) > 0
  );
  const constructionOnOrBefore = Boolean(
    constructionStartDate && compareIsoDate(constructionStartDate, cutoff) <= 0
  );
  const approvalAfter = Boolean(approvalDate && compareIsoDate(approvalDate, cutoff) > 0);
  const approvalOnOrBefore = Boolean(
    approvalDate && compareIsoDate(approvalDate, cutoff) <= 0
  );
  const preservationAfter = Boolean(
    preservationRegDate && compareIsoDate(preservationRegDate, cutoff) > 0
  );

  // =========================================================================
  // 분기 A: 기존 모아타운 (2026.10 개편 이전) — 착공신고일 단서 예외 적용
  // =========================================================================
  if (ruleSpec.mode === 'CONSTRUCTION_START_EXEMPTION') {
    if (constructionAfter) {
      return {
        ruleId: 'R01',
        title: '권리산정기준일 4시점(허가·착공·승인·보존등기) 대조',
        severity: 'RED',
        outcomeType: 'CASH_OR_MERGED',
        summary: `기존 모아타운 법정 예외 기준인 착공신고일(${constructionStartDate})이 권리산정기준일(${cutoff})을 초과한 신축 물건입니다. 현금청산 또는 합산 분양(N명→1채 공유) 위험이 매우 높습니다.`,
        actionGuide:
          '가계약을 즉시 보류하고 해당 모아타운 고시문 원문과 경과규정을 관할 구청 주거정비과에 서면 확인하세요.',
        lawRef: baseLawRef,
        lawUrl,
      };
    }

    if (permitAfter) {
      return {
        ruleId: 'R01',
        title: '권리산정기준일 4시점(허가·착공·승인·보존등기) 대조',
        severity: 'RED',
        outcomeType: 'CASH_OR_MERGED',
        summary: `건축허가일(${permitDate})이 모아타운 권리산정기준일(${cutoff})을 초과해 착공신고 예외 요건을 충족하지 못합니다.`,
        actionGuide:
          '가계약을 즉시 보류하고 건축물대장 허가·착공신고일 원문과 구청 분양자격 유권해석을 확인하세요.',
        lawRef: baseLawRef,
        lawUrl,
      };
    }

    if (approvalAfter || preservationAfter) {
      const triggeredLabel = [
        approvalAfter ? `사용승인일(${approvalDate})` : null,
        preservationAfter ? `소유권보존등기일(${preservationRegDate})` : null,
      ]
        .filter(Boolean)
        .join('·');

      // 기준일까지 착공신고 완료 확인됨 → 고시문 단서 예외 해당 가능 (단, 조합설립인가 전 소유권 확보 조건 필수)
      if (constructionOnOrBefore) {
        return {
          ruleId: 'R01',
          title: '권리산정기준일 4시점(허가·착공·승인·보존등기) 대조',
          severity: 'ORANGE',
          outcomeType: 'CHECK_REQUIRED',
          summary: `착공신고일(${constructionStartDate})은 권리산정기준일(${cutoff}) 이전이나, ${triggeredLabel}이 기준일 이후입니다. 기존 모아타운 고시문 단서(기준일까지 건축허가·착공신고 완료)에 따라 예외적 분양대상 인정 가능성이 있으나, 개별 모아주택 조합설립인가 전 소유권 확보 조건 충족 여부를 반드시 확인해야 합니다.`,
          actionGuide:
            '관할 구청 주거정비과에서 해당 모아타운 고시문 단서(착공신고 예외) 적용 여부와 개별 가로주택·모아주택 조합설립인가 전 소유권(등기) 확보 완료 여부를 서면 확인한 뒤 계약하세요.',
          lawRef: baseLawRef,
          lawUrl,
        };
      }

      // 착공신고일이 확인되지 않은 상태에서 준공·보존등기가 기준일 이후면 예외 입증 불가 → 보수적 RED
      return {
        ruleId: 'R01',
        title: '권리산정기준일 4시점(허가·착공·승인·보존등기) 대조',
        severity: 'RED',
        outcomeType: 'CASH_OR_MERGED',
        summary: `권리산정기준일(${cutoff}) 이후 ${triggeredLabel}이 확인되며, 기준일 이전 착공신고 완료 여부가 공부상 입증되지 않았습니다.`,
        actionGuide:
          '가계약을 보류하고 건축물대장 원문에서 착공신고일이 기준일 이전인지, 그리고 고시문 단서 예외(조합설립인가 전 소유권 확보)에 해당하는지 관할 구청에 확인하세요.',
        lawRef: baseLawRef,
        lawUrl,
      };
    }
  } else {
    // =========================================================================
    // 분기 B: 일반 재개발 · 신속통합기획 · 재정비촉진지구 · 2026.10 신규 모아타운(모아통합기획)
    // → 소유권보존등기(접수)일 기준 적용
    // =========================================================================
    if (preservationAfter) {
      if (ruleSpec.isNewMoaReform) {
        return {
          ruleId: 'R01',
          title: '권리산정기준일 4시점(허가·착공·승인·보존등기) 대조',
          severity: 'RED',
          outcomeType: 'CASH_OR_MERGED',
          summary: `2026년 10월 모아통합기획 개편 기준(소유권보존등기 접수일) 적용 구역으로, 소유권보존등기일(${preservationRegDate})이 권리산정기준일(${cutoff})을 초과했습니다. 신규 모아타운은 착공신고 예외가 배제되므로 기준일 이전 착공 여부와 무관하게 현금청산 위험이 매우 높습니다.`,
          actionGuide:
            '가계약을 즉시 보류하고 해당 구역의 모아통합기획 공고문(권리산정기준일·보존등기 접수 기준)을 관할 구청 주거정비과에 서면 확인하세요.',
          lawRef: baseLawRef,
          lawUrl,
        };
      }

      if (constructionOnOrBefore && approvalOnOrBefore) {
        return {
          ruleId: 'R01',
          title: '권리산정기준일 4시점(허가·착공·승인·보존등기) 대조',
          severity: 'RED',
          outcomeType: 'CASH_OR_MERGED',
          summary: `착공(${constructionStartDate})·사용승인(${approvalDate})은 권리산정기준일(${cutoff}) 이전이나, 소유권보존등기일(${preservationRegDate})이 기준일 다음 날 이후로 확인됩니다. 일반 재개발·신속통합기획·도심복합개발 실무상 원칙적 현금청산 위험 대상이며(기준일 전 물리적 완공·사용승인에 따른 구분소유 성립 구제 여부는 구청 유권해석 확인 필수), 가계약 보류가 권고됩니다.`,
          actionGuide:
            '가계약을 보류하고 관할 구청 주거정비과에 기준일 이전 사용승인·이후 보존등기 물건의 단독 분양자격 인정 여부를 서면으로 확인하세요.',
          lawRef:
            input.projectLaw === 'PRIVATE_COMPLEX'
              ? baseLawRef
              : '도시정비법 제77조 제1항 제4호 / 서울시보 고시 · 대법원 구분소유 성립 법리',
          lawUrl,
        };
      }

      if (constructionOnOrBefore) {
        return {
          ruleId: 'R01',
          title: '권리산정기준일 4시점(허가·착공·승인·보존등기) 대조',
          severity: 'RED',
          outcomeType: 'CASH_OR_MERGED',
          summary: `착공신고일(${constructionStartDate})은 권리산정기준일(${cutoff}) 이전이나, 법정 기준 시점인 소유권보존등기일(${preservationRegDate})${approvalAfter ? ` 및 사용승인일(${approvalDate})` : ''}이 기준일 다음 날 이후입니다. 일반 재개발·신속통합기획·도심복합개발에서는 원칙적 현금청산 대상이며(상도15구역 착공 구제 처분 1심 취소 판결 리스크 존재), 가계약 보류가 권고됩니다.`,
          actionGuide:
            '관할 구청 고시 단서 및 관련 행정소송(상도15구역 등 기준일 전 착공 구제 취소 판결 동향) 확정 여부를 서면 확인하기 전 가계약을 보류하세요.',
          lawRef:
            input.projectLaw === 'PRIVATE_COMPLEX'
              ? baseLawRef
              : '도시정비법 제77조 / 서울시보 고시 (상도15구역 1심 판결 참조)',
          lawUrl,
        };
      }

      return {
        ruleId: 'R01',
        title: '권리산정기준일 4시점(허가·착공·승인·보존등기) 대조',
        severity: 'RED',
        outcomeType: 'CASH_OR_MERGED',
        summary: `법정 기준 시점인 소유권보존등기일(${preservationRegDate})${constructionAfter ? ` 및 착공일(${constructionStartDate})` : ''}이 구역 권리산정기준일(${cutoff})을 초과한 신축 물건입니다. 현금청산 또는 합산 분양(N명→1채 공유) 위험이 매우 높습니다.`,
        actionGuide:
          '현금청산 또는 합산 분양 위험이 매우 높으므로 가계약을 즉시 보류하고, 서울시 고시 원문과 경과규정을 구청 주거정비과에 서면 확인하세요.',
        lawRef: baseLawRef,
        lawUrl,
      };
    }

    if (constructionAfter) {
      return {
        ruleId: 'R01',
        title: '권리산정기준일 4시점(허가·착공·승인·보존등기) 대조',
        severity: 'RED',
        outcomeType: 'CASH_OR_MERGED',
        summary: `착공일(${constructionStartDate})이 구역 권리산정기준일(${cutoff})을 초과한 신축 물건입니다(${ruleSpec.basisLabel} 미충족). 현금청산 또는 합산 분양(N명→1채 공유) 위험이 매우 높습니다.`,
        actionGuide:
          '현금청산 또는 합산 분양 위험이 매우 높으므로 가계약을 즉시 보류하고, 서울시 고시 원문과 경과규정을 구청 주거정비과에 서면 확인하세요.',
        lawRef: baseLawRef,
        lawUrl,
      };
    }

    if (approvalAfter) {
      return {
        ruleId: 'R01',
        title: '권리산정기준일 4시점(허가·착공·승인·보존등기) 대조',
        severity: 'RED',
        outcomeType: 'CASH_OR_MERGED',
        summary: `권리산정기준일(${cutoff}) 이후 사용승인일(${approvalDate})이 완료된 신축 물건입니다(${ruleSpec.basisLabel} 위반 및 상도15구역 착공 구제 1심 취소 판결 리스크 존재).`,
        actionGuide:
          '관할 구청 고시 단서 및 관련 행정소송 확정 여부를 서면 확인하기 전 가계약을 보류하세요.',
        lawRef: ruleSpec.isNewMoaReform
          ? baseLawRef
          : '도시정비법 제77조 / 서울시보 고시 단서 (상도15구역 1심 판결 참조)',
        lawUrl,
      };
    }

    if (permitAfter) {
      return {
        ruleId: 'R01',
        title: '권리산정기준일 4시점(허가·착공·승인·보존등기) 대조',
        severity: 'RED',
        outcomeType: 'CASH_OR_MERGED',
        summary: `건축허가일(${permitDate})이 구역 권리산정기준일(${cutoff})을 초과한 신축 물건입니다.`,
        actionGuide:
          '가계약을 즉시 보류하고 건축물대장 착공신고일·사용승인일·소유권보존등기일 및 구청 분양자격 유권해석을 확인하세요.',
        lawRef: baseLawRef,
        lawUrl,
      };
    }
  }

  // 4) 당일 일치 경계값
  if (
    constructionStartDate === cutoff ||
    approvalDate === cutoff ||
    preservationRegDate === cutoff ||
    permitDate === cutoff
  ) {
    return {
      ruleId: 'R01',
      title: '권리산정기준일 4시점(허가·착공·승인·보존등기) 대조',
      severity: 'ORANGE',
      outcomeType: 'CHECK_REQUIRED',
      summary: `건축 4시점(허가·착공·사용승인·보존등기일) 중 일부가 권리산정기준일(${cutoff}) 당일과 일치합니다(적용 기준: ${ruleSpec.basisLabel}).`,
      actionGuide:
        '접수 시각 및 서울시 고시 문구("기준일 다음 날부터" 적용 여부)에 따라 입주권 여부가 갈리므로 관할 구청 주거정비과 서면 확인이 필수입니다.',
      lawRef: baseLawRef,
      lawUrl,
    };
  }

  // 5) 구역 자체에 권리산정기준일 행정소송이 진행 중인 경우
  if (input.hasCutoffLitigation === true) {
    return {
      ruleId: 'R01',
      title: '권리산정기준일 4시점(허가·착공·승인·보존등기) 대조',
      severity: 'ORANGE',
      outcomeType: 'CHECK_REQUIRED',
      summary: `건축 4시점은 현재 기준일(${cutoff}) 이전이나, 해당 구역에 권리산정기준일 적용 관련 행정소송이 진행 중으로 확인되었습니다.`,
      actionGuide:
        '소송 쟁점 및 구청 유권해석 변경 가능성을 확인한 뒤 계약을 검토하세요.',
      lawRef: '도시정비법 제77조 / 구역 기준일 소송 이력',
      lawUrl,
    };
  }

  const verifiedDateText = [
    permitDate ? `허가 ${permitDate}` : null,
    constructionStartDate ? `착공 ${constructionStartDate}` : null,
    approvalDate ? `승인 ${approvalDate}` : null,
    preservationRegDate ? `보존등기 ${preservationRegDate}` : null,
  ]
    .filter(Boolean)
    .join(', ');

  return {
    ruleId: 'R01',
    title: '권리산정기준일 4시점(허가·착공·승인·보존등기) 대조',
    severity: 'PASS',
    outcomeType: 'NONE',
    summary: `확인된 건축 시점(${verifiedDateText})이 모두 구역 권리산정기준일(${cutoff}) 이전으로 ${ruleSpec.basisLabel} 위반 신호가 감지되지 않았습니다.`,
    actionGuide:
      '다만 건축물대장 변동사항란에 기준일 이후 증축·세대수 증가 이력이 없는지 함께 확인하세요.',
    lawRef: baseLawRef,
    lawUrl,
  };
}

function evaluateR02(input: RuleInput): RuleResult {
  const policy = resolveConversionPolicy({
    projectLaw: input.projectLaw,
    rightsCutoffDate: input.rightsCutoffDate,
    isPre20100716OrdinanceZone: input.isPre20100716OrdinanceZone,
  });

  if (!policy.applicable) {
    return {
      ruleId: 'R02',
      title: policy.ruleTitle,
      severity: 'PASS',
      outcomeType: 'NONE',
      summary:
        input.projectLaw === 'NON_REDEV'
          ? '비정비사업 구역으로 정비사업 다가구→다세대 전환 합산 기준에 해당하지 않습니다. 사업 단계·유형 점검 항목의 비정비사업 경고를 확인하세요.'
          : '도심 공공주택 복합사업은 우선공급기준일(취득일) 기준으로 별도 판정합니다.',
      actionGuide:
        input.projectLaw === 'NON_REDEV'
          ? '구청 도시계획과에서 입주권 부여 사업인지 먼저 확인하세요.'
          : '도심공공주택복합사업 우선공급기준일 점검 항목을 확인하세요.',
      lawRef: policy.lawRef,
      lawUrl: policy.lawUrl,
    };
  }

  if (!input.hasMultiToVillaConversion) {
    return {
      ruleId: 'R02',
      title: policy.ruleTitle,
      severity: 'PASS',
      outcomeType: 'NONE',
      summary: '제출 공부 기준 단독·다가구주택에서 다세대주택으로 전환된 이력이 감지되지 않았습니다.',
      actionGuide: policy.usesLegacy2003Cutoff
        ? '2010.07.16 이전 구 조례 적용 구역의 2000~2006년 사용승인 구축 빌라는 건축물대장 변동사항란 원문을 1회 더 대조하세요.'
        : '건축물대장 변동사항란에 구역 권리산정기준일 이후 다가구→다세대 전환 기록이 없는지 함께 확인하세요.',
      lawRef: policy.lawRef,
      lawUrl: policy.lawUrl,
    };
  }

  const conversionDate = normalizeIsoDate(input.conversionDate);
  const cutoff = normalizeIsoDate(input.rightsCutoffDate);

  // 분기 A: 현행 조례 적용 구역 (신통기획·공공재개발·최신 재개발·촉진지구·도심복합·모아타운)
  // -> 서울시 도시정비조례 제36조 제2항 제1호 / 빈집조례 제37조 제2항 제1호: '권리산정기준일 후' 전환만 결격
  if (!policy.usesLegacy2003Cutoff) {
    if (!conversionDate || !cutoff) {
      return {
        ruleId: 'R02',
        title: policy.ruleTitle,
        severity: 'ORANGE',
        outcomeType: 'CHECK_REQUIRED',
        summary: `다가구→다세대 전환 이력이 감지되었으나 전환일(${conversionDate ?? '미확인'}) 또는 구역 권리산정기준일(${cutoff ?? '미고시'}) 대조가 완료되지 않았습니다.`,
        actionGuide:
          '집합건축물대장 전환일과 등기부 구분등기 접수일이 해당 구역 권리산정기준일 이전인지 관할 구청 주거정비과에 서면 확인하세요.',
        lawRef: policy.lawRef,
        lawUrl: policy.lawUrl,
      };
    }

    const cmpCutoff = compareIsoDate(conversionDate, cutoff);
    if (cmpCutoff > 0) {
      return {
        ruleId: 'R02',
        title: policy.ruleTitle,
        severity: 'RED',
        outcomeType: 'MERGED_ALLOCATION',
        summary: `다가구→다세대 구분등기 전환일(${conversionDate})이 구역 권리산정기준일(${cutoff}) 이후로, 현행 조례상 전체 세대를 1인으로 묶는 합산 분양·현금청산 위험이 매우 높습니다.`,
        actionGuide:
          '가계약을 보류하고 집합건축물대장 전환일과 등기부 구분등기 접수일 원문을 관할 구청 주거정비과에 확인하세요.',
        lawRef: policy.lawRef,
        lawUrl: policy.lawUrl,
      };
    }

    if (cmpCutoff === 0) {
      return {
        ruleId: 'R02',
        title: policy.ruleTitle,
        severity: 'ORANGE',
        outcomeType: 'CHECK_REQUIRED',
        summary: `다가구→다세대 전환일(${conversionDate})이 구역 권리산정기준일(${cutoff}) 당일과 일치해 접수 시각 및 고시문 해석 확인이 필수입니다.`,
        actionGuide:
          '관할 구청 주거정비과에 권리산정기준일 당일 전환 물건의 개별 분양자격 인정 여부를 서면 확인하세요.',
        lawRef: policy.lawRef,
        lawUrl: policy.lawUrl,
      };
    }

    return {
      ruleId: 'R02',
      title: policy.ruleTitle,
      severity: 'PASS',
      outcomeType: 'NONE',
      summary: `현행 조례 기준 구역 권리산정기준일(${cutoff}) 이전 다가구→다세대 전환(${conversionDate})으로 확인되어 전환 결격 신호가 감지되지 않았습니다.`,
      actionGuide:
        '다만 해당 구역이 2010.07.16 이전 구 조례 경과조치(2003.12.30 기준) 대상이 아닌지와 등기부 최초 구분등기 접수일을 관할 구청에서 최종 확인하세요.',
      lawRef: policy.lawRef,
      lawUrl: policy.lawUrl,
    };
  }

  // 분기 B: 2010.07.16 이전 기본계획 수립 옛 구역(isPre20100716OrdinanceZone === true)
  // -> 서울시 구 도시정비조례 부칙 제5조("이 조례 시행 전" = 2003-12-30 전) 적용
  const cmp2003 = conversionDate
    ? compareIsoDate(conversionDate, SEOUL_ORDINANCE_DATES.CONVERSION_AND_SMALL_LOT)
    : 1;
  const afterZoneCutoff = Boolean(
    cutoff && conversionDate && compareIsoDate(conversionDate, cutoff) > 0
  );

  if (!conversionDate || cmp2003 > 0 || afterZoneCutoff) {
    return {
      ruleId: 'R02',
      title: policy.ruleTitle,
      severity: 'RED',
      outcomeType: 'MERGED_ALLOCATION',
      summary: `2010.07.16 이전 구 조례 적용 구역에서 다가구→다세대 구분등기 전환일(${conversionDate ?? '미확인'})이 구 조례 시행일(2003-12-30) 또는 구역 기준일 이후로 확인되어, 전체 세대를 1인으로 묶는 합산 분양·현금청산 위험이 매우 높습니다.`,
      actionGuide:
        '가계약을 보류하고 집합건축물대장 전환일과 등기부등본 구분등기 접수일 원문을 관할 구청 주거정비과에 확인하세요.',
      lawRef: policy.lawRef,
      lawUrl: policy.lawUrl,
    };
  }

  // 부칙 원문은 "이 조례 시행 전(2003.12.30 전)"이므로 당일(2003-12-30)은 경계 확인(ORANGE)
  if (cmp2003 === 0) {
    return {
      ruleId: 'R02',
      title: policy.ruleTitle,
      severity: 'ORANGE',
      outcomeType: 'CHECK_REQUIRED',
      summary: `다가구→다세대 전환일(${conversionDate})이 서울시 구 조례 시행 당일(2003-12-30)과 일치합니다. 부칙 경과조치는 "2003년 12월 30일 전" 구분등기 완료 주택을 대상으로 하므로 구청 유권해석 확인이 필수입니다.`,
      actionGuide:
        '등기부 구분등기 접수일 및 집합건축물대장 전환일 원문을 관할 구청 주거정비과에 서면 확인한 뒤 계약을 검토하세요.',
      lawRef: policy.lawRef,
      lawUrl: policy.lawUrl,
    };
  }

  if (input.exclusiveAreaM2 > 0 && input.exclusiveAreaM2 <= CONVERSION_SMALL_AREA_M2) {
    return {
      ruleId: 'R02',
      title: policy.ruleTitle,
      severity: 'YELLOW',
      outcomeType: 'PROJECT_RISK',
      summary: `2003-12-30 전 전환(${conversionDate})에 해당하나 전용면적(${input.exclusiveAreaM2}㎡)이 60㎡ 이하이므로 소형(60㎡ 이하) 주택 또는 임대주택 공급으로 제한될 수 있습니다.`,
      actionGuide:
        '84㎡ 등 중대형 평형 배정 가능 여부를 조합 정관 및 구청 안내 기준과 대조해 자금·투자 계획을 세우세요.',
      lawRef: policy.lawRef,
      lawUrl: policy.lawUrl,
    };
  }

  return {
    ruleId: 'R02',
    title: policy.ruleTitle,
    severity: 'PASS',
    outcomeType: 'NONE',
    summary: `2003-12-30 전 전환(${conversionDate}) 및 전용 60㎡ 초과(${input.exclusiveAreaM2}㎡) 조건으로 구 조례 전환 부칙상 결격 신호가 감지되지 않았습니다.`,
    actionGuide: '등기부상 최초 구분등기 접수일과 건축물대장 전환일 일치 여부를 최종 확인하세요.',
    lawRef: policy.lawRef,
    lawUrl: policy.lawUrl,
  };
}

function evaluateR03(input: RuleInput): RuleResult {
  const lawRef = '공공주택 특별법 제40조의10 제7항 (2025.01.31 개정 신설 · 우선공급기준일)';
  const lawUrl = LAW_SOURCE_URLS.PUBLIC_HOUSING_ACT;

  if (input.projectLaw === 'PUBLIC_COMPLEX') {
    const cutoff =
      normalizeIsoDate(input.rightsCutoffDate) ??
      SEOUL_ORDINANCE_DATES.PUBLIC_COMPLEX_DEFAULT;
    const acquired = normalizeIsoDate(input.currentOwnerAcquiredDate);
    const alreadyTransferredAfterCutoff = Boolean(
      acquired && compareIsoDate(acquired, cutoff) > 0
    );

    if (alreadyTransferredAfterCutoff) {
      return {
        ruleId: 'R03',
        title: '도심공공주택복합사업 우선공급기준일',
        severity: 'RED',
        outcomeType: 'CASH_LIQUIDATION',
        summary: `도심공공주택복합사업 구역이며, 등기부상 현 소유자가 이미 우선공급기준일(${cutoff}) 이후(${acquired})에 취득한 물건입니다. 공공주택 특별법 제40조의10 제7항의 현물보상 지위 승계는 기준일 이전 계속 소유자로부터의 '1회 승계'로 엄격히 제한되므로 재매수 시 무주택자라도 현금청산 위험이 매우 높습니다.`,
        actionGuide:
          '가계약을 즉시 보류하세요. 기준일 이후 이미 소유권 이전 이력이 있는 물건은 1회 승계 예외가 소진되었을 가능성이 높으므로 LH/SH·구청 서면 확인 없이는 절대 계약하지 마세요.',
        lawRef,
        lawUrl,
      };
    }

    return {
      ruleId: 'R03',
      title: '도심공공주택복합사업 우선공급기준일',
      severity: 'RED',
      outcomeType: 'CASH_LIQUIDATION',
      summary: `도심공공주택복합사업 구역입니다. 원칙적 우선공급기준일(${cutoff}) 이후 매수 시 현금청산 대상이며, 공공주택 특별법 제40조의10 제7항에 따라 '기준일 이전 계속 소유자로부터 매수(1회 승계) + 현물보상 기준 공고일부터 입주일까지 무주택자 유지 + 현물보상 지위 승계 특약 및 공공주택사업자 확인' 요건을 모두 충족해야만 예외적으로 현물보상 승계가 가능합니다.`,
      actionGuide:
        '매도인의 기준일 이전 계속 소유 여부(1회 승계 미소진), 매수인 세대 전원 무주택 요건, 현물보상 지위 승계 특약 및 공공주택사업자(LH/SH) 사전 확인 없이 계약하지 마세요.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R03',
    title: '도심공공주택복합사업 우선공급기준일',
    severity: 'PASS',
    outcomeType: 'NONE',
    summary: '도심공공주택복합사업(공공주택 특별법) 적용 구역이 아닙니다.',
    actionGuide: '인접 구역 편입이나 사업방식 변경 공고 여부만 주기적으로 확인하세요.',
    lawRef,
    lawUrl,
  };
}

function evaluateR04(input: RuleInput): RuleResult {
  const lawRef =
    input.projectLaw === 'PRIVATE_COMPLEX'
      ? '도심복합개발법 제28조 / 서울시 사도(도로) 토허제 공고'
      : input.projectLaw === 'MOA_TOWN'
        ? '소규모주택정비법 제24조 · 서울시 빈집조례 제37조 / 서울시 사도(도로) 토허제 공고'
        : '도시정비법 제77조 제1항 제1호 / 서울시 사도(도로) 토허제 공고';
  const lawUrl =
    input.projectLaw === 'PRIVATE_COMPLEX'
      ? LAW_SOURCE_URLS.PRIVATE_COMPLEX_ACT
      : input.projectLaw === 'MOA_TOWN'
        ? LAW_SOURCE_URLS.MOA_ACT
        : LAW_SOURCE_URLS.DOJUNG_ACT;
  const trimmedCategory = input.landCategory.trim();

  if (isRoadLandCategory(trimmedCategory)) {
    return {
      ruleId: 'R04',
      title: '필지 분할 및 사도(도로) 토지거래허가제',
      severity: 'RED',
      outcomeType: 'CASH_LIQUIDATION',
      summary:
        "토지 지목이 '도(도로)'로 확인되었습니다. 서울시 전역 사도 토지거래허가제 핀셋 규제 및 도로 지분 쪼개기 현금청산 위험이 매우 높습니다.",
      actionGuide:
        '지목상 도로 필지는 입주권 인정이 극히 제한되며 토허제 허가가 필수입니다. 가계약을 즉시 중단하고 구청 주거정비과·부동산정보과에 확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  if (input.projectLaw === 'NON_REDEV') {
    return {
      ruleId: 'R04',
      title: '필지 분할 및 사도(도로) 토지거래허가제',
      severity: 'PASS',
      outcomeType: 'NONE',
      summary: `지목('${trimmedCategory || '대'}')은 사도(도로)가 아니며, 비정비사업 구역으로 정비사업 필지 분할 합산 기준 대상에 해당하지 않습니다.`,
      actionGuide: '대지권 외 별도 도로 지분이 섞여 있는지 등기부 표제부만 최종 확인하세요.',
      lawRef: '국토의 계획 및 이용에 관한 법률 / 서울시 사도(도로) 토허제 공고',
      lawUrl: LAW_SOURCE_URLS.LAND_PLANNING_ACT,
    };
  }

  const normalizedSplits = input.landSplitDates
    .map((d) => normalizeIsoDate(d))
    .filter((d): d is string => Boolean(d));
  const cutoff = normalizeIsoDate(input.rightsCutoffDate);

  if (cutoff) {
    const violatingSplits = normalizedSplits.filter((d) => compareIsoDate(d, cutoff) > 0);
    if (violatingSplits.length > 0) {
      return {
        ruleId: 'R04',
        title: '필지 분할 및 사도(도로) 토지거래허가제',
        severity: 'RED',
        outcomeType: 'MERGED_ALLOCATION',
        summary: `구역 권리산정기준일(${cutoff}) 이후 필지 분할 이력(${violatingSplits.join(', ')})이 감지되었습니다. 지분 쪼개기로 인한 합산 분양·현금청산 위험이 높습니다.`,
        actionGuide:
          '토지대장 이동사유와 분할 경위(공공사업 편입 등 예외 사유 여부)를 관할 구청 주거정비과에 반드시 확인하세요.',
        lawRef,
        lawUrl,
      };
    }

    const sameDaySplits = normalizedSplits.filter((d) => compareIsoDate(d, cutoff) === 0);
    if (sameDaySplits.length > 0) {
      return {
        ruleId: 'R04',
        title: '필지 분할 및 사도(도로) 토지거래허가제',
        severity: 'ORANGE',
        outcomeType: 'CHECK_REQUIRED',
        summary: `필지 분할일(${sameDaySplits.join(', ')})이 구역 권리산정기준일(${cutoff}) 당일과 일치해 고시 문구("기준일 다음 날부터") 적용 여부 확인이 필수입니다.`,
        actionGuide: '관할 구청 주거정비과에 당일 분할 필지의 개별 분양자격 인정 여부를 서면 확인하세요.',
        lawRef,
        lawUrl,
      };
    }

    return {
      ruleId: 'R04',
      title: '필지 분할 및 사도(도로) 토지거래허가제',
      severity: 'PASS',
      outcomeType: 'NONE',
      summary: `지목('${trimmedCategory || '대'}') 및 구역 권리산정기준일(${cutoff}) 이후 문제성 필지 분할 이력이 감지되지 않았습니다.`,
      actionGuide: '대지권 외 별도 도로 지분 공유가 끼어 있는지 등기부 표제부를 최종 확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  // 권리산정기준일이 아직 미고시(null)인 구역: 2010-07-15로 강제 RED 오판 금지 → 분할 이력 존재 시 소급 주의 ORANGE
  if (normalizedSplits.length > 0) {
    return {
      ruleId: 'R04',
      title: '필지 분할 및 사도(도로) 토지거래허가제',
      severity: 'ORANGE',
      outcomeType: 'CHECK_REQUIRED',
      summary: `아직 공식 권리산정기준일이 고시되지 않은 상태이나 과거 필지 분할 이력(${normalizedSplits.join(', ')})이 확인되었습니다. 향후 자치구 추천일로 기준일이 소급 지정될 경우 분할 시점의 선후를 반드시 대조해야 합니다.`,
      actionGuide:
        '관할 구청 주거정비과에 해당 구역의 기준일 소급 예정 시점과 분할 필지의 분양자격 영향을 사전 확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R04',
    title: '필지 분할 및 사도(도로) 토지거래허가제',
    severity: 'PASS',
    outcomeType: 'NONE',
    summary: `지목('${trimmedCategory || '대'}') 및 특이 필지 분할 이력이 감지되지 않았습니다.`,
    actionGuide: '대지권 외 별도 도로 지분 공유가 끼어 있는지 등기부 표제부를 최종 확인하세요.',
    lawRef,
    lawUrl,
  };
}

/**
 * R05 (v2.2): 투기과열지구 조합원 지위 양도 제한 — policies.ts SSOT 연동.
 * 일반 재개발/촉진지구(도시정비법 제39조), 민간 도심복합개발(도심복합개발법 제15조 제2항·시행령 제13조),
 * 모아타운(소규모주택정비법 제24조·시행령 제22조) 전 사업유형 통합 처리.
 */
function evaluateR05(input: RuleInput): RuleResult {
  const policy = resolveTransferRestrictionPolicy({
    projectLaw: input.projectLaw,
    currentStage: input.currentStage,
    isSpeculativeZone: input.isSpeculativeZone,
  });

  if (!policy.applicable) {
    return {
      ruleId: 'R05',
      title: '투기과열지구 조합원 지위 양도 제한',
      severity: 'PASS',
      outcomeType: 'NONE',
      summary:
        input.projectLaw === 'PUBLIC_COMPLEX'
          ? '도심 공공주택 복합사업은 조합원 지위 양도 대신 우선공급기준일(취득일) 제한이 적용되므로 해당 항목에서 별도 판정합니다.'
          : '비정비사업 구역으로 정비사업 조합원 지위 양도 제한 대상에 해당하지 않습니다.',
      actionGuide:
        input.projectLaw === 'PUBLIC_COMPLEX'
          ? '도심공공주택복합사업 우선공급기준일 항목을 반드시 확인하세요.'
          : '구청 도시계획과에서 사업 추진 방식을 확인하세요.',
      lawRef: policy.lawRef,
      lawUrl: policy.lawUrl,
    };
  }

  if (!policy.isRestrictedNow) {
    return {
      ruleId: 'R05',
      title: '투기과열지구 조합원 지위 양도 제한',
      severity: 'PASS',
      outcomeType: 'NONE',
      summary:
        '현재 구역의 사업 단계 및 규제 기준상 조합원 지위 양도 제한 단계에 해당하지 않습니다.',
      actionGuide: `단, 잔금·등기일 이전에 ${policy.restrictTriggerStageLabel} 고시가 예정되어 있는지 일정을 반드시 확인하세요.`,
      lawRef: policy.lawRef,
      lawUrl: policy.lawUrl,
    };
  }

  const isMoa = input.projectLaw === 'MOA_TOWN';
  const isPrivateComplex = input.projectLaw === 'PRIVATE_COMPLEX';
  const holdYears = input.sellerHoldYears ?? 0;
  const resideYears = input.sellerResideYears ?? 0;
  const isConfirmedMulti = input.sellerMultiPropertyConfirmed === 'MULTI';

  // 예외 1: 2018.01.24 이전 사업시행인가 신청 재개발 구역 (도시정비법 경과규정)
  if (policy.supports2018PreAppExemption && input.projectAppBefore20180124 === true) {
    return {
      ruleId: 'R05',
      title: '투기과열지구 조합원 지위 양도 제한',
      severity: 'ORANGE',
      outcomeType: 'CHECK_REQUIRED',
      summary:
        '2018.01.24 이전 사업시행인가를 신청한 재개발 구역으로 법정 양도 예외 구역 해당 가능성이 있습니다 — 조합 사무실 최종 확인이 필수입니다.',
      actionGuide:
        '2018.01.24 이전 최초 사업시행계획인가 신청 접수증 및 조합원 지위 승계 가능 여부를 조합 사무실·구청 서면으로 확인한 뒤 진행하세요.',
      lawRef: '도시정비법 부칙(2017.08.09 / 2018.01.24 시행) 경과규정',
      lawUrl: policy.lawUrl,
    };
  }

  // 예외 2: 착공 후 3년 이상 미준공 지연 구역 + 매도인 3년 이상 소유 (법제처 해석: 준공인가 전 양도 한정)
  if (input.isDelayedOver3YrAfterStart === true && holdYears >= 3) {
    return {
      ruleId: 'R05',
      title: '투기과열지구 조합원 지위 양도 제한',
      severity: 'ORANGE',
      outcomeType: 'CHECK_REQUIRED',
      summary: `착공일부터 3년 이상 미준공 지연 구역 및 매도인 3년 이상 소유(${holdYears}년) 법정 양도 예외 해당 가능성이 있습니다(준공인가 전 양도 한정) — 조합 사무실 최종 확인이 필수입니다.`,
      actionGuide:
        '실제 착공신고일 기준 3년 경과 여부, 아직 준공인가 전인지 여부, 매도인의 3년 이상 계속 소유 등기 이력을 조합·구청에 확인하세요.',
      lawRef: policy.delayLawRef,
      lawUrl: policy.lawUrl,
    };
  }

  // 예외 3: 1세대 1주택 장기 소유·거주 예외 (모아타운 5년·3년 / 일반 재개발·민간 도심복합 10년·5년)
  if (
    !isConfirmedMulti &&
    holdYears >= policy.minHoldYears &&
    resideYears >= policy.minResideYears
  ) {
    return {
      ruleId: 'R05',
      title: '투기과열지구 조합원 지위 양도 제한',
      severity: 'ORANGE',
      outcomeType: 'CHECK_REQUIRED',
      summary: `투기과열지구 양도제한 단계이나, 법정 1세대 1주택 ${policy.minHoldYears}년 이상 소유(${holdYears}년)·${policy.minResideYears}년 이상 거주(${resideYears}년) 예외 요건 해당 가능성이 있습니다.`,
      actionGuide:
        '반드시 매도인의 주민등록초본(전체 주소변동 포함), 등기부 취득일, 전국 기준 1세대 1주택 증빙 및 조합·사업시행자 승계 확인서를 잔금 전 수령하세요.',
      lawRef: policy.exceptionLawRef,
      lawUrl: policy.lawUrl,
    };
  }

  return {
    ruleId: 'R05',
    title: '투기과열지구 조합원 지위 양도 제한',
    severity: 'RED',
    outcomeType: 'CASH_LIQUIDATION',
    summary: isMoa
      ? `투기과열지구 내 모아타운·가로주택정비사업은 조합설립인가 또는 사업시행자(신탁사) 지정고시일 이후 조합원 지위 양도가 금지됩니다. ${isConfirmedMulti ? '매도인이 다물권자(1세대 1주택 미충족)이거나 ' : ''}소규모주택정비법상 1세대 1주택 5년 소유·3년 거주 등 법정 예외를 충족하지 못해 현금청산 위험이 매우 높습니다.`
      : isPrivateComplex
        ? `투기과열지구 내 도심복합개발혁신지구는 관리처분계획인가 이후 토지등소유자(분양) 지위 양도가 금지됩니다. ${isConfirmedMulti ? '매도인이 다물권자이거나 ' : ''}도심복합개발법 시행령 제13조상 1세대 1주택 10년 소유·5년 거주 등 법정 예외를 충족하지 못해 현금청산 위험이 매우 높습니다.`
        : `투기과열지구 내 관리처분인가 이후 단계로 조합원 지위 양도가 제한됩니다. ${isConfirmedMulti ? '매도인이 다물권자(1세대 1주택 미충족)이거나 ' : ''}도시정비법상 1세대 1주택 10년 소유·5년 거주 등 법정 예외 요건 미충족 시 현금청산 위험이 매우 높습니다.`,
    actionGuide: isMoa
      ? '가계약을 중단하고, 매도인의 소규모주택정비법상 양도 예외(1세대 1주택 5년 소유·3년 거주, 조합·사업시행인가 후 2년 지연+2년 소유, 착공 후 3년 지연+3년 소유, 해외이주·근무 이전 등) 증빙을 조합과 구청에 확인하세요.'
      : isPrivateComplex
        ? '가계약을 중단하고, 매도인의 도심복합개발법 제15조 제2항·시행령 제13조 예외(1세대 1주택 10년 소유·5년 거주, 해외이주·근무 이전 등) 증빙을 사업시행자와 구청에 확인하세요.'
        : '가계약을 중단하고, 매도인의 법정 양도 예외(1세대 1주택 10년 소유·5년 거주, 2018.01.24 이전 인가 신청, 해외이주·근무상 타 시군 이전, 착공 후 3년 미준공+3년 소유 예외 등) 증빙을 조합과 구청에 확인하세요.',
    lawRef: policy.lawRef,
    lawUrl: policy.lawUrl,
  };
}

/**
 * R06 (v2.2): 2023 대법원 다물권 세대 중첩 + 결합개발 인접 구역 반영 (NON_REDEV 제외).
 */
function evaluateR06(input: RuleInput): RuleResult {
  if (input.projectLaw === 'NON_REDEV') {
    return {
      ruleId: 'R06',
      title: '집주인 다물권(같은 구역 여러 채 보유) · 1입주권 합산 여부',
      severity: 'PASS',
      outcomeType: 'NONE',
      summary: '비정비사업 구역으로 정비사업 조합원 1입주권 다물권 합산 기준 대상에 해당하지 않습니다.',
      actionGuide: '구청 도시계획과에서 해당 사업의 분양·보상 방식을 먼저 확인하세요.',
      lawRef: '국토의 계획 및 이용에 관한 법률 / 서울시 도시계획사업 현황',
      lawUrl: LAW_SOURCE_URLS.LAND_PLANNING_ACT,
    };
  }

  const lawRef = '도시정비법 제39조 제1항 제3호 및 제76조 (2023 대법원 다물권·결합개발 판례)';
  const lawUrl = LAW_SOURCE_URLS.DOJUNG_ACT;

  if (input.sellerMultiPropertyConfirmed === 'MULTI') {
    const isPreUnionStage =
      input.currentStage === 'PRE_CANDIDATE' ||
      input.currentStage === 'CANDIDATE' ||
      input.currentStage === 'ZONE_DESIGNATED';
    return {
      ruleId: 'R06',
      title: '집주인 다물권(같은 구역 여러 채 보유) · 1입주권 합산 위험',
      severity: 'RED',
      outcomeType: 'MERGED_ALLOCATION',
      summary: isPreUnionStage
        ? '재개발 법상 집주인(주소가 다른 배우자·미혼 19세 미만 자녀 포함)이 같은 구역이나 결합개발 인접 구역에 집을 여러 채 갖고 있어도 새 아파트 입주권은 딱 1장만 나옵니다. 현재 조합설립인가 이전 단계이므로 조합설립인가(또는 신탁 사업시행자 지정) 전까지 잔금과 소유권이전등기를 완전히 끝내야 단독 입주권을 지킬 수 있으며, 잔금 전에 인가가 나면 집주인과 1채를 나눠 갖거나 현금청산됩니다.'
        : '재개발 법상 집주인(주소가 다른 배우자·미혼 19세 미만 자녀 포함)이 같은 구역이나 결합개발 인접 구역에 집을 여러 채 갖고 있어도 새 아파트 입주권은 딱 1장만 나옵니다. 이미 조합설립인가(또는 신탁 사업시행자 지정)가 지난 단계에서 다물권자의 집을 사면 건물 자체는 멀쩡해도 단독 입주권이 나오지 않고 1채를 나눠 갖거나 현금청산됩니다(대법원 2020두36724).',
      actionGuide: isPreUnionStage
        ? '즉시 계약을 보류하고, 조합설립인가(또는 신탁 사업시행자 지정) 예정일 전에 잔금·등기를 끝낼 수 있는지 구청·추진위에 확인한 뒤 계약서에 해제 특약을 넣으세요.'
        : '즉시 계약을 보류하고 조합설립인가일(또는 사업시행자 지정일) 기준 집주인과 배우자·미혼 자녀의 같은 구역 추가 주택 보유 여부를 조합·구청과 재산세 과세증명서로 확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  if (input.sellerMultiPropertyConfirmed === 'UNKNOWN') {
    return {
      ruleId: 'R06',
      title: '집주인 다물권(같은 구역 여러 채 보유) · 등기부 확인 불가 사각지대',
      severity: 'ORANGE',
      outcomeType: 'MERGED_ALLOCATION',
      summary:
        '재개발 구역에서 집주인(주소가 다른 배우자·미혼 19세 미만 자녀 포함)이 같은 구역에 집을 2채 이상 갖고 있으면 새 아파트 입주권은 딱 1장만 나옵니다. 등기부등본은 집 1채 단위로만 발급되므로 집주인이 옆 골목에 숨은 집을 또 갖고 있는지 PDF로는 확인할 수 없어 계약 전 서류 확인이 필수입니다.',
      actionGuide:
        '아래 중개사 카톡을 보내 집주인·배우자의 지방세 세목별 과세증명서(재산세)에서 같은 구역 주소가 1줄뿐인지 확인하고, 계약서 해제 특약과 A4 매도인 사실확인서(도시정비법 제122조) 서명을 함께 받으세요.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R06',
    title: '집주인 다물권(같은 구역 여러 채 보유) · 1입주권 합산 여부',
    severity: 'PASS',
    outcomeType: 'NONE',
    summary:
      '사용자 확인 결과 집주인(주소가 다른 배우자·미혼 19세 미만 자녀 및 결합개발 구역 포함)이 이 구역에 집을 1채만 보유한 것으로 입력되었습니다.',
    actionGuide:
      '말로만 확인하면 나중에 분쟁 시 보호받지 못하므로, 계약 당일 재산세 과세증명서(과세물건지 1줄 확인)와 하단 A4 매도인 사실확인서(도시정비법 제122조) 서명본을 계약서에 첨부해 보관하세요.',
    lawRef,
    lawUrl,
  };
}

function evaluateR07(input: RuleInput): RuleResult {
  const policy = resolveReWinningPolicy(input.projectLaw);

  if (policy.mode === 'NOT_APPLICABLE') {
    return {
      ruleId: 'R07',
      title: '투기과열지구 5년 재당첨 제한',
      severity: 'PASS',
      outcomeType: 'NONE',
      summary: '비정비사업 구역으로 정비사업 5년 재당첨 제한 직접 대상에 해당하지 않습니다.',
      actionGuide: '일반 분양 청약 계획이 있다면 청약홈에서 별도 재당첨 제한 기간을 확인하세요.',
      lawRef: policy.lawRef,
      lawUrl: policy.lawUrl,
    };
  }

  if (input.isSpeculativeZone && input.buyerReWinningWithin5Yr) {
    if (policy.mode === 'VERIFY_ORANGE') {
      const isMoa = input.projectLaw === 'MOA_TOWN';
      return {
        ruleId: 'R07',
        title: '투기과열지구 5년 재당첨 제한',
        severity: 'ORANGE',
        outcomeType: 'CHECK_REQUIRED',
        summary: isMoa
          ? '매수인 세대의 5년 이내 당첨 이력이 입력되었습니다. 국토교통부 유권해석상 모아타운·가로주택정비사업 조합원 분양신청에는 도시정비법 제72조 제6항(정비사업 간 5년 재당첨 제한)이 직접 적용되지 않으나, 주택공급에 관한 규칙 제54조에 따른 청약 제한 및 개별 조합 정관·관할 구청 해석 확인이 필수입니다.'
          : '매수인 세대의 5년 이내 당첨 이력이 입력되었습니다. 도심복합사업은 주택공급에 관한 규칙 제54조 및 개별 사업 공급기준에 따른 제한 여부를 사업시행자·구청에 반드시 확인해야 합니다.',
        actionGuide:
          '청약홈 당첨 이력(관리처분인가일 등)을 확인하고, 관할 구청 주거정비과 및 해당 조합·사업시행자에게 조합원 분양신청 가능 여부를 서면 확인한 뒤 계약하세요.',
        lawRef: policy.lawRef,
        lawUrl: policy.lawUrl,
      };
    }

    return {
      ruleId: 'R07',
      title: '투기과열지구 5년 재당첨 제한',
      severity: 'RED',
      outcomeType: 'CASH_LIQUIDATION',
      summary:
        '매수인 본인 또는 세대원이 최근 5년 이내 투기과열지구 정비사업 분양 당첨 이력이 있어, 본 구역 분양신청 자격이 제한(현금청산)될 위험이 매우 높습니다.',
      actionGuide:
        '청약홈 당첨 이력 및 기존 조합 관리처분인가일 기준 5년 경과 여부를 확인하기 전까지 계약을 보류하세요.',
      lawRef: policy.lawRef,
      lawUrl: policy.lawUrl,
    };
  }

  return {
    ruleId: 'R07',
    title: '투기과열지구 5년 재당첨 제한',
    severity: 'PASS',
    outcomeType: 'NONE',
    summary: '투기과열지구 5년 이내 정비사업 재당첨 제한 해당 이력이 입력되지 않았습니다.',
    actionGuide: '동일 세대원(배우자·직계존비속) 전체의 5년 내 당첨 이력을 청약홈에서 재확인하세요.',
    lawRef: policy.lawRef,
    lawUrl: policy.lawUrl,
  };
}

function evaluateR08(input: RuleInput): RuleResult {
  const isMoa = input.projectLaw === 'MOA_TOWN';
  const lawRef = isMoa
    ? '서울시 빈집 및 소규모주택 정비에 관한 조례 제37조 제1항 제1호 (주거용 건축물)'
    : '서울시 도시정비조례 제36조 제1항 (주거용 건축물)';
  const lawUrl = isMoa ? LAW_SOURCE_URLS.SEOUL_MOA_ORD : LAW_SOURCE_URLS.SEOUL_DOJUNG_ORD;

  // 토지 단독(나대지)은 R09에서 별도 판정
  if (input.exclusiveAreaM2 === 0 || input.exclusiveUsage === 'LAND_ONLY') {
    return {
      ruleId: 'R08',
      title: '근린생활시설 불법 주거 (근생빌라)',
      severity: 'PASS',
      outcomeType: 'NONE',
      summary: '건축물 전유부가 없는 토지 단독 물건으로, 토지 단독(30~90㎡ 과소필지) 기준 항목에서 별도 검증합니다.',
      actionGuide: '토지 단독 분양자격 판정 결과를 함께 확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  if (
    input.exclusiveUsage !== 'RESIDENTIAL_VILLA' &&
    input.exclusiveUsage !== 'DETACHED_HOUSE'
  ) {
    const usageLabel =
      input.exclusiveUsage === 'NEIGHBORHOOD_FACILITY'
        ? '근린생활시설(근생빌라)'
        : input.exclusiveUsage === 'OFFICETEL'
          ? '업무시설(오피스텔)'
          : '비주거용 건축물';
    return {
      ruleId: 'R08',
      title: '근린생활시설 불법 주거 (근생빌라)',
      severity: 'RED',
      outcomeType: 'CASH_LIQUIDATION',
      summary: `건축물대장 전유부 용도가 '${usageLabel}'로 확인되었습니다. 실제 주거용으로 사용 중이더라도 주택 분양자격이 제한되어 현금청산 위험이 매우 높습니다.`,
      actionGuide:
        '가계약을 즉시 보류하세요. 근생 물건은 원칙적으로 아파트 입주권이 나오지 않으며, 권리가액이 분양용 최소규모 공동주택 추산액 이상인 극소수 예외만 구청에 확인해야 합니다.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R08',
    title: '근린생활시설 불법 주거 (근생빌라)',
    severity: 'PASS',
    outcomeType: 'NONE',
    summary: '건축물대장 전유부 주용도가 주거용(다세대/연립/단독주택)으로 확인되었습니다.',
    actionGuide: '호실별 전유부 용도가 실제 매수 대상 호수와 일치하는지 건축물대장에서 재확인하세요.',
    lawRef,
    lawUrl,
  };
}

/**
 * R09 (v2.0): 30~90㎡ 과소필지 3단 정밀 분기 + 2010.07.16 삭제 부칙 반영.
 * - < 30㎡: 예외 없이 RED
 * - 30㎡ ~ < 90㎡: isPre20100716OrdinanceZone && 2003.12.30 이전 단일 필지 && 지목 !== '도' 일 때만 ORANGE, 그 외 전부 RED
 * - >= 90㎡ 또는 건축물 보유: PASS
 */
function evaluateR09(input: RuleInput): RuleResult {
  if (input.projectLaw === 'NON_REDEV') {
    return {
      ruleId: 'R09',
      title: '토지 단독 소유 30~90㎡ 과소필지 기준 (2010.07.16 부칙)',
      severity: 'PASS',
      outcomeType: 'NONE',
      summary: '비정비사업 구역으로 정비사업 토지 단독 90㎡ 과소필지 기준 대상에 해당하지 않습니다.',
      actionGuide: '구청 도시계획과에서 해당 사업의 토지 보상·분양 방식을 확인하세요.',
      lawRef: '국토의 계획 및 이용에 관한 법률 / 서울시 도시계획사업 현황',
      lawUrl: LAW_SOURCE_URLS.LAND_PLANNING_ACT,
    };
  }

  const isMoa = input.projectLaw === 'MOA_TOWN';
  const lawRef = isMoa
    ? '서울시 빈집 및 소규모주택 정비에 관한 조례 제37조 제1항 제2호 (종전 토지 90㎡ 이상)'
    : '서울시 도시정비조례 제36조 제1항 제3호 및 2003.12.30 / 2010.07.16 부칙';
  const lawUrl = isMoa ? LAW_SOURCE_URLS.SEOUL_MOA_ORD : LAW_SOURCE_URLS.SEOUL_DOJUNG_ORD;
  const isLandOnly = input.exclusiveAreaM2 === 0 || input.exclusiveUsage === 'LAND_ONLY';

  if (isLandOnly && input.landShareM2 <= 0) {
    return {
      ruleId: 'R09',
      title: '토지 단독 소유 30~90㎡ 과소필지 기준 (2010.07.16 부칙)',
      severity: 'ORANGE',
      outcomeType: 'CHECK_REQUIRED',
      summary:
        '건축물 전유면적이 확인되지 않는 토지 단독(또는 건축물대장 미확인) 물건이나, 공부상 정확한 토지면적이 자동 추출되지 않았습니다. 나대지 90㎡ 미만 여부를 토지대장 원문으로 반드시 확인해야 합니다.',
      actionGuide:
        '정부24 토지대장과 건축물대장 원문으로 주택 건축물 존재 여부 및 토지면적 90㎡ 이상 충족 여부를 확인한 뒤 계약하세요.',
      lawRef,
      lawUrl,
    };
  }

  if (isLandOnly && input.landShareM2 < MIN_LAND_ONLY_AREA_M2) {
    // 1단계: 30㎡ 미만은 예외 없이 RED
    if (input.landShareM2 < MIN_LAND_ONLY_ABSOLUTE_M2) {
      return {
        ruleId: 'R09',
        title: '토지 단독 소유 30~90㎡ 과소필지 기준 (2010.07.16 부칙)',
        severity: 'RED',
        outcomeType: 'CASH_LIQUIDATION',
        summary: `건축물 없는 나대지 면적(${input.landShareM2}㎡)이 30㎡ 미만입니다. 2003.12.30 이전 분할 여부와 무관하게 서울시 조례상 예외 없이 현금청산 위험이 매우 높습니다.`,
        actionGuide:
          '가계약을 즉시 보류하세요. 30㎡ 미만 나대지는 종전자산 권리가액이 분양 최소규모 추산액 이상인 특수 경우를 제외하면 단독 입주권이 인정되지 않습니다.',
        lawRef,
        lawUrl,
      };
    }

    // 2단계: 30㎡ 이상 ~ 90㎡ 미만 정밀 요건 대조 (모아타운은 구 도시정비조례 2010.07.16 부칙 미적용)
    const splitDate = normalizeIsoDate(input.lotOriginalSplitDate);
    const hasNoSplitHistory = !splitDate && input.landSplitDates.length === 0;
    const isSingleParcelBefore20031230 = Boolean(
      (splitDate &&
        compareIsoDate(splitDate, SEOUL_ORDINANCE_DATES.CONVERSION_AND_SMALL_LOT) <= 0) ||
        hasNoSplitHistory
    );
    const trimmedCat = input.landCategory.trim();
    const isNotRoad = trimmedCat !== '도' && trimmedCat !== '도로';

    if (
      !isMoa &&
      input.isPre20100716OrdinanceZone === true &&
      isSingleParcelBefore20031230 &&
      isNotRoad
    ) {
      return {
        ruleId: 'R09',
        title: '토지 단독 소유 30~90㎡ 과소필지 기준 (2010.07.16 부칙)',
        severity: 'ORANGE',
        outcomeType: 'CHECK_REQUIRED',
        summary: `나대지 면적(${input.landShareM2}㎡)이 30~90㎡ 구간이며 2010.07.16 이전 조례 적용 구역·2003.12.30 이전 단독 필지(${splitDate ?? '분할 이력 없음 — 토지대장 확인 필요'}) 경과규정 예외 검토 대상입니다. 사업시행인가~공사완료까지 전 소유자를 포함한 세대원 전원 무주택 이력 검증이 필수입니다.`,
        actionGuide:
          '지목이 "대"이고 2003.12.30 이전부터 단일 필지이며, 사업시행계획인가 고시일부터 공사완료일까지 전 소유자 포함 세대원 전원 무주택 유지 이력을 관할 구청 주거정비과에 서면 확인하세요.',
        lawRef,
        lawUrl,
      };
    }

    const failReasons: string[] = [];
    if (isMoa) {
      failReasons.push('모아타운(서울시 빈집·소규모주택정비조례 제37조) 90㎡ 미만 기준 미충족');
    } else if (input.isPre20100716OrdinanceZone !== true) {
      failReasons.push('2010.07.16 조례 삭제 부칙 적용 대상 구역 미해당');
    }
    if (!isMoa && !isSingleParcelBefore20031230) {
      failReasons.push(`2003.12.30 이전 단일 필지 요건 미충족(${splitDate ?? '분할일 미확인'})`);
    }
    if (!isNotRoad) {
      failReasons.push('지목이 도로("도")에 해당');
    }

    return {
      ruleId: 'R09',
      title: '토지 단독 소유 30~90㎡ 과소필지 기준 (2010.07.16 부칙)',
      severity: 'RED',
      outcomeType: 'CASH_LIQUIDATION',
      summary: `건축물 없는 토지 단독 면적(${input.landShareM2}㎡)이 90㎡ 미만이며 조례 예외 요건(${failReasons.join(', ')})을 충족하지 못해 현금청산 위험이 매우 높습니다.`,
      actionGuide:
        '가계약을 보류하고 구역 지정 시점(2010.07.16 이전 조례 적용 여부), 토지대장 분할 이력 및 권리가액 요건 충족 가능성을 관할 구청에 확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R09',
    title: '토지 단독 소유 30~90㎡ 과소필지 기준 (2010.07.16 부칙)',
    severity: 'PASS',
    outcomeType: 'NONE',
    summary:
      input.exclusiveAreaM2 > 0
        ? '주택 건축물을 보유한 물건으로 토지 단독 30~90㎡ 과소필지 결격 대상에 해당하지 않습니다.'
        : `토지 면적(${input.landShareM2}㎡)이 서울시 조례 90㎡ 이상 기준을 충족합니다.`,
    actionGuide: '대지권 미등기나 공유지분 분할 누락 여부만 등기부 표제부에서 확인하세요.',
    lawRef,
    lawUrl,
  };
}

/**
 * R10 (v2.0): 2025.8 대법원 판결 & 2026 국토부 해석 반영 — 투기과열지구 양도제한 단계 공유지분 지분별 청산 경고.
 */
function evaluateR10(input: RuleInput): RuleResult {
  if (input.projectLaw === 'NON_REDEV') {
    return {
      ruleId: 'R10',
      title: '공유지분 지분별 양도제한 및 대표 조합원 1인 기준',
      severity: 'PASS',
      outcomeType: 'NONE',
      summary: '비정비사업 구역으로 정비사업 대표 조합원 1인 합산 기준 대상에 해당하지 않습니다.',
      actionGuide: '공유지분 물건인 경우 공유자 전원(100%) 일괄 매수 여부만 등기부에서 확인하세요.',
      lawRef: '국토의 계획 및 이용에 관한 법률 / 서울시 도시계획사업 현황',
      lawUrl: LAW_SOURCE_URLS.LAND_PLANNING_ACT,
    };
  }

  const transferPolicy = resolveTransferRestrictionPolicy({
    projectLaw: input.projectLaw,
    currentStage: input.currentStage,
    isSpeculativeZone: input.isSpeculativeZone,
  });
  const isMoa = input.projectLaw === 'MOA_TOWN';
  const holdResideText = `${transferPolicy.minHoldYears}년 소유·${transferPolicy.minResideYears}년 거주`;
  const lawRef = isMoa
    ? '소규모주택정비법 제24조 / 대법원 2025.8.14 선고 2022다228230 판결 (공유지분 지분별 양도제한)'
    : input.projectLaw === 'PRIVATE_COMPLEX'
      ? '도심복합개발법 제15조 제2항 / 대법원 2025.8.14 선고 2022다228230 판결 (공유지분 지분별 양도제한)'
      : '도시정비법 제39조 / 대법원 2025.8.14 선고 2022다228230 판결 및 국토부 해석';
  const lawUrl = transferPolicy.lawUrl;

  const shareEvents = input.shareTransferEvents ?? [];

  if (isTransferRestrictedStage(input) && input.ownerCount >= 2) {
    const subFlags: RuleSubFlag[] = [
      {
        code: 'PARTIAL_SHARE_LIQUIDATION_RISK',
        severity: 'ORANGE',
        message: `${input.isSpouseJointOnly ? '부부 공동명의를 포함한 ' : ''}${input.ownerCount}인 공유지분 물건입니다. 공유자 중 1인이라도 ${holdResideText} 등 예외 요건을 미충족하면 해당 지분만 현금청산될 위험이 있습니다.`,
      },
    ];
    if (shareEvents.length > 0) {
      subFlags.push({
        code: 'SHARE_TRANSFER_HISTORY_DETECTED',
        severity: 'ORANGE',
        message: `등기부상 공유자 간 지분 증여·조정 이력 ${shareEvents.length}건(${shareEvents.map((e) => e.date ?? '날짜미상').join(', ')})이 감지되어 개별 지분별 보유기간 재산정이 필요합니다.`,
      });
    }

    return {
      ruleId: 'R10',
      title: '공유지분 지분별 양도제한 및 대표 조합원 1인 기준',
      severity: 'ORANGE',
      outcomeType: 'PARTIAL_LIQUIDATION',
      summary: `2025년 대법원 판결(2022다228230) 및 국토부 유권해석에 따라 공유자 중 1인이라도 ${holdResideText} 예외를 미충족하면 일부 지분만 현금청산될 위험이 있습니다(부부 공동명의 및 기존 공유자 간 지분 조정 포함).`,
      actionGuide:
        '공유자 전원(배우자 포함)의 지분별 최초 취득일·보유기간·실거주기간을 각각 등기부와 주민등록초본으로 검증하고, 조합의 지분 승계 가능 서면 확인 없이 잔금을 치르지 마세요.',
      lawRef,
      lawUrl,
      subFlags,
    };
  }

  if (input.ownerCount >= 2 && !input.isSpouseJointOnly) {
    return {
      ruleId: 'R10',
      title: '공유지분 지분별 양도제한 및 대표 조합원 1인 기준',
      severity: 'ORANGE',
      outcomeType: 'MERGED_ALLOCATION',
      summary: `현재 소유자가 ${input.ownerCount}인 공유 상태(부부 공동명의 단독 제외)로 확인되었습니다. 정비사업에서는 수인이 공유하더라도 대표 조합원 1인에게만 입주권 1개가 부여(합산 분양)됩니다.`,
      actionGuide:
        '매수 시 공유자 전원의 지분(100%)을 일괄 매수하는 계약인지 반드시 확인하고, 일부 지분만 매수하지 않도록 주의하세요.',
      lawRef: '도시정비법 제39조 제1항 제1호 (수인의 공유자 대표 1인)',
      lawUrl,
    };
  }

  return {
    ruleId: 'R10',
    title: '공유지분 지분별 양도제한 및 대표 조합원 1인 기준',
    severity: 'PASS',
    outcomeType: 'NONE',
    summary:
      input.ownerCount >= 2 && input.isSpouseJointOnly
        ? '양도제한 단계 이전의 부부 공동명의 물건으로 확인되어 지분 분산·일부 청산 신호가 감지되지 않았습니다.'
        : '단독 소유 물건으로 확인되어 공유지분 분산 신호가 감지되지 않았습니다.',
    actionGuide: '계약 당사자가 등기부 갑구 최종 소유자 전원과 일치하는지 신분증·인감으로 확인하세요.',
    lawRef: '도시정비법 제39조 제1항 제1호',
    lawUrl,
  };
}

function evaluateR11(input: RuleInput): RuleResult {
  const isMoa = input.projectLaw === 'MOA_TOWN';
  const lawRef = isMoa
    ? '서울시 빈집 및 소규모주택 정비에 관한 조례 제37조 제1항 제1호 (특정무허가건축물 · 조합 정관 인정)'
    : '서울시 도시정비조례 제2조·제36조 제1항 제1호 및 1989.01.24 부칙';
  const lawUrl = isMoa ? LAW_SOURCE_URLS.SEOUL_MOA_ORD : LAW_SOURCE_URLS.SEOUL_DOJUNG_ORD;

  if (!input.isUnlicensedBuilding) {
    if (input.buildingLedgerUnavailable === true) {
      return {
        ruleId: 'R11',
        title: "무허가건축물('뚜껑') 1989.01.24 부칙",
        severity: 'ORANGE',
        outcomeType: 'CHECK_REQUIRED',
        summary:
          "건축HUB에서 건축물대장 표제부가 조회되지 않아 허가 건축물 등재 여부를 자동 확정할 수 없습니다. 실제 건물이 존재하는 경우 무허가건축물('뚜껑') 해당 여부와 1989-01-24 이전 특정무허가건축물 관리대장 등재 여부를 반드시 확인해야 합니다.",
        actionGuide:
          '정부24 건축물대장 발급 여부와 관할 구청 무허가건축물 관리대장 등재 여부·조합 정관 인정 조항을 서면 확인한 뒤 계약하세요.',
        lawRef,
        lawUrl,
      };
    }

    return {
      ruleId: 'R11',
      title: "무허가건축물('뚜껑') 1989.01.24 부칙",
      severity: 'PASS',
      outcomeType: 'NONE',
      summary: '건축물대장에 등재된 허가 건축물로 무허가건축물 결격 대상에 해당하지 않습니다.',
      actionGuide: '건축물대장과 현황 건물 구조가 동일한지 현장 임장 시 재확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  if (input.isRegisteredIn1989Ledger === true) {
    return {
      ruleId: 'R11',
      title: "무허가건축물('뚜껑') 1989.01.24 부칙",
      severity: 'ORANGE',
      outcomeType: 'CHECK_REQUIRED',
      summary:
        '1989-01-24 이전 특정무허가건축물 관리대장 등재 물건으로 확인되었으나, 실제 주거용 사용 입증(전기·수도·재산세 등)과 구역별 조합 정관 인정 여부가 필수입니다.',
      actionGuide:
        '관할 구청 무허가건축물 확인원 발급 및 최근 주거용 공과금 납부 내역, 조합 정관상 분양자격 인정 조항을 반드시 확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R11',
    title: "무허가건축물('뚜껑') 1989.01.24 부칙",
    severity: 'RED',
    outcomeType: 'CASH_LIQUIDATION',
    summary:
      '무허가건축물이나 1989-01-24 이전 특정무허가건축물 관리대장 등재가 확인되지 않았습니다. 신발생 무허가 건물은 원칙적으로 분양자격이 없는 현금청산 위험 대상입니다.',
    actionGuide:
      '가계약을 즉시 보류하고, 관할 구청에서 무허가건축물 관리대장(1989.01.24 이전 항공사진 판독 포함) 등재 여부를 공식 확인하세요.',
    lawRef,
    lawUrl,
  };
}

function evaluateR12(input: RuleInput): RuleResult {
  const lawRef = '건축법 제79조 (위반건축물 조치 및 이행강제금)';
  const lawUrl = LAW_SOURCE_URLS.BUILDING_ACT;

  if (input.hasViolationFlag) {
    return {
      ruleId: 'R12',
      title: '위반건축물 등재 및 불법 증축',
      severity: 'YELLOW',
      outcomeType: 'PROJECT_RISK',
      summary:
        '건축물대장에 위반건축물로 등재되어 있습니다. 주택담보대출·전세대출이 거절될 수 있고 매년 이행강제금이 승계되며, 불법 방 쪼개기(가구수 무단 증가)인 경우 현금청산 대상으로 격상될 수 있습니다.',
      actionGuide:
        '위반 사유(발코니·징크 확장 vs 가구수 무단 증설)를 건축물대장 변동사항에서 확인하고, 철거·원상복구 비용 부담 특약을 계약서에 반영하세요.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R12',
    title: '위반건축물 등재 및 불법 증축',
    severity: 'PASS',
    outcomeType: 'NONE',
    summary: '건축물대장상 위반건축물 등재 표기가 확인되지 않았습니다.',
    actionGuide: '대장에는 없으나 현장 불법 확장(베란다·옥탑·징크)이 숨어 있는지 임장 시 꼭 확인하세요.',
    lawRef,
    lawUrl,
  };
}

function evaluateR13(input: RuleInput): RuleResult {
  const lawRef = '민사집행법 / 신탁법 / 주택임대차보호법';
  const lawUrl = LAW_SOURCE_URLS.CIVIL_EXECUTION_ACT;

  const criticalTypes = new Set(['PROVISIONAL_DISPOSITION', 'AUCTION', 'TRUST']);
  const warningTypes = new Set(['SEIZURE', 'PROVISIONAL_SEIZURE', 'LEASE_ORDER']);

  const criticalItems = input.activeEncumbrances.filter((e) => criticalTypes.has(e.type));
  const warningItems = input.activeEncumbrances.filter((e) => warningTypes.has(e.type));

  if (criticalItems.length > 0) {
    const names = criticalItems.map((e) => e.label).join(', ');
    return {
      ruleId: 'R13',
      title: '등기부 권리 침해·신탁·전세사고 이력',
      severity: 'RED',
      outcomeType: 'CASH_LIQUIDATION',
      summary: `말소되지 않은 치명적 권리 제한(${names})이 등기부에 존재합니다. 소유권 상실, 신탁사 동의 누락(무효 계약), 경매 진행 위험이 매우 높습니다.`,
      actionGuide:
        '가계약금을 절대 일반 매도인 계좌로 송금하지 마세요. 신탁원부 확인(수탁자·우선수익자 동의) 또는 경매·가처분 말소 가능 여부를 법무사·구청과 사전 검증하세요.',
      lawRef,
      lawUrl,
    };
  }

  if (warningItems.length > 0 || input.pastLeaseOrderCount > 0) {
    const details: string[] = [];
    if (warningItems.length > 0) {
      details.push(`유효 권리제한(${warningItems.map((e) => e.label).join(', ')})`);
    }
    if (input.pastLeaseOrderCount > 0) {
      details.push(`과거 말소된 임차권등기명령 이력 ${input.pastLeaseOrderCount}건`);
    }
    return {
      ruleId: 'R13',
      title: '등기부 권리 침해·신탁·전세사고 이력',
      severity: 'ORANGE',
      outcomeType: 'CHECK_REQUIRED',
      summary: `${details.join(' 및 ')}이 감지되었습니다. 매도인 세금 체납·보증금 미반환 이력에 따른 잔금 동시말소 리스크가 있습니다.`,
      actionGuide:
        '매도인의 국세·지방세 완납증명서 확인과 잔금 당일 압류·임차권등기 전액 말소 조건 특약을 반드시 넣으세요.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R13',
    title: '등기부 권리 침해·신탁·전세사고 이력',
    severity: 'PASS',
    outcomeType: 'NONE',
    summary:
      '말소되지 않은 가처분·경매·신탁·압류 및 과거 임차권등기명령 이력이 감지되지 않았습니다.',
    actionGuide: '잔금일 당일 등기부등본을 1회 재발급해 변동 사항이 없는지 최종 확인하세요.',
    lawRef,
    lawUrl,
  };
}

function evaluateR14(input: RuleInput): RuleResult {
  const lawRef = '부동산 거래신고 등에 관한 법률 제10조·제11조 (토지거래허가구역) / 서울시보 고시';
  const lawUrl = LAW_SOURCE_URLS.REAL_ESTATE_TX_ACT;
  const subFlags: RuleSubFlag[] = [];
  let severity: Severity = 'PASS';

  // 1. 토허제 구역 비실거주(갭투자) 매수 차단 (대지지분 기준면적 6㎡/15㎡ 이하 시 확인 분기)
  if (input.isToheoje && input.toheojeScope === 'ALL' && !input.isResidentialPurchase) {
    const threshold =
      typeof input.toheojeAreaThresholdM2 === 'number' && input.toheojeAreaThresholdM2 > 0
        ? input.toheojeAreaThresholdM2
        : null;
    const isUnderThreshold =
      threshold !== null && input.landShareM2 > 0 && input.landShareM2 <= threshold;

    if (isUnderThreshold) {
      severity = maxSeverity(severity, 'ORANGE');
      subFlags.push({
        code: 'TOHEOJE_UNDER_THRESHOLD_VERIFY',
        severity: 'ORANGE',
        message: `토지거래허가구역 전면 지정 구역(${input.toheojeUntil ? `~${input.toheojeUntil}` : '만료일 최신 고시 확인 필요'})이나 공부상 대지지분(${input.landShareM2}㎡)이 기준면적(${threshold}㎡ 이하) 이내로 보입니다. 용도지역별 기준면적(주거 6㎡·상업/공업 15㎡) 및 공유지분 합산 적용 여부에 따라 허가 대상이 될 수 있으므로 계약 전 구청 부동산정보과 확인이 필수입니다.`,
      });
    } else {
      severity = maxSeverity(severity, 'RED');
      subFlags.push({
        code: 'TOHEOJE_GAP_BLOCKED',
        severity: 'RED',
        message: `토지거래허가구역(전면 지정${input.toheojeUntil ? `, ~${input.toheojeUntil}` : ''}${threshold ? `, 기준면적 ${threshold}㎡ 초과` : ''})에서 2년 실거주 의무가 부과되므로 전세 갭투자가 원칙적으로 불가능합니다.`,
      });
    }
  }

  // 2. 구역 경계 제척 위험
  if (input.inclusionStatus === 'BORDER_TOUCH' || input.inclusionStatus === 'EXCLUDED_RISK') {
    severity = maxSeverity(severity, 'ORANGE');
    subFlags.push({
      code: 'BORDER_EXCLUSION_RISK',
      severity: 'ORANGE',
      message:
        '정비구역 경계선 인접(또는 제척 우려) 필지입니다. 최종 정비구역 지정 고시 도면에서 구역계 제척 여부를 확인해야 합니다.',
    });
  }

  // 3. 모아타운 준공 10년 이내 신축 제척 주의
  const approvalDate = normalizeIsoDate(input.approvalDate);
  const refDate = normalizeIsoDate(input.referenceDate) ?? getTodayKstIso();
  if (
    input.projectLaw === 'MOA_TOWN' &&
    approvalDate &&
    diffYearsIso(approvalDate, refDate) <= MOA_EXCLUSION_NEW_YEARS
  ) {
    severity = maxSeverity(severity, 'ORANGE');
    subFlags.push({
      code: 'MOA_NEW_BUILDING_EXCLUSION',
      severity: 'ORANGE',
      message: `모아타운 구역 내 준공 ${MOA_EXCLUSION_NEW_YEARS}년 이내 비교적 신축(${approvalDate})으로 노후도 충족을 위해 구역계에서 제척될 가능성이 있습니다.`,
    });
  }

  // 4. 최근 7일 이내 해당 동 미검수 서울시보 신규 고시(AI_DRAFT) 감지
  if (input.hasRecentUnverifiedDraftInDong) {
    severity = maxSeverity(severity, 'ORANGE');
    subFlags.push({
      code: 'RECENT_UNVERIFIED_GAZETTE',
      severity: 'ORANGE',
      message:
        '최근 7일 이내 해당 법정동에 서울시보 신규 고시 초안이 감지되어 검수 중입니다. 최신 권리산정기준일·토허제 변경을 구청에서 직접 확인하세요.',
    });
  }

  // 5. 최상층 미적발 징크/옥탑 불법확장 주의
  if (input.isTopFloor && !input.hasViolationFlag) {
    severity = maxSeverity(severity, 'YELLOW');
    subFlags.push({
      code: 'TOP_FLOOR_UNFLAGGED_EXTENSION',
      severity: 'YELLOW',
      message:
        '건물 최상층 호실입니다. 건축물대장에 위반건축물 표기가 없더라도 발코니·징크·복층 불법확장이 향후 적발될 수 있으니 도면(현황도)과 현장을 대조하세요.',
    });
  }

  if (subFlags.length === 0) {
    return {
      ruleId: 'R14',
      title: '토허제 실거주·구역 경계·최상층·최신 고시 종합 점검',
      severity: 'PASS',
      outcomeType: 'NONE',
      summary:
        '토지거래허가구역 실거주 요건, 구역 경계 제척, 최상층 미적발 확장 및 최근 7일 미검수 고시 관련 특이 위험 신호가 감지되지 않았습니다.',
      actionGuide: '계약 직전 서울시보 최신 고시 및 구청 토지거래허가 대상 면적(주거 6㎡ 초과) 여부를 1회 더 확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  const outcomeType: OutcomeType =
    severity === 'RED' || severity === 'YELLOW' ? 'PROJECT_RISK' : 'CHECK_REQUIRED';

  return {
    ruleId: 'R14',
    title: '토허제 실거주·구역 경계·최상층·최신 고시 종합 점검',
    severity,
    outcomeType,
    summary: subFlags.map((f) => f.message).join(' '),
    actionGuide:
      severity === 'RED'
        ? '토허제 구역 실거주 불가 조건에서는 허가 자체가 반려됩니다. 매수 목적(2년 실거주 가능 여부)을 재검토하거나 가계약을 중단하세요.'
        : severity === 'ORANGE'
          ? '관할 구청 주거정비과에서 구역계 포함 여부와 최신 고시 원문을 전화·방문 확인한 뒤 계약하세요.'
          : '임장 시 건축물현황도와 실제 발코니·테라스·천장 구조를 직접 대조하고 매도인에게 원상복구 이력을 확인하세요.',
    lawRef,
    lawUrl,
    subFlags,
  };
}

/**
 * R15 (v2.0 신규): 토지·건축물 소유자 분리 취득 (도시정비법 제77조 제1항 제3호).
 */
function evaluateR15(input: RuleInput): RuleResult {
  if (input.projectLaw === 'NON_REDEV') {
    return {
      ruleId: 'R15',
      title: '토지·건축물 소유자 분리 취득 여부',
      severity: 'PASS',
      outcomeType: 'NONE',
      summary: '비정비사업 구역으로 정비사업 토지·건축물 분리 취득 합산 기준 대상에 해당하지 않습니다.',
      actionGuide: '단독·다가구 매수 시 토지·건물 소유자 일치 여부만 일반 거래 절차대로 확인하세요.',
      lawRef: '국토의 계획 및 이용에 관한 법률 / 서울시 도시계획사업 현황',
      lawUrl: LAW_SOURCE_URLS.LAND_PLANNING_ACT,
    };
  }

  const lawRef =
    input.projectLaw === 'MOA_TOWN'
      ? '소규모주택정비법 제24조 · 서울시 빈집조례 제37조 (토지·건축물 분리 취득 합산)'
      : input.projectLaw === 'PRIVATE_COMPLEX'
        ? '도심복합개발법 제28조 (토지·건축물 분리 취득 합산)'
        : '도시정비법 제77조 제1항 제3호 (토지·건축물 분리 취득 합산)';
  const lawUrl =
    input.projectLaw === 'MOA_TOWN'
      ? LAW_SOURCE_URLS.MOA_ACT
      : input.projectLaw === 'PRIVATE_COMPLEX'
        ? LAW_SOURCE_URLS.PRIVATE_COMPLEX_ACT
        : LAW_SOURCE_URLS.DOJUNG_ACT;

  if (input.landBuildingOwnerMismatch === true) {
    return {
      ruleId: 'R15',
      title: '토지·건축물 소유자 분리 취득 여부',
      severity: 'RED',
      outcomeType: 'MERGED_ALLOCATION',
      summary:
        '등기부상 토지와 건축물의 소유자가 불일치하거나 권리산정기준일 이후 토지·건물이 분리 취득된 이력이 감지되었습니다. 단독 입주권이 인정되지 않고 합산 분양(N명→1채 공유) 대상이 될 위험이 매우 높습니다.',
      actionGuide:
        '가계약을 즉시 보류하고 토지등기부·건물등기부 갑구 변동 이력을 대조하세요. 권리산정기준일 이전부터 원래 토지·건물 소유자가 별개였던 기존 분리 소유는 조례상 최소면적·권리가액 충족 시 예외가 가능하므로 관할 구청에 서면 확인해야 합니다.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R15',
    title: '토지·건축물 소유자 분리 취득 여부',
    severity: 'PASS',
    outcomeType: 'NONE',
    summary: '제출 등기부 기준 토지와 건축물 소유자의 분리 취득 불일치 신호가 감지되지 않았습니다.',
    actionGuide: '단독·다가구 또는 대지권 미등기 물건은 토지등기부와 건물등기부 소유자 일치 여부를 별도로 교차 확인하세요.',
    lawRef,
    lawUrl,
  };
}

/**
 * R16 (v2.0 신규): 재정비촉진지구 존치구역 & 2008.07.30 신축 합산 (도촉법 제33조 / 서울 구 조례).
 */
function evaluateR16(input: RuleInput): RuleResult {
  if (input.projectLaw === 'NON_REDEV') {
    return {
      ruleId: 'R16',
      title: '재정비촉진지구 존치구역 2008.07.30 신축 합산',
      severity: 'PASS',
      outcomeType: 'NONE',
      summary: '비정비사업 구역으로 재정비촉진지구(뉴타운) 신축 합산 기준에 해당하지 않습니다.',
      actionGuide: '구청 도시계획과에서 해당 사업의 추진 방식을 확인하세요.',
      lawRef: '국토의 계획 및 이용에 관한 법률 / 서울시 도시계획사업 현황',
      lawUrl: LAW_SOURCE_URLS.LAND_PLANNING_ACT,
    };
  }

  const lawRef = '도시재정비 촉진을 위한 특별법 제33조 / 서울시 구 조례 (2008.07.30 기준)';
  const lawUrl = LAW_SOURCE_URLS.DOCHOK_ACT;

  const isPromotionTarget =
    input.projectLaw === 'PROMOTION_DISTRICT' || input.isRetentionZone === true;
  const approvalDate = normalizeIsoDate(input.approvalDate);
  const permitDate = normalizeIsoDate(input.permitDate);
  // 2008.07.30 조례 개정은 '2008.07.30 이후 최초 건축허가 신청분' 기준 → 허가일이 있으면 허가일을 1순위로 판정
  const builtAfter20080730 = permitDate
    ? compareIsoDate(permitDate, SEOUL_ORDINANCE_DATES.SPLIT_PREVENTION_2008) > 0
    : Boolean(
        approvalDate &&
          compareIsoDate(approvalDate, SEOUL_ORDINANCE_DATES.SPLIT_PREVENTION_2008) > 0
      );

  if (isPromotionTarget && builtAfter20080730) {
    const cutoff = normalizeIsoDate(input.rightsCutoffDate);
    const isStrictOldOrdinanceZone =
      input.isRetentionZone === true ||
      input.isPre20100716OrdinanceZone === true ||
      !cutoff ||
      compareIsoDate(cutoff, SEOUL_ORDINANCE_DATES.ORDINANCE_REPEAL_2010) < 0;
    const isSmallBelowRentalMin =
      input.exclusiveAreaM2 > 0 && input.exclusiveAreaM2 < PROMOTION_RENTAL_MIN_AREA_M2;
    const severity: Severity =
      isStrictOldOrdinanceZone && isSmallBelowRentalMin ? 'RED' : 'ORANGE';
    const refDateText = permitDate ? `허가 ${permitDate}` : approvalDate ? `승인 ${approvalDate}` : '2008-07-30 이후';

    return {
      ruleId: 'R16',
      title: '재정비촉진지구 존치구역 2008.07.30 신축 합산',
      severity,
      outcomeType: 'MERGED_ALLOCATION',
      summary:
        severity === 'RED'
          ? `재정비촉진지구(뉴타운)${input.isRetentionZone ? ' 존치구역' : ''} 내 2008.07.30 이후 신축(${refDateText})이며 전용면적(${input.exclusiveAreaM2}㎡)이 임대주택 최소면적 기준(${PROMOTION_RENTAL_MIN_AREA_M2}㎡) 미만으로 합산 분양(N명→1채 공유)·현금청산 위험이 매우 높습니다.`
          : `재정비촉진지구(뉴타운)${input.isRetentionZone ? ' 존치구역' : ''} 내 2008.07.30 이후 신축(${refDateText}) 물건입니다. 해당 구역이 구 조례(2008.07.30 기준) 대상인지 최신 고시 권리산정기준일(${cutoff ?? '미고시'}) 대상인지 및 임대 최소면적 요건에 따라 합산 분양 여부가 갈립니다.`,
      actionGuide:
        '가계약을 보류하고 해당 촉진지구·존치관리구역의 도시재정비촉진법 제33조 권리산정기준일 고시 원문(구 조례 vs 신 조례 적용 여부)과 개별 분양자격 인정 여부를 관할 구청 주거정비과에 서면 확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R16',
    title: '재정비촉진지구 존치구역 2008.07.30 신축 합산',
    severity: 'PASS',
    outcomeType: 'NONE',
    summary:
      '재정비촉진지구(뉴타운) 존치구역 2008.07.30 이후 신축 합산 제한 대상에 해당하지 않습니다.',
    actionGuide: '과거 뉴타운 해제·존치관리구역 이력이 있는 동네는 구청에서 촉진계획 고시 이력을 1회 확인하세요.',
    lawRef,
    lawUrl,
  };
}

/**
 * R17 (v2.0 신규): 사업 단계별 특수 물딱지(분양신청 미신청·민간도심복합 기준 미확정·점선구역/노후도 훼손 좌초 리스크).
 */
function evaluateR17(input: RuleInput): RuleResult {
  const lawRef =
    input.projectLaw === 'NON_REDEV'
      ? '국토의 계획 및 이용에 관한 법률 / 서울시 도시계획사업(서울플랜+) 현황'
      : '도시정비법 제72조 (분양신청) / 도심복합개발법 / 서울시보 구역 고시';
  const lawUrl =
    input.projectLaw === 'NON_REDEV'
      ? LAW_SOURCE_URLS.LAND_PLANNING_ACT
      : input.projectLaw === 'PRIVATE_COMPLEX'
        ? LAW_SOURCE_URLS.PRIVATE_COMPLEX_ACT
        : LAW_SOURCE_URLS.DOJUNG_ACT;

  const subFlags: RuleSubFlag[] = [];
  let severity: Severity = 'PASS';
  let hasUnappliedRisk = false;

  // 0) 비정비사업(지구단위계획·비조합 역세권활성화·청년안심주택·지역주택조합 등) 1차 필터링
  if (input.projectLaw === 'NON_REDEV') {
    severity = maxSeverity(severity, 'RED');
    subFlags.push({
      code: 'NON_REDEV_NO_UNION_RIGHT',
      severity: 'RED',
      message:
        '이 구역은 정비사업(조합원 입주권 부여 방식)이 아닌 비정비사업(역세권 활성화·지구단위계획·청년안심주택·지역주택조합 등)으로 분류됩니다. 일반 재개발처럼 매수 시 새 아파트 조합원 입주권이 자동으로 부여되지 않습니다.',
    });
  }

  // 1) 사업시행인가·관리처분인가 단계 전 소유자 조합원 분양신청 미확인/미신청
  if (
    input.projectLaw !== 'NON_REDEV' &&
    (input.currentStage === 'PROJECT_APPROVED' || input.currentStage === 'MGMT_DISPOSAL') &&
    input.priorOwnerAppliedForUnit !== 'CONFIRMED'
  ) {
    severity = maxSeverity(severity, 'ORANGE');
    hasUnappliedRisk = true;
    subFlags.push({
      code: 'PRIOR_OWNER_APPLICATION_UNCONFIRMED',
      severity: 'ORANGE',
      message:
        input.priorOwnerAppliedForUnit === 'NOT_APPLIED'
          ? '전 소유자가 조합원 분양신청을 하지 않은 물건으로 입력되었습니다. 분양신청 기간 내 미신청 물건은 조합원 지위를 상실해 현금청산 대상이 될 위험이 매우 높습니다.'
          : '사업시행인가·관리처분인가 단계 구역이나 전 소유자의 조합원 분양신청 완료 여부가 미확인 상태입니다. 미신청 물건은 현금청산 대상이 되므로 조합 사무실 확인이 필수입니다.',
    });
  }

  // 2) 민간 도심복합개발사업 (서울시 주거중심형 운영기준 미확정 리스크)
  if (input.projectLaw === 'PRIVATE_COMPLEX') {
    severity = maxSeverity(severity, 'ORANGE');
    subFlags.push({
      code: 'PRIVATE_COMPLEX_CRITERIA_PENDING',
      severity: 'ORANGE',
      message:
        '민간 도심복합개발사업(도심복합개발법) 검토·추진 구역입니다. 서울시 주거중심형 세부 운영기준 및 권리산정기준일 소급 적용 기준을 관할 구청에서 최종 확인해야 합니다.',
    });
  }

  // 3) 서울플랜+ 공간정보(Layer 1)로 매칭되었으나 고시 기준일(Layer 2)이 미검수인 구역
  if (
    input.projectLaw !== 'NON_REDEV' &&
    input.zoneVerifiedStatus === 'MASTER_SYNCED' &&
    !input.rightsCutoffDate
  ) {
    severity = maxSeverity(severity, 'ORANGE');
    subFlags.push({
      code: 'LAYER2_NOTICE_UNVERIFIED',
      severity: 'ORANGE',
      message:
        '서울플랜+ 공식 구역계(공간정보) 내부 필지로 확인되었으나 개별 서울시보 권리산정기준일·토지거래허가 고시 세부값이 아직 수동 검수 전입니다. 계약 전 관할 구청 주거정비과에서 최신 기준일 고시 여부를 직접 확인하세요.',
    });
  }

  // 4) 공식 서울시보 미등재 점선 구역 또는 기준일 밖 신축 급증 노후도 훼손 우려
  if (input.isOfficiallyListedZone === false || input.hasExcessiveNewBuildsRisk === true) {
    severity = maxSeverity(severity, 'YELLOW');
    subFlags.push({
      code: 'UNLISTED_OR_AGING_RISK',
      severity: 'YELLOW',
      message:
        '공식 서울시보 미등재(점선·초기 추진) 구역이거나 기준일 밖 신축 급증으로 노후도 요건 훼손·구역 좌초 우려가 있습니다.',
    });
  }

  if (subFlags.length === 0) {
    return {
      ruleId: 'R17',
      title: '사업 단계별 특수 물딱지 · 구역 좌초 리스크',
      severity: 'PASS',
      outcomeType: 'NONE',
      summary:
        '전 소유자 분양신청 누락, 비정비사업 혼동, 민간 도심복합 운영기준 미확정, 미등재 점선 구역·노후도 훼손 관련 특이 위험 신호가 감지되지 않았습니다.',
      actionGuide:
        '사업시행인가 이후 단계 진입 시 조합 사무실에서 분양신청 접수증 사본을 반드시 확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R17',
    title: '사업 단계별 특수 물딱지 · 구역 좌초 리스크',
    severity,
    outcomeType: hasUnappliedRisk ? 'CASH_LIQUIDATION' : 'PROJECT_RISK',
    summary: subFlags.map((f) => f.message).join(' '),
    actionGuide:
      input.projectLaw === 'NON_REDEV'
        ? '정비사업 입주권을 기대한 매수는 중단하고, 관할 구청 도시계획과에서 해당 사업의 실제 매입·보상·분양 방식을 직접 확인하세요.'
        : hasUnappliedRisk
          ? '잔금·계약 전 반드시 조합 사무실에서 전 소유자의 조합원 분양신청 접수 확인서를 발급받아 확인하고, 미신청 시 계약 해제 특약을 기재하세요.'
          : '관할 구청 주거정비과·서울시 전략주택공급과를 통해 공식 구역 고시 여부 및 사업 추진 요건(노후도·동의율)을 직접 확인하세요.',
    lawRef,
    lawUrl,
    subFlags,
  };
}

/**
 * 법원(등기부등본) × 구청(건축물대장) 4대 교차 검증 엔진 (X01 ~ X04)
 * - X01: 등기부 주거용 vs 건축물대장 전유부 비주거용 충돌 → RED (구청 대장 우선)
 * - X02: 등기부 미표기 위반건축물 이력 → ORANGE
 * - X03: 등기부 vs 건축물대장 전유면적 3% 이상 오차 → ORANGE
 * - X04: 구 조례(2003.12.30) 적용 구역의 2000~2006년 구축 다세대 API_ONLY(원본 PDF 미제출) → ORANGE
 */
export function evaluateCrossChecks(input: RuleInput): CrossCheckResult[] {
  const results: CrossCheckResult[] = [];

  // X01: 전유부 용도 교차 대조 (법원 등기부 vs 구청 건축물대장)
  const courtPurpose = (input.registryBuildingPurpose ?? '').trim();
  const districtPurpose = (input.ledgerBuildingPurpose ?? '').trim();
  const courtIsResidential = isResidentialPurposeLabelSSOT(courtPurpose);
  const districtIsNonResidential =
    isNonResidentialPurposeLabelSSOT(districtPurpose) ||
    input.exclusiveUsage === 'NEIGHBORHOOD_FACILITY' ||
    input.exclusiveUsage === 'OFFICETEL';

  if (courtIsResidential && districtIsNonResidential) {
    results.push({
      code: 'X01',
      title: '전유부 용도 (법원 등기부 vs 구청 건축물대장)',
      severity: 'RED',
      winner: 'DISTRICT',
      courtValue: courtPurpose || '주거용 표기',
      districtValue: districtPurpose || '비주거용(근린생활시설·업무시설)',
      summary:
        '법원 등기부에는 주택으로 보이나 구청 건축물대장 전유부 용도가 비주거(근린생활시설 등)로 확인됩니다. 재개발 입주권은 구청 건축물대장 기준이 우선하므로 현금청산 위험이 매우 높습니다.',
    });
  } else {
    results.push({
      code: 'X01',
      title: '전유부 용도 (법원 등기부 vs 구청 건축물대장)',
      severity: 'PASS',
      courtValue: courtPurpose || '등기부 표제부 확인',
      districtValue:
        districtPurpose ||
        (input.exclusiveUsage === 'NEIGHBORHOOD_FACILITY'
          ? '근린생활시설'
          : input.exclusiveUsage === 'OFFICETEL'
            ? '오피스텔'
            : input.exclusiveUsage === 'DETACHED_HOUSE'
              ? '단독·다가구주택'
              : '공동주택(다세대)'),
      summary: '법원 등기부 표제부 용도와 구청 건축물대장 용도 간 충돌이 감지되지 않았습니다.',
    });
  }

  // X02: 위반건축물 표기 교차 대조
  if (input.hasViolationFlag) {
    results.push({
      code: 'X02',
      title: '위반건축물 표기',
      severity: 'ORANGE',
      winner: 'DISTRICT',
      courtValue: '등기부 미표기 (기재 대상 아님)',
      districtValue: '위반건축물 등재 감지',
      summary:
        '등기부에는 표시되지 않으나 구청 건축물대장에 위반건축물 이력이 등재되어 있습니다. 이행강제금 승계 및 불법 용도변경 여부를 계약 전 반드시 확인해야 합니다.',
    });
  } else {
    results.push({
      code: 'X02',
      title: '위반건축물 표기',
      severity: 'PASS',
      courtValue: '등기부 미표기',
      districtValue: '위반건축물 표기 없음',
      summary: '구청 건축물대장상 위반건축물 등재 이력이 확인되지 않았습니다.',
    });
  }

  // X03: 전유면적 3% 이상 오차 교차 대조
  const regArea =
    typeof input.registryExclusiveAreaM2 === 'number' && input.registryExclusiveAreaM2 > 0
      ? input.registryExclusiveAreaM2
      : null;
  const hubArea =
    typeof input.ledgerExclusiveAreaM2 === 'number' && input.ledgerExclusiveAreaM2 > 0
      ? input.ledgerExclusiveAreaM2
      : null;

  if (regArea !== null && hubArea !== null) {
    const relDiff = Math.abs(regArea - hubArea) / hubArea;
    if (relDiff >= 0.03) {
      results.push({
        code: 'X03',
        title: '전유면적 일치 여부',
        severity: 'ORANGE',
        winner: 'BOTH_CHECK',
        courtValue: `${regArea}㎡`,
        districtValue: `${hubArea}㎡ (오차 ${(relDiff * 100).toFixed(1)}%)`,
        summary:
          '법원 등기부와 구청 건축물대장의 전유면적이 3% 이상 차이 납니다. 과거 증축·분할·표기 오류 여부를 구청 대장 원문으로 확인하세요.',
      });
    } else {
      results.push({
        code: 'X03',
        title: '전유면적 일치 여부',
        severity: 'PASS',
        courtValue: `${regArea}㎡`,
        districtValue: `${hubArea}㎡`,
        summary: '법원 등기부와 구청 건축물대장의 전유면적이 허용 오차(3% 미만) 내에서 일치합니다.',
      });
    }
  } else {
    const fallbackArea = regArea ?? hubArea ?? (input.exclusiveAreaM2 > 0 ? input.exclusiveAreaM2 : null);
    results.push({
      code: 'X03',
      title: '전유면적 일치 여부',
      severity: 'PASS',
      courtValue: regArea ? `${regArea}㎡` : fallbackArea ? `${fallbackArea}㎡` : '단일 공부 확인',
      districtValue: hubArea ? `${hubArea}㎡` : '건축HUB 전유면적 미제공',
      summary: '비교 가능한 양측 전유면적에서 3% 이상 불일치가 감지되지 않았습니다.',
    });
  }

  // X04: 구 조례(2003.12.30) 적용 구역의 2000~2006년 구축 다세대 대장 변동사항·원본 확인 (SSOT 위임)
  const approvalIso = normalizeIsoDate(input.approvalDate);
  const isLegacyConversionWindow = isLegacy2003ConversionRiskWindow({
    projectLaw: input.projectLaw,
    isPre20100716OrdinanceZone: input.isPre20100716OrdinanceZone,
    approvalDate: approvalIso,
  });
  const isMultiFamilyVilla =
    input.exclusiveUsage === 'RESIDENTIAL_VILLA' ||
    courtPurpose.includes('다세대') ||
    courtPurpose.includes('연립') ||
    districtPurpose.includes('다세대') ||
    districtPurpose.includes('연립');

  if (isLegacyConversionWindow && isMultiFamilyVilla && input.ledgerSource === 'API_ONLY') {
    results.push({
      code: 'X04',
      title: '대장 변동사항 · 원본 확인',
      severity: 'ORANGE',
      winner: 'DISTRICT',
      courtValue: approvalIso ? `${approvalIso} 사용승인 구간` : '전환 이력 확인 필요',
      districtValue: '공공 API 조회 (원본 PDF 미제출)',
      summary:
        '2010.07.16 이전 구 조례 적용 구역의 2000~2006년 사용승인 구축 다세대는 공공 API만으로 2003.12.30 다가구→다세대 전환 이력을 100% 확정할 수 없습니다. 정부24 건축물대장 변동사항란 원본 확인이 필수입니다.',
    });
  } else {
    results.push({
      code: 'X04',
      title: '대장 변동사항 · 원본 확인',
      severity: 'PASS',
      courtValue: input.hasMultiToVillaConversion ? '전환 이력 대조 반영' : '특이 전환 미감지',
      districtValue:
        input.ledgerSource === 'MANUAL_PDF'
          ? '정부24 건축물대장 PDF 원본 대조 완료'
          : '건축HUB 공공 API 기준 확인',
      summary:
        input.ledgerSource === 'MANUAL_PDF'
          ? '정부24 건축물대장 PDF 원본과 등기부 변동사항을 교차 확인했습니다.'
          : '구 조례(2003.12.30) 전환 집중 사각지대 미해당 또는 기본 공부 대조 완료 상태입니다.',
    });
  }

  return results;
}

/**
 * 17대 결정론적 Rule Engine v2.1.0 (R01 ~ R17) + 법원×구청 교차 검증(X01 ~ X04) 순수 실행 함수.
 * 외부 API·DB·LLM I/O를 전혀 수행하지 않으며, 동일 입력에 대해 항상 동일한 결과를 반환한다.
 */
export function evaluateAllRules(input: RuleInput): RuleEngineOutput {
  const results: RuleResult[] = [
    evaluateR01(input),
    evaluateR02(input),
    evaluateR03(input),
    evaluateR04(input),
    evaluateR05(input),
    evaluateR06(input),
    evaluateR07(input),
    evaluateR08(input),
    evaluateR09(input),
    evaluateR10(input),
    evaluateR11(input),
    evaluateR12(input),
    evaluateR13(input),
    evaluateR14(input),
    evaluateR15(input),
    evaluateR16(input),
    evaluateR17(input),
  ];

  const crossCheckResults = evaluateCrossChecks(input);

  const counts: RuleCounts = { red: 0, orange: 0, yellow: 0, pass: 0 };
  for (const r of results) {
    if (r.severity === 'RED') counts.red += 1;
    else if (r.severity === 'ORANGE') counts.orange += 1;
    else if (r.severity === 'YELLOW') counts.yellow += 1;
    else counts.pass += 1;
  }

  const hasCrossRed = crossCheckResults.some((c) => c.severity === 'RED');
  const hasCrossOrange = crossCheckResults.some((c) => c.severity === 'ORANGE');

  let overallGrade: OverallGrade = 'PROPERTY_CLEAR';
  if (counts.red > 0 || hasCrossRed) overallGrade = 'RED';
  else if (counts.orange > 0 || hasCrossOrange) overallGrade = 'ORANGE';
  else if (counts.yellow > 0) overallGrade = 'YELLOW';

  return {
    engineVersion: RULE_ENGINE_VERSION,
    overallGrade,
    counts,
    results,
    crossCheckResults,
  };
}

/**
 * UI 표시용 심각도 내림차순 정렬 (RED -> ORANGE -> YELLOW -> PASS, 동급은 Rule ID 오름차순).
 */
export function sortRuleResultsBySeverity(results: RuleResult[]): RuleResult[] {
  return [...results].sort((a, b) => {
    const diff = SEVERITY_WEIGHT[b.severity] - SEVERITY_WEIGHT[a.severity];
    if (diff !== 0) return diff;
    return a.ruleId.localeCompare(b.ruleId);
  });
}
