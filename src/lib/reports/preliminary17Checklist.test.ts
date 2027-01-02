import { describe, expect, it } from 'vitest';
import type { BuildingHubSpec } from '@/lib/external/buildingHub';
import type { ZoneLookupInfo } from '@/lib/external/lookupService';
import type { VworldParcelInfo } from '@/lib/external/vworld';
import { SEOUL_ORDINANCE_DATES } from '@/lib/rules/constants';
import { buildPreliminary17Checklist } from './preliminary17Checklist';

const BASE_PARCEL: VworldParcelInfo = {
  pnu: '1154510300108690043',
  fullAddress: '서울특별시 금천구 시흥동 869-43',
  guCode: '11545',
  guName: '금천구',
  dongName: '시흥동',
  jibun: '869-43',
  landCategory: '대',
  totalLandAreaM2: 185,
  lon: 126.901,
  lat: 37.456,
  source: 'VWORLD_LIVE',
};

const BASE_ZONE: ZoneLookupInfo = {
  zoneId: 'zone-doksan-siheung',
  guCode: '11545',
  guName: '금천구',
  dongName: '시흥동',
  zoneName: '독산시흥구역',
  projectLaw: 'URBAN_REDEV',
  subType: '신속통합기획 후보지',
  currentStage: 'UNION_OR_TRUST',
  rightsCutoffDate: '2022-01-28',
  cutoffBasisType: '서울시고시 제2022-45호',
  isToheoje: true,
  toheojeScope: 'ALL',
  toheojeUntil: '2026-12-31',
  toheojeAreaThresholdM2: 6,
  isSpeculativeZone: true,
  estTotalUnits: 2072,
  estOwnersCount: 1120,
  sourceNoticeNo: '서울시고시 제2022-45호',
  inclusionStatus: 'INSIDE',
  matched: true,
  isRetentionZone: false,
  isPre20100716OrdinanceZone: false,
  projectAppBefore20180124: false,
  isDelayedOver3YrAfterStart: false,
  hasCutoffLitigation: false,
  cutoffTriggerType: 'SHINTONG_CANDIDATE',
  baseDateCompareTarget: 'PRESERVATION_REG',
  hasConstructionStartException: false,
  exceptionClauseText: null,
  verifiedStatus: 'VERIFIED',
  boundarySource: 'SEOUL_WFS',
  cleanupUrl: 'https://cleanup.seoul.go.kr',
  zoneSlug: 'geumcheon-doksan-siheung',
  matchMethod: 'POSTGIS_POLYGON',
  distanceMeters: 0,
};

const BASE_BUILDING: BuildingHubSpec = {
  pnu: '1154510300108690043',
  dongName: null,
  hoName: '201호',
  permitDate: '2001-08-01',
  constructionStartDate: '2001-09-01',
  approvalDate: '2002-05-10',
  mainPurposeName: '다세대주택',
  buildingMainPurposeName: '다세대주택',
  exclusiveUsage: 'RESIDENTIAL_VILLA',
  exclusiveAreaM2: 42.5,
  totalFloorAreaM2: 420,
  groundFloorCount: 4,
  unitFloorNo: 2,
  isTopFloor: false,
  householdCount: 8,
  familyCount: 0,
  hasViolationFlag: false,
  isCollectiveBuilding: true,
  requiresUnitSelection: false,
  unitMatchStatus: 'EXACT',
  hasMixedGeunsaeng: false,
  availableUnits: [],
  requiresManualBuildingLedger: false,
  manualBuildingLedgerReason: null,
  source: 'BUILDING_HUB_LIVE',
};

describe('buildPreliminary17Checklist', () => {
  it('독산시흥구역(현행 조례·신통기획·전면 토허제) 15대 공부 체크리스트를 정확히 분류하고 R06/R07은 후속 단계로 유예한다', () => {
    const result = buildPreliminary17Checklist({
      parcel: BASE_PARCEL,
      zone: BASE_ZONE,
      building: BASE_BUILDING,
      isRoadParcelToheoje: false,
      isUnassignedZone: false,
      isLedgerUnavailable: false,
      isUnitLocked: false,
    });

    expect(result.items).toHaveLength(15);
    expect(result.deferredHumanCount).toBe(2);
    expect(result.items.some((item) => item.ruleId === 'R06' || item.ruleId === 'R07')).toBe(false);

    const byId = new Map(result.items.map((item) => [item.ruleId, item]));
    expect(byId.get('R03')?.state).toBe('CLEAR');
    expect(byId.get('R05')?.state).toBe('CLEAR');
    expect(byId.get('R08')?.state).toBe('CLEAR');
    expect(byId.get('R09')?.state).toBe('CLEAR');
    expect(byId.get('R11')?.state).toBe('CLEAR');
    expect(byId.get('R12')?.state).toBe('CLEAR');
    expect(byId.get('R16')?.state).toBe('CLEAR');
    expect(byId.get('R17')?.state).toBe('CLEAR');

    expect(byId.get('R14')?.state).toBe('WARN');
    expect(byId.get('R14')?.badgeLabel).toBe('실거주 2년 필수');

    for (const ruleId of ['R01', 'R02', 'R04', 'R10', 'R13', 'R15'] as const) {
      expect(byId.get(ruleId)?.state).toBe('NEEDS_REGISTRY');
      expect(byId.get(ruleId)?.requiredDoc).toBe('REGISTRY');
    }

    // 부정 회귀: 현행 조례 구역에서는 R02에 구 조례 2003-12-30 문구가 오노출되면 안 된다
    expect(byId.get('R02')?.summary).not.toContain(SEOUL_ORDINANCE_DATES.CONVERSION_AND_SMALL_LOT);
    expect(byId.get('R02')?.summary).toContain('2022-01-28');
    expect(result.autoCheckedCount + result.needsDocCount).toBe(15);
  });

  it('기준일 초과 신축·근생·사도 필지·관리처분 이후·위반건축물 위험을 즉시 DANGER/WARN으로 노출한다', () => {
    const result = buildPreliminary17Checklist({
      parcel: { ...BASE_PARCEL, landCategory: '도로' },
      zone: { ...BASE_ZONE, currentStage: 'MGMT_DISPOSAL' },
      building: {
        ...BASE_BUILDING,
        approvalDate: '2022-03-15',
        mainPurposeName: '제2종근린생활시설',
        exclusiveUsage: 'NEIGHBORHOOD_FACILITY',
        hasViolationFlag: true,
      },
      isRoadParcelToheoje: true,
      isUnassignedZone: false,
      isLedgerUnavailable: false,
      isUnitLocked: false,
    });

    const byId = new Map(result.items.map((item) => [item.ruleId, item]));
    expect(byId.get('R01')?.state).toBe('DANGER');
    expect(byId.get('R04')?.state).toBe('DANGER');
    expect(byId.get('R05')?.state).toBe('DANGER');
    expect(byId.get('R08')?.state).toBe('DANGER');
    expect(byId.get('R12')?.state).toBe('WARN');

    const dangerIds = result.dangerAndWarnItems.map((i) => i.ruleId);
    expect(dangerIds).toEqual(expect.arrayContaining(['R01', 'R04', 'R05', 'R08', 'R12', 'R14']));
  });

  it('도심공공주택복합사업(PUBLIC_COMPLEX), 비정비사업(NON_REDEV), 구 조례 구역(2010.07.16 이전)을 SSOT 정책대로 분기한다', () => {
    const publicRes = buildPreliminary17Checklist({
      parcel: BASE_PARCEL,
      zone: {
        ...BASE_ZONE,
        projectLaw: 'PUBLIC_COMPLEX',
        subType: '도심공공주택복합사업',
        rightsCutoffDate: SEOUL_ORDINANCE_DATES.PUBLIC_COMPLEX_DEFAULT,
      },
      building: BASE_BUILDING,
      isRoadParcelToheoje: false,
      isUnassignedZone: false,
      isLedgerUnavailable: false,
      isUnitLocked: false,
    });
    const publicById = new Map(publicRes.items.map((item) => [item.ruleId, item]));
    expect(publicById.get('R03')?.state).toBe('DANGER');
    expect(publicById.get('R03')?.requiredDoc).toBe('REGISTRY');
    expect(publicById.get('R02')?.state).toBe('CLEAR');
    expect(publicById.get('R05')?.state).toBe('CLEAR');

    const nonRedevRes = buildPreliminary17Checklist({
      parcel: BASE_PARCEL,
      zone: { ...BASE_ZONE, projectLaw: 'NON_REDEV', isToheoje: false, toheojeScope: 'NONE' },
      building: BASE_BUILDING,
      isRoadParcelToheoje: false,
      isUnassignedZone: false,
      isLedgerUnavailable: false,
      isUnitLocked: false,
    });
    const nonRedevById = new Map(nonRedevRes.items.map((item) => [item.ruleId, item]));
    expect(nonRedevById.get('R17')?.state).toBe('DANGER');
    for (const ruleId of ['R01', 'R02', 'R04', 'R05', 'R09', 'R10', 'R15'] as const) {
      expect(nonRedevById.get(ruleId)?.state).toBe('CLEAR');
    }

    const legacyZoneRes = buildPreliminary17Checklist({
      parcel: BASE_PARCEL,
      zone: { ...BASE_ZONE, isPre20100716OrdinanceZone: true },
      building: { ...BASE_BUILDING, approvalDate: '2002-05-10' },
      isRoadParcelToheoje: false,
      isUnassignedZone: false,
      isLedgerUnavailable: false,
      isUnitLocked: false,
    });
    const legacyById = new Map(legacyZoneRes.items.map((item) => [item.ruleId, item]));
    expect(legacyById.get('R02')?.state).toBe('NEEDS_LEDGER_OR_REGISTRY');
    expect(legacyById.get('R02')?.requiredDoc).toBe('LEDGER');
    expect(legacyById.get('R02')?.summary).toContain(SEOUL_ORDINANCE_DATES.CONVERSION_AND_SMALL_LOT);
  });

  it('호수 미선택(isUnitLocked)과 공공 대장 미조회(isLedgerUnavailable) 상태에서 적절한 서류·선택 안내를 반환한다', () => {
    const unitLockedRes = buildPreliminary17Checklist({
      parcel: BASE_PARCEL,
      zone: BASE_ZONE,
      building: { ...BASE_BUILDING, exclusiveAreaM2: null },
      isRoadParcelToheoje: false,
      isUnassignedZone: false,
      isLedgerUnavailable: false,
      isUnitLocked: true,
    });
    const unitLockedById = new Map(unitLockedRes.items.map((item) => [item.ruleId, item]));
    expect(unitLockedById.get('R08')?.state).toBe('WARN');
    expect(unitLockedById.get('R08')?.badgeLabel).toBe('호수 선택 필요');

    const ledgerUnavailRes = buildPreliminary17Checklist({
      parcel: BASE_PARCEL,
      zone: BASE_ZONE,
      building: null,
      isRoadParcelToheoje: false,
      isUnassignedZone: false,
      isLedgerUnavailable: true,
      isUnitLocked: false,
    });
    const unavailById = new Map(ledgerUnavailRes.items.map((item) => [item.ruleId, item]));
    expect(unavailById.get('R01')?.state).toBe('NEEDS_LEDGER_OR_REGISTRY');
    expect(unavailById.get('R08')?.state).toBe('NEEDS_LEDGER_OR_REGISTRY');
    expect(unavailById.get('R11')?.state).toBe('NEEDS_LEDGER_OR_REGISTRY');
    expect(unavailById.get('R12')?.state).toBe('NEEDS_LEDGER_OR_REGISTRY');
  });
});
