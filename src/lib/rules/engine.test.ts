import { describe, expect, it } from 'vitest';
import { evaluateAllRules } from './engine';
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

    constructionStartDate: '2017-05-10',
    approvalDate: '2018-11-20',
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

    ownerCount: 1,
    isSpouseJointOnly: false,
    currentOwnerAcquiredDate: '2020-05-15',
    activeEncumbrances: [],
    pastLeaseOrderCount: 0,

    sellerMultiPropertyConfirmed: 'CONFIRMED_SINGLE',
    buyerReWinningWithin5Yr: false,
    isResidentialPurchase: true,
    sellerHoldYears: 6,
    sellerResideYears: 4,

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

describe('14대 결정론적 Rule Engine — 필수 경계값 단위 테스트 (T01~T15)', () => {
  it('T01: 권리산정기준일 익일(초과) 신축·착공 시 R01 RED', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        projectLaw: 'URBAN_REDEV',
        rightsCutoffDate: '2026-04-24',
        constructionStartDate: '2026-04-25',
      })
    );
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

  it('T03: 2003.12.30 이후 다가구→다세대 전환 시 R02 RED', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
        hasMultiToVillaConversion: true,
        conversionDate: '2004-01-05',
      })
    );
    expect(findRule(out.results, 'R02').severity).toBe('RED');
  });

  it('T04: 2003.12.30 이전 전환 & 전용 60㎡ 이하(45㎡) 시 R02 YELLOW (소형 제한)', () => {
    const out = evaluateAllRules(
      makeCleanBaseInput({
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
    expect(findRule(out.results, 'R06').severity).toBe('ORANGE');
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
});
