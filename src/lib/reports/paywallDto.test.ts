import { describe, expect, it } from 'vitest';
import { buildReportResponseDTO, type StoredAuditReport } from './paywallDto';
import { evaluateAllRules } from '@/lib/rules/engine';
import { buildDeterministicDefenseKit } from '@/lib/ai/defenseKit';
import type { RuleInput } from '@/lib/rules/types';

function makeStoredReport(isUnlocked: boolean): StoredAuditReport {
  const normalizedInput: RuleInput = {
    projectLaw: 'URBAN_REDEV',
    currentStage: 'CANDIDATE',
    rightsCutoffDate: '2026-04-24',
    isSpeculativeZone: true,
    isToheoje: true,
    toheojeScope: 'ALL',
    toheojeUntil: '2027-06-30',
    inclusionStatus: 'INSIDE',
    hasRecentUnverifiedDraftInDong: false,
    constructionStartDate: '2026-04-25',
    approvalDate: '2026-09-01',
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
    currentOwnerAcquiredDate: '2026-10-01',
    activeEncumbrances: [],
    pastLeaseOrderCount: 0,
    sellerMultiPropertyConfirmed: 'UNKNOWN',
    buyerReWinningWithin5Yr: false,
    isResidentialPurchase: true,
    referenceDate: '2026-12-20',
  };
  const out = evaluateAllRules(normalizedInput);
  const defenseKit = buildDeterministicDefenseKit({
    fullAddress: '서울특별시 영등포구 신길동 113-5',
    unitName: '401호',
    guName: '영등포구',
    dongName: '신길동',
    zoneName: '신길동 113-5 일대 (북신길 신통기획)',
    rightsCutoffDate: '2026-04-24',
    ruleOutput: out,
  });

  return {
    report_id: '00000000-0000-0000-0000-000000000001',
    user_id: null,
    guest_session_hash: null,
    pnu: '1156013200101130005',
    full_address: '서울특별시 영등포구 신길동 113-5',
    unit_name: '401호',
    zone_id: null,
    rule_engine_version: out.engineVersion,
    law_snapshot_date: '2026-12-20',
    normalized_input: normalizedInput,
    zone_snapshot_json: { zoneName: '신길동 113-5 일대 (북신길 신통기획)' },
    rule_results_json: out.results,
    defense_kit_json: defenseKit,
    overall_grade: out.overallGrade,
    red_count: out.counts.red,
    orange_count: out.counts.orange,
    yellow_count: out.counts.yellow,
    pass_count: out.counts.pass,
    is_unlocked: isUnlocked,
    unlocked_at: isUnlocked ? '2026-12-20T06:00:00Z' : null,
    created_at: '2026-12-20T05:55:00Z',
  };
}

describe('서버 사이드 페이월 강제 DTO 검증', () => {
  it('is_unlocked=false일 때 상세 판정 텍스트·특약·구청 대본이 응답 JSON에 절대 포함되지 않는다', () => {
    const dto = buildReportResponseDTO(makeStoredReport(false));
    const serialized = JSON.stringify(dto);

    expect(dto.isUnlocked).toBe(false);
    expect(dto.overallGrade).toBe('RED');
    expect(dto.counts.red).toBe(1);
    if (!dto.isUnlocked) {
      expect(dto.lockedRuleItems).toHaveLength(17);
      expect(dto.tierCounts).toEqual({
        publicFree: 7,
        registryLocked: 8,
        humanBlindSpot: 2,
      });
      // 시안 A 서버 사이드 페이월 보안: 등기부 정밀(8건)과 인적 사각지대(2건)는 severity 자체를 'LOCKED'로 마스킹
      const r01 = dto.lockedRuleItems.find((i) => i.ruleId === 'R01');
      const r06 = dto.lockedRuleItems.find((i) => i.ruleId === 'R06');
      const r07 = dto.lockedRuleItems.find((i) => i.ruleId === 'R07');
      const r14 = dto.lockedRuleItems.find((i) => i.ruleId === 'R14');
      expect(r01?.category).toBe('REGISTRY_LOCKED');
      expect(r01?.severity).toBe('LOCKED');
      expect(r06?.category).toBe('HUMAN_BLIND_SPOT');
      expect(r06?.severity).toBe('LOCKED');
      expect(r06?.isHumanBlindSpot).toBe(true);
      expect(r07?.isHumanBlindSpot).toBe(true);
      expect(r14?.category).toBe('PUBLIC_FREE');
      expect(r14?.severity).not.toBe('LOCKED');
    }
    expect('ruleResults' in dto).toBe(false);
    expect('defenseKit' in dto).toBe(false);
    expect('normalizedInput' in dto).toBe(false);
    expect(serialized).not.toContain('제1특약');
    expect(serialized).not.toContain('주거정비과');
    expect(serialized).not.toContain('2026-04-25');
    expect(serialized).not.toContain('summary');
    expect(serialized).not.toContain('actionGuide');
  });

  it('is_unlocked=true일 때 전체 17대 판정 결과와 방어 키트·2단계 체크리스트를 정상 반환한다', () => {
    const dto = buildReportResponseDTO(makeStoredReport(true));
    expect(dto.isUnlocked).toBe(true);
    if (dto.isUnlocked) {
      expect(dto.ruleResults).toHaveLength(17);
      expect(dto.ruleResults[0]?.severity).toBe('RED'); // 심각도 내림차순 정렬 확인
      expect(dto.defenseKit?.contractClauses.length).toBeGreaterThan(0);
      expect(dto.humanDefenseChecklist).toEqual({
        kakaoSent: false,
        callChecked: false,
        clauseInserted: false,
        declarationSigned: false,
      });
    }
  });

  it('과거 DB 레코드의 overall_grade="PASS" 및 구버전 14건 합계도 v2.1 17대 기준으로 자동 정규화된다', () => {
    const legacy = makeStoredReport(false);
    legacy.overall_grade = 'PASS';
    legacy.red_count = 0;
    legacy.orange_count = 1;
    legacy.yellow_count = 0;
    legacy.pass_count = 13; // 구버전 합계 14건
    const dto = buildReportResponseDTO(legacy);
    expect(dto.overallGrade).toBe('PROPERTY_CLEAR');
    expect('humanDefenseChecklist' in dto).toBe(false);
    expect(dto.counts.red + dto.counts.orange + dto.counts.yellow + dto.counts.pass).toBe(17);
    expect(dto.counts.pass).toBe(16);
    expect(dto.meta.rightsCutoffDate).toBe('2026-04-24');
    expect(dto.meta.buildingApprovalDate).toBe('2026-09-01');
    expect(dto.meta.isToheoje).toBe(true);
  });
});
