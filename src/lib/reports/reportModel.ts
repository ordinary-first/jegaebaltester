import type { UnlockedReportDTO } from '@/lib/reports/paywallDto';
import { evaluateCrossChecks, resolveCutoffComparisonRule } from '@/lib/rules/engine';
import { SEOUL_ORDINANCE_DATES } from '@/lib/rules/constants';
import { resolveConversionPolicy } from '@/lib/rules/policies';
import type { OverallGrade, RuleId, RuleInput, RuleResult, Severity } from '@/lib/rules/types';

export type PrecisionReportStatus =
  | 'DISQUALIFIED'
  | 'FIELD_VERIFY'
  | 'CONDITION_NOTE'
  | 'CLEAR';

export type OverallVerdictKey =
  | 'HOLD_CONTRACT'
  | 'PROCEED_AFTER_VERIFY'
  | 'PROCEED_WITH_CONDITION';

export interface TimelineComparison {
  cutoffDate: string;
  cutoffLabel: string;
  eventDate: string;
  eventLabel: string;
  deltaText: string;
  subDetail?: string;
  isExceeded: boolean;
}

export interface FactComparisonRow {
  label: string;
  propertyValue: string;
  legalStandard: string;
  verdict: string;
  status: PrecisionReportStatus;
}

export interface CriticalRiskItem {
  id: string;
  status: Exclude<PrecisionReportStatus, 'CLEAR'>;
  title: string;
  lawRef: string;
  timeline?: TimelineComparison;
  comparisonRows: FactComparisonRow[];
  plainSummary: [string, string];
  expertNote?: string;
}

export interface CrossCheckTableRow {
  item: string;
  courtValue: string;
  districtValue: string;
  status: 'MATCH' | 'DISQUALIFIED' | 'FIELD_VERIFY';
  verdictLabel: string;
  note?: string;
}

export interface AuditTableRow {
  id: string;
  area: string;
  sourceDoc: string;
  extractedValue: string;
  lawRef: string;
  status: PrecisionReportStatus;
}

export interface LieDetectorEntry {
  id: string;
  claim: string;
  factPoint: string;
  counterPoint: string;
}

export interface DefenseClauseItem {
  title: string;
  body: string;
}

export interface DistrictCallQuestion {
  no: number;
  question: string;
  checkPoint: string;
}

export interface PrecisionReportData {
  reportId: string;
  isSample: boolean;
  auditDate: string;
  address: string;
  unitName: string | null;
  guName: string;
  dongName: string;
  zoneName: string;
  projectTypeLabel: string;
  stageDetailLabel?: string;
  rightsCutoffDate: string | null;
  overallStatus: PrecisionReportStatus;
  overallVerdict: OverallVerdictKey;
  counts: {
    disqualified: number;
    fieldVerify: number;
    conditionNote: number;
    clear: number;
  };
  headlineConclusion: string;
  immediateAction: {
    title: string;
    detail: string;
    targetTab: 'kakao' | 'lie' | 'clause' | 'call';
    ctaLabel: string;
  };
  criticalItems: CriticalRiskItem[];
  crossCheckRows: CrossCheckTableRow[];
  all17Items: AuditTableRow[];
  defenseKit: {
    kakaoTones: {
      mild: string;
      standard: string;
      firm: string;
    };
    lieDetectorItems: LieDetectorEntry[];
    clauses: DefenseClauseItem[];
    districtCall: {
      deptName: string;
      intro: string;
      questions: DistrictCallQuestion[];
      closing: string;
    };
  };
  checklistItems: Array<{
    key: 'multiProperty' | 'districtCall' | 'clauseAgreed';
    label: string;
  }>;
  sellerDeclaration: {
    legalBasis: string;
    statements: string[];
  };
}

export const STATUS_META: Record<
  PrecisionReportStatus,
  {
    shortLabel: string;
    filterLabel: string;
    dotColor: string;
    pillClass: string;
    tintBoxClass: string;
    textClass: string;
  }
> = {
  DISQUALIFIED: {
    shortLabel: '입주권 탈락 사유',
    filterLabel: '탈락 사유',
    dotColor: 'bg-[#DC2626]',
    pillClass: 'border-red-200 bg-[#FEF2F2] text-[#DC2626]',
    tintBoxClass: 'border-red-200/80 bg-[#FEF2F2]',
    textClass: 'text-[#DC2626]',
  },
  FIELD_VERIFY: {
    shortLabel: '현장 확인 필수',
    filterLabel: '현장 확인',
    dotColor: 'bg-[#D97706]',
    pillClass: 'border-amber-200 bg-[#FFFBEB] text-[#B45309]',
    tintBoxClass: 'border-amber-200/80 bg-[#FFFBEB]',
    textClass: 'text-[#B45309]',
  },
  CONDITION_NOTE: {
    shortLabel: '매수 조건 유의',
    filterLabel: '조건 유의',
    dotColor: 'bg-[#64748B]',
    pillClass: 'border-[#CBD5E1] bg-[#F1F5F9] text-[#334155]',
    tintBoxClass: 'border-[#CBD5E1] bg-[#F1F5F9]',
    textClass: 'text-[#334155]',
  },
  CLEAR: {
    shortLabel: '공부 결격 없음',
    filterLabel: '공부 결격 없음',
    dotColor: 'bg-[#94A3B8]',
    pillClass: 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]',
    tintBoxClass: 'border-[#E2E8F0] bg-[#F8FAFC]',
    textClass: 'text-[#475569]',
  },
};

export const OVERALL_VERDICT_META: Record<
  OverallVerdictKey,
  {
    badge: string;
    headline: string;
    status: PrecisionReportStatus;
    dotColor: string;
    pillClass: string;
    tintBoxClass: string;
    textClass: string;
  }
> = {
  HOLD_CONTRACT: {
    badge: '계약 보류 권고',
    headline: '입주권 탈락 사유가 확인되었습니다. 가계약금 송금을 보류하세요.',
    status: 'DISQUALIFIED',
    dotColor: 'bg-[#DC2626]',
    pillClass: 'border-red-200 bg-[#FEF2F2] text-[#DC2626]',
    tintBoxClass: 'border-red-200/80 bg-[#FEF2F2]',
    textClass: 'text-[#DC2626]',
  },
  PROCEED_AFTER_VERIFY: {
    badge: '확인 후 진행 가능',
    headline:
      '집 자체에는 입주권 결격 사유가 없습니다. 집주인 다물권 등 필수 확인 항목만 통과하면 진행 가능합니다.',
    status: 'FIELD_VERIFY',
    dotColor: 'bg-[#D97706]',
    pillClass: 'border-amber-200 bg-[#FFFBEB] text-[#B45309]',
    tintBoxClass: 'border-amber-200/80 bg-[#FFFBEB]',
    textClass: 'text-[#B45309]',
  },
  PROCEED_WITH_CONDITION: {
    badge: '조건 충족 시 진행',
    headline:
      '집 자체에는 입주권 결격 사유가 없습니다. 단, 2년 실거주 등 매수 조건을 충족할 수 있을 때만 계약하세요.',
    status: 'CONDITION_NOTE',
    dotColor: 'bg-[#64748B]',
    pillClass: 'border-[#CBD5E1] bg-[#F1F5F9] text-[#334155]',
    tintBoxClass: 'border-[#CBD5E1] bg-[#F1F5F9]',
    textClass: 'text-[#334155]',
  },
};

export function resolveOverallVerdict(counts: {
  disqualified: number;
  fieldVerify: number;
  conditionNote: number;
}): OverallVerdictKey {
  if (counts.disqualified > 0) return 'HOLD_CONTRACT';
  if (counts.fieldVerify > 0) return 'PROCEED_AFTER_VERIFY';
  if (counts.conditionNote > 0) return 'PROCEED_WITH_CONDITION';
  return 'PROCEED_AFTER_VERIFY';
}

export function mapSeverityToStatus(
  severity: Severity,
  ruleId?: RuleId,
  input?: RuleInput
): PrecisionReportStatus {
  if (severity === 'RED') return 'DISQUALIFIED';
  if (severity === 'PASS') return 'CLEAR';
  if (severity === 'YELLOW') return 'CONDITION_NOTE';
  // R13/R14의 ORANGE(압류·임차권등기·구역 경계 제척·모아타운 10년 신축 제척·미검수 고시)는
  // 임의로 CONDITION_NOTE로 강등하지 않고 정직하게 FIELD_VERIFY(현장 확인 필수)를 유지한다.
  void ruleId;
  void input;
  return 'FIELD_VERIFY';
}

export function mapOverallGradeToStatus(grade: OverallGrade): PrecisionReportStatus {
  if (grade === 'RED') return 'DISQUALIFIED';
  if (grade === 'ORANGE') return 'FIELD_VERIFY';
  if (grade === 'YELLOW') return 'CONDITION_NOTE';
  return 'CLEAR';
}

export function mapOverallGradeToVerdict(grade: OverallGrade): OverallVerdictKey {
  if (grade === 'RED') return 'HOLD_CONTRACT';
  if (grade === 'YELLOW') return 'PROCEED_WITH_CONDITION';
  return 'PROCEED_AFTER_VERIFY';
}

/**
 * UI 표시 문자열에서 영문 상태 코드, 내부 룰 코드(R01~R17), 엠대시(—), 금지 문체를
 * 자연스러운 한국어로 정화한다. (엔진 내부 식별자는 건드리지 않음)
 */
export function sanitizeDisplayText(text: string): string {
  return text
    .replace(/\[?R(?:0[1-9]|1[0-7])(?:\s*[·,/]\s*R(?:0[1-9]|1[0-7]))*\s*(?:확인|적발|위험|주의)?\]?/g, '')
    .replace(/\((?:RED|ORANGE|YELLOW|PASS|R(?:0[1-9]|1[0-7])[^)]*)\)/g, '')
    .replace(/\bRED\b/g, '입주권 탈락 사유')
    .replace(/\bORANGE\b/g, '현장 확인 필수')
    .replace(/\bYELLOW\b/g, '매수 조건 유의')
    .replace(/\bPASS\b/g, '공부 결격 없음')
    .replace(/NEXT STEP/gi, '다음 단계')
    .replace(/14대/g, '17대')
    .replace(/—/g, ' · ')
    .replace(/판독하기/g, '확인하기')
    .replace(/오파싱/g, '인식 오류')
    .replace(/경우 다수/g, '사례가 적지 않습니다')
    .replace(/뒤집지 못함/g, '번복하기 어렵습니다')
    .replace(/[🔴🟠🟡🔵🟢📍🏷️📅🛡️👉]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function buildKakaoMessagesForReport(params: {
  fullAddress: string;
  unitName: string | null;
  guName: string;
  zoneName: string;
  rightsCutoffDate?: string | null;
}) {
  const addrWithUnit = `${params.fullAddress}${params.unitName ? ` ${params.unitName}` : ''}`;
  const gu = params.guName || '관할 자치구';
  const zone = params.zoneName || '해당 구역';
  const cutoffClause = params.rightsCutoffDate
    ? ` 권리산정기준일(${params.rightsCutoffDate}) 확인과 함께`
    : '';

  const zoneSubject = zone.endsWith('구역') ? `${zone}은` : `${zone} 구역은`;

  return {
    mild: `소장님, 오늘 본 [${addrWithUnit}] 매물이 마음에 들어 긍정적으로 검토하고 있습니다. 재개발 매수는 처음이라 기본 확인 절차를 밟고 있는데,${cutoffClause} 혹시 매도인분과 배우자·동일 세대원분이 ${zone} 안에 다른 주택이나 토지 없이 1채만 보유 중이신 게 맞을까요? 계약 시 ${gu} 지방세 세목별 과세증명서(재산세)와 안전 특약만 함께 확인하면 빠르게 진행하고 싶습니다.`,
    standard: `소장님, 계약 준비 감사드립니다. ${zoneSubject} 권리산정기준일과 매도인 다물권 여부에 따라 단독 입주권이 제한될 수 있어 계약 전 서류 확인을 꼭 진행하려고 합니다. 계약 당일 매도인분과 배우자분 기준으로 1) ${gu} 지방세 세목별 과세증명서(재산세), 2) 주민등록등본, 3) 가족관계증명서 확인과 매도인 사실확인서 날인이 가능할지 미리 여쭤봐 주실 수 있을까요?`,
    firm: `소장님, 매도인분 말씀을 믿지만 추후 구청·조합 확인 과정에서 기준일 위반이나 다물권 합산이 드러나면 중개사고로 이어질 수 있습니다. [${addrWithUnit}] 매물은 ${gu} 재산세 과세증명서 확인과 단독 분양자격 미부여 시 계약 해제·전액 반환 특약이 계약서에 반영되어야 계약금 송금이 가능합니다. 이 조건이 어렵다면 아쉽지만 본 매물은 보류하겠습니다.`,
  };
}

export function buildLieDetectorItems(params: {
  guName: string;
  zoneName: string;
  rightsCutoffDate: string | null;
}): LieDetectorEntry[] {
  const gu = params.guName || '관할 자치구';
  const cutoff = params.rightsCutoffDate ?? '구역 고시 기준일';

  return [
    {
      id: 'lie-1',
      claim: '“나중에 조합이 생기면 소급해서 다 구제해 줍니다. 걱정 마세요.”',
      factPoint: `도시정비법 제77조와 서울시보 고시로 확정된 권리산정기준일(${cutoff}) 이후 착공·분할된 신축은 조합 총회 결의로도 단독 분양자격을 임의로 부여할 수 없습니다.`,
      counterPoint: `“조합이 아니라 ${gu}청 주거정비과 유권해석 기준이라서요. 구청 담당자 확인과 분양자격 미부여 시 계약 해제 특약을 넣고 진행하겠습니다.”`,
    },
    {
      id: 'lie-2',
      claim: '“원래 재개발 매매할 때 이런 까다로운 특약은 아무도 안 넣습니다.”',
      factPoint:
        '단독 입주권 결격 사유가 실제로 없다면 매도인이 해제 특약을 거부할 이유가 없습니다. 특약 거부는 분쟁 발생 시 손실을 매수자에게 전가하는 결과로 이어집니다.',
      counterPoint:
        '“문제가 없는 매물이라면 매도인분께도 부담이 없는 확인 조항입니다. 소장님과 매수자 모두를 보호하는 표준 안전 특약이니 꼭 반영 부탁드립니다.”',
    },
    {
      id: 'lie-3',
      claim: '“집주인 다른 집 있는지까지 서류로 왜 떼나요? 말로 1채라고 했습니다.”',
      factPoint:
        '등기부등본에는 해당 물건만 나오므로 매도인·배우자·동일 세대원의 구역 내 추가 주택 보유 여부는 지방세 과세증명서 없이는 매수자가 확인할 방법이 없습니다.',
      counterPoint:
        '“구두 확인만으로는 향후 합산 분양 사고 시 책임을 입증할 수 없습니다. 정부24에서 1분이면 발급되는 재산세 과세증명서와 도시정비법 제122조 확인서만 부탁드립니다.”',
    },
    {
      id: 'lie-4',
      claim: '“오늘 가계약금부터 1,000만 원 넣으셔야 다른 손님한테 안 넘어갑니다.”',
      factPoint:
        '가계약금 송금 시점에 해제 조건을 문자로 명시하지 않으면, 기준일 충돌이나 다물권 사유가 뒤늦게 드러나도 계약금을 돌려받기 어렵습니다.',
      counterPoint:
        '“가계약금 입금 전 문자에 구청 기준일 확인 및 매도인 1물건 확인 불충족 시 전액 반환 조건을 먼저 남겨주시면 바로 검토하겠습니다.”',
    },
  ];
}

const RULE_META_MAP: Record<
  RuleId,
  { area: string; sourceDoc: string; defaultClearValue: string; defaultLawRef: string }
> = {
  R01: {
    area: '사업별 법정 기준 시점 대조 (착공·허가·준공·등기)',
    sourceDoc: '건축물대장·등기부·서울시보',
    defaultClearValue: '기준일 이전 착공·등기 확인',
    defaultLawRef: '도시정비법 제77조 · 서울시보 고시',
  },
  R02: {
    area: '다가구→다세대 전환일 대조',
    sourceDoc: '건축물대장·등기부 표제부',
    defaultClearValue: '다가구→다세대 전환 이력 없음',
    defaultLawRef: '서울시 도시정비조례 부칙',
  },
  R03: {
    area: '도심공공주택복합 우선공급기준일 (취득일)',
    sourceDoc: '등기부 갑구·국토부 고시',
    defaultClearValue: '해당 사업유형 비대상',
    defaultLawRef: '공공주택특별법 제40조의10',
  },
  R04: {
    area: '필지 분할 등기일 및 사도(도로) 지분 여부',
    sourceDoc: '토지대장·등기부 표제부',
    defaultClearValue: '지목 대지 · 기준일 이후 분할 없음',
    defaultLawRef: '도시정비법 제77조 · 부동산거래신고법',
  },
  R05: {
    area: '투기과열지구 조합원 지위 양도 제한',
    sourceDoc: '등기부 갑구·구역 추진단계',
    defaultClearValue: '양도 제한 단계 미해당 또는 예외 충족',
    defaultLawRef: '도시정비법 제39조 제2항',
  },
  R06: {
    area: '매도인 다물권·세대 합산 여부',
    sourceDoc: '매도인 확인·과세증명서 대조',
    defaultClearValue: '공부상 다물권 정황 없음 (2단계 확인서 필수)',
    defaultLawRef: '도시정비법 제39조 제1항 제3호',
  },
  R07: {
    area: '투기과열지구 5년 재당첨 제한',
    sourceDoc: '매수자 체크리스트 대조',
    defaultClearValue: '최근 5년 내 재당첨 이력 없음',
    defaultLawRef: '도시정비법 제72조 제6항',
  },
  R08: {
    area: '근린생활시설 불법 주거 여부',
    sourceDoc: '건축물대장 전유부',
    defaultClearValue: '용도: 공동주택(다세대) 정상 표기',
    defaultLawRef: '서울시 도시정비조례 제36조',
  },
  R09: {
    area: '과소필지(30~90㎡) 분양 기준',
    sourceDoc: '토지대장·등기부 표제부',
    defaultClearValue: '주거용 건축물 보유 · 과소필지 비대상',
    defaultLawRef: '서울시 도시정비조례 제36조',
  },
  R10: {
    area: '공유지분 양도제한 및 대표 조합원',
    sourceDoc: '등기부 갑구 소유권 지분',
    defaultClearValue: '단독 소유 또는 부부 공동명의 확인',
    defaultLawRef: '도시정비법 제39조 제1항 제1호',
  },
  R11: {
    area: '무허가건축물 기준일 대조',
    sourceDoc: '건축물대장·무허가확인원',
    defaultClearValue: '적법 허가 건축물 확인',
    defaultLawRef: '서울시 도시정비조례 부칙',
  },
  R12: {
    area: '위반건축물 등재 여부',
    sourceDoc: '건축물대장 표제부',
    defaultClearValue: '위반건축물 표기 없음',
    defaultLawRef: '건축법 제79조 · 시중은행 여신규정',
  },
  R13: {
    area: '등기부 갑·을구 권리제한·임차권 이력',
    sourceDoc: '등기부등본 갑구·을구(말소 포함)',
    defaultClearValue: '압류·가압류·임차권 이력 없음',
    defaultLawRef: '민법 · 주택임대차보호법',
  },
  R14: {
    area: '토지거래허가구역·구역 경계·최상층 점검',
    sourceDoc: '서울시 고시·건축물대장',
    defaultClearValue: '구역 경계·토허제 충돌 없음',
    defaultLawRef: '부동산거래신고법 제11조',
  },
  R15: {
    area: '토지·건축물 소유자 분리 취득 여부',
    sourceDoc: '토지등기부·건물등기부',
    defaultClearValue: '토지·건물 소유자 일치 확인',
    defaultLawRef: '도시정비법 제77조 제1항 제3호',
  },
  R16: {
    area: '재정비촉진지구 존치구역 합산 여부',
    sourceDoc: '서울시 재정비촉진계획 고시',
    defaultClearValue: '존치구역 합산 제한 비대상',
    defaultLawRef: '도시재정비촉진법 제33조',
  },
  R17: {
    area: '조합원 분양신청 및 구역 추진 현황',
    sourceDoc: '서울시보 고시·추진단계',
    defaultClearValue: '공식 구역 등재·추진 현황 확인',
    defaultLawRef: '도시정비법 제72조 · 제73조',
  },
};

const ALL_RULE_IDS: RuleId[] = [
  'R01', 'R02', 'R03', 'R04', 'R05', 'R06', 'R07', 'R08', 'R09',
  'R10', 'R11', 'R12', 'R13', 'R14', 'R15', 'R16', 'R17',
];

const PROJECT_LAW_LABEL: Record<string, string> = {
  URBAN_REDEV: '재개발 정비사업',
  MOA_TOWN: '모아타운 소규모정비',
  PUBLIC_COMPLEX: '도심공공주택복합',
  PRIVATE_COMPLEX: '도심복합개발',
  PROMOTION_DISTRICT: '재정비촉진지구',
  NON_REDEV: '비정비사업 (조합 입주권 비대상)',
};

function calcDaysDiff(cutoffIso: string, eventIso: string): number | null {
  const c = Date.parse(cutoffIso);
  const e = Date.parse(eventIso);
  if (Number.isNaN(c) || Number.isNaN(e)) return null;
  return Math.round((e - c) / (1000 * 60 * 60 * 24));
}

function formatDotDate(iso: string | null | undefined): string {
  if (!iso) return '미확인';
  return iso.slice(0, 10).replace(/-/g, '.');
}

function extractValueForRule(rule: RuleResult, input: RuleInput): string {
  // 사업유형·패턴별 실제 법정 기준 시점(SSOT resolveCutoffComparisonRule) 우선 표기
  if (rule.ruleId === 'R01') {
    const ruleSpec = resolveCutoffComparisonRule(input);
    const isStartExemption = ruleSpec.mode === 'CONSTRUCTION_START_EXEMPTION';
    const primary = isStartExemption
      ? input.constructionStartDate
        ? { label: '착공신고일', iso: input.constructionStartDate }
        : input.preservationRegDate
          ? { label: '소유권보존등기일', iso: input.preservationRegDate }
          : input.approvalDate
            ? { label: '사용승인일', iso: input.approvalDate }
            : input.permitDate
              ? { label: '건축허가일', iso: input.permitDate }
              : null
      : input.preservationRegDate
        ? { label: '소유권보존등기일', iso: input.preservationRegDate }
        : input.approvalDate
          ? { label: '사용승인일', iso: input.approvalDate }
          : input.constructionStartDate
            ? { label: '착공신고일', iso: input.constructionStartDate }
            : input.permitDate
              ? { label: '건축허가일', iso: input.permitDate }
              : null;

    if (input.rightsCutoffDate && primary) {
      const diff = calcDaysDiff(input.rightsCutoffDate, primary.iso);
      const approvalSuffix =
        primary.label !== '사용승인일' && input.approvalDate
          ? ` (준공 ${formatDotDate(input.approvalDate)})`
          : '';
      if (diff !== null && diff > 0) {
        return `이 집 ${primary.label} ${formatDotDate(primary.iso)}${approvalSuffix} · +${diff}일 초과`;
      }
      if (diff === 0) {
        return `이 집 ${primary.label} ${formatDotDate(primary.iso)}${approvalSuffix} (기준일 당일 · 확인 필요)`;
      }
      return `이 집 ${primary.label} ${formatDotDate(primary.iso)}${approvalSuffix} (기준일 이전)`;
    }
    if (!input.rightsCutoffDate) return '구역 권리산정기준일 미고시 상태';
  }
  if (rule.ruleId === 'R02' && input.conversionDate) {
    return `이 집 다세대 전환일 ${formatDotDate(input.conversionDate)}`;
  }
  if (rule.ruleId === 'R03' && input.currentOwnerAcquiredDate) {
    return `이 집 소유권 취득일 ${formatDotDate(input.currentOwnerAcquiredDate)}`;
  }
  if (rule.ruleId === 'R04' && input.landSplitDates.length > 0) {
    const latestSplit = [...input.landSplitDates].sort().at(-1) ?? input.landSplitDates[0];
    return `이 집 토지 분할일 ${formatDotDate(latestSplit)}`;
  }
  if (rule.ruleId === 'R08') {
    if (input.exclusiveUsage === 'NEIGHBORHOOD_FACILITY') {
      return '용도: 근린생활시설 표기 감지';
    }
    if (input.exclusiveUsage === 'OFFICETEL') {
      return '용도: 업무시설(오피스텔) 표기 감지';
    }
    if (input.exclusiveUsage === 'LAND_ONLY') {
      return '토지 단독(나대지) · 과소필지 항목 대조';
    }
    if (input.exclusiveUsage === 'OTHER') {
      return '용도: 비주거·미분류 건축물 확인 필요';
    }
    return '용도: 주거용 건축물 정상 표기';
  }
  if (rule.ruleId === 'R12') {
    return input.hasViolationFlag ? '건축물대장 위반건축물 등재' : '위반건축물 표기 없음';
  }
  if (rule.ruleId === 'R13') {
    if (input.activeEncumbrances.length > 0) {
      return `말소되지 않은 권리제한 ${input.activeEncumbrances.length}건`;
    }
    if (input.pastLeaseOrderCount > 0) {
      return `과거 임차권등기명령 말소 이력 ${input.pastLeaseOrderCount}건`;
    }
    return '권리제한 및 임차권 이력 없음';
  }
  if (rule.ruleId === 'R14') {
    if (input.isToheoje) {
      return input.toheojeScope === 'ALL'
        ? `전면 토지거래허가구역 (실거주 2년${input.toheojeUntil ? ` · ~${formatDotDate(input.toheojeUntil)}` : ' · 만료일 최신 고시 확인 필요'})`
        : '사도(도로) 토지거래허가 대상';
    }
    return '전면 토허제 미지정 · 구역 경계 확인';
  }
  if (rule.severity === 'PASS') {
    return RULE_META_MAP[rule.ruleId].defaultClearValue;
  }
  const clean = sanitizeDisplayText(rule.summary);
  return clean.length > 48 ? `${clean.slice(0, 48)}...` : clean;
}

function buildComparisonRowsForRule(rule: RuleResult, input: RuleInput): FactComparisonRow[] {
  const status = mapSeverityToStatus(rule.severity, rule.ruleId, input);

  if (rule.ruleId === 'R01') {
    const cutoffText = formatDotDate(input.rightsCutoffDate);
    const ruleSpec = resolveCutoffComparisonRule(input);
    const isStartExemption = ruleSpec.mode === 'CONSTRUCTION_START_EXEMPTION';
    const startDiff =
      input.rightsCutoffDate && input.constructionStartDate
        ? calcDaysDiff(input.rightsCutoffDate, input.constructionStartDate)
        : null;
    const isLegacyMoaStartSaved =
      isStartExemption && startDiff !== null && startDiff <= 0;

    const rows: FactComparisonRow[] = [];
    if (input.permitDate) {
      const diff = input.rightsCutoffDate ? calcDaysDiff(input.rightsCutoffDate, input.permitDate) : null;
      rows.push({
        label: '건축허가일',
        propertyValue: formatDotDate(input.permitDate),
        legalStandard: `${cutoffText} 이전 허가`,
        verdict:
          diff !== null && diff > 0
            ? `+${diff}일 초과`
            : diff === 0
              ? '기준일 당일 (확인 필요)'
              : '기준일 이전',
        status:
          diff !== null && diff > 0
            ? 'DISQUALIFIED'
            : diff === 0
              ? 'FIELD_VERIFY'
              : 'CLEAR',
      });
    }
    if (input.constructionStartDate) {
      rows.push({
        label: isStartExemption ? '착공신고일 (기존 모아타운 예외 기준)' : '착공신고일',
        propertyValue: formatDotDate(input.constructionStartDate),
        legalStandard: `${cutoffText} 이전 착공`,
        verdict:
          startDiff !== null && startDiff > 0
            ? `+${startDiff}일 초과`
            : startDiff === 0
              ? '기준일 당일 (확인 필요)'
              : '기준일 이전',
        status:
          startDiff !== null && startDiff > 0
            ? 'DISQUALIFIED'
            : startDiff === 0
              ? 'FIELD_VERIFY'
              : 'CLEAR',
      });
    }
    if (input.approvalDate) {
      const diff =
        input.rightsCutoffDate ? calcDaysDiff(input.rightsCutoffDate, input.approvalDate) : null;
      const exceeded = diff !== null && diff > 0;
      const sameDay = diff === 0;
      rows.push({
        label: '사용승인일 (준공)',
        propertyValue: formatDotDate(input.approvalDate),
        legalStandard: isLegacyMoaStartSaved
          ? '조합설립인가 전 소유권 확보 확인'
          : `${cutoffText} 이전 준공`,
        verdict: exceeded
          ? isLegacyMoaStartSaved
            ? `+${diff}일 (착공 예외 확인)`
            : `+${diff}일 초과`
          : sameDay
            ? '기준일 당일 (확인 필요)'
            : '기준일 이전',
        status: exceeded
          ? isLegacyMoaStartSaved
            ? 'FIELD_VERIFY'
            : 'DISQUALIFIED'
          : sameDay
            ? 'FIELD_VERIFY'
            : 'CLEAR',
      });
    }
    if (input.preservationRegDate) {
      const diff =
        input.rightsCutoffDate ? calcDaysDiff(input.rightsCutoffDate, input.preservationRegDate) : null;
      const exceeded = diff !== null && diff > 0;
      const sameDay = diff === 0;
      rows.push({
        label: isStartExemption
          ? '소유권보존등기일'
          : ruleSpec.isNewMoaReform
            ? '소유권보존등기 접수일 (2026.10 강화 기준)'
            : '소유권보존등기일 (법정 기준)',
        propertyValue: formatDotDate(input.preservationRegDate),
        legalStandard: isLegacyMoaStartSaved
          ? '조합설립인가 전 소유권 확보 확인'
          : `${cutoffText} 이전 보존등기`,
        verdict: exceeded
          ? isLegacyMoaStartSaved
            ? `+${diff}일 (조합인가 전 확보 확인)`
            : `+${diff}일 초과`
          : sameDay
            ? '기준일 당일 (확인 필요)'
            : '기준일 이전',
        status: exceeded
          ? isLegacyMoaStartSaved
            ? 'FIELD_VERIFY'
            : 'DISQUALIFIED'
          : sameDay
            ? 'FIELD_VERIFY'
            : 'CLEAR',
      });
    }
    if (rows.length > 0) return rows;
  }

  return [
    {
      label: RULE_META_MAP[rule.ruleId].area,
      propertyValue: extractValueForRule(rule, input),
      legalStandard: sanitizeDisplayText(rule.lawRef),
      verdict: STATUS_META[status].shortLabel,
      status,
    },
  ];
}

export function buildTimelineForRule(
  rule: RuleResult,
  input: RuleInput
): TimelineComparison | undefined {
  // 사업유형·고시 시점별 실제 법정 기준 시점 매핑 (엔진 resolveCutoffComparisonRule과 100% 동기화)
  if (rule.ruleId === 'R01' && input.rightsCutoffDate) {
    const ruleSpec = resolveCutoffComparisonRule(input);
    const isStartExemption = ruleSpec.mode === 'CONSTRUCTION_START_EXEMPTION';

    type CandidateEvent = { iso: string; label: string };
    const orderedCandidates: CandidateEvent[] = isStartExemption
      ? [
          ...(input.constructionStartDate
            ? [{ iso: input.constructionStartDate, label: '이 집 법정 예외 기준 시점 (착공신고일)' }]
            : []),
          ...(input.preservationRegDate
            ? [{ iso: input.preservationRegDate, label: '이 집 소유권보존등기일' }]
            : []),
          ...(input.approvalDate
            ? [{ iso: input.approvalDate, label: '이 집 사용승인일' }]
            : []),
          ...(input.permitDate
            ? [{ iso: input.permitDate, label: '이 집 건축허가일' }]
            : []),
        ]
      : [
          ...(input.preservationRegDate
            ? [
                {
                  iso: input.preservationRegDate,
                  label: ruleSpec.isNewMoaReform
                    ? '이 집 법정 기준 시점 (소유권보존등기 접수일 · 2026.10 강화)'
                    : '이 집 법정 기준 시점 (소유권보존등기일)',
                },
              ]
            : []),
          ...(input.approvalDate
            ? [{ iso: input.approvalDate, label: '이 집 기준 비교 시점 (사용승인일)' }]
            : []),
          ...(input.constructionStartDate
            ? [{ iso: input.constructionStartDate, label: '이 집 착공신고일' }]
            : []),
          ...(input.permitDate
            ? [{ iso: input.permitDate, label: '이 집 건축허가일' }]
            : []),
        ];

    if (orderedCandidates.length === 0) return undefined;

    // 엔진이 RED를 판정했는데 1순위 후보가 기준일 이하인 모순 방지 (실제 초과 시점 자동 우선 선택)
    let picked = orderedCandidates[0]!;
    if (rule.severity === 'RED') {
      const pickedDiff = calcDaysDiff(input.rightsCutoffDate, picked.iso);
      if (pickedDiff === null || pickedDiff <= 0) {
        const exceeding = orderedCandidates.find((c) => {
          const d = calcDaysDiff(input.rightsCutoffDate!, c.iso);
          return d !== null && d > 0;
        });
        if (exceeding) picked = exceeding;
      }
    }

    const diff = calcDaysDiff(input.rightsCutoffDate, picked.iso);
    if (diff === null) return undefined;

    const detailParts: string[] = [];
    if (input.constructionStartDate) {
      const d = calcDaysDiff(input.rightsCutoffDate, input.constructionStartDate);
      detailParts.push(
        d !== null && d > 0
          ? `착공 ${formatDotDate(input.constructionStartDate)} (+${d}일)`
          : `착공 ${formatDotDate(input.constructionStartDate)}`
      );
    }
    if (input.approvalDate) {
      const d = calcDaysDiff(input.rightsCutoffDate, input.approvalDate);
      detailParts.push(
        d !== null && d > 0
          ? `준공 ${formatDotDate(input.approvalDate)} (+${d}일)`
          : `준공 ${formatDotDate(input.approvalDate)}`
      );
    }
    if (input.preservationRegDate && picked.iso !== input.preservationRegDate) {
      const d = calcDaysDiff(input.rightsCutoffDate, input.preservationRegDate);
      detailParts.push(
        d !== null && d > 0
          ? `보존등기 ${formatDotDate(input.preservationRegDate)} (+${d}일)`
          : `보존등기 ${formatDotDate(input.preservationRegDate)}`
      );
    }

    return {
      cutoffDate: formatDotDate(input.rightsCutoffDate),
      cutoffLabel: isStartExemption
        ? '입주권 마지노선 (기존 모아타운 기준일)'
        : '입주권 마지노선 (권리산정기준일)',
      eventDate: formatDotDate(picked.iso),
      eventLabel: picked.label,
      deltaText: diff > 0 ? `+${diff}일 초과` : diff === 0 ? '기준일 당일' : `${Math.abs(diff)}일 이전`,
      subDetail: detailParts.length > 0 ? detailParts.join(' · ') : undefined,
      isExceeded: diff > 0,
    };
  }

  if (rule.ruleId === 'R02' && input.conversionDate) {
    const convPolicy = resolveConversionPolicy({
      projectLaw: input.projectLaw,
      rightsCutoffDate: input.rightsCutoffDate,
      isPre20100716OrdinanceZone: input.isPre20100716OrdinanceZone,
    });
    const cutoffIso = convPolicy.effectiveCutoffDate;
    if (!cutoffIso) return undefined;
    const diff = calcDaysDiff(cutoffIso, input.conversionDate);
    if (diff === null) return undefined;
    return {
      cutoffDate: formatDotDate(cutoffIso),
      cutoffLabel: convPolicy.usesLegacy2003Cutoff
        ? '다가구→다세대 전환 마지노선 (구 조례)'
        : '다가구→다세대 전환 마지노선 (권리산정기준일)',
      eventDate: formatDotDate(input.conversionDate),
      eventLabel: '이 집 다세대 전환일',
      deltaText: diff > 0 ? `+${diff}일 초과` : diff === 0 ? '기준일 당일' : `${Math.abs(diff)}일 이전`,
      isExceeded: diff > 0,
    };
  }

  if (rule.ruleId === 'R03' && input.currentOwnerAcquiredDate) {
    const cutoffIso = input.rightsCutoffDate ?? SEOUL_ORDINANCE_DATES.PUBLIC_COMPLEX_DEFAULT;
    const diff = calcDaysDiff(cutoffIso, input.currentOwnerAcquiredDate);
    if (diff === null) return undefined;
    return {
      cutoffDate: formatDotDate(cutoffIso),
      cutoffLabel: '도심복합 우선공급기준일',
      eventDate: formatDotDate(input.currentOwnerAcquiredDate),
      eventLabel: '이 집 소유권 취득일',
      deltaText: diff > 0 ? `+${diff}일 초과` : diff === 0 ? '기준일 당일' : `${Math.abs(diff)}일 이전`,
      isExceeded: diff > 0,
    };
  }

  if (rule.ruleId === 'R04' && input.landSplitDates.length > 0 && input.rightsCutoffDate) {
    const latestSplit = [...input.landSplitDates].sort().at(-1);
    if (!latestSplit) return undefined;
    const diff = calcDaysDiff(input.rightsCutoffDate, latestSplit);
    if (diff === null) return undefined;
    return {
      cutoffDate: formatDotDate(input.rightsCutoffDate),
      cutoffLabel: '필지 분할 마지노선 (기준일)',
      eventDate: formatDotDate(latestSplit),
      eventLabel: '이 집 토지 분할일',
      deltaText: diff > 0 ? `+${diff}일 초과` : `${Math.abs(diff)}일 이전`,
      isExceeded: diff > 0,
    };
  }

  return undefined;
}

/**
 * 실제 결제 완료된 UnlockedReportDTO를 공용 5단 정밀 리포트 데이터 모델로 변환한다.
 */
export function adaptUnlockedReportToPrecisionData(dto: UnlockedReportDTO): PrecisionReportData {
  const input = dto.normalizedInput;

  const ruleMap = new Map<RuleId, RuleResult>();
  for (const r of dto.ruleResults) {
    ruleMap.set(r.ruleId, r);
  }

  // 17개 고정 항목 생성
  const all17Items: AuditTableRow[] = ALL_RULE_IDS.map((ruleId) => {
    const found = ruleMap.get(ruleId);
    const meta = RULE_META_MAP[ruleId];
    if (!found) {
      return {
        id: ruleId,
        area: meta.area,
        sourceDoc: meta.sourceDoc,
        extractedValue: meta.defaultClearValue,
        lawRef: meta.defaultLawRef,
        status: 'CLEAR',
      };
    }
    return {
      id: ruleId,
      area: meta.area,
      sourceDoc: meta.sourceDoc,
      extractedValue: extractValueForRule(found, input),
      lawRef: sanitizeDisplayText(found.lawRef || meta.defaultLawRef),
      status: mapSeverityToStatus(found.severity, found.ruleId, input),
    };
  });

  const disqualifiedCount = all17Items.filter((item) => item.status === 'DISQUALIFIED').length;
  const fieldVerifyCount = all17Items.filter((item) => item.status === 'FIELD_VERIFY').length;
  const conditionNoteCount = all17Items.filter((item) => item.status === 'CONDITION_NOTE').length;
  const clearCount =
    all17Items.length - disqualifiedCount - fieldVerifyCount - conditionNoteCount;

  const overallVerdict = resolveOverallVerdict({
    disqualified: disqualifiedCount,
    fieldVerify: fieldVerifyCount,
    conditionNote: conditionNoteCount,
  });
  const verdictMeta = OVERALL_VERDICT_META[overallVerdict];
  const overallStatus = verdictMeta.status;

  // 2단 치명 리스크 카드 (입주권 탈락 사유 → 현장 확인 필수 → 매수 조건 유의 순서)
  const statusOrder: Record<PrecisionReportStatus, number> = {
    DISQUALIFIED: 0,
    FIELD_VERIFY: 1,
    CONDITION_NOTE: 2,
    CLEAR: 3,
  };

  const flaggedRules = dto.ruleResults
    .filter((r) => r.severity !== 'PASS')
    .sort((a, b) => {
      const sa = mapSeverityToStatus(a.severity, a.ruleId, input);
      const sb = mapSeverityToStatus(b.severity, b.ruleId, input);
      return statusOrder[sa] - statusOrder[sb];
    });

  const criticalItems: CriticalRiskItem[] = flaggedRules.map((rule) => {
    const mapped = mapSeverityToStatus(rule.severity, rule.ruleId, input);
    const status: Exclude<PrecisionReportStatus, 'CLEAR'> =
      mapped === 'CLEAR' ? 'FIELD_VERIFY' : mapped;
    const meta = RULE_META_MAP[rule.ruleId];
    return {
      id: rule.ruleId,
      status,
      title: meta.area,
      lawRef: sanitizeDisplayText(rule.lawRef || meta.defaultLawRef),
      timeline: buildTimelineForRule(rule, input),
      comparisonRows: buildComparisonRowsForRule(rule, input),
      plainSummary: [
        sanitizeDisplayText(rule.summary),
        sanitizeDisplayText(rule.actionGuide),
      ],
    };
  });

  const headlineConclusion = verdictMeta.headline;
  const topDisqualifiedRule = flaggedRules.find(
    (r) => mapSeverityToStatus(r.severity, r.ruleId, input) === 'DISQUALIFIED'
  );
  const topDisqualifiedId = topDisqualifiedRule?.ruleId;

  const immediateAction =
    overallVerdict === 'HOLD_CONTRACT'
      ? input.projectLaw === 'NON_REDEV'
        ? {
            title: '가계약금 송금을 중단하고 관할 구청 도시계획과에서 입주권 부여 사업인지 확인하세요',
            detail: `${dto.meta.guName}청 담당 부서에 지번을 불러주고 일반 재개발·모아타운이 아닌 비정비사업 구역인지 먼저 확인해야 합니다.`,
            targetTab: 'call' as const,
            ctaLabel: '구청 30초 대본 바로 보기 ↓',
          }
        : topDisqualifiedId === 'R03'
          ? {
              title: '가계약금 송금을 보류하고 우선공급기준일 이전 취득·예외 승계 가능 여부부터 확인하세요',
              detail: `도심 공공주택 복합사업은 구축 매매도 현금청산 대상일 수 있으므로, LH·${dto.meta.guName}청에 무주택 1세대 1주택 등 예외 승계 요건을 확인해야 합니다.`,
              targetTab: 'call' as const,
              ctaLabel: '구청 30초 대본 바로 보기 ↓',
            }
          : topDisqualifiedId === 'R06'
            ? {
                title: '가계약금 송금을 보류하고 집주인·배우자의 재산세 과세증명서부터 확인하세요',
                detail: '집주인이 같은 구역에 집을 여러 채 갖고 있으면 새 아파트 입주권이 1장만 나오므로, 과세물건지 1줄 여부와 해제 특약을 먼저 확인해야 합니다.',
                targetTab: 'kakao' as const,
                ctaLabel: '중개사 카톡 바로 보기 ↓',
              }
            : topDisqualifiedId === 'R08'
              ? {
                  title: '가계약금 송금을 보류하고 관할 구청 주거정비과에 근린생활시설 분양자격부터 확인하세요',
                  detail: `건축물대장상 비주거(근생) 표기는 원칙적 현금청산 대상이므로 ${dto.meta.guName}청에 예외 인정 여부를 30초 통화로 확인해야 합니다.`,
                  targetTab: 'call' as const,
                  ctaLabel: '구청 30초 대본 바로 보기 ↓',
                }
              : {
                  title: '가계약금 송금을 보류하고 관할 구청 주거정비과에 예외 해당 여부부터 확인하세요',
                  detail: `${dto.meta.guName}청 주거정비과에 지번을 불러주고 권리산정기준일 예외 또는 분양자격 유권해석을 30초 통화로 확인해야 합니다.`,
                  targetTab: 'call' as const,
                  ctaLabel: '구청 30초 대본 바로 보기 ↓',
                }
      : overallVerdict === 'PROCEED_WITH_CONDITION'
        ? {
            title: '2년 실거주 등 매수 조건 충족 여부를 확인한 뒤 계약서 방어 특약을 반영하세요',
            detail: '집 자체의 공부상 결격은 없으나 매수 조건 미충족 시 토지거래 불허가나 계약금 분쟁이 발생할 수 있습니다.',
            targetTab: 'clause' as const,
            ctaLabel: '방어 특약 바로 보기 ↓',
          }
        : {
            title: '중개사에게 매도인 지방세 과세증명서 확인 요청 카톡을 보내세요',
            detail: '집주인이 같은 구역에 집을 여러 채 갖고 있으면 입주권이 1장만 나오며 등기부에는 안 나오므로, 계약 전 재산세 과세증명서(과세물건지 1줄)를 확인해야 합니다.',
            targetTab: 'kakao' as const,
            ctaLabel: '중개사 카톡 바로 보기 ↓',
          };

  const kakaoTones = buildKakaoMessagesForReport({
    fullAddress: dto.meta.address,
    unitName: dto.meta.unitName,
    guName: dto.meta.guName,
    zoneName: dto.meta.zoneName,
    rightsCutoffDate: dto.meta.rightsCutoffDate,
  });

  const lieDetectorItems = buildLieDetectorItems({
    guName: dto.meta.guName,
    zoneName: dto.meta.zoneName,
    rightsCutoffDate: dto.meta.rightsCutoffDate,
  });

  const clauses: DefenseClauseItem[] = (dto.defenseKit?.contractClauses ?? []).map((c) => ({
    title: sanitizeDisplayText(c.title),
    body: sanitizeDisplayText(c.body),
  }));

  const rawSteps = dto.defenseKit?.districtOfficeScript?.scriptSteps ?? [];
  const questions: DistrictCallQuestion[] =
    rawSteps.length >= 3
      ? rawSteps.slice(1, 4).map((step, i) => ({
          no: i + 1,
          question: sanitizeDisplayText(step),
          checkPoint: '담당자에게 예/아니오로 명확히 답변을 받아 메모하세요.',
        }))
      : [
          {
            no: 1,
            question: `${dto.meta.address} ${dto.meta.unitName ?? ''} 지번이 ${dto.meta.zoneName} 구역계에 온전히 포함되고 권리산정기준일(${dto.meta.rightsCutoffDate ?? '고시 기준'}) 위반 소지가 없는지 확인 부탁드립니다.`,
            checkPoint: '구역 포함 여부와 기준일 충돌 여부 확답 받기',
          },
          {
            no: 2,
            question: '건축허가·착공·사용승인·보존등기 시점 기준으로 단독 조합원 분양자격 예외 사유에 해당하는지 안내 부탁드립니다.',
            checkPoint: '예외 인정 근거 조항 및 필요 증빙 확인',
          },
          {
            no: 3,
            question: '최근 구역계 변경, 행위제한, 토지거래허가 또는 행정소송 등 변동 사항이 있는지 확인 부탁드립니다.',
            checkPoint: '담당 부서명과 통화 일시 메모 보관',
          },
        ];

  const projectLawKey =
    typeof dto.zoneSnapshot?.projectLaw === 'string' ? dto.zoneSnapshot.projectLaw : 'URBAN_REDEV';

  const crossCheckRows: CrossCheckTableRow[] = evaluateCrossChecks(input).map((xc) => {
    const labelMap: Record<string, string> = {
      X01: '전유부 용도',
      X02: '위반건축물 표기',
      X03: '전유면적',
      X04: '대장 변동사항 · 원본 확인',
    };
    const status: CrossCheckTableRow['status'] =
      xc.severity === 'RED'
        ? 'DISQUALIFIED'
        : xc.severity === 'ORANGE' || xc.severity === 'YELLOW'
          ? 'FIELD_VERIFY'
          : 'MATCH';
    const verdictLabel =
      status === 'DISQUALIFIED'
        ? '입주권 탈락 사유'
        : status === 'FIELD_VERIFY'
          ? '현장 확인 필수'
          : '일치';

    return {
      item: labelMap[xc.code] ?? xc.title,
      courtValue: xc.courtValue,
      districtValue: xc.districtValue,
      status,
      verdictLabel,
      note: status !== 'MATCH' ? xc.summary : undefined,
    };
  });

  return {
    reportId: dto.reportId,
    isSample: false,
    auditDate: dto.meta.lawSnapshotDate || new Date().toISOString().slice(0, 10),
    address: dto.meta.address,
    unitName: dto.meta.unitName,
    guName: dto.meta.guName,
    dongName: dto.meta.dongName,
    zoneName: dto.meta.zoneName,
    projectTypeLabel: PROJECT_LAW_LABEL[projectLawKey] ?? '서울 정비사업',
    rightsCutoffDate: dto.meta.rightsCutoffDate,
    overallStatus,
    overallVerdict,
    counts: {
      disqualified: disqualifiedCount,
      fieldVerify: fieldVerifyCount,
      conditionNote: conditionNoteCount,
      clear: clearCount,
    },
    headlineConclusion,
    immediateAction,
    criticalItems,
    crossCheckRows,
    all17Items,
    defenseKit: {
      kakaoTones,
      lieDetectorItems,
      clauses:
        clauses.length > 0
          ? clauses
          : [
              {
                title: '제1특약: 단독 분양자격(입주권) 결격·합산 확인 시 계약 해제',
                body: `매도인은 본 목적물(${dto.meta.address} ${dto.meta.unitName ?? ''})에 권리산정기준일 위반, 지분 쪼개기, 다물권 합산 등 단독 분양자격 제한 사유가 없음을 진술·보증한다. 잔금일 전 관할 구청 또는 조합 확인 결과 단독 입주권이 부여되지 않는 사유가 확인되면 매수인은 본 계약을 즉시 해제하고 계약금 및 중도금 전액을 반환받는다.`,
              },
              {
                title: '제2특약: 매도인·동일 세대원 구역 내 추가 주택 미보유 확인서 교부',
                body: '매도인은 본인·배우자(세대 분리 포함)·동일 세대원이 조합설립인가일 이후 본 정비구역 내에 추가 주택·토지·공유지분을 보유하지 않았음을 서면 확인하며, 계약 시 도시정비법 제122조 근거 매도인 사실확인서와 지방세 과세증명서를 교부한다.',
              },
            ],
      districtCall: {
        deptName: `${dto.meta.guName}청 주거정비과`,
        intro: `안녕하세요. ${dto.meta.address}${dto.meta.unitName ? ` ${dto.meta.unitName}` : ''} 매수를 검토 중인 민원인입니다. 가계약 전 분양자격 관련 사실관계 3가지만 빠르게 여쭤보려고 전화드렸습니다.`,
        questions,
        closing:
          '친절히 안내해 주셔서 감사합니다. 혹시 기록용으로 부서명과 담당자님 성함(또는 내선번호)만 메모해 두어도 될까요?',
      },
    },
    checklistItems: [
      {
        key: 'multiProperty',
        label: '매도인 본인·배우자·동일 세대원의 구역 내 추가 주택 보유 여부 서면 확인',
      },
      {
        key: 'districtCall',
        label: '관할 구청 주거정비과 통화로 권리산정기준일 예외 해당 여부 확인',
      },
      {
        key: 'clauseAgreed',
        label: '4단 방어 특약 문구의 계약서 삽입 합의 완료',
      },
    ],
    sellerDeclaration: {
      legalBasis:
        '「도시 및 주거환경정비법」 제122조(권리·의무 승계 및 서류 인계), 제39조(조합원의 자격), 제77조(주택 등 건축물을 분양받을 권리의 산정 기준일)',
      statements: [
        '매도인 본인·배우자(세대 분리 포함)·미혼 19세 미만 자녀 및 동일 세대원은 본 정비구역 및 결합개발 인접 구역 내에 본 목적물 외의 추가 주택·토지·공유지분을 보유하고 있지 않습니다.',
        '본 목적물은 권리산정기준일 이후 신축(허가·착공·사용승인·보존등기), 필지 분할, 다가구→다세대 전환, 토지·건물 소유자 분리 취득 등 단독 분양자격 제한 사유에 해당하지 않음을 확인합니다.',
        '위 진술과 다른 사실이 확인되어 매수인이 단독 조합원 분양자격을 부여받지 못하거나 합산 분양·현금청산 손해가 발생할 경우, 매수인의 계약 해제 및 수령 금원 전액 반환 요청에 이의 없이 응합니다.',
      ],
    },
  };
}
