export type Severity = 'RED' | 'ORANGE' | 'YELLOW' | 'PASS';

export type ProjectLaw =
  | 'URBAN_REDEV'
  | 'MOA_TOWN'
  | 'PUBLIC_COMPLEX'
  | 'PRIVATE_COMPLEX';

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
  | 'R14';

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

  // 건축물대장·토지 스펙
  constructionStartDate?: string | null; // 착공일 (YYYY-MM-DD)
  approvalDate?: string | null; // 사용승인일 (YYYY-MM-DD)
  exclusiveAreaM2: number; // 0이면 토지 단독(나대지)
  landShareM2: number; // 대지지분 또는 토지면적 (㎡)
  landCategory: string; // '대', '도', '잡' 등
  exclusiveUsage: ExclusiveUsage;
  isTopFloor: boolean;
  hasViolationFlag: boolean;

  // 무허가·전환·분할 이력
  hasMultiToVillaConversion: boolean;
  conversionDate?: string | null; // YYYY-MM-DD
  landSplitDates: string[]; // 필지 분할일 목록 (YYYY-MM-DD)
  lotOriginalSplitDate?: string | null; // 토지 최초 분할일 (90㎡ 과소필지 부칙 확인용)
  isUnlicensedBuilding: boolean;
  isRegisteredIn1989Ledger?: boolean;

  // 등기부 권리 및 소유 현황
  ownerCount: number;
  isSpouseJointOnly: boolean;
  currentOwnerAcquiredDate?: string | null;
  activeEncumbrances: ActiveEncumbrance[];
  pastLeaseOrderCount: number; // 말소된 임차권등기명령 이력 횟수

  // 사용자 사각지대 3~4문항 입력
  sellerMultiPropertyConfirmed: SellerMultiPropertyStatus;
  buyerReWinningWithin5Yr: boolean;
  isResidentialPurchase: boolean;
  sellerHoldYears?: number | null;
  sellerResideYears?: number | null;

  // 결정론적 테스트용 기준 일자 (미지정 시 당일 KST YYYY-MM-DD)
  referenceDate?: string;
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
  overallGrade: Severity;
  counts: RuleCounts;
  results: RuleResult[];
}
