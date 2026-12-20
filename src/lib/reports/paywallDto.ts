import type { DefenseKit } from '@/lib/ai/defenseKit';
import type { RuleCounts, RuleInput, RuleResult, Severity } from '@/lib/rules/types';
import { sortRuleResultsBySeverity } from '@/lib/rules/engine';

export interface StoredAuditReport {
  report_id: string;
  user_id: string | null;
  guest_session_hash: string | null;
  pnu: string;
  full_address: string;
  unit_name: string | null;
  zone_id: string | null;
  rule_engine_version: string;
  law_snapshot_date: string;
  normalized_input: RuleInput;
  zone_snapshot_json: Record<string, unknown>;
  rule_results_json: RuleResult[];
  defense_kit_json: DefenseKit | null;
  overall_grade: Severity;
  red_count: number;
  orange_count: number;
  yellow_count: number;
  pass_count: number;
  is_unlocked: boolean;
  unlocked_at: string | null;
  created_at: string;
}

export interface LockedTeaserHighlight {
  ruleId: string;
  title: string;
  severity: Severity;
  lawRef: string;
}

export interface LockedReportDTO {
  reportId: string;
  isUnlocked: false;
  overallGrade: Severity;
  counts: RuleCounts;
  lockedRuleHeadlines: string[];
  teaserHighlight: LockedTeaserHighlight | null;
  meta: {
    address: string;
    unitName: string | null;
    zoneName: string;
    lawSnapshotDate: string;
    ruleEngineVersion: string;
    createdAt: string;
  };
}

export interface UnlockedReportDTO {
  reportId: string;
  isUnlocked: true;
  overallGrade: Severity;
  counts: RuleCounts;
  ruleResults: RuleResult[];
  defenseKit: DefenseKit | null;
  zoneSnapshot: Record<string, unknown>;
  normalizedInput: RuleInput;
  meta: {
    address: string;
    unitName: string | null;
    zoneName: string;
    lawSnapshotDate: string;
    ruleEngineVersion: string;
    unlockedAt: string | null;
    createdAt: string;
  };
}

export type ReportResponseDTO = LockedReportDTO | UnlockedReportDTO;

/**
 * 서버 사이드 페이월 강제 DTO 변환기 (스펙 00번 4원칙 & 06번 2.1절).
 * is_unlocked === false일 때 상세 rule_results 텍스트와 defense_kit은
 * 응답 객체에 절대 포함되지 않는다.
 */
export function buildReportResponseDTO(report: StoredAuditReport): ReportResponseDTO {
  const zoneName =
    typeof report.zone_snapshot_json?.zoneName === 'string'
      ? report.zone_snapshot_json.zoneName
      : '공식 정비구역 미지정 (서울 일반 지역)';

  const counts: RuleCounts = {
    red: report.red_count,
    orange: report.orange_count,
    yellow: report.yellow_count,
    pass: report.pass_count,
  };

  if (!report.is_unlocked) {
    const sorted = sortRuleResultsBySeverity(report.rule_results_json);
    const flagged = sorted.filter((r) => r.severity !== 'PASS');
    const lockedRuleHeadlines = flagged.map((r) => `${r.ruleId}: [잠금됨]`);
    const topRule = flagged[0] ?? sorted[0] ?? null;

    return {
      reportId: report.report_id,
      isUnlocked: false,
      overallGrade: report.overall_grade,
      counts,
      lockedRuleHeadlines:
        lockedRuleHeadlines.length > 0
          ? lockedRuleHeadlines
          : ['R01~R14: [상세 확인 잠금됨]'],
      teaserHighlight: topRule
        ? {
            ruleId: topRule.ruleId,
            title: topRule.title,
            severity: topRule.severity,
            lawRef: topRule.lawRef,
          }
        : null,
      meta: {
        address: report.full_address,
        unitName: report.unit_name,
        zoneName,
        lawSnapshotDate: report.law_snapshot_date,
        ruleEngineVersion: report.rule_engine_version,
        createdAt: report.created_at,
      },
    };
  }

  return {
    reportId: report.report_id,
    isUnlocked: true,
    overallGrade: report.overall_grade,
    counts,
    ruleResults: sortRuleResultsBySeverity(report.rule_results_json),
    defenseKit: report.defense_kit_json,
    zoneSnapshot: report.zone_snapshot_json,
    normalizedInput: report.normalized_input,
    meta: {
      address: report.full_address,
      unitName: report.unit_name,
      zoneName,
      lawSnapshotDate: report.law_snapshot_date,
      ruleEngineVersion: report.rule_engine_version,
      unlockedAt: report.unlocked_at,
      createdAt: report.created_at,
    },
  };
}
