import type { DefenseKit } from '@/lib/ai/defenseKit';
import {
  DEFAULT_HUMAN_DEFENSE_CHECKLIST,
  type HumanDefenseChecklist,
  type OverallGrade,
  type ProjectLaw,
  type ProjectStage,
  type RuleCounts,
  type RuleId,
  type RuleInput,
  type RuleResult,
  type Severity,
} from '@/lib/rules/types';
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
  overall_grade: OverallGrade | 'PASS';
  red_count: number;
  orange_count: number;
  yellow_count: number;
  pass_count: number;
  is_unlocked: boolean;
  unlocked_at: string | null;
  human_defense_checklist?: HumanDefenseChecklist | null;
  created_at: string;
}

export interface LockedTeaserHighlight {
  ruleId: string;
  title: string;
  severity: Severity;
  lawRef: string;
}

export type LockedRuleCategory =
  | 'PUBLIC_FREE'
  | 'REGISTRY_LOCKED'
  | 'HUMAN_BLIND_SPOT';

/**
 * 잠금 상태(is_unlocked=false)에서도 보안상 안전하게 노출할 수 있는 항목별 판정 메타.
 * - PUBLIC_FREE(공공대장 기본 7건): 1단계 무료 조회로도 알 수 있는 항목으로 severity 공개.
 * - REGISTRY_LOCKED(등기부 정밀 판독 8건) & HUMAN_BLIND_SPOT(집주인 사각지대 2건):
 *   시안 A 페이월 원칙에 따라 severity 자체를 'LOCKED'로 서버 마스킹하여 F12 유출을 원천 차단.
 * - 실제 판정 근거(summary·actionGuide·subFlags·구체 날짜/취소선/특약/대본)는 절대 포함하지 않는다.
 */
export interface LockedRulePreviewItem {
  ruleId: RuleId;
  title: string;
  severity: Severity | 'LOCKED';
  lawRef: string;
  category: LockedRuleCategory;
  /** 등기부·대장 자동화만으로 확정할 수 없는 인적 사항(다물권자·5년 재당첨 등) 사각지대 여부 */
  isHumanBlindSpot: boolean;
}

const HUMAN_BLIND_SPOT_RULES: ReadonlySet<RuleId> = new Set(['R06', 'R07']);
const PUBLIC_FREE_RULES: ReadonlySet<RuleId> = new Set([
  'R03',
  'R05',
  'R08',
  'R11',
  'R12',
  'R14',
  'R17',
]);

function resolveLockedRuleCategory(ruleId: RuleId): LockedRuleCategory {
  if (HUMAN_BLIND_SPOT_RULES.has(ruleId)) return 'HUMAN_BLIND_SPOT';
  if (PUBLIC_FREE_RULES.has(ruleId)) return 'PUBLIC_FREE';
  return 'REGISTRY_LOCKED';
}

export interface LockedReportDTO {
  reportId: string;
  isUnlocked: false;
  overallGrade: OverallGrade;
  counts: RuleCounts;
  /** 시안 A 3칸 요약 카운트 (공공 무료 / 등기부 정밀 판독 잠금 / 집주인 사각지대 잠금) */
  tierCounts: {
    publicFree: number;
    registryLocked: number;
    humanBlindSpot: number;
  };
  lockedRuleHeadlines: string[];
  lockedRuleItems: LockedRulePreviewItem[];
  teaserHighlight: LockedTeaserHighlight | null;
  meta: {
    address: string;
    unitName: string | null;
    guName: string;
    dongName: string;
    zoneName: string;
    projectLaw: ProjectLaw | null;
    currentStage: ProjectStage | null;
    rightsCutoffDate: string | null;
    buildingApprovalDate: string | null;
    exclusiveAreaM2: number | null;
    landCategory: string | null;
    isToheoje: boolean;
    toheojeScope: string;
    hasViolationFlag: boolean;
    lawSnapshotDate: string;
    ruleEngineVersion: string;
    createdAt: string;
  };
}

export interface UnlockedReportDTO {
  reportId: string;
  isUnlocked: true;
  overallGrade: OverallGrade;
  counts: RuleCounts;
  ruleResults: RuleResult[];
  defenseKit: DefenseKit | null;
  zoneSnapshot: Record<string, unknown>;
  normalizedInput: RuleInput;
  humanDefenseChecklist: HumanDefenseChecklist;
  meta: {
    address: string;
    unitName: string | null;
    guName: string;
    dongName: string;
    zoneName: string;
    rightsCutoffDate: string | null;
    buildingApprovalDate: string | null;
    isToheoje: boolean;
    toheojeScope: string;
    hasViolationFlag: boolean;
    lawSnapshotDate: string;
    ruleEngineVersion: string;
    unlockedAt: string | null;
    createdAt: string;
  };
}

export type ReportResponseDTO = LockedReportDTO | UnlockedReportDTO;

/**
 * v2.1 등급 정규화:
 * 과거 DB 레코드의 'PASS'를 포함해 단일 안전 등급을 모두 'PROPERTY_CLEAR'로 변환한다.
 */
export function normalizeOverallGrade(grade: string | null | undefined): OverallGrade {
  if (grade === 'RED' || grade === 'ORANGE' || grade === 'YELLOW') {
    return grade;
  }
  return 'PROPERTY_CLEAR';
}

export function normalizeHumanDefenseChecklist(raw: unknown): HumanDefenseChecklist {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_HUMAN_DEFENSE_CHECKLIST };
  }
  const obj = raw as Record<string, unknown>;
  return {
    kakaoSent: Boolean(obj.kakaoSent),
    callChecked: Boolean(obj.callChecked),
    clauseInserted: Boolean(obj.clauseInserted),
    declarationSigned: Boolean(obj.declarationSigned),
  };
}

export function countCompletedChecklistItems(checklist: HumanDefenseChecklist): number {
  return (
    (checklist.kakaoSent ? 1 : 0) +
    (checklist.callChecked ? 1 : 0) +
    (checklist.clauseInserted ? 1 : 0) +
    (checklist.declarationSigned ? 1 : 0)
  );
}

function extractDistrictFromAddress(address: string): { guName: string; dongName: string } {
  const guMatch = address.match(/([가-힣]+구)/);
  const dongMatch = address.match(/([가-힣0-9]+동(?:[0-9]+가)?)/);
  return {
    guName: guMatch?.[1] ?? '해당 자치구',
    dongName: dongMatch?.[1] ?? '해당 법정동',
  };
}

/**
 * 구버전(v1.0 14대) DB 레코드가 남아 있더라도 UI 전역 합계가 17대로 일관되게 표시되도록 정규화한다.
 */
function normalizeRuleCountsTo17(raw: RuleCounts): RuleCounts {
  const flagged = raw.red + raw.orange + raw.yellow;
  const total = flagged + raw.pass;
  if (total === 17) return raw;
  return {
    red: raw.red,
    orange: raw.orange,
    yellow: raw.yellow,
    pass: Math.max(0, 17 - flagged),
  };
}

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

  const fallbackDistrict = extractDistrictFromAddress(report.full_address);
  const guName =
    typeof report.zone_snapshot_json?.guName === 'string' && report.zone_snapshot_json.guName
      ? report.zone_snapshot_json.guName
      : fallbackDistrict.guName;
  const dongName =
    typeof report.zone_snapshot_json?.dongName === 'string' && report.zone_snapshot_json.dongName
      ? report.zone_snapshot_json.dongName
      : fallbackDistrict.dongName;

  const rightsCutoffDate =
    typeof report.zone_snapshot_json?.rightsCutoffDate === 'string'
      ? report.zone_snapshot_json.rightsCutoffDate
      : report.normalized_input?.rightsCutoffDate ?? null;
  const buildingApprovalDate =
    typeof report.normalized_input?.approvalDate === 'string' && report.normalized_input.approvalDate
      ? report.normalized_input.approvalDate
      : null;
  const projectLaw = (report.normalized_input?.projectLaw ?? null) as ProjectLaw | null;
  const currentStage = (report.normalized_input?.currentStage ?? null) as ProjectStage | null;
  const exclusiveAreaM2 =
    typeof report.normalized_input?.exclusiveAreaM2 === 'number'
      ? report.normalized_input.exclusiveAreaM2
      : null;
  const landCategory =
    typeof report.normalized_input?.landCategory === 'string'
      ? report.normalized_input.landCategory
      : null;
  const isToheoje =
    typeof report.zone_snapshot_json?.isToheoje === 'boolean'
      ? report.zone_snapshot_json.isToheoje
      : Boolean(report.normalized_input?.isToheoje);
  const toheojeScope =
    typeof report.zone_snapshot_json?.toheojeScope === 'string'
      ? report.zone_snapshot_json.toheojeScope
      : report.normalized_input?.toheojeScope ?? 'NONE';
  const hasViolationFlag = Boolean(report.normalized_input?.hasViolationFlag);

  const overallGrade = normalizeOverallGrade(report.overall_grade);

  const counts = normalizeRuleCountsTo17({
    red: report.red_count,
    orange: report.orange_count,
    yellow: report.yellow_count,
    pass: report.pass_count,
  });

  if (!report.is_unlocked) {
    const sorted = sortRuleResultsBySeverity(report.rule_results_json);
    const flagged = sorted.filter((r) => r.severity !== 'PASS');
    const lockedRuleHeadlines = flagged.map((r) => `${r.ruleId}: [잠금됨]`);
    const lockedRuleItems: LockedRulePreviewItem[] = sorted.map((r) => {
      const category = resolveLockedRuleCategory(r.ruleId);
      return {
        ruleId: r.ruleId,
        title: r.title,
        // 시안 A 페이월 보안: 공공 무료 항목만 severity 공개, 등기부 정밀·인적 항목은 'LOCKED'로 서버 마스킹
        severity: category === 'PUBLIC_FREE' ? r.severity : 'LOCKED',
        lawRef: r.lawRef,
        category,
        isHumanBlindSpot: category === 'HUMAN_BLIND_SPOT',
      };
    });
    const publicFreeCount = lockedRuleItems.filter((i) => i.category === 'PUBLIC_FREE').length;
    const registryLockedCount = lockedRuleItems.filter(
      (i) => i.category === 'REGISTRY_LOCKED'
    ).length;
    const humanBlindSpotCount = lockedRuleItems.filter(
      (i) => i.category === 'HUMAN_BLIND_SPOT'
    ).length;
    const topRule = flagged[0] ?? sorted[0] ?? null;

    return {
      reportId: report.report_id,
      isUnlocked: false,
      overallGrade,
      counts,
      tierCounts: {
        publicFree: publicFreeCount,
        registryLocked: registryLockedCount,
        humanBlindSpot: humanBlindSpotCount,
      },
      lockedRuleHeadlines:
        lockedRuleHeadlines.length > 0
          ? lockedRuleHeadlines
          : ['R01~R17: [상세 확인 잠금됨]'],
      lockedRuleItems,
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
        guName,
        dongName,
        zoneName,
        projectLaw,
        currentStage,
        rightsCutoffDate,
        buildingApprovalDate,
        exclusiveAreaM2,
        landCategory,
        isToheoje,
        toheojeScope,
        hasViolationFlag,
        lawSnapshotDate: report.law_snapshot_date,
        ruleEngineVersion: report.rule_engine_version,
        createdAt: report.created_at,
      },
    };
  }

  return {
    reportId: report.report_id,
    isUnlocked: true,
    overallGrade,
    counts,
    ruleResults: sortRuleResultsBySeverity(report.rule_results_json),
    defenseKit: report.defense_kit_json,
    zoneSnapshot: report.zone_snapshot_json,
    normalizedInput: report.normalized_input,
    humanDefenseChecklist: normalizeHumanDefenseChecklist(report.human_defense_checklist),
    meta: {
      address: report.full_address,
      unitName: report.unit_name,
      guName,
      dongName,
      zoneName,
      rightsCutoffDate,
      buildingApprovalDate,
      isToheoje,
      toheojeScope,
      hasViolationFlag,
      lawSnapshotDate: report.law_snapshot_date,
      ruleEngineVersion: report.rule_engine_version,
      unlockedAt: report.unlocked_at,
      createdAt: report.created_at,
    },
  };
}
