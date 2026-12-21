import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { lookupParcelByAddress, isSeoulPnu, type VworldParcelInfo } from '@/lib/external/vworld';
import { lookupBuildingHub, type BuildingHubSpec } from '@/lib/external/buildingHub';
import seedZones from '@/../supabase/seed/seoul_zones_seed.json';
import type { InclusionStatus, ProjectLaw, ProjectStage, ToheojeScope } from '@/lib/rules/types';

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
  isSpeculativeZone: boolean;
  estTotalUnits: number | null;
  estOwnersCount: number | null;
  sourceNoticeNo: string | null;
  inclusionStatus: InclusionStatus;
  matched: boolean;
  // v2.0 법률 레드팀 패치 컬럼
  isRetentionZone: boolean;
  isPre20100716OrdinanceZone: boolean;
  projectAppBefore20180124: boolean;
  isDelayedOver3YrAfterStart: boolean;
  hasCutoffLitigation: boolean;
  cutoffTriggerType: string | null;
}

export interface FreeLookupSuccessBody {
  parcel: VworldParcelInfo;
  zone: ZoneLookupInfo | null;
  isUnassignedZone: boolean;
  unassignedZoneNotice: string | null;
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

interface RawZoneRow {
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
  is_speculative_zone: boolean;
  est_total_units?: number | null;
  est_owners_count?: number | null;
  source_notice_no?: string | null;
  verified_status?: string;
  is_retention_zone?: boolean;
  is_pre_20100716_ordinance_zone?: boolean;
  project_app_before_20180124?: boolean;
  is_delayed_over_3yr_after_start?: boolean;
  has_cutoff_litigation?: boolean;
  cutoff_trigger_type?: string | null;
}

function scoreZoneMatch(zone: RawZoneRow, jibun: string, address: string): number {
  let score = 1;
  if (jibun && zone.zone_name.includes(jibun)) score += 100;
  const mainBun = jibun.split('-')[0];
  if (mainBun && mainBun.length >= 2 && zone.zone_name.includes(mainBun)) score += 30;
  if (address.includes('모아') && zone.project_law === 'MOA_TOWN') score += 50;
  if (address.includes('복합') && zone.project_law === 'PUBLIC_COMPLEX') score += 50;
  return score;
}

function toZoneLookupInfo(row: RawZoneRow, inclusionStatus: InclusionStatus): ZoneLookupInfo {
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
  };
}

async function resolveZoneFromDbOrSeed(
  pnu: string,
  guCode: string,
  dongName: string,
  jibun: string,
  address: string
): Promise<{ zone: ZoneLookupInfo | null; hasRecentUnverifiedDraftInDong: boolean }> {
  const admin = getSupabaseAdminClient();
  let hasRecentUnverifiedDraftInDong = false;
  const normalizedDong = dongName.replace(/[0-9]+가$/, '');
  const dongCandidates = Array.from(new Set([dongName, normalizedDong].filter(Boolean)));

  if (admin) {
    try {
      const { data: parcelMap } = await admin
        .from('parcel_zone_map')
        .select('inclusion_status, seoul_zones(*)')
        .eq('pnu', pnu)
        .maybeSingle();

      if (parcelMap?.seoul_zones) {
        const z = parcelMap.seoul_zones as unknown as RawZoneRow;
        if (z.verified_status === 'VERIFIED') {
          return {
            zone: toZoneLookupInfo(z, parcelMap.inclusion_status as InclusionStatus),
            hasRecentUnverifiedDraftInDong: false,
          };
        }
      }

      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const { count: draftCount } = await admin
        .from('seoul_zones')
        .select('zone_id', { count: 'exact', head: true })
        .eq('gu_code', guCode)
        .in('dong_name', dongCandidates)
        .eq('verified_status', 'AI_DRAFT')
        .gte('created_at', sevenDaysAgo);

      hasRecentUnverifiedDraftInDong = (draftCount ?? 0) > 0;

      const { data: candidates } = await admin
        .from('seoul_zones')
        .select('*')
        .eq('gu_code', guCode)
        .in('dong_name', dongCandidates)
        .eq('verified_status', 'VERIFIED');

      if (candidates && candidates.length > 0) {
        const best = [...(candidates as RawZoneRow[])].sort(
          (a, b) => scoreZoneMatch(b, jibun, address) - scoreZoneMatch(a, jibun, address)
        )[0];
        if (best) {
          return {
            zone: toZoneLookupInfo(best, 'INSIDE'),
            hasRecentUnverifiedDraftInDong,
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
    const best = [...seedCandidates].sort(
      (a, b) => scoreZoneMatch(b, jibun, address) - scoreZoneMatch(a, jibun, address)
    )[0];
    if (best) {
      return {
        zone: toZoneLookupInfo(best, 'INSIDE'),
        hasRecentUnverifiedDraftInDong,
      };
    }
  }

  return { zone: null, hasRecentUnverifiedDraftInDong };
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
      input.address
    ),
  ]);

  const building = buildingRes.ok ? buildingRes.data : null;
  const isRoadParcelToheoje =
    parcel.landCategory.trim() === '도' || parcel.landCategory.trim() === '도로';

  return {
    status: 200,
    body: {
      parcel,
      zone: zoneMatch.zone,
      isUnassignedZone: zoneMatch.zone === null,
      unassignedZoneNotice:
        zoneMatch.zone === null
          ? '현재 DB 미등록 초기 구역이거나 구역 외 매물입니다. 등기부 PDF를 올리시면 건물 하자·근생·임차권·가상 기준일 시뮬레이션 17대 항목은 지금 바로 검사할 수 있습니다.'
          : null,
      hasRecentUnverifiedDraftInDong: zoneMatch.hasRecentUnverifiedDraftInDong,
      isRoadParcelToheoje,
      building,
      requiresManualBuildingLedger: building?.requiresManualBuildingLedger ?? true,
      manualBuildingLedgerReason:
        building?.manualBuildingLedgerReason ??
        '건축물대장 자동 조회가 불가해 다음 단계에서 건축물대장 PDF 보조 업로드를 권장합니다.',
      lawSnapshotDate: new Date().toISOString().slice(0, 10),
    },
  };
}
