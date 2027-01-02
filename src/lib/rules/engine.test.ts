import { describe, expect, it } from 'vitest';
import { evaluateAllRules, resolveCutoffComparisonRule } from './engine';
import { buildTimelineForRule } from '@/lib/reports/reportModel';
import type { RuleInput, RuleResult } from './types';

function makeCleanBaseInput(overrides: Partial<RuleInput> = {}): RuleInput {
  return {
    projectLaw: 'URBAN_REDEV',
    currentStage: 'CANDIDATE',
    rightsCutoffDate: '2026-04-24',
    isSpeculativeZone: true,
    isToheoje: true,
    toheojeScope: 'ALL',
    toheojeUntil: '2027-06-30',
    inclusionStatus: 'INSIDE',
    hasRecentUnverifiedDraftInDong: false,

    isRetentionZone: false,
    isPre20100716OrdinanceZone: false,
    projectAppBefore20180124: false,
    isDelayedOver3YrAfterStart: false,
    hasCutoffLitigation: false,
    isOfficiallyListedZone: true,
    hasExcessiveNewBuildsRisk: false,

    permitDate: '2017-03-01',
    constructionStartDate: '2017-05-10',
    approvalDate: '2018-11-20',
    preservationRegDate: '2018-12-10',
    exclusiveAreaM2: 36.5,
    landShareM2: 24.82,
    landCategory: '대',
    exclusiveUsage: 'RESIDENTIAL_VILLA',
    isTopFloor: false,
    hasViolationFlag: false,

    hasMultiToVillaConversion: false,
    conversionDate: null,
    landSplitDates: [],
    lotOriginalSplitDate: null,
    isUnlicensedBuilding: false,
    isRegisteredIn1989Ledger: false,
    landBuildingOwnerMismatch: false,

    ownerCount: 1,
    isSpouseJointOnly: false,
    currentOwnerAcquiredDate: '2020-05-15',
    activeEncumbrances: [],
    pastLeaseOrderCount: 0,
    shareTransferEvents: [],

    sellerMultiPropertyConfirmed: 'CONFIRMED_SINGLE',
    buyerReWinningWithin5Yr: false,
    isResidentialPurchase: true,
    sellerHoldYears: 6,
    sellerResideYears: 4,
    priorOwnerAppliedForUnit: 'CONFIRMED',

    referenceDate: '2026-12-20',
    ...overrides,
  };
}

function findRule(results: RuleResult[], ruleId: RuleResult['ruleId']): RuleResult {
  const found = results.find((r) => r.ruleId === ruleId);
  if (!found) {
    throw new Error(`룰 ${ruleId} 결과가 누락되었습니다.`);
  }
  return found;
}

describe('17대 결정론적 Rule Engine v2.1.0 — 필수 경계값 단위 테스트 (T01~T23)', () => {
  it('T01: 권리산정기준일 익일(초과) 신축·착공 시 R01 RED', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        projectLaw: 'URBAN_REDEV',
        rightsCutoffDate: '2026-04-24',
        constructionStartDate: '2026-04-25',
      })
    );
    expect(out.engineVersion).toBe('v2.2.0');
    expect(out.results).toHaveLength(17);
    expect(findRule(out.results, 'R01').severity).toBe('RED');
    expect(out.overallGrade).toBe('RED');
  });

  it('T02: 권리산정기준일 당일 착공 시 경계 오판 방지를 위해 R01 ORANGE', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        projectLaw: 'URBAN_REDEV',
        rightsCutoffDate: '2026-04-24',
        constructionStartDate: '2026-04-24',
      })
    );
    expect(findRule(out.results, 'R01').severity).toBe('ORANGE');
    expect(out.overallGrade).toBe('ORANGE');
  });

  it('T03: 구 조례 구역(2010.07.16 전)에서 2003.12.30 이후 다가구→다세대 전환 시 R02 RED', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        isPre20100716OrdinanceZone: true,
        hasMultiToVillaConversion: true,
        conversionDate: '2004-01-05',
      })
    );
    expect(findRule(out.results, 'R02').severity).toBe('RED');
  });

  it('T04: 구 조례 구역(2010.07.16 전) 2003.12.30 이전 전환 & 전용 60㎡ 이하(45㎡) 시 R02 YELLOW (소형 제한)', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        isPre20100716OrdinanceZone: true,
        hasMultiToVillaConversion: true,
        conversionDate: '2003-10-15',
        exclusiveAreaM2: 45,
      })
    );
    expect(findRule(out.results, 'R02').severity).toBe('YELLOW');
  });

  it('T05: 도심공공주택복합사업(PUBLIC_COMPLEX) 적용 구역 시 R03 RED', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        projectLaw: 'PUBLIC_COMPLEX',
        rightsCutoffDate: '2021-06-29',
      })
    );
    expect(findRule(out.results, 'R03').severity).toBe('RED');
  });

  it("T06: 지목상 도로('도') 필지 입력 시 사도 토허제·도로지분 경보 R04 RED", () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        landCategory: '도',
      })
    );
    expect(findRule(out.results, 'R04').severity).toBe('RED');
  });

  it('T07: 투기과열지구 모아타운 조합설립인가 후 & 보유 4년 시 R05 RED', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        projectLaw: 'MOA_TOWN',
        isSpeculativeZone: true,
        currentStage: 'UNION_OR_TRUST',
        sellerHoldYears: 4,
        sellerResideYears: 2,
      })
    );
    expect(findRule(out.results, 'R05').severity).toBe('RED');
  });

  it('T08: 투기과열지구 일반재개발 관리처분인가 후 & 10년 보유·5년 거주 예외 시 R05 ORANGE', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        projectLaw: 'URBAN_REDEV',
        isSpeculativeZone: true,
        currentStage: 'MGMT_DISPOSAL',
        sellerHoldYears: 10,
        sellerResideYears: 5,
      })
    );
    expect(findRule(out.results, 'R05').severity).toBe('ORANGE');
  });

  it('T09: 매도인 다물권자 여부 미확인(UNKNOWN) 시 PDF 사각지대 경고 R06 ORANGE', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        sellerMultiPropertyConfirmed: 'UNKNOWN',
      })
    );
    const r06 = findRule(out.results, 'R06');
    expect(r06.severity).toBe('ORANGE');
    expect(r06.outcomeType).toBe('MERGED_ALLOCATION');
  });

  it('T10: 전유부 주용도가 근린생활시설(근생빌라)인 경우 R08 RED', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        exclusiveUsage: 'NEIGHBORHOOD_FACILITY',
      })
    );
    expect(findRule(out.results, 'R08').severity).toBe('RED');
  });

  it('T11: 토지 단독(전용 0㎡), 면적 89.9㎡, 2012년 분할 시 과소필지 R09 RED', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        exclusiveAreaM2: 0,
        exclusiveUsage: 'LAND_ONLY',
        landShareM2: 89.9,
        lotOriginalSplitDate: '2012-03-01',
      })
    );
    expect(findRule(out.results, 'R09').severity).toBe('RED');
  });

  it('T12: 무허가건축물이나 1989.01.24 관리대장 미등재 시 R11 RED', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        isUnlicensedBuilding: true,
        isRegisteredIn1989Ledger: false,
      })
    );
    expect(findRule(out.results, 'R11').severity).toBe('RED');
  });

  it('T13: 위반건축물 미등재 최상층(탑층) 호실 시 R14 YELLOW', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        hasViolationFlag: false,
        isTopFloor: true,
      })
    );
    expect(findRule(out.results, 'R14').severity).toBe('YELLOW');
  });

  it('T14: 토허제 전면 지정 구역에서 비실거주(갭투자) 매수 시 R14 RED', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        isToheoje: true,
        toheojeScope: 'ALL',
        isResidentialPurchase: false,
      })
    );
    expect(findRule(out.results, 'R14').severity).toBe('RED');
  });

  it('T15: 최근 7일 이내 해당 동 미검수 서울시보 신규 고시(AI_DRAFT) 존재 시 R14 ORANGE', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        hasRecentUnverifiedDraftInDong: true,
      })
    );
    expect(findRule(out.results, 'R14').severity).toBe('ORANGE');
  });

  // === v2.0 법률 레드팀 감사 신규 경계값 테스트 (T16~T22) ===

  it('T16: 신통기획(cutoff 2022-01-28), 기준일 전 착공(2021-10-01)·후 사용승인(2022-06-15) 시 상도15구역 유형 R01 RED', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        projectLaw: 'URBAN_REDEV',
        rightsCutoffDate: '2022-01-28',
        permitDate: '2021-08-15',
        constructionStartDate: '2021-10-01',
        approvalDate: '2022-06-15',
        preservationRegDate: '2022-07-01',
      })
    );
    const r01 = findRule(out.results, 'R01');
    expect(r01.severity).toBe('RED');
    expect(r01.outcomeType).toBe('CASH_OR_MERGED');
  });

  it('T17: 투기과열지구 재개발 MGMT_DISPOSAL & projectAppBefore20180124=true 시 오탐 방지 R05 ORANGE', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        projectLaw: 'URBAN_REDEV',
        isSpeculativeZone: true,
        currentStage: 'MGMT_DISPOSAL',
        projectAppBefore20180124: true,
        sellerHoldYears: 2,
        sellerResideYears: 0,
      })
    );
    const r05 = findRule(out.results, 'R05');
    expect(r05.severity).toBe('ORANGE');
    expect(r05.outcomeType).toBe('CHECK_REQUIRED');
  });

  it('T18: 투기과열지구 양도제한 단계, 부부 공동명의(2인) & 배우자 4년 보유 시 지분별 일부 청산 경고 R10 ORANGE', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        projectLaw: 'URBAN_REDEV',
        isSpeculativeZone: true,
        currentStage: 'MGMT_DISPOSAL',
        ownerCount: 2,
        isSpouseJointOnly: true,
        sellerHoldYears: 4,
        sellerResideYears: 4,
      })
    );
    const r10 = findRule(out.results, 'R10');
    expect(r10.severity).toBe('ORANGE');
    expect(r10.outcomeType).toBe('PARTIAL_LIQUIDATION');
  });

  it('T19: 건물 없는 나대지 29.5㎡(30㎡ 미만), 2003년 이전 분할이라도 예외 없이 R09 RED', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        exclusiveAreaM2: 0,
        exclusiveUsage: 'LAND_ONLY',
        landShareM2: 29.5,
        lotOriginalSplitDate: '2002-05-01',
        isPre20100716OrdinanceZone: true,
      })
    );
    expect(findRule(out.results, 'R09').severity).toBe('RED');
  });

  it('T20: 건물 없는 나대지 45㎡, 2003년 이전 단독필지이나 isPre20100716OrdinanceZone=false 시 R09 RED', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        exclusiveAreaM2: 0,
        exclusiveUsage: 'LAND_ONLY',
        landShareM2: 45,
        lotOriginalSplitDate: '2001-03-10',
        isPre20100716OrdinanceZone: false,
      })
    );
    expect(findRule(out.results, 'R09').severity).toBe('RED');
  });

  it('T21: 토지·건축물 소유자 분리 취득(landBuildingOwnerMismatch=true) 시 도시정비법 제77조 3호 R15 RED', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        landBuildingOwnerMismatch: true,
      })
    );
    const r15 = findRule(out.results, 'R15');
    expect(r15.severity).toBe('RED');
    expect(r15.outcomeType).toBe('MERGED_ALLOCATION');
  });

  it('T22: 재정비촉진지구 존치관리구역(isRetentionZone=true), 2012년 신축 다세대(28㎡) 시 R16 RED', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        projectLaw: 'PROMOTION_DISTRICT',
        isRetentionZone: true,
        permitDate: '2011-09-01',
        constructionStartDate: '2011-10-01',
        approvalDate: '2012-05-15',
        preservationRegDate: '2012-06-01',
        exclusiveAreaM2: 28,
      })
    );
    const r16 = findRule(out.results, 'R16');
    expect(r16.severity).toBe('RED');
    expect(r16.outcomeType).toBe('MERGED_ALLOCATION');
  });

  // === v2.1 듀얼 실드 안전 등급 전환 검증 (T23) ===

  it('T23: 공부상 17대 결격 신호 0건일 때 단일 PASS가 아닌 PROPERTY_CLEAR 반환', () => {
    const out = evaluateAllRules(makeCleanBaseInput());
    expect(out.counts.red).toBe(0);
    expect(out.counts.orange).toBe(0);
    expect(out.counts.yellow).toBe(0);
    expect(out.counts.pass).toBe(17);
    expect(out.overallGrade).toBe('PROPERTY_CLEAR');
  });

  // === v3.2 법원(등기부) × 구청(건축물대장) 교차 검증 테스트 (X-T01 ~ X-T05) ===

  it('X-T01: 등기부 다세대주택 vs 건축물대장 전유부 제2종근린생활시설(사무소) 충돌 시 X01 RED 및 winner=DISTRICT', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        registryBuildingPurpose: '다세대주택',
        ledgerBuildingPurpose: '제2종근린생활시설(사무소)',
        exclusiveUsage: 'NEIGHBORHOOD_FACILITY',
      })
    );
    const x01 = out.crossCheckResults.find((r) => r.code === 'X01');
    expect(x01).toBeDefined();
    expect(x01?.severity).toBe('RED');
    expect(x01?.winner).toBe('DISTRICT');
    expect(x01?.summary).toContain('구청 건축물대장 기준이 우선');
    expect(out.overallGrade).toBe('RED');
  });

  it('X-T02: 등기부 권리 깨끗함 vs 건축물대장 hasViolationFlag=true 시 X02 ORANGE + 위반 경고 문구', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        hasViolationFlag: true,
        registryExclusiveAreaM2: 40.0,
        ledgerExclusiveAreaM2: 36.0, // 11.1% 오차 → X03도 함께 검증
      })
    );
    const x02 = out.crossCheckResults.find((r) => r.code === 'X02');
    const x03 = out.crossCheckResults.find((r) => r.code === 'X03');
    expect(x02?.severity).toBe('ORANGE');
    expect(x02?.summary).toContain('위반건축물 이력이 등재');
    expect(x03?.severity).toBe('ORANGE');
    expect(x03?.summary).toContain('3% 이상 차이');
    expect(out.overallGrade).toBe('ORANGE');
  });

  it('X-T03: 구 조례 구역(2010.07.16 전) 2004-03-15 사용승인 구축 다세대 + ledgerSource=API_ONLY 시 X04 ORANGE + 원본 확인 경고', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        isPre20100716OrdinanceZone: true,
        approvalDate: '2004-03-15',
        exclusiveUsage: 'RESIDENTIAL_VILLA',
        ledgerSource: 'API_ONLY',
      })
    );
    const x04 = out.crossCheckResults.find((r) => r.code === 'X04');
    expect(x04?.severity).toBe('ORANGE');
    expect(x04?.summary).toContain('정부24 건축물대장 변동사항란 원본 확인이 필수');
    expect(out.overallGrade).toBe('ORANGE');
  });

  it('X-T04: 유저 입력 B01호, API 전유부 목록 [지하1층 1호, 101호, 201호] 불일치 시 unitMatchStatus=MANUAL_SELECT_REQUIRED', async () => {
    const { resolveUnitMatchStatus } = await import('../external/buildingHub');
    const mockUnits = [
      {
        key: '지하1층 1호',
        dongName: null,
        hoName: '지하1층 1호',
        label: '지하1층 1호',
        floorNo: -1,
        mainPurposeName: '다세대주택',
        exclusiveUsage: 'RESIDENTIAL_VILLA' as const,
        exclusiveAreaM2: 33.1,
        hasViolationFlag: false,
      },
      {
        key: '101호',
        dongName: null,
        hoName: '101호',
        label: '101호',
        floorNo: 1,
        mainPurposeName: '다세대주택',
        exclusiveUsage: 'RESIDENTIAL_VILLA' as const,
        exclusiveAreaM2: 36.5,
        hasViolationFlag: false,
      },
      {
        key: '201호',
        dongName: null,
        hoName: '201호',
        label: '201호',
        floorNo: 2,
        mainPurposeName: '다세대주택',
        exclusiveUsage: 'RESIDENTIAL_VILLA' as const,
        exclusiveAreaM2: 36.5,
        hasViolationFlag: false,
      },
    ];

    const res = resolveUnitMatchStatus({
      isCollectiveBuilding: true,
      availableUnits: mockUnits,
      unitName: 'B01호',
    });
    expect(res.matchedUnit).toBeNull();
    expect(res.unitMatchStatus).toBe('MANUAL_SELECT_REQUIRED');
  });

  it('X-T05: 일반건축물(다가구) 토지·건물 소유자 불일치(landBuildingOwnerMismatch=true) 시 R15 RED 자동 트리거', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        exclusiveUsage: 'DETACHED_HOUSE',
        landBuildingOwnerMismatch: true,
      })
    );
    const r15 = findRule(out.results, 'R15');
    expect(r15.severity).toBe('RED');
    expect(r15.outcomeType).toBe('MERGED_ALLOCATION');
    expect(out.overallGrade).toBe('RED');
  });

  // === 사업 유형·고시 시점별 권리산정기준일 분기 테스트 (B-T01 ~ B-T04) ===

  it('B-T01: 일반 재개발/신통기획은 기준일 전 착공·준공이어도 소유권보존등기일이 기준일 익일 이후면 R01 RED', () => {
    const input = makeCleanBaseInput({
      projectLaw: 'URBAN_REDEV',
      rightsCutoffDate: '2022-01-28',
      permitDate: '2021-06-01',
      constructionStartDate: '2021-07-01',
      approvalDate: '2022-01-20',
      preservationRegDate: '2022-01-29',
    });
    expect(resolveCutoffComparisonRule(input).mode).toBe('PRESERVATION_REG');
    const out = evaluateAllRules(input);
    const r01 = findRule(out.results, 'R01');
    expect(r01.severity).toBe('RED');
    expect(r01.summary).toContain('소유권보존등기일(2022-01-29)');
  });

  it('B-T02: 기존 모아타운(2026.10 이전)은 기준일 전 허가·착공 후 준공·보존등기 시 고시 단서 예외로 R01 ORANGE (조합설립인가 전 소유권 확보 확인)', () => {
    const input = makeCleanBaseInput({
      projectLaw: 'MOA_TOWN',
      rightsCutoffDate: '2022-01-28',
      permitDate: '2021-12-10',
      constructionStartDate: '2022-01-10',
      approvalDate: '2022-07-15',
      preservationRegDate: '2022-08-01',
    });
    expect(resolveCutoffComparisonRule(input).mode).toBe('CONSTRUCTION_START_EXEMPTION');
    const out = evaluateAllRules(input);
    const r01 = findRule(out.results, 'R01');
    expect(r01.severity).toBe('ORANGE');
    expect(r01.outcomeType).toBe('CHECK_REQUIRED');
    expect(r01.summary).toContain('조합설립인가 전 소유권 확보');
  });

  it('B-T03: 신규 모아타운(2026.10 모아통합기획 개편 이후)은 기준일 전 착공이어도 소유권보존등기 접수일 초과 시 R01 RED', () => {
    const input = makeCleanBaseInput({
      projectLaw: 'MOA_TOWN',
      rightsCutoffDate: '2026-11-02',
      permitDate: '2026-08-10',
      constructionStartDate: '2026-09-15',
      approvalDate: '2026-11-20',
      preservationRegDate: '2026-12-01',
    });
    const spec = resolveCutoffComparisonRule(input);
    expect(spec.mode).toBe('PRESERVATION_REG');
    expect(spec.isNewMoaReform).toBe(true);
    const out = evaluateAllRules(input);
    const r01 = findRule(out.results, 'R01');
    expect(r01.severity).toBe('RED');
    expect(r01.summary).toContain('모아통합기획 개편 기준');
  });

  it('B-T04: 신통기획 기준일 전 착공·후 보존등기 물건의 타임라인은 착공일이 아닌 소유권보존등기일(+154일 초과)로 렌더링되어 판정과 일치한다', () => {
    const input = makeCleanBaseInput({
      projectLaw: 'URBAN_REDEV',
      rightsCutoffDate: '2022-01-28',
      permitDate: '2021-08-15',
      constructionStartDate: '2021-10-01',
      approvalDate: '2022-06-15',
      preservationRegDate: '2022-07-01',
    });
    const out = evaluateAllRules(input);
    const r01 = findRule(out.results, 'R01');
    expect(r01.severity).toBe('RED');
    const timeline = buildTimelineForRule(r01, input);
    expect(timeline).toBeDefined();
    expect(timeline?.eventDate).toBe('2022.07.01');
    expect(timeline?.eventLabel).toContain('소유권보존등기일');
    expect(timeline?.isExceeded).toBe(true);
    expect(timeline?.deltaText).toBe('+154일 초과');
  });

  // === 2·3차 17대 법령 전수 교차 감사 회귀 테스트 (L-T01 ~ L-T08) ===

  it('L-T01: 투기과열지구 모아타운 조합설립인가 후, 1세대 1주택 5년 소유·3년 거주 시 소규모주택정비법 시행령 제22조 예외 R05 ORANGE', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        projectLaw: 'MOA_TOWN',
        isSpeculativeZone: true,
        currentStage: 'UNION_OR_TRUST',
        sellerMultiPropertyConfirmed: 'CONFIRMED_SINGLE',
        sellerHoldYears: 5,
        sellerResideYears: 3,
      })
    );
    const r05 = findRule(out.results, 'R05');
    expect(r05.severity).toBe('ORANGE');
    expect(r05.summary).toContain('5년 이상 소유');
    expect(r05.summary).toContain('3년 이상 거주');
  });

  it('L-T02: 투기과열지구 재개발 관리처분인가 후, 10년 보유·5년 거주라도 다물권자(MULTI)면 1세대 1주택 미충족으로 R05 RED 유지', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        projectLaw: 'URBAN_REDEV',
        isSpeculativeZone: true,
        currentStage: 'MGMT_DISPOSAL',
        sellerMultiPropertyConfirmed: 'MULTI',
        sellerHoldYears: 12,
        sellerResideYears: 6,
      })
    );
    const r05 = findRule(out.results, 'R05');
    expect(r05.severity).toBe('RED');
  });

  it('L-T03: 모아타운(기준일 2022-01-28) 내 2015년 다가구→다세대 전환은 빈집조례 제37조 기준 R02 PASS (2003.12.30 오적용 금지)', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        projectLaw: 'MOA_TOWN',
        rightsCutoffDate: '2022-01-28',
        hasMultiToVillaConversion: true,
        conversionDate: '2015-06-10',
      })
    );
    const r02 = findRule(out.results, 'R02');
    expect(r02.severity).toBe('PASS');
    expect(r02.lawRef).toContain('빈집 및 소규모주택 정비에 관한 조례 제37조');
  });

  it('L-T04: 구 조례 구역(2010.07.16 전) 다가구→다세대 전환일이 2003-12-30 당일이면 부칙("시행 전") 경계 확인 R02 ORANGE', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        projectLaw: 'URBAN_REDEV',
        isPre20100716OrdinanceZone: true,
        hasMultiToVillaConversion: true,
        conversionDate: '2003-12-30',
      })
    );
    const r02 = findRule(out.results, 'R02');
    expect(r02.severity).toBe('ORANGE');
  });

  it('L-T05: 도심공공주택복합사업(2021-06-29)에서 현 소유자가 기준일 후(2022-05-10) 취득한 물건은 1회 승계 소진 R03 RED', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        projectLaw: 'PUBLIC_COMPLEX',
        rightsCutoffDate: '2021-06-29',
        currentOwnerAcquiredDate: '2022-05-10',
      })
    );
    const r03 = findRule(out.results, 'R03');
    expect(r03.severity).toBe('RED');
    expect(r03.summary).toContain('1회 승계');
  });

  it('L-T06: 건축물대장 자동 조회 미확인(buildingLedgerUnavailable=true) 시 R11은 거짓 PASS 대신 ORANGE 경고 반환', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        isUnlicensedBuilding: false,
        buildingLedgerUnavailable: true,
      })
    );
    const r11 = findRule(out.results, 'R11');
    expect(r11.severity).toBe('ORANGE');
    expect(r11.summary).toContain('무허가건축물');
  });

  it('L-T07: 재정비촉진지구 존치구역에서 2008.07.30 이전 건축허가(2008-07-15) 후 2008-12-01 준공 시 R16 PASS (허가일 1순위)', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        projectLaw: 'PROMOTION_DISTRICT',
        isRetentionZone: true,
        permitDate: '2008-07-15',
        constructionStartDate: '2008-07-20',
        approvalDate: '2008-12-01',
        preservationRegDate: '2008-12-20',
        exclusiveAreaM2: 30,
      })
    );
    expect(findRule(out.results, 'R16').severity).toBe('PASS');
  });

  it('L-T08: 17대 룰 사용자 노출 문구(summary·actionGuide·lawRef)에 금지 코드(RED·ORANGE·PASS·R01~R17·도정법·도촉법·오파싱·m²) 0건', () => {
    const scenarios = [
      makeCleanBaseInput(),
      makeCleanBaseInput({ exclusiveAreaM2: 0, exclusiveUsage: 'LAND_ONLY', landShareM2: 20 }),
      makeCleanBaseInput({ hasViolationFlag: true, projectLaw: 'PROMOTION_DISTRICT', isRetentionZone: true, permitDate: '2012-01-01', exclusiveAreaM2: 28 }),
      makeCleanBaseInput({ projectLaw: 'NON_REDEV' }),
      makeCleanBaseInput({ projectLaw: 'PRIVATE_COMPLEX', rightsCutoffDate: '2026-03-01', preservationRegDate: '2026-06-01' }),
      makeCleanBaseInput({ isToheoje: true, toheojeScope: 'ALL', isResidentialPurchase: false, landShareM2: 5.5, toheojeAreaThresholdM2: 6 }),
      makeCleanBaseInput({ zoneVerifiedStatus: 'MASTER_SYNCED', rightsCutoffDate: null }),
    ];
    const forbiddenRe = /\b(?:RED|ORANGE|PASS|R0[1-9]|R1[0-7]|X0[1-4])\b|도정법|도촉법|오파싱|m²/;
    for (const sc of scenarios) {
      const out = evaluateAllRules(sc);
      for (const r of out.results) {
        const text = `${r.title} ${r.summary} ${r.actionGuide} ${r.lawRef}`;
        expect(text, `Forbidden token in ${r.ruleId}`).not.toMatch(forbiddenRe);
      }
      for (const xc of out.crossCheckResults) {
        const text = `${xc.title} ${xc.courtValue} ${xc.districtValue} ${xc.summary}`;
        expect(text, `Forbidden token in ${xc.code}`).not.toMatch(forbiddenRe);
      }
    }
  });

  // === 하이브리드 DB & 5대 법률 + NON_REDEV 패치 테스트 (H-T01 ~ H-T05) ===

  it('H-T01: 민간 도심복합개발(PRIVATE_COMPLEX) 권리산정기준일 초과 신축 시 R01 RED 및 도심복합개발법 제28조 판정', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        projectLaw: 'PRIVATE_COMPLEX',
        rightsCutoffDate: '2026-03-01',
        preservationRegDate: '2026-05-15',
      })
    );
    const r01 = findRule(out.results, 'R01');
    expect(r01.severity).toBe('RED');
    expect(r01.lawRef).toContain('도심복합개발법 제28조');
    expect(out.overallGrade).toBe('RED');
  });

  it('H-T02: 비정비사업(NON_REDEV: 지구단위계획·역세권활성화 등)은 R01을 오적용하지 않고 R17 RED로 1차 차단', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        projectLaw: 'NON_REDEV',
        rightsCutoffDate: '2022-01-28',
        preservationRegDate: '2024-01-01',
      })
    );
    expect(findRule(out.results, 'R01').severity).toBe('PASS');
    const r17 = findRule(out.results, 'R17');
    expect(r17.severity).toBe('RED');
    expect(r17.subFlags?.some((f) => f.code === 'NON_REDEV_NO_UNION_RIGHT')).toBe(true);
    expect(out.overallGrade).toBe('RED');
  });

  it('H-T03: R14 토허제 법령 근거는 부동산 거래신고법 제10·11조이며, 기준면적(6㎡) 이하 소규모 지분은 ORANGE 확인으로 세분화', () => {
    const underRes = evaluateAllRules(
      makeCleanBaseInput({
        isToheoje: true,
        toheojeScope: 'ALL',
        isResidentialPurchase: false,
        landShareM2: 5.4,
        toheojeAreaThresholdM2: 6,
      })
    );
    const r14Under = findRule(underRes.results, 'R14');
    expect(r14Under.lawRef).toContain('부동산 거래신고 등에 관한 법률');
    expect(r14Under.lawRef).not.toContain('국계법 제118조');
    expect(r14Under.severity).toBe('ORANGE');
    expect(r14Under.subFlags?.some((f) => f.code === 'TOHEOJE_UNDER_THRESHOLD_VERIFY')).toBe(true);

    const overRes = evaluateAllRules(
      makeCleanBaseInput({
        isToheoje: true,
        toheojeScope: 'ALL',
        isResidentialPurchase: false,
        landShareM2: 18.2,
        toheojeAreaThresholdM2: 6,
      })
    );
    expect(findRule(overRes.results, 'R14').severity).toBe('RED');
  });

  it('H-T04: resolveCutoffComparisonRule이 Layer 2 컬럼(hasConstructionStartException / baseDateCompareTarget)을 최우선 반영', () => {
    const withException = resolveCutoffComparisonRule({
      projectLaw: 'MOA_TOWN',
      rightsCutoffDate: '2026-11-15',
      hasConstructionStartException: true,
      baseDateCompareTarget: 'CONSTRUCTION_START',
    });
    expect(withException.mode).toBe('CONSTRUCTION_START_EXEMPTION');

    const forcedPreservation = resolveCutoffComparisonRule({
      projectLaw: 'MOA_TOWN',
      rightsCutoffDate: '2023-05-01',
      hasConstructionStartException: false,
      baseDateCompareTarget: 'PRESERVATION_REG',
    });
    expect(forcedPreservation.mode).toBe('PRESERVATION_REG');
  });

  it('H-T05: Layer 1 폴리곤만 매칭된 MASTER_SYNCED 구역(기준일 미검수)은 R17 ORANGE로 구청 확인 경고', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        projectLaw: 'URBAN_REDEV',
        rightsCutoffDate: null,
        zoneVerifiedStatus: 'MASTER_SYNCED',
      })
    );
    const r17 = findRule(out.results, 'R17');
    expect(r17.severity).toBe('ORANGE');
    expect(r17.subFlags?.some((f) => f.code === 'LAYER2_NOTICE_UNVERIFIED')).toBe(true);
  });
});
