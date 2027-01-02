import { describe, expect, it } from 'vitest';
import { evaluateAllRules } from './engine';
import {
  resolveConversionPolicy,
  resolveCutoffComparisonPolicy,
  resolveReWinningPolicy,
  resolveTransferRestrictionPolicy,
} from './policies';
import { toZoneLookupInfo, type RawZoneRow } from '../external/lookupService';
import { mapSeverityToStatus } from '../reports/reportModel';
import seedZones from '@/../supabase/seed/seoul_zones_seed.json';
import type { ProjectLaw, RuleInput, RuleResult } from './types';

function makeBase(overrides: Partial<RuleInput> = {}): RuleInput {
  return {
    projectLaw: 'URBAN_REDEV',
    currentStage: 'ZONE_DESIGNATED',
    rightsCutoffDate: '2022-01-28',
    isSpeculativeZone: true,
    isToheoje: true,
    toheojeScope: 'ALL',
    inclusionStatus: 'INSIDE',
    hasRecentUnverifiedDraftInDong: false,
    isPre20100716OrdinanceZone: false,
    permitDate: '2001-01-10',
    constructionStartDate: '2001-03-10',
    approvalDate: '2002-05-10',
    preservationRegDate: '2002-06-10',
    exclusiveAreaM2: 62.55,
    landShareM2: 24.5,
    landCategory: '대',
    exclusiveUsage: 'RESIDENTIAL_VILLA',
    isTopFloor: false,
    hasViolationFlag: false,
    hasMultiToVillaConversion: false,
    conversionDate: null,
    landSplitDates: [],
    isUnlicensedBuilding: false,
    ownerCount: 1,
    isSpouseJointOnly: false,
    currentOwnerAcquiredDate: '2018-04-01',
    activeEncumbrances: [],
    pastLeaseOrderCount: 0,
    sellerMultiPropertyConfirmed: 'CONFIRMED_SINGLE',
    buyerReWinningWithin5Yr: false,
    isResidentialPurchase: true,
    ledgerSource: 'API_ONLY',
    referenceDate: '2027-01-02',
    ...overrides,
  };
}

function getRule(results: RuleResult[], id: RuleResult['ruleId']): RuleResult {
  const found = results.find((r) => r.ruleId === id);
  if (!found) throw new Error(`Missing rule ${id}`);
  return found;
}

describe('법령 무결점 적대적 반증 조합 매트릭스 (C-01 ~ C-12 영구 회귀 방지)', () => {
  describe('[C-01] R02 다가구→다세대 전환: 현행 조례(권리산정기준일) vs 구 조례(2003.12.30) 전 조합', () => {
    const modernLaws: ProjectLaw[] = [
      'URBAN_REDEV',
      'MOA_TOWN',
      'PROMOTION_DISTRICT',
      'PRIVATE_COMPLEX',
    ];

    for (const law of modernLaws) {
      it(`${law} 현행 구역(isPre20100716OrdinanceZone=false): 2005년 전환은 2022-01-28 기준일 이전이므로 R02 PASS, X04 PASS`, () => {
        const out = evaluateAllRules(
          makeBase({
            projectLaw: law,
            isPre20100716OrdinanceZone: false,
            rightsCutoffDate: '2022-01-28',
            hasMultiToVillaConversion: true,
            conversionDate: '2005-06-15',
            approvalDate: '2002-05-10',
            ledgerSource: 'API_ONLY',
          })
        );
        expect(getRule(out.results, 'R02').severity).toBe('PASS');
        expect(out.crossCheckResults.find((x) => x.code === 'X04')?.severity).toBe('PASS');
      });

      it(`${law} 현행 구역: 기준일 당일(2022-01-28) 전환은 R02 ORANGE, 익일(2022-01-29) 전환은 R02 RED`, () => {
        const sameDay = evaluateAllRules(
          makeBase({
            projectLaw: law,
            isPre20100716OrdinanceZone: false,
            rightsCutoffDate: '2022-01-28',
            hasMultiToVillaConversion: true,
            conversionDate: '2022-01-28',
          })
        );
        expect(getRule(sameDay.results, 'R02').severity).toBe('ORANGE');

        const afterDay = evaluateAllRules(
          makeBase({
            projectLaw: law,
            isPre20100716OrdinanceZone: false,
            rightsCutoffDate: '2022-01-28',
            hasMultiToVillaConversion: true,
            conversionDate: '2022-01-29',
          })
        );
        expect(getRule(afterDay.results, 'R02').severity).toBe('RED');
      });
    }

    it('구 조례 구역(isPre20100716OrdinanceZone=true): 2003-12-29(전용 65㎡) PASS / 2003-12-30 ORANGE / 2003-12-31 RED', () => {
      const before = evaluateAllRules(
        makeBase({
          isPre20100716OrdinanceZone: true,
          hasMultiToVillaConversion: true,
          conversionDate: '2003-12-29',
          exclusiveAreaM2: 65,
        })
      );
      const same = evaluateAllRules(
        makeBase({
          isPre20100716OrdinanceZone: true,
          hasMultiToVillaConversion: true,
          conversionDate: '2003-12-30',
        })
      );
      const after = evaluateAllRules(
        makeBase({
          isPre20100716OrdinanceZone: true,
          hasMultiToVillaConversion: true,
          conversionDate: '2003-12-31',
        })
      );
      expect(getRule(before.results, 'R02').severity).toBe('PASS');
      expect(getRule(same.results, 'R02').severity).toBe('ORANGE');
      expect(getRule(after.results, 'R02').severity).toBe('RED');
    });
  });

  describe('[C-02] R07 투기과열지구 5년 재당첨 제한 사업유형별 분기', () => {
    it('일반 재개발·촉진지구: 5년 내 재당첨 이력 시 RED', () => {
      for (const law of ['URBAN_REDEV', 'PROMOTION_DISTRICT'] as const) {
        const out = evaluateAllRules(
          makeBase({ projectLaw: law, isSpeculativeZone: true, buyerReWinningWithin5Yr: true })
        );
        expect(getRule(out.results, 'R07').severity).toBe('RED');
      }
    });

    it('모아타운(소규모주택정비법): 국토부 유권해석상 도시정비법 제72조 제6항 미적용 → 과잉 RED 금지, ORANGE 확인', () => {
      expect(resolveReWinningPolicy('MOA_TOWN').mode).toBe('VERIFY_ORANGE');
      const out = evaluateAllRules(
        makeBase({
          projectLaw: 'MOA_TOWN',
          isSpeculativeZone: true,
          buyerReWinningWithin5Yr: true,
        })
      );
      const r07 = getRule(out.results, 'R07');
      expect(r07.severity).toBe('ORANGE');
      expect(r07.summary).toContain('도시정비법 제72조 제6항');
    });

    it('비정비사업(NON_REDEV): R07 PASS', () => {
      const out = evaluateAllRules(
        makeBase({
          projectLaw: 'NON_REDEV',
          isSpeculativeZone: true,
          buyerReWinningWithin5Yr: true,
        })
      );
      expect(getRule(out.results, 'R07').severity).toBe('PASS');
    });
  });

  describe('[C-03] R05 민간 도심복합개발(PRIVATE_COMPLEX) 투기과열지구 관리처분 후 양도제한 (도심복합개발법 제15조 제2항)', () => {
    it('PRIVATE_COMPLEX 관리처분인가 후(MGMT_DISPOSAL) 예외 미충족 시 R05 RED, 10년·5년 예외 시 ORANGE', () => {
      expect(
        resolveTransferRestrictionPolicy({
          projectLaw: 'PRIVATE_COMPLEX',
          currentStage: 'MGMT_DISPOSAL',
          isSpeculativeZone: true,
        }).isRestrictedNow
      ).toBe(true);

      const blocked = evaluateAllRules(
        makeBase({
          projectLaw: 'PRIVATE_COMPLEX',
          currentStage: 'MGMT_DISPOSAL',
          isSpeculativeZone: true,
          sellerHoldYears: 4,
          sellerResideYears: 2,
        })
      );
      expect(getRule(blocked.results, 'R05').severity).toBe('RED');
      expect(getRule(blocked.results, 'R05').lawRef).toContain('도심복합개발법 제15조 제2항');

      const exempted = evaluateAllRules(
        makeBase({
          projectLaw: 'PRIVATE_COMPLEX',
          currentStage: 'MGMT_DISPOSAL',
          isSpeculativeZone: true,
          sellerHoldYears: 10,
          sellerResideYears: 5,
        })
      );
      expect(getRule(exempted.results, 'R05').severity).toBe('ORANGE');
    });
  });

  describe('[C-04] R04 기준일 미고시 구역의 2010-07-15 강제 RED 오판 차단', () => {
    it('rightsCutoffDate=null인 미고시 구역에서 2018년 분할 이력은 RED가 아닌 소급 확인 ORANGE를 반환한다', () => {
      const out = evaluateAllRules(
        makeBase({
          rightsCutoffDate: null,
          landSplitDates: ['2018-05-01'],
        })
      );
      expect(getRule(out.results, 'R04').severity).toBe('ORANGE');
    });
  });

  describe('[C-06] NON_REDEV 비정비사업: R17 RED 차단 + 조합원 전용 룰(R02~R16) 오발동 없음', () => {
    it('비정비사업 구역은 R17 RED가 뜨되 조합원 전용 룰(R02/R05/R06/R07/R09/R10/R15/R16)은 PASS로 정리된다', () => {
      const out = evaluateAllRules(
        makeBase({
          projectLaw: 'NON_REDEV',
          currentStage: 'MGMT_DISPOSAL',
          sellerMultiPropertyConfirmed: 'UNKNOWN',
          buyerReWinningWithin5Yr: true,
          ownerCount: 3,
          landBuildingOwnerMismatch: true,
        })
      );
      expect(getRule(out.results, 'R17').severity).toBe('RED');
      for (const id of ['R01', 'R02', 'R03', 'R05', 'R06', 'R07', 'R09', 'R10', 'R15', 'R16'] as const) {
        expect(getRule(out.results, id).severity).toBe('PASS');
      }
    });
  });

  describe('[C-08] 50개 구역 시드 전수 × lookupService.toZoneLookupInfo() 정합성', () => {
    it('시드 내 기존 모아타운 14곳 전체가 CONSTRUCTION_START(착공신고 예외)로 정상 해석된다', () => {
      const rows = seedZones as RawZoneRow[];
      const moaRows = rows.filter((r) => r.project_law === 'MOA_TOWN');
      expect(moaRows.length).toBeGreaterThanOrEqual(14);

      for (const row of moaRows) {
        const info = toZoneLookupInfo(row, 'INSIDE', 'SEED_FALLBACK');
        const policy = resolveCutoffComparisonPolicy({
          projectLaw: info.projectLaw,
          rightsCutoffDate: info.rightsCutoffDate,
          cutoffTriggerType: info.cutoffTriggerType,
          baseDateCompareTarget: info.baseDateCompareTarget,
          hasConstructionStartException: info.hasConstructionStartException,
        });
        expect(info.baseDateCompareTarget).toBe('CONSTRUCTION_START');
        expect(policy.mode).toBe('CONSTRUCTION_START_EXEMPTION');
        expect(policy.isNewMoaReform).toBe(false);
      }
    });

    it('시드 50개 전수 구역에서 현행 조례 기준 resolveConversionPolicy가 2003.12.30 오적용을 일으키지 않는다', () => {
      const rows = seedZones as RawZoneRow[];
      for (const row of rows) {
        const info = toZoneLookupInfo(row, 'INSIDE', 'SEED_FALLBACK');
        const conv = resolveConversionPolicy({
          projectLaw: info.projectLaw,
          rightsCutoffDate: info.rightsCutoffDate,
          isPre20100716OrdinanceZone: info.isPre20100716OrdinanceZone,
        });
        expect(conv.usesLegacy2003Cutoff).toBe(false);
      }
    });
  });

  describe('[C-10] reportModel mapSeverityToStatus 무단 강등 금지', () => {
    it('R14 ORANGE(경계 제척·모아타운 10년 신축·미검수 고시)는 CONDITION_NOTE로 강등되지 않고 FIELD_VERIFY를 유지한다', () => {
      expect(mapSeverityToStatus('ORANGE', 'R14')).toBe('FIELD_VERIFY');
      expect(mapSeverityToStatus('ORANGE', 'R13')).toBe('FIELD_VERIFY');
      expect(mapSeverityToStatus('YELLOW', 'R14')).toBe('CONDITION_NOTE');
    });
  });
});
