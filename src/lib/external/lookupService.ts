import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { lookupParcelByAddress, isSeoulPnu, type VworldParcelInfo } from '@/lib/external/vworld';
import { lookupBuildingHub, type BuildingHubSpec } from '@/lib/external/buildingHub';
import { buildZoneSlug } from '@/lib/seo/zones';
import seedZones from '@/../supabase/seed/seoul_zones_seed.json';
import { SEOUL_ORDINANCE_DATES } from '@/lib/rules/constants';
import {
  compareIsoDateSSOT,
  isLegacy2003ConversionRiskWindow,
  isRoadLandCategory,
  normalizeIsoDateSSOT,
} from '@/lib/rules/policies';
import type {
  BaseDateCompareTarget,
  InclusionStatus,
  ProjectLaw,
  ProjectStage,
  ToheojeScope,
} from '@/lib/rules/types';

export type ZoneMatchMethod =
  | 'PNU_CACHE'
  | 'POSTGIS_POLYGON'
  | 'UNMAPPED_JIBUN_EXACT'
  | 'SEED_FALLBACK';

export interface ZoneLookupInfo {
  zoneId: string | null;
  guCode: string;
  guName: string;
  dongName: string;
  zoneName: string;
  projectLaw: ProjectLaw;
  subType: string | null;
  currentStage: ProjectStage;
  rightsCutoffDate: string | null;
  cutoffBasisType: string | null;
  isToheoje: boolean;
  toheojeScope: ToheojeScope;
  toheojeUntil: string | null;
  toheojeAreaThresholdM2: number | null;
  isSpeculativeZone: boolean;
  estTotalUnits: number | null;
  estOwnersCount: number | null;
  sourceNoticeNo: string | null;
  inclusionStatus: InclusionStatus;
  matched: boolean;
  // v2.0~v2.3 하이브리드 DB Layer 1/2 컬럼
  isRetentionZone: boolean;
  isPre20100716OrdinanceZone: boolean;
  projectAppBefore20180124: boolean;
  isDelayedOver3YrAfterStart: boolean;
  hasCutoffLitigation: boolean;
  cutoffTriggerType: string | null;
  baseDateCompareTarget: BaseDateCompareTarget;
  hasConstructionStartException: boolean;
  exceptionClauseText: string | null;
  verifiedStatus: 'VERIFIED' | 'MASTER_SYNCED' | 'AI_DRAFT';
  boundarySource: string | null;
  cleanupUrl: string | null;
  zoneSlug: string | null;
  matchMethod: ZoneMatchMethod;
  distanceMeters: number | null;
}

export interface FreeLookupSuccessBody {
  parcel: VworldParcelInfo;
  zone: ZoneLookupInfo | null;
  isUnassignedZone: boolean;
  unassignedZoneNotice: string | null;
  unmappedDongCandidates?: string[];
  hasRecentUnverifiedDraftInDong: boolean;
  isRoadParcelToheoje: boolean;
  building: BuildingHubSpec | null;
  requiresManualBuildingLedger: boolean;
  manualBuildingLedgerReason: string | null;
  lawSnapshotDate: string;
}

export type FreeLookupResult =
  | { status: 200; body: FreeLookupSuccessBody }
  | { status: 400 | 422; body: { error: string; message: string } };

export interface RawZoneRow {
  zone_id?: string;
  gu_code: string;
  gu_name: string;
  dong_name: string;
  zone_name: string;
  project_law: string;
  sub_type: string | null;
  current_stage: string;
  rights_cutoff_date: string | null;
  cutoff_basis_type: string | null;
  is_toheoje: boolean;
  toheoje_scope: string;
  toheoje_until: string | null;
  toheoje_area_threshold_m2?: number | string | null;
  is_speculative_zone: boolean;
  est_total_units?: number | null;
  est_owners_count?: number | null;
  source_notice_no?: string | null;
  verified_status?: string;
  zone_lifecycle_status?: string;
  is_retention_zone?: boolean;
  is_pre_20100716_ordinance_zone?: boolean;
  project_app_before_20180124?: boolean;
  is_delayed_over_3yr_after_start?: boolean;
  has_cutoff_litigation?: boolean;
  cutoff_trigger_type?: string | null;
  base_date_compare_target?: string | null;
  has_construction_start_exception?: boolean;
  exception_clause_text?: string | null;
  boundary_source?: string | null;
  cleanup_url?: string | null;
  inclusion_status?: string;
  distance_meters?: number | null;
}

export function scoreZoneMatch(zone: RawZoneRow, jibun: string, address: string): number {
  let score = 1;
  if (jibun && zone.zone_name.includes(jibun)) score += 100;
  const mainBun = jibun.split('-')[0];
  if (mainBun && mainBun.length >= 2 && zone.zone_name.includes(mainBun)) score += 30;
  if (address.includes('모아') && zone.project_law === 'MOA_TOWN') score += 50;
  if (address.includes('복합') && zone.project_law === 'PUBLIC_COMPLEX') score += 50;
  return score;
}

function normalizeCompareTarget(raw: string | null | undefined, row: RawZoneRow): BaseDateCompareTarget {
  const up = (raw ?? '').trim().toUpperCase();
  if (
    up === 'PRESERVATION_REG' ||
    up === 'CONSTRUCTION_START' ||
    up === 'SALE_ACQUISITION' ||
    up === 'UNKNOWN'
  ) {
    return up;
  }
  if (row.project_law === 'PUBLIC_COMPLEX') return 'SALE_ACQUISITION';
  if (row.has_construction_start_exception) return 'CONSTRUCTION_START';
  const cutoffIso = normalizeIsoDateSSOT(row.rights_cutoff_date);
  if (row.project_law === 'MOA_TOWN') {
    // 2026.10 모아통합기획 개편 이전 기존 모아타운은 착공신고 예외 단서 적용
    if (
      cutoffIso &&
      compareIsoDateSSOT(cutoffIso, SEOUL_ORDINANCE_DATES.MOA_REFORM_2026_10) < 0
    ) {
      return 'CONSTRUCTION_START';
    }
    return cutoffIso ? 'PRESERVATION_REG' : 'UNKNOWN';
  }
  if (cutoffIso) return 'PRESERVATION_REG';
  return 'UNKNOWN';
}

function parseOptionalNumber(val: number | string | null | undefined): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

export function toZoneLookupInfo(
  row: RawZoneRow,
  inclusionStatus: InclusionStatus,
  matchMethod: ZoneMatchMethod = 'SEED_FALLBACK',
  distanceMeters: number | null = null
): ZoneLookupInfo {
  const verifiedStatus: 'VERIFIED' | 'MASTER_SYNCED' | 'AI_DRAFT' =
    row.verified_status === 'MASTER_SYNCED'
      ? 'MASTER_SYNCED'
      : row.verified_status === 'AI_DRAFT'
        ? 'AI_DRAFT'
        : 'VERIFIED';

  return {
    zoneId: row.zone_id ?? null,
    guCode: row.gu_code,
    guName: row.gu_name,
    dongName: row.dong_name,
    zoneName: row.zone_name,
    projectLaw: row.project_law as ProjectLaw,
    subType: row.sub_type,
    currentStage: row.current_stage as ProjectStage,
    rightsCutoffDate: row.rights_cutoff_date,
    cutoffBasisType: row.cutoff_basis_type,
    isToheoje: row.is_toheoje,
    toheojeScope: row.toheoje_scope as ToheojeScope,
    toheojeUntil: row.toheoje_until,
    toheojeAreaThresholdM2: parseOptionalNumber(row.toheoje_area_threshold_m2),
    isSpeculativeZone: row.is_speculative_zone,
    estTotalUnits: row.est_total_units ?? null,
    estOwnersCount: row.est_owners_count ?? null,
    sourceNoticeNo: row.source_notice_no ?? null,
    inclusionStatus,
    matched: true,
    isRetentionZone: Boolean(row.is_retention_zone),
    isPre20100716OrdinanceZone: Boolean(row.is_pre_20100716_ordinance_zone),
    projectAppBefore20180124: Boolean(row.project_app_before_20180124),
    isDelayedOver3YrAfterStart: Boolean(row.is_delayed_over_3yr_after_start),
    hasCutoffLitigation: Boolean(row.has_cutoff_litigation),
    cutoffTriggerType: row.cutoff_trigger_type ?? null,
    baseDateCompareTarget: normalizeCompareTarget(row.base_date_compare_target, row),
    hasConstructionStartException: Boolean(row.has_construction_start_exception),
    exceptionClauseText: row.exception_clause_text ?? null,
    verifiedStatus,
    boundarySource: row.boundary_source ?? null,
    cleanupUrl: row.cleanup_url ?? null,
    zoneSlug:
      verifiedStatus === 'VERIFIED'
        ? buildZoneSlug({
            gu_name: row.gu_name,
            dong_name: row.dong_name,
            zone_name: row.zone_name,
          })
        : null,
    matchMethod,
    distanceMeters,
  };
}

/**
 * PostGIS RPC 결과 및 미매핑(boundary_geom IS NULL) 후보를 바탕으로 최종 구역을 결정하는 순수 함수.
 * - PostGIS 폴리곤이 1건 이상 매칭되면 최우선(INSIDE > BORDER_TOUCH, 개별 구역 우선) 반환.
 * - PostGIS 폴리곤 매칭이 0건이면, 구역 외 일반 빌라를 같은 법정동의 타 구역으로 강제 INSIDE 오매칭하지 않는다.
 *   단, 공간 도면이 아직 미반영(boundary_geom IS NULL)인 구역 중 지번이 정확히 일치(점수 >= 60)하면 해당 구역을 반환하고,
 *   그렇지 않으면 zone: null + unmappedDongCandidates 목록만 안내한다.
 */
export function selectPostgisMatchResult(params: {
  rpcMatches: RawZoneRow[];
  unmappedZonesInDong: RawZoneRow[];
  jibun: string;
  address: string;
}): { zone: ZoneLookupInfo | null; unmappedDongCandidates: string[] } {
  const topRpc = params.rpcMatches[0];
  if (topRpc) {
    const inclusion: InclusionStatus =
      topRpc.inclusion_status === 'BORDER_TOUCH'
        ? 'BORDER_TOUCH'
        : topRpc.inclusion_status === 'EXCLUDED_RISK'
          ? 'EXCLUDED_RISK'
          : 'INSIDE';
    const dist = parseOptionalNumber(topRpc.distance_meters);
    return {
      zone: toZoneLookupInfo(topRpc, inclusion, 'POSTGIS_POLYGON', dist),
      unmappedDongCandidates: [],
    };
  }

  const activeUnmapped = params.unmappedZonesInDong.filter(
    (z) => !z.zone_lifecycle_status || z.zone_lifecycle_status === 'ACTIVE'
  );
  if (activeUnmapped.length > 0) {
    const ranked = [...activeUnmapped]
      .map((z) => ({ z, score: scoreZoneMatch(z, params.jibun, params.address) }))
      .sort((a, b) => b.score - a.score);
    const best = ranked[0];
    if (best && best.score >= 60) {
      return {
        zone: toZoneLookupInfo(best.z, 'INSIDE', 'UNMAPPED_JIBUN_EXACT', null),
        unmappedDongCandidates: [],
      };
    }
    return {
      zone: null,
      unmappedDongCandidates: activeUnmapped.map((z) => z.zone_name),
    };
  }

  return { zone: null, unmappedDongCandidates: [] };
}

async function resolveZoneFromDbOrSeed(
  pnu: string,
  guCode: string,
  dongName: string,
  jibun: string,
  address: string,
  lon: number | null,
  lat: number | null
): Promise<{
  zone: ZoneLookupInfo | null;
  hasRecentUnverifiedDraftInDong: boolean;
  unmappedDongCandidates: string[];
  usedPostgis: boolean;
}> {
  const admin = getSupabaseAdminClient();
  let hasRecentUnverifiedDraftInDong = false;
  const normalizedDong = dongName.replace(/[0-9]+가$/, '');
  const dongCandidates = Array.from(new Set([dongName, normalizedDong].filter(Boolean)));

  if (admin) {
    try {
      // 1순위: 수동·검증 확정된 19자리 PNU 매핑 캐시(parcel_zone_map)
      const { data: parcelMap } = await admin
        .from('parcel_zone_map')
        .select('inclusion_status, seoul_zones(*)')
        .eq('pnu', pnu)
        .maybeSingle();

      if (parcelMap?.seoul_zones) {
        const z = parcelMap.seoul_zones as unknown as RawZoneRow;
        const isAllowedStatus =
          z.verified_status === 'VERIFIED' || z.verified_status === 'MASTER_SYNCED';
        const isActive = !z.zone_lifecycle_status || z.zone_lifecycle_status === 'ACTIVE';
        if (isAllowedStatus && isActive) {
          return {
            zone: toZoneLookupInfo(
              z,
              parcelMap.inclusion_status as InclusionStatus,
              'PNU_CACHE',
              0
            ),
            hasRecentUnverifiedDraftInDong: false,
            unmappedDongCandidates: [],
            usedPostgis: false,
          };
        }
      }

      // 최근 7일 내 미검수 서울시보 초안 또는 대기 중인 패치 큐 존재 여부 확인
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const [draftCountRes, patchCountRes] = await Promise.all([
        admin
          .from('seoul_zones')
          .select('zone_id', { count: 'exact', head: true })
          .eq('gu_code', guCode)
          .in('dong_name', dongCandidates)
          .eq('verified_status', 'AI_DRAFT')
          .gte('created_at', sevenDaysAgo),
        admin
          .from('zone_patch_drafts')
          .select('patch_id', { count: 'exact', head: true })
          .in('dong_name', dongCandidates)
          .eq('review_status', 'PENDING')
          .gte('created_at', sevenDaysAgo),
      ]);

      hasRecentUnverifiedDraftInDong =
        (draftCountRes.count ?? 0) > 0 || (patchCountRes.count ?? 0) > 0;

      // 2순위: WGS84 좌표가 확보된 경우 PostGIS Point-in-Polygon (+ 10m 경계 버퍼) 정밀 매칭
      if (typeof lon === 'number' && typeof lat === 'number' && Number.isFinite(lon) && Number.isFinite(lat)) {
        const { data: rpcMatches, error: rpcError } = await admin.rpc('match_zones_by_point', {
          p_lon: lon,
          p_lat: lat,
          p_buffer_meters: 10.0,
        });

        if (!rpcError && Array.isArray(rpcMatches)) {
          let unmappedZones: RawZoneRow[] = [];
          if (rpcMatches.length === 0) {
            const { data: unmappedRows } = await admin
              .from('seoul_zones')
              .select('*')
              .eq('gu_code', guCode)
              .in('dong_name', dongCandidates)
              .eq('verified_status', 'VERIFIED')
              .eq('zone_lifecycle_status', 'ACTIVE')
              .is('boundary_geom', null);
            unmappedZones = (unmappedRows ?? []) as RawZoneRow[];
          }

          const selected = selectPostgisMatchResult({
            rpcMatches: rpcMatches as RawZoneRow[],
            unmappedZonesInDong: unmappedZones,
            jibun,
            address,
          });

          return {
            zone: selected.zone,
            hasRecentUnverifiedDraftInDong,
            unmappedDongCandidates: selected.unmappedDongCandidates,
            usedPostgis: true,
          };
        }
      }

      // 3순위: 좌표 미확보(브이월드 장애/미설정) 시 지번이 구역명과 명시 일치(점수 >= 60)하는 경우에만 매칭
      // (임의 지번을 같은 법정동의 타 구역 INSIDE로 강제 오매칭하지 않음)
      const { data: candidates } = await admin
        .from('seoul_zones')
        .select('*')
        .eq('gu_code', guCode)
        .in('dong_name', dongCandidates)
        .eq('verified_status', 'VERIFIED')
        .eq('zone_lifecycle_status', 'ACTIVE');

      if (candidates && candidates.length > 0) {
        const ranked = (candidates as RawZoneRow[])
          .map((z) => ({ z, score: scoreZoneMatch(z, jibun, address) }))
          .sort((a, b) => b.score - a.score);
        const best = ranked[0];
        if (best && best.score >= 60) {
          return {
            zone: toZoneLookupInfo(best.z, 'INSIDE', 'SEED_FALLBACK', null),
            hasRecentUnverifiedDraftInDong,
            unmappedDongCandidates: [],
            usedPostgis: false,
          };
        }
      }
    } catch {
      // DB 오류 시 시드 데이터로 폴백
    }
  }

  const seedCandidates = (seedZones as RawZoneRow[]).filter(
    (z) => z.gu_code === guCode && dongCandidates.includes(z.dong_name)
  );
  if (seedCandidates.length > 0) {
    const ranked = seedCandidates
      .map((z) => ({ z, score: scoreZoneMatch(z, jibun, address) }))
      .sort((a, b) => b.score - a.score);
    const best = ranked[0];
    if (best && best.score >= 60) {
      return {
        zone: toZoneLookupInfo(best.z, 'INSIDE', 'SEED_FALLBACK', null),
        hasRecentUnverifiedDraftInDong,
        unmappedDongCandidates: [],
        usedPostgis: false,
      };
    }
  }

  return {
    zone: null,
    hasRecentUnverifiedDraftInDong,
    unmappedDongCandidates: [],
    usedPostgis: false,
  };
}

export async function executeFreeLookup(input: {
  address: string;
  unitName?: string;
  simulateHubTimeout?: boolean;
}): Promise<FreeLookupResult> {
  const parcelRes = await lookupParcelByAddress(input.address);
  if (!parcelRes.ok) {
    return {
      status: parcelRes.error.code === 'SEOUL_ONLY_SUPPORTED' ? 400 : 422,
      body: {
        error: parcelRes.error.code,
        message: parcelRes.error.message,
      },
    };
  }

  const parcel = parcelRes.data;
  if (!isSeoulPnu(parcel.pnu)) {
    return {
      status: 400,
      body: {
        error: 'SEOUL_ONLY_SUPPORTED',
        message: '현재 서울특별시 25개 자치구 전용 서비스입니다.',
      },
    };
  }

  const [buildingRes, zoneMatch] = await Promise.all([
    lookupBuildingHub(parcel.pnu, input.unitName, {
      simulateTimeout: input.simulateHubTimeout,
    }),
    resolveZoneFromDbOrSeed(
      parcel.pnu,
      parcel.guCode,
      parcel.dongName,
      parcel.jibun,
      input.address,
      parcel.lon,
      parcel.lat
    ),
  ]);

  const building = buildingRes.ok ? buildingRes.data : null;
  const isRoadParcelToheoje = isRoadLandCategory(parcel.landCategory);

  // 과거 캐시(hub:v2:*)에 구 조례 2003.12.30 안내 문구가 남아 있는 경우 현행 SSOT 정책으로 즉시 정제
  const isLegacyConversionZone = isLegacy2003ConversionRiskWindow({
    projectLaw: zoneMatch.zone?.projectLaw ?? 'URBAN_REDEV',
    isPre20100716OrdinanceZone: zoneMatch.zone?.isPre20100716OrdinanceZone,
    approvalDate: building?.approvalDate,
  });
  const hasStaleLegacy2003CacheReason = Boolean(
    building &&
      building.source !== 'UNAVAILABLE' &&
      building.approvalDate &&
      !isLegacyConversionZone &&
      building.manualBuildingLedgerReason?.includes('2003')
  );
  const sanitizedBuilding =
    building && hasStaleLegacy2003CacheReason
      ? {
          ...building,
          requiresManualBuildingLedger: false,
          manualBuildingLedgerReason: null,
        }
      : building;

  let unassignedZoneNotice: string | null = null;
  if (zoneMatch.zone === null) {
    if (zoneMatch.usedPostgis && zoneMatch.unmappedDongCandidates.length > 0) {
      const preview = zoneMatch.unmappedDongCandidates.slice(0, 3).join(', ');
      unassignedZoneNotice = `서울플랜+ 공간정보 기준 현재 DB 미등록 초기 구역이거나 구역 외 매물입니다. 다만 같은 법정동에 공간 경계 미반영 구역(${preview})이 있어 구청 확인을 권장하며, 등기부 PDF를 올리시면 건물 하자·근생·임차권 17대 항목은 지금 바로 검사할 수 있습니다.`;
    } else if (zoneMatch.usedPostgis) {
      unassignedZoneNotice =
        '서울플랜+ 공식 구역계(폴리곤) 기준 현재 DB 미등록 초기 구역이거나 구역 외 매물입니다. 등기부 PDF를 올리시면 건물 하자·근생·임차권·가상 기준일 시뮬레이션 17대 항목은 지금 바로 검사할 수 있습니다.';
    } else {
      unassignedZoneNotice =
        '현재 DB 미등록 초기 구역이거나 구역 외 매물입니다. 등기부 PDF를 올리시면 건물 하자·근생·임차권·가상 기준일 시뮬레이션 17대 항목은 지금 바로 검사할 수 있습니다.';
    }
  }

  return {
    status: 200,
    body: {
      parcel,
      zone: zoneMatch.zone,
      isUnassignedZone: zoneMatch.zone === null,
      unassignedZoneNotice,
      unmappedDongCandidates: zoneMatch.unmappedDongCandidates,
      hasRecentUnverifiedDraftInDong: zoneMatch.hasRecentUnverifiedDraftInDong,
      isRoadParcelToheoje,
      building: sanitizedBuilding,
      requiresManualBuildingLedger: sanitizedBuilding?.requiresManualBuildingLedger ?? true,
      manualBuildingLedgerReason:
        sanitizedBuilding
          ? sanitizedBuilding.manualBuildingLedgerReason
          : '건축물대장 자동 조회가 불가해 다음 단계에서 건축물대장 PDF 보조 업로드를 권장합니다.',
      lawSnapshotDate: new Date().toISOString().slice(0, 10),
    },
  };
}
