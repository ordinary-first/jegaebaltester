import {
  CONVERSION_SMALL_AREA_M2,
  LAW_SOURCE_URLS,
  MIN_LAND_ONLY_AREA_M2,
  MOA_EXCLUSION_NEW_YEARS,
  RULE_ENGINE_VERSION,
  SEOUL_ORDINANCE_DATES,
  SEVERITY_WEIGHT,
} from './constants';
import type {
  ProjectStage,
  RuleCounts,
  RuleEngineOutput,
  RuleInput,
  RuleResult,
  RuleSubFlag,
  Severity,
} from './types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * YYYY-MM-DD 형식의 날짜 문자열을 타임존 오차 없이 정규화한다.
 */
export function normalizeIsoDate(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (ISO_DATE_RE.test(trimmed)) return trimmed;
  // YYYYMMDD 8자리 숫자 형태 대응 (건축HUB 원시 응답 등)
  if (/^\d{8}$/.test(trimmed)) {
    return `${trimmed.slice(0, 4)}-${trimmed.slice(4, 6)}-${trimmed.slice(6, 8)}`;
  }
  return null;
}

/**
 * 두 YYYY-MM-DD 문자열의 대소를 순수 문자열 비교로 판정한다.
 * 반환: a > b 이면 1, a === b 이면 0, a < b 이면 -1
 */
export function compareIsoDate(a: string, b: string): -1 | 0 | 1 {
  if (a > b) return 1;
  if (a < b) return -1;
  return 0;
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

function evaluateR01(input: RuleInput): RuleResult {
  const cutoff = normalizeIsoDate(input.rightsCutoffDate);
  const effectiveBuildDate = normalizeIsoDate(
    input.constructionStartDate ?? input.approvalDate
  );
  const isTargetLaw =
    input.projectLaw === 'URBAN_REDEV' || input.projectLaw === 'MOA_TOWN';

  const lawRef =
    input.projectLaw === 'MOA_TOWN'
      ? '소규모주택정비법 제24조 (권리산정기준일)'
      : '도정법 제77조 (권리산정기준일)';
  const lawUrl =
    input.projectLaw === 'MOA_TOWN'
      ? LAW_SOURCE_URLS.MOA_ACT
      : LAW_SOURCE_URLS.DOJUNG_ACT;

  if (!isTargetLaw || !cutoff || !effectiveBuildDate) {
    return {
      ruleId: 'R01',
      title: '권리산정기준일 이후 신축·착공 여부',
      severity: 'PASS',
      summary: cutoff
        ? '공부상 확인 가능한 건축 착공·승인일이 권리산정기준일 위반 대상에 해당하지 않습니다.'
        : '현재 구역에 고시된 권리산정기준일이 없어 기준일 초과 신축 신호가 감지되지 않았습니다.',
      actionGuide:
        '향후 자치구 추천일 소급 고시 여부를 관할 구청 주거정비과에서 최종 확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  const cmp = compareIsoDate(effectiveBuildDate, cutoff);
  if (cmp > 0) {
    return {
      ruleId: 'R01',
      title: '권리산정기준일 이후 신축·착공 여부',
      severity: 'RED',
      summary: `건축 기준일(${effectiveBuildDate})이 구역 권리산정기준일(${cutoff})을 초과하여 현금청산(분양자격 제한) 위험이 매우 높습니다.`,
      actionGuide:
        '가계약금 송금을 즉시 보류하고, 건축물대장 착공신고일과 서울시 고시 원문(경과규정 적용 여부)을 구청 주거정비과에 확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  if (cmp === 0) {
    return {
      ruleId: 'R01',
      title: '권리산정기준일 이후 신축·착공 여부',
      severity: 'ORANGE',
      summary: `건축 기준일(${effectiveBuildDate})이 권리산정기준일(${cutoff}) 당일과 일치합니다. '기준일 다음 날' 적용 여부에 대한 구청 유권해석이 필수입니다.`,
      actionGuide:
        '착공신고 수리 시각 및 서울시 고시 문구의 "기준일 다음 날부터" 적용 여부를 관할 구청 주거정비과 서면·녹취로 확인한 뒤 진행하세요.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R01',
    title: '권리산정기준일 이후 신축·착공 여부',
    severity: 'PASS',
    summary: `건축 기준일(${effectiveBuildDate})이 구역 권리산정기준일(${cutoff}) 이전으로 확인되어 기준일 초과 신축 신호가 감지되지 않았습니다.`,
    actionGuide:
      '다만 건축물대장 변동사항란에 기준일 이후 증축·세대수 증가 이력이 없는지 함께 확인하세요.',
    lawRef,
    lawUrl,
  };
}

function evaluateR02(input: RuleInput): RuleResult {
  const lawRef = '서울시 도시정비조례 제36조 및 2003.12.30 부칙';
  const lawUrl = LAW_SOURCE_URLS.SEOUL_DOJUNG_ORD;

  if (!input.hasMultiToVillaConversion) {
    return {
      ruleId: 'R02',
      title: '다가구→다세대 전환 (2003.12.30 부칙)',
      severity: 'PASS',
      summary: '제출 공부 기준 단독·다가구주택에서 다세대주택으로 전환된 이력이 감지되지 않았습니다.',
      actionGuide:
        '2000~2006년 사용승인 구축 빌라인 경우 건축물대장 원문 변동사항란을 1회 더 대조하세요.',
      lawRef,
      lawUrl,
    };
  }

  const conversionDate = normalizeIsoDate(input.conversionDate);
  const cutoff = normalizeIsoDate(input.rightsCutoffDate);

  const after2003 =
    !conversionDate ||
    compareIsoDate(conversionDate, SEOUL_ORDINANCE_DATES.CONVERSION_AND_SMALL_LOT) > 0;
  const afterZoneCutoff =
    Boolean(cutoff && conversionDate && compareIsoDate(conversionDate, cutoff) > 0);

  if (after2003 || afterZoneCutoff) {
    return {
      ruleId: 'R02',
      title: '다가구→다세대 전환 (2003.12.30 부칙)',
      severity: 'RED',
      summary: `다가구→다세대 구분등기 전환일(${conversionDate ?? '미확인'})이 서울시 구 조례 시행일(2003-12-30) 또는 구역 기준일 이후로, 전체 세대를 1인으로 묶어 현금청산될 위험이 매우 높습니다.`,
      actionGuide:
        '가계약을 보류하고 집합건축물대장 전환일과 등기부등본 구분등기 접수일 원문을 관할 구청 주거정비과에 확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  if (input.exclusiveAreaM2 <= CONVERSION_SMALL_AREA_M2) {
    return {
      ruleId: 'R02',
      title: '다가구→다세대 전환 (2003.12.30 부칙)',
      severity: 'YELLOW',
      summary: `2003-12-30 이전 전환(${conversionDate})에 해당하나 전용면적(${input.exclusiveAreaM2}㎡)이 60㎡ 이하이므로 소형(60㎡ 이하) 주택 또는 임대주택 공급으로 제한될 수 있습니다.`,
      actionGuide:
        '84㎡ 등 중대형 평형 배정 가능 여부를 조합 정관 및 구청 안내 기준과 대조해 자금·투자 계획을 세우세요.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R02',
    title: '다가구→다세대 전환 (2003.12.30 부칙)',
    severity: 'PASS',
    summary: `2003-12-30 이전 전환(${conversionDate}) 및 전용 60㎡ 초과(${input.exclusiveAreaM2}㎡) 조건으로 전환 부칙상 결격 신호가 감지되지 않았습니다.`,
    actionGuide: '등기부상 최초 구분등기 접수일과 건축물대장 전환일 일치 여부를 최종 확인하세요.',
    lawRef,
    lawUrl,
  };
}

function evaluateR03(input: RuleInput): RuleResult {
  const lawRef = '공공주택 특별법 제40조의10 (우선공급기준일)';
  const lawUrl = LAW_SOURCE_URLS.PUBLIC_HOUSING_ACT;

  if (input.projectLaw === 'PUBLIC_COMPLEX') {
    const cutoff =
      normalizeIsoDate(input.rightsCutoffDate) ??
      SEOUL_ORDINANCE_DATES.PUBLIC_COMPLEX_DEFAULT;
    return {
      ruleId: 'R03',
      title: '도심공공주택복합사업 우선공급기준일',
      severity: 'RED',
      summary: `도심공공주택복합사업 구역입니다. 원칙적 우선공급기준일(${cutoff}) 이후 매수 시 현금청산 대상이 되며, 매도인의 1세대 1주택 장기보유 등 매우 엄격한 예외 승계 요건을 충족해야 합니다.`,
      actionGuide:
        '매도인이 기준일 이전 취득·1세대 1주택·장기보유 예외 승계 요건을 모두 충족하는지 국토부/LH/SH 및 관할 구청 확인서 없이 계약하지 마세요.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R03',
    title: '도심공공주택복합사업 우선공급기준일',
    severity: 'PASS',
    summary: '도심공공주택복합사업(공공주택 특별법) 적용 구역이 아닙니다.',
    actionGuide: '인접 구역 편입이나 사업방식 변경 공고 여부만 주기적으로 확인하세요.',
    lawRef,
    lawUrl,
  };
}

function evaluateR04(input: RuleInput): RuleResult {
  const lawRef = '도정법 제77조 / 서울시 사도(도로) 토허제 공고';
  const lawUrl = LAW_SOURCE_URLS.DOJUNG_ACT;
  const trimmedCategory = input.landCategory.trim();

  if (trimmedCategory === '도' || trimmedCategory === '도로') {
    return {
      ruleId: 'R04',
      title: '필지 분할 및 사도(도로) 토지거래허가제',
      severity: 'RED',
      summary:
        "토지 지목이 '도(도로)'로 확인되었습니다. 서울시 전역 사도 토지거래허가제 핀셋 규제 및 도로 지분 쪼개기 현금청산 위험이 매우 높습니다.",
      actionGuide:
        '지목상 도로 필지는 입주권 인정이 극히 제한되며 토허제 허가가 필수입니다. 가계약을 즉시 중단하고 구청 주거정비과·부동산정보과에 확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  const baseDate =
    normalizeIsoDate(input.rightsCutoffDate) ??
    SEOUL_ORDINANCE_DATES.SPLIT_PREVENTION_2010;
  const violatingSplits = input.landSplitDates
    .map((d) => normalizeIsoDate(d))
    .filter((d): d is string => Boolean(d && compareIsoDate(d, baseDate) > 0));

  if (violatingSplits.length > 0) {
    return {
      ruleId: 'R04',
      title: '필지 분할 및 사도(도로) 토지거래허가제',
      severity: 'RED',
      summary: `기준일(${baseDate}) 이후 필지 분할 이력(${violatingSplits.join(', ')})이 감지되었습니다. 지분 쪼개기로 인한 현금청산 위험이 높습니다.`,
      actionGuide:
        '토지대장 이동사유와 분할 경위(공공사업 편입 등 예외 사유 여부)를 관할 구청 주거정비과에 반드시 확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R04',
    title: '필지 분할 및 사도(도로) 토지거래허가제',
    severity: 'PASS',
    summary: `지목('${trimmedCategory || '대'}') 및 기준일(${baseDate}) 이후 문제성 필지 분할 이력이 감지되지 않았습니다.`,
    actionGuide: '대지권 외 별도 도로 지분 공유가 끼어 있는지 등기부 표제부를 최종 확인하세요.',
    lawRef,
    lawUrl,
  };
}

function evaluateR05(input: RuleInput): RuleResult {
  const isMoa = input.projectLaw === 'MOA_TOWN';
  const lawRef = isMoa
    ? '소규모주택정비법 제24조 (조합설립인가 후 양도제한)'
    : '도정법 제39조 제2항 (관리처분인가 후 양도제한)';
  const lawUrl = isMoa ? LAW_SOURCE_URLS.MOA_ACT : LAW_SOURCE_URLS.DOJUNG_ACT;

  const moaRestrictedStages: ReadonlySet<ProjectStage> = new Set([
    'UNION_OR_TRUST',
    'CONTRACTOR_SELECTED',
    'PROJECT_APPROVED',
    'MGMT_DISPOSAL',
  ]);

  const isRestrictedStage =
    input.isSpeculativeZone &&
    ((input.projectLaw === 'URBAN_REDEV' && input.currentStage === 'MGMT_DISPOSAL') ||
      (input.projectLaw === 'MOA_TOWN' && moaRestrictedStages.has(input.currentStage)));

  if (!isRestrictedStage) {
    return {
      ruleId: 'R05',
      title: '투기과열지구 조합원 지위 양도 제한',
      severity: 'PASS',
      summary:
        '현재 구역의 사업 단계 및 규제 기준상 조합원 지위 양도 제한 단계에 해당하지 않습니다.',
      actionGuide:
        '단, 잔금일 이전에 조합설립인가(모아타운) 또는 관리처분인가(일반재개발)가 고시될 일정을 반드시 확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  const holdYears = input.sellerHoldYears ?? 0;
  const resideYears = input.sellerResideYears ?? 0;

  if (holdYears >= 10 && resideYears >= 5) {
    return {
      ruleId: 'R05',
      title: '투기과열지구 조합원 지위 양도 제한',
      severity: 'ORANGE',
      summary: `투기과열지구 조합원 지위 양도 제한 단계이나, 매도인 10년 이상 보유(${holdYears}년)·5년 이상 거주(${resideYears}년) 예외 요건 해당 가능성이 있습니다.`,
      actionGuide:
        '반드시 매도인의 주민등록초본(전체 주소변동 포함), 등기부 취득일, 1세대 1주택 증빙 및 조합 승계 확인서를 잔금 전 수령하세요.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R05',
    title: '투기과열지구 조합원 지위 양도 제한',
    severity: 'RED',
    summary: isMoa
      ? '투기과열지구 내 모아타운·가로주택정비사업은 조합설립인가 후 조합원 지위 양도가 금지됩니다. 매도인이 10년 보유·5년 거주 등 법정 예외를 충족하지 못해 현금청산 위험이 매우 높습니다.'
      : '투기과열지구 내 관리처분인가 이후 단계로 조합원 지위 양도가 제한됩니다. 매도인 10년 보유·5년 거주 등 예외 요건 미충족 시 현금청산 대상입니다.',
    actionGuide:
      '가계약을 중단하고, 매도인의 법정 양도 예외(10년 소유·5년 거주, 해외이주·근무상 타 시군 이전, 사업지연 예외 등) 증빙을 조합과 구청에 확인하세요.',
    lawRef,
    lawUrl,
  };
}

function evaluateR06(input: RuleInput): RuleResult {
  const lawRef = '도정법 제39조 제1항 제3호 (동일인 다물권자 양수)';
  const lawUrl = LAW_SOURCE_URLS.DOJUNG_ACT;

  if (input.sellerMultiPropertyConfirmed === 'MULTI') {
    return {
      ruleId: 'R06',
      title: '동일인 다물권자 / 세대원 분리 여부',
      severity: 'RED',
      summary:
        '매도인이 동일 정비구역 내 다른 주택·토지를 함께 보유한 다물권자로 입력되었습니다. 조합설립인가 이후 다물권자로부터 일부 물건만 양수할 경우 단독 입주권이 제한(대표 1인 묶임/현금청산)될 위험이 매우 높습니다.',
      actionGuide:
        '즉시 계약을 보류하고 매도인 및 세대원 전원의 구역 내 보유 현황과 조합설립인가 시점 소유 관계를 조합·구청에 확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  if (input.sellerMultiPropertyConfirmed === 'UNKNOWN') {
    return {
      ruleId: 'R06',
      title: '동일인 다물권자 / 세대원 분리 여부',
      severity: 'ORANGE',
      summary:
        '등기부등본 PDF 1부만으로는 매도인(및 동일 세대원)이 이 구역 안에 다른 필지·빌라를 추가 보유하고 있는지 확인할 수 없는 사각지대입니다.',
      actionGuide:
        '계약서에 매도인 다물권자 미보유 확약 및 위반 시 계약 해제·손해배상 특약을 반드시 넣고, 매도인 사실확인서를 징구하세요.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R06',
    title: '동일인 다물권자 / 세대원 분리 여부',
    severity: 'PASS',
    summary: '사용자 확인 결과 매도인의 구역 내 단독 보유가 확인된 것으로 입력되었습니다.',
    actionGuide:
      '구두 확인에만 의존하지 말고 하단 매도인 확인서 서명본을 계약서에 첨부해 보관하세요.',
    lawRef,
    lawUrl,
  };
}

function evaluateR07(input: RuleInput): RuleResult {
  const lawRef = '도정법 제72조 제6항 (투기과열지구 5년 재당첨 제한)';
  const lawUrl = LAW_SOURCE_URLS.DOJUNG_ACT;

  if (input.isSpeculativeZone && input.buyerReWinningWithin5Yr) {
    return {
      ruleId: 'R07',
      title: '투기과열지구 5년 재당첨 제한',
      severity: 'RED',
      summary:
        '매수인 본인 또는 세대원이 최근 5년 이내 투기과열지구 정비사업 분양 당첨 이력이 있어, 본 구역 분양신청 자격이 제한(현금청산)될 위험이 매우 높습니다.',
      actionGuide:
        '청약홈 당첨 이력 및 기존 조합 관리처분인가일 기준 5년 경과 여부를 확인하기 전까지 계약을 보류하세요.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R07',
    title: '투기과열지구 5년 재당첨 제한',
    severity: 'PASS',
    summary: '투기과열지구 5년 이내 정비사업 재당첨 제한 해당 이력이 입력되지 않았습니다.',
    actionGuide: '동일 세대원(배우자·직계존비속) 전체의 5년 내 당첨 이력을 청약홈에서 재확인하세요.',
    lawRef,
    lawUrl,
  };
}

function evaluateR08(input: RuleInput): RuleResult {
  const lawRef = '서울시 도시정비조례 제36조 제1항 (주거용 건축물)';
  const lawUrl = LAW_SOURCE_URLS.SEOUL_DOJUNG_ORD;

  // 토지 단독(나대지)은 R09에서 별도 판정
  if (input.exclusiveAreaM2 === 0 || input.exclusiveUsage === 'LAND_ONLY') {
    return {
      ruleId: 'R08',
      title: '근린생활시설 불법 주거 (근생빌라)',
      severity: 'PASS',
      summary: '건축물 전유부가 없는 토지 단독 물건으로, R09(90㎡ 과소필지 기준)에서 별도 검증합니다.',
      actionGuide: 'R09 토지 단독 분양자격 판정 결과를 함께 확인하세요.',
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
    summary: '건축물대장 전유부 주용도가 주거용(다세대/연립/단독주택)으로 확인되었습니다.',
    actionGuide: '호실별 전유부 용도가 실제 매수 대상 호수와 일치하는지 건축물대장에서 재확인하세요.',
    lawRef,
    lawUrl,
  };
}

function evaluateR09(input: RuleInput): RuleResult {
  const lawRef = '서울시 도시정비조례 제36조 제1항 제3호 및 2003.12.30 부칙';
  const lawUrl = LAW_SOURCE_URLS.SEOUL_DOJUNG_ORD;

  if (input.exclusiveAreaM2 === 0 && input.landShareM2 < MIN_LAND_ONLY_AREA_M2) {
    const splitDate = normalizeIsoDate(input.lotOriginalSplitDate);
    if (
      splitDate &&
      compareIsoDate(splitDate, SEOUL_ORDINANCE_DATES.CONVERSION_AND_SMALL_LOT) <= 0
    ) {
      return {
        ruleId: 'R09',
        title: '토지 단독 소유 90㎡ 과소필지 기준',
        severity: 'ORANGE',
        summary: `건축물 없는 토지 면적(${input.landShareM2}㎡)이 90㎡ 미만이나, 2003-12-30 이전 분할(${splitDate}) 경과규정 예외 검토 대상입니다.`,
        actionGuide:
          '지목이 "대"이고 사업시행인가 고시일부터 세대원 전원 무주택 유지 등 조례 부칙 예외 요건을 관할 구청에 확인하세요.',
        lawRef,
        lawUrl,
      };
    }

    return {
      ruleId: 'R09',
      title: '토지 단독 소유 90㎡ 과소필지 기준',
      severity: 'RED',
      summary: `건축물 없는 토지 단독 면적(${input.landShareM2}㎡)이 서울시 조례 최소 분양면적(90㎡) 미만이며 2003-12-30 이전 분할 예외도 충족하지 못해 현금청산 위험이 매우 높습니다.`,
      actionGuide:
        '가계약을 보류하고 토지대장상 분할 이력 및 조례 제36조 권리가액 요건 충족 가능성을 구청에 확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R09',
    title: '토지 단독 소유 90㎡ 과소필지 기준',
    severity: 'PASS',
    summary:
      input.exclusiveAreaM2 > 0
        ? '주택 건축물을 보유한 물건으로 토지 단독 90㎡ 과소필지 결격 대상에 해당하지 않습니다.'
        : `토지 면적(${input.landShareM2}㎡)이 서울시 조례 90㎡ 이상 기준을 충족합니다.`,
    actionGuide: '대지권 미등기나 공유지분 분할 누락 여부만 등기부 표제부에서 확인하세요.',
    lawRef,
    lawUrl,
  };
}

function evaluateR10(input: RuleInput): RuleResult {
  const lawRef = '도정법 제39조 제1항 제1호 (수인의 공유자 대표 1인)';
  const lawUrl = LAW_SOURCE_URLS.DOJUNG_ACT;

  if (input.ownerCount >= 2 && !input.isSpouseJointOnly) {
    return {
      ruleId: 'R10',
      title: '다수 공유지분 소유 여부',
      severity: 'ORANGE',
      summary: `현재 소유자가 ${input.ownerCount}인 공유 상태(부부 공동명의 단독 제외)로 확인되었습니다. 정비사업에서는 수인이 공유하더라도 대표 조합원 1인에게만 입주권 1개가 부여됩니다.`,
      actionGuide:
        '매수 시 공유자 전원의 지분(100%)을 일괄 매수하는 계약인지 반드시 확인하고, 일부 지분만 매수하지 않도록 주의하세요.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R10',
    title: '다수 공유지분 소유 여부',
    severity: 'PASS',
    summary:
      input.ownerCount >= 2 && input.isSpouseJointOnly
        ? '부부 공동명의 형태로 확인되어 타인과의 지분 분산 위험이 감지되지 않았습니다.'
        : '단독 소유 물건으로 확인되어 공유지분 분산 신호가 감지되지 않았습니다.',
    actionGuide: '계약 당사자가 등기부 갑구 최종 소유자 전원과 일치하는지 신분증·인감으로 확인하세요.',
    lawRef,
    lawUrl,
  };
}

function evaluateR11(input: RuleInput): RuleResult {
  const lawRef = '서울시 도시정비조례 제36조 및 1989.01.24 부칙';
  const lawUrl = LAW_SOURCE_URLS.SEOUL_DOJUNG_ORD;

  if (!input.isUnlicensedBuilding) {
    return {
      ruleId: 'R11',
      title: "무허가건축물('뚜껑') 1989.01.24 부칙",
      severity: 'PASS',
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
    summary:
      '무허가건축물이나 1989-01-24 이전 특정무허가건축물 관리대장 등재가 확인되지 않았습니다. 신발생 무허가 건물은 원칙적으로 분양자격이 없는 현금청산 대상입니다.',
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
      summary:
        '건축물대장에 위반건축물로 등재되어 있습니다. 주택담보대출·전세대출이 거절될 수 있고 매년 이행강제금이 승계되며, 불법 방 쪼개기(가구수 무단 증가)인 경우 현금청산(RED)으로 격상될 수 있습니다.',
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
    summary:
      '말소되지 않은 가처분·경매·신탁·압류 및 과거 임차권등기명령 이력이 감지되지 않았습니다.',
    actionGuide: '잔금일 당일 등기부등본을 1회 재발급해 변동 사항이 없는지 최종 확인하세요.',
    lawRef,
    lawUrl,
  };
}

function evaluateR14(input: RuleInput): RuleResult {
  const lawRef = '국계법 제118조 (토지거래허가구역) / 서울시보 고시';
  const lawUrl = LAW_SOURCE_URLS.LAND_PLANNING_ACT;
  const subFlags: RuleSubFlag[] = [];
  let severity: Severity = 'PASS';

  // 1. 토허제 구역 비실거주(갭투자) 매수 차단
  if (input.isToheoje && input.toheojeScope === 'ALL' && !input.isResidentialPurchase) {
    severity = maxSeverity(severity, 'RED');
    subFlags.push({
      code: 'TOHEOJE_GAP_BLOCKED',
      severity: 'RED',
      message: `토지거래허가구역(전면 지정${input.toheojeUntil ? `, ~${input.toheojeUntil}` : ''})에서 2년 실거주 의무가 부과되므로 전세 갭투자가 원칙적으로 불가능합니다.`,
    });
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
      summary:
        '토지거래허가구역 실거주 요건, 구역 경계 제척, 최상층 미적발 확장 및 최근 7일 미검수 고시 관련 특이 위험 신호가 감지되지 않았습니다.',
      actionGuide: '계약 직전 서울시보 최신 고시 및 구청 토지거래허가 대상 면적(주거 6㎡ 초과) 여부를 1회 더 확인하세요.',
      lawRef,
      lawUrl,
    };
  }

  return {
    ruleId: 'R14',
    title: '토허제 실거주·구역 경계·최상층·최신 고시 종합 점검',
    severity,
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
 * 14대 결정론적 Rule Engine (R01 ~ R14) 순수 실행 함수.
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
  ];

  const counts: RuleCounts = { red: 0, orange: 0, yellow: 0, pass: 0 };
  for (const r of results) {
    if (r.severity === 'RED') counts.red += 1;
    else if (r.severity === 'ORANGE') counts.orange += 1;
    else if (r.severity === 'YELLOW') counts.yellow += 1;
    else counts.pass += 1;
  }

  let overallGrade: Severity = 'PASS';
  if (counts.red > 0) overallGrade = 'RED';
  else if (counts.orange > 0) overallGrade = 'ORANGE';
  else if (counts.yellow > 0) overallGrade = 'YELLOW';

  return {
    engineVersion: RULE_ENGINE_VERSION,
    overallGrade,
    counts,
    results,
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
