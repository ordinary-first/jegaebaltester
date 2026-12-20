import { describe, expect, it } from 'vitest';
import { handleLatpeedWebhook } from './webhookHandler';
import { evaluateAllRules } from '@/lib/rules/engine';
import { getAuditReportById, saveAuditReport } from '@/lib/store/reportStore';
import type { RuleInput } from '@/lib/rules/types';

describe('Task 7: 래피드 웹훅 멱등성 및 자동 리포트 잠금 해제 테스트', () => {
  it('동일 externalTxId 웹훅을 2회 연속 전송해도 멱등하게 1회만 처리되고 is_unlocked가 true로 전환된다', async () => {
    const input: RuleInput = {
      projectLaw: 'URBAN_REDEV',
      currentStage: 'CANDIDATE',
      rightsCutoffDate: '2026-04-24',
      isSpeculativeZone: true,
      isToheoje: true,
      toheojeScope: 'ALL',
      toheojeUntil: '2027-06-30',
      inclusionStatus: 'INSIDE',
      hasRecentUnverifiedDraftInDong: false,
      constructionStartDate: '2018-01-01',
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
      sellerMultiPropertyConfirmed: 'UNKNOWN',
      buyerReWinningWithin5Yr: false,
      isResidentialPurchase: true,
      referenceDate: '2026-12-20',
    };
    const ruleOut = evaluateAllRules(input);
    const saved = await saveAuditReport({
      user_id: null,
      guest_session_hash: null,
      pnu: '1156013200101130005',
      full_address: '서울특별시 영등포구 신길동 113-5',
      unit_name: '401호',
      zone_id: null,
      rule_engine_version: ruleOut.engineVersion,
      law_snapshot_date: '2026-12-20',
      normalized_input: input,
      zone_snapshot_json: { zoneName: '신길동 113-5 일대 (북신길 신통기획)' },
      rule_results_json: ruleOut.results,
      defense_kit_json: null,
      overall_grade: ruleOut.overallGrade,
      red_count: ruleOut.counts.red,
      orange_count: ruleOut.counts.orange,
      yellow_count: ruleOut.counts.yellow,
      pass_count: ruleOut.counts.pass,
      is_unlocked: false,
      unlocked_at: null,
    });

    expect(saved.is_unlocked).toBe(false);

    const payload = JSON.stringify({
      externalTxId: `latpeed_tx_${saved.report_id}`,
      reportId: saved.report_id,
      planType: 'SINGLE_29K',
      amountKrw: 29000,
      buyerEmail: 'buyer@example.com',
    });

    const first = await handleLatpeedWebhook(payload, new Headers());
    expect(first.status).toBe(200);
    if ('alreadyProcessed' in first.body) {
      expect(first.body.alreadyProcessed).toBe(false);
    }

    const second = await handleLatpeedWebhook(payload, new Headers());
    expect(second.status).toBe(200);
    if ('alreadyProcessed' in second.body) {
      expect(second.body.alreadyProcessed).toBe(true);
    }

    const reloaded = await getAuditReportById(saved.report_id);
    expect(reloaded?.is_unlocked).toBe(true);
  });
});
