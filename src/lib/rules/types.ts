export type Severity = 'RED' | 'ORANGE' | 'YELLOW' | 'PASS';

/**
 * v2.1 최상위 종합 등급:
 * 단일 'PASS' 배지로 인한 다물권자 과신 사고를 방지하기 위해
 * 'PASS'를 영구 폐기하고 'PROPERTY_CLEAR'(1단계 집 검사 통과 — 2단계 집주인 확인 필수)만 사용한다.
 */
export type OverallGrade = 'RED' | 'ORANGE' | 'YELLOW' | 'PROPERTY_CLEAR';

export interface HumanDefenseChecklist {
  kakaoSent: boolean;
  callChecked: boolean;
  clauseInserted: boolean;
  declarationSigned: boolean;
}

export const DEFAULT_HUMAN_DEFENSE_CHECKLIST: HumanDefenseChecklist = {
  kakaoSent: false,
  callChecked: false,
  clauseInserted: false,
  declarationSigned: false,
};

export type ProjectLaw =
  | 'URBAN_REDEV'
  | 'MOA_TOWN'
  | 'PUBLIC_COMPLEX'
  | 'PRIVATE_COMPLEX'
  | 'PROMOTION_DISTRICT'
  | 'NON_REDEV';

export type BaseDateCompareTarget =
  | 'PRESERVATION_REG'
  | 'CONSTRUCTION_START'
  | 'SALE_ACQUISITION'
  | 'UNKNOWN';

/**
 * 사업 유형·고시 시점별 권리산정기준일 비교 기준 모드:
 * - PRESERVATION_REG: 일반 재개발·신속통합기획·촉진지구·도심복합개발·2026.10 개편 이후 신규 모아타운(모아통합기획) — 소유권보존등기(접수)일 기준
 * - CONSTRUCTION_START_EXEMPTION: 2026.10 개편 이전 기존 모아타운 — 고시문 단서 착공신고일 예외 (조합설립인가 전 소유권 확보 조건)
 * - APPROVAL_OR_PRESERVATION: 구형 DB 기본값(사업 유형·기준일 시점으로 자동 해석)
 */
export type CutoffTriggerType =
  | 'PRESERVATION_REG'
  | 'CONSTRUCTION_START_EXEMPTION'
  | 'APPROVAL_OR_PRESERVATION';

export type ProjectStage =
  | 'PRE_CANDIDATE'
  | 'CANDIDATE'
  | 'ZONE_DESIGNATED'
  | 'UNION_OR_TRUST'
  | 'CONTRACTOR_SELECTED'
  | 'PROJECT_APPROVED'
  | 'MGMT_DISPOSAL';

export type ToheojeScope = 'ALL' | 'ROAD_ONLY' | 'NONE';

export type InclusionStatus = 'INSIDE' | 'BORDER_TOUCH' | 'EXCLUDED_RISK' | 'OUTSIDE';

export type ExclusiveUsage =
  | 'RESIDENTIAL_VILLA'
  | 'DETACHED_HOUSE'
  | 'NEIGHBORHOOD_FACILITY'
  | 'OFFICETEL'
  | 'LAND_ONLY'
  | 'OTHER';

export type SellerMultiPropertyStatus = 'CONFIRMED_SINGLE' | 'MULTI' | 'UNKNOWN';

export type PriorOwnerApplicationStatus = 'CONFIRMED' | 'NOT_APPLIED' | 'UNKNOWN';

export type OutcomeType =
  | 'CASH_LIQUIDATION'
  | 'MERGED_ALLOCATION'
  | 'PARTIAL_LIQUIDATION'
  | 'CASH_OR_MERGED'
  | 'PROJECT_RISK'
  | 'CHECK_REQUIRED'
  | 'NONE';

export type EncumbranceType =
  | 'MORTGAGE'
  | 'SEIZURE'
  | 'PROVISIONAL_SEIZURE'
  | 'PROVISIONAL_DISPOSITION'
  | 'AUCTION'
  | 'TRUST'
  | 'LEASE_ORDER'
  | 'OTHER';

export interface ActiveEncumbrance {
  type: EncumbranceType;
  label: string;
  registeredDate?: string | null;
  amountKrw?: number | null;
}

export interface ShareTransferEvent {
  date: string | null;
  rawText: string;
}

export type RuleId =
  | 'R01'
  | 'R02'
  | 'R03'
  | 'R04'
  | 'R05'
  | 'R06'
  | 'R07'
  | 'R08'
  | 'R09'
  | 'R10'
  | 'R11'
  | 'R12'
  | 'R13'
  | 'R14'
  | 'R15'
  | 'R16'
  | 'R17';

export interface RuleInput {
  // 구역 및 법령 컨텍스트
  projectLaw: ProjectLaw;
  currentStage: ProjectStage;
  rightsCutoffDate: string | null; // YYYY-MM-DD
  isSpeculativeZone: boolean;
  isToheoje: boolean;
  toheojeScope: ToheojeScope;
  toheojeUntil?: string | null;
  inclusionStatus: InclusionStatus;
  hasRecentUnverifiedDraftInDong: boolean;

  // v2.0~v2.3 구역 법령 세부 플래그 (seoul_zones 하이브리드 DB Layer 2 컬럼 연동)
  isRetentionZone?: boolean; // 재정비촉진지구 존치구역 여부 (R16)
  isPre20100716OrdinanceZone?: boolean; // 2010.07.16 조례 삭제 이전 구역 여부 (R09)
  projectAppBefore20180124?: boolean; // 2018.01.24 이전 사업시행인가 신청 구역 여부 (R05)
  isDelayedOver3YrAfterStart?: boolean; // 착공 후 3년 미준공 지연 구역 여부 (R05)
  hasCutoffLitigation?: boolean; // 권리산정기준일 관련 행정소송 진행 구역 여부 (R01)
  cutoffTriggerType?: CutoffTriggerType | string | null; // 구역별 권리산정기준일 비교 기준 타입 (seoul_zones.cutoff_trigger_type)
  baseDateCompareTarget?: BaseDateCompareTarget | null; // Layer 2 기준일 비교 대상(PRESERVATION_REG/CONSTRUCTION_START/SALE_ACQUISITION/UNKNOWN)
  hasConstructionStartException?: boolean; // 착공신고 예외 단서 유무
  exceptionClauseText?: string | null; // 고시문 착공 예외 단서 원문 발췌
  toheojeAreaThresholdM2?: number | null; // 토지거래허가구역 기준 대지지분(주거 6㎡ · 상업/공업 15㎡)
  zoneVerifiedStatus?: 'VERIFIED' | 'MASTER_SYNCED' | 'AI_DRAFT' | null; // Layer 2 검증 완료 vs Layer 1 폴리곤 자동 매칭 구분
  zoneSubType?: string | null; // 구역 세부 유형 코드
  isOfficiallyListedZone?: boolean; // 공식 서울시보 등재 구역 여부 (false면 미등재 점선 구역, R17)
  hasExcessiveNewBuildsRisk?: boolean; // 기준일 밖 신축 급증 노후도 훼손 우려 여부 (R17)

  // 건축물대장·토지 스펙 (v2.0 4시점 대조 포함)
  permitDate?: string | null; // 건축허가일 (YYYY-MM-DD)
  constructionStartDate?: string | null; // 착공일 (YYYY-MM-DD)
  approvalDate?: string | null; // 사용승인일 (YYYY-MM-DD)
  preservationRegDate?: string | null; // 소유권보존등기일 (YYYY-MM-DD)
  exclusiveAreaM2: number; // 0이면 토지 단독(나대지)
  landShareM2: number; // 대지지분 또는 토지면적 (㎡)
  landCategory: string; // '대', '도', '잡' 등
  exclusiveUsage: ExclusiveUsage;
  isTopFloor: boolean;
  hasViolationFlag: boolean;

  // 무허가·전환·분할·분리취득 이력
  hasMultiToVillaConversion: boolean;
  conversionDate?: string | null; // YYYY-MM-DD
  landSplitDates: string[]; // 필지 분할일 목록 (YYYY-MM-DD)
  lotOriginalSplitDate?: string | null; // 토지 최초 분할일 (90㎡ 과소필지 부칙 확인용)
  isUnlicensedBuilding: boolean;
  isRegisteredIn1989Ledger?: boolean;
  buildingLedgerUnavailable?: boolean; // 건축물대장 자동 조회 및 수동 PDF 모두 미확보 상태 (R11 거짓 PASS 방지)
  landBuildingOwnerMismatch?: boolean; // 토지·건축물 소유자 분리 취득 여부 (R15)

  // 등기부 권리 및 소유 현황
  ownerCount: number;
  isSpouseJointOnly: boolean;
  currentOwnerAcquiredDate?: string | null;
  activeEncumbrances: ActiveEncumbrance[];
  pastLeaseOrderCount: number; // 말소된 임차권등기명령 이력 횟수
  shareTransferEvents?: ShareTransferEvent[]; // 공유자 간 지분 증여·조정 이력 (R10)

  // 사용자 사각지대 3~5문항 입력
  sellerMultiPropertyConfirmed: SellerMultiPropertyStatus;
  buyerReWinningWithin5Yr: boolean;
  isResidentialPurchase: boolean;
  sellerHoldYears?: number | null;
  sellerResideYears?: number | null;
  priorOwnerAppliedForUnit?: PriorOwnerApplicationStatus; // 사업시행인가 이상 단계 분양신청 확인 (R17)

  // 법원(등기부) × 구청(건축물대장) 교차 검증 입력 (P0-3)
  registryBuildingPurpose?: string | null; // 등기부 표제부 건물 용도 (예: 다세대주택)
  ledgerBuildingPurpose?: string | null; // 구청 건축물대장 전유부 용도 (예: 제2종근린생활시설(사무소))
  registryExclusiveAreaM2?: number | null; // 등기부 표제부 전유면적 (㎡)
  ledgerExclusiveAreaM2?: number | null; // 구청 건축물대장 전유면적 (㎡)
  ledgerSource?: 'MANUAL_PDF' | 'API_ONLY'; // 건축물대장 확보 출처
  pdfSha256?: string | null; // 중복 업로드 Idempotency용 SHA-256 해시

  // 결정론적 테스트용 기준 일자 (미지정 시 당일 KST YYYY-MM-DD)
  referenceDate?: string;
}

export type CrossCheckId = 'X01' | 'X02' | 'X03' | 'X04';
export type CrossCheckWinner = 'DISTRICT' | 'COURT' | 'BOTH_CHECK';

export interface CrossCheckResult {
  code: CrossCheckId;
  title: string;
  severity: Severity;
  winner?: CrossCheckWinner;
  courtValue: string;
  districtValue: string;
  summary: string;
}

export interface RuleSubFlag {
  code: string;
  severity: Severity;
  message: string;
}

export interface RuleResult {
  ruleId: RuleId;
  title: string;
  severity: Severity;
  outcomeType?: OutcomeType;
  summary: string;
  actionGuide: string;
  lawRef: string;
  lawUrl: string;
  subFlags?: RuleSubFlag[];
}

export interface RuleCounts {
  red: number;
  orange: number;
  yellow: number;
  pass: number;
}

export interface RuleEngineOutput {
  engineVersion: string;
  overallGrade: OverallGrade;
  counts: RuleCounts;
  results: RuleResult[];
  crossCheckResults: CrossCheckResult[];
}
