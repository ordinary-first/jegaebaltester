-- =================================================================
-- 0006_hybrid_zone_db.sql
-- 목적: 서울 재개발 2-Layer 하이브리드 구역 DB 전환 (Phase A + Phase B)
--   - Layer 1: 서울플랜+ 마스터(OA-23112~23115) & 공간 경계 폴리곤(OA-22712)
--   - Layer 2: 서울시보(OA-23063) · 국토부/LH · 토허제 이벤트 패치 큐(zone_patch_drafts)
--   - 5대 법률 + NON_REDEV(비정비사업) 1차 필터링 + PostGIS Point-in-Polygon RPC
-- =================================================================

-- 1. seoul_zones 제약조건 확장 (NON_REDEV + MASTER_SYNCED)
ALTER TABLE seoul_zones DROP CONSTRAINT IF EXISTS seoul_zones_project_law_check;
ALTER TABLE seoul_zones ADD CONSTRAINT seoul_zones_project_law_check
  CHECK (project_law IN (
    'URBAN_REDEV',        -- 도시정비법 (일반·신통기획·공공재개발·도시정비형)
    'MOA_TOWN',           -- 소규모주택정비법 (모아타운·모아통합기획·가로주택·소규모)
    'PUBLIC_COMPLEX',     -- 공공주택 특별법 (도심 공공주택 복합사업)
    'PRIVATE_COMPLEX',    -- 도심복합개발법 (민간 도심복합개발사업)
    'PROMOTION_DISTRICT', -- 도시재정비촉진법 (재정비촉진지구·뉴타운·존치구역)
    'NON_REDEV'           -- 비정비사업 1차 필터 (지구단위계획·지역주택조합·비조합 역세권활성화·청년안심주택 등)
  ));

ALTER TABLE seoul_zones DROP CONSTRAINT IF EXISTS seoul_zones_verified_status_check;
ALTER TABLE seoul_zones ADD CONSTRAINT seoul_zones_verified_status_check
  CHECK (verified_status IN ('AI_DRAFT', 'MASTER_SYNCED', 'VERIFIED', 'ARCHIVED'));

-- 2. Layer 1(Bulk Sync 마스터·공간) & Layer 2(고시 핵심 판정 패치) 컬럼 보강
ALTER TABLE seoul_zones
  -- [Layer 1: 마스터 식별 · 공간 출처]
  ADD COLUMN IF NOT EXISTS external_source_key VARCHAR(120),
  ADD COLUMN IF NOT EXISTS external_source_dataset VARCHAR(40),
  ADD COLUMN IF NOT EXISTS source_sclas_code VARCHAR(20),
  ADD COLUMN IF NOT EXISTS source_propel_code VARCHAR(20),
  ADD COLUMN IF NOT EXISTS cleanup_url TEXT,
  ADD COLUMN IF NOT EXISTS boundary_source VARCHAR(60),
  ADD COLUMN IF NOT EXISTS boundary_updated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS master_synced_at TIMESTAMPTZ,

  -- [Layer 2: 물딱지 핵심 판정 메타데이터]
  ADD COLUMN IF NOT EXISTS base_date_compare_target VARCHAR(30) NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS has_construction_start_exception BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS exception_clause_text TEXT,
  ADD COLUMN IF NOT EXISTS toheoje_area_threshold_m2 NUMERIC(6,2),
  ADD COLUMN IF NOT EXISTS patch_updated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS zone_lifecycle_status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE';

ALTER TABLE seoul_zones DROP CONSTRAINT IF EXISTS seoul_zones_base_date_compare_target_check;
ALTER TABLE seoul_zones ADD CONSTRAINT seoul_zones_base_date_compare_target_check
  CHECK (base_date_compare_target IN (
    'PRESERVATION_REG',    -- 소유권보존등기(접수)일 기준
    'CONSTRUCTION_START',  -- 착공신고일 예외 단서 (기존 모아타운 등)
    'SALE_ACQUISITION',    -- 매매·소유권이전 취득일 기준 (공공주택 특별법 우선공급기준일)
    'UNKNOWN'              -- 기준일 미고시 / 미확인
  ));

ALTER TABLE seoul_zones DROP CONSTRAINT IF EXISTS seoul_zones_lifecycle_status_check;
ALTER TABLE seoul_zones ADD CONSTRAINT seoul_zones_lifecycle_status_check
  CHECK (zone_lifecycle_status IN ('ACTIVE', 'CANCELLED', 'COMPLETED'));

CREATE UNIQUE INDEX IF NOT EXISTS idx_zones_external_source_key
  ON seoul_zones(external_source_key) WHERE external_source_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_zones_lifecycle_status
  ON seoul_zones(verified_status, zone_lifecycle_status, gu_code, dong_name);

-- 3. 기존 VERIFIED 구역 Layer 2 핵심 컬럼 정합성 백필
UPDATE seoul_zones
SET
  base_date_compare_target = CASE
    WHEN project_law = 'PUBLIC_COMPLEX' THEN 'SALE_ACQUISITION'
    WHEN project_law = 'MOA_TOWN'
         AND rights_cutoff_date IS NOT NULL
         AND rights_cutoff_date < DATE '2026-10-01'
         AND COALESCE(cutoff_trigger_type, 'APPROVAL_OR_PRESERVATION') <> 'PRESERVATION_REG'
      THEN 'CONSTRUCTION_START'
    WHEN rights_cutoff_date IS NOT NULL THEN 'PRESERVATION_REG'
    ELSE 'UNKNOWN'
  END,
  has_construction_start_exception = CASE
    WHEN project_law = 'MOA_TOWN'
         AND rights_cutoff_date IS NOT NULL
         AND rights_cutoff_date < DATE '2026-10-01'
         AND COALESCE(cutoff_trigger_type, 'APPROVAL_OR_PRESERVATION') <> 'PRESERVATION_REG'
      THEN TRUE
    ELSE FALSE
  END,
  cutoff_trigger_type = CASE
    WHEN project_law = 'MOA_TOWN'
         AND rights_cutoff_date IS NOT NULL
         AND rights_cutoff_date < DATE '2026-10-01'
         AND COALESCE(cutoff_trigger_type, 'APPROVAL_OR_PRESERVATION') = 'APPROVAL_OR_PRESERVATION'
      THEN 'CONSTRUCTION_START_EXEMPTION'
    WHEN project_law IN ('URBAN_REDEV', 'PROMOTION_DISTRICT', 'PRIVATE_COMPLEX')
         AND rights_cutoff_date IS NOT NULL
         AND COALESCE(cutoff_trigger_type, 'APPROVAL_OR_PRESERVATION') = 'APPROVAL_OR_PRESERVATION'
      THEN 'PRESERVATION_REG'
    ELSE cutoff_trigger_type
  END,
  exception_clause_text = CASE
    WHEN project_law = 'MOA_TOWN'
         AND rights_cutoff_date IS NOT NULL
         AND rights_cutoff_date < DATE '2026-10-01'
         AND exception_clause_text IS NULL
      THEN '권리산정기준일 전 건축허가를 받아 착공신고를 마친 경우 조합설립인가 전 소유권 확보 조건부 예외 적용 (서울시 2026.10 개편 이전 모아타운 고시 단서)'
    ELSE exception_clause_text
  END,
  toheoje_area_threshold_m2 = CASE
    WHEN is_toheoje = TRUE AND toheoje_scope = 'ALL' AND toheoje_area_threshold_m2 IS NULL
      THEN 6.00
    ELSE toheoje_area_threshold_m2
  END,
  patch_updated_at = COALESCE(patch_updated_at, updated_at)
WHERE verified_status = 'VERIFIED';

-- 4. Layer 2 이벤트 패치 제안·승인 큐 테이블 (신규 생성 · 메타 패치 · 구역 해제 통합 관리)
CREATE TABLE IF NOT EXISTS zone_patch_drafts (
  patch_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dedup_key           VARCHAR(220) NOT NULL UNIQUE,
  target_zone_id      UUID REFERENCES seoul_zones(zone_id) ON DELETE CASCADE,
  target_zone_name    VARCHAR(160) NOT NULL,
  gu_name             VARCHAR(20),
  dong_name           VARCHAR(30),
  patch_action        VARCHAR(20) NOT NULL CHECK (patch_action IN ('CREATE_ZONE', 'UPDATE_META', 'CANCEL_ZONE')),
  source_provider     VARCHAR(30) NOT NULL CHECK (source_provider IN ('OA_23063_GAZETTE', 'MOLIT_LH', 'LAND_SEOUL_TOHEOJE', 'MANUAL')),
  source_notice_no    VARCHAR(120) NOT NULL,
  source_notice_date  DATE,
  source_notice_url   TEXT,
  raw_excerpt         TEXT,
  proposed_patch_json JSONB NOT NULL,
  review_status       VARCHAR(20) NOT NULL DEFAULT 'PENDING'
    CHECK (review_status IN ('PENDING', 'APPLIED', 'DISMISSED')),
  reviewed_by         VARCHAR(120),
  reviewed_at         TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_patch_drafts_status
  ON zone_patch_drafts(review_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_patch_drafts_target_zone
  ON zone_patch_drafts(target_zone_id);

DROP TRIGGER IF EXISTS set_timestamp_zone_patch_drafts ON zone_patch_drafts;
CREATE TRIGGER set_timestamp_zone_patch_drafts
  BEFORE UPDATE ON zone_patch_drafts
  FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

ALTER TABLE zone_patch_drafts ENABLE ROW LEVEL SECURITY;

-- 5. admin_sync_logs 제약조건 확장 (Layer 1 Bulk Sync · 국토부 · 토허제 · 패치/해제/오류 로그 지원)
ALTER TABLE admin_sync_logs DROP CONSTRAINT IF EXISTS admin_sync_logs_job_type_check;
ALTER TABLE admin_sync_logs ADD CONSTRAINT admin_sync_logs_job_type_check
  CHECK (job_type IN ('LAW_DIFF', 'SEOUL_GAZETTE', 'MOLIT_NOTICE', 'TOHEOJE_SYNC', 'LAYER1_MASTER_SYNC'));

ALTER TABLE admin_sync_logs DROP CONSTRAINT IF EXISTS admin_sync_logs_ai_impact_level_check;
ALTER TABLE admin_sync_logs ADD CONSTRAINT admin_sync_logs_ai_impact_level_check
  CHECK (ai_impact_level IN (
    'NO_IMPACT',
    'ACTION_REQUIRED',
    'NEW_ZONE_DRAFT',
    'ZONE_PATCH_DRAFT',
    'ZONE_CANCEL_DRAFT',
    'SYNC_ERROR'
  ));

-- 6. PostGIS Point-in-Polygon + 10m 경계 버퍼 매칭 RPC (다중 중첩 우선순위 포함)
-- 우선순위:
--   1) ST_Covers(INSIDE) > ST_DWithin(BORDER_TOUCH)
--   2) 개별 정비구역(Tier 0) > 촉진지구 전체 경계(BZ401, Tier 1) > 비정비 개별사업(Tier 2) > 도시재생활성화(BZ604, Tier 3)
--   3) VERIFIED(Layer 2 검증 완료) > MASTER_SYNCED(Layer 1 폴리곤)
--   4) 법률 엄격도: PUBLIC_COMPLEX > MOA_TOWN > URBAN_REDEV > PROMOTION_DISTRICT > PRIVATE_COMPLEX > NON_REDEV
--   5) 면적이 더 좁은(구체적인) 구역 우선, 동률 시 거리순
CREATE OR REPLACE FUNCTION match_zones_by_point(
  p_lon DOUBLE PRECISION,
  p_lat DOUBLE PRECISION,
  p_buffer_meters DOUBLE PRECISION DEFAULT 10.0
)
RETURNS TABLE (
  zone_id UUID,
  gu_code CHAR(5),
  gu_name VARCHAR(20),
  dong_name VARCHAR(30),
  zone_name VARCHAR(120),
  project_law VARCHAR(30),
  sub_type VARCHAR(30),
  current_stage VARCHAR(40),
  rights_cutoff_date DATE,
  cutoff_basis_type VARCHAR(30),
  is_toheoje BOOLEAN,
  toheoje_scope VARCHAR(20),
  toheoje_until DATE,
  toheoje_area_threshold_m2 NUMERIC(6,2),
  is_speculative_zone BOOLEAN,
  source_notice_no VARCHAR(80),
  source_notice_url TEXT,
  is_retention_zone BOOLEAN,
  is_pre_20100716_ordinance_zone BOOLEAN,
  project_app_before_20180124 BOOLEAN,
  is_delayed_over_3yr_after_start BOOLEAN,
  has_cutoff_litigation BOOLEAN,
  cutoff_trigger_type VARCHAR(30),
  base_date_compare_target VARCHAR(30),
  has_construction_start_exception BOOLEAN,
  exception_clause_text TEXT,
  verified_status VARCHAR(20),
  zone_lifecycle_status VARCHAR(20),
  boundary_source VARCHAR(60),
  cleanup_url TEXT,
  inclusion_status VARCHAR(20),
  distance_meters DOUBLE PRECISION
)
LANGUAGE sql STABLE SECURITY DEFINER AS $$
  WITH pt AS (
    SELECT ST_SetSRID(ST_MakePoint(p_lon, p_lat), 4326) AS g
  )
  SELECT
    z.zone_id,
    z.gu_code,
    z.gu_name,
    z.dong_name,
    z.zone_name,
    z.project_law,
    z.sub_type,
    z.current_stage,
    z.rights_cutoff_date,
    z.cutoff_basis_type,
    z.is_toheoje,
    z.toheoje_scope,
    z.toheoje_until,
    z.toheoje_area_threshold_m2,
    z.is_speculative_zone,
    z.source_notice_no,
    z.source_notice_url,
    z.is_retention_zone,
    z.is_pre_20100716_ordinance_zone,
    z.project_app_before_20180124,
    z.is_delayed_over_3yr_after_start,
    z.has_cutoff_litigation,
    z.cutoff_trigger_type,
    z.base_date_compare_target,
    z.has_construction_start_exception,
    z.exception_clause_text,
    z.verified_status,
    z.zone_lifecycle_status,
    z.boundary_source,
    z.cleanup_url,
    CASE
      WHEN ST_Covers(z.boundary_geom, pt.g) THEN 'INSIDE'::VARCHAR(20)
      ELSE 'BORDER_TOUCH'::VARCHAR(20)
    END AS inclusion_status,
    ST_Distance(z.boundary_geom::geography, pt.g::geography) AS distance_meters
  FROM seoul_zones z, pt
  WHERE z.verified_status IN ('VERIFIED', 'MASTER_SYNCED')
    AND z.zone_lifecycle_status = 'ACTIVE'
    AND z.boundary_geom IS NOT NULL
    AND (
      ST_Covers(z.boundary_geom, pt.g)
      OR ST_DWithin(z.boundary_geom::geography, pt.g::geography, p_buffer_meters)
    )
  ORDER BY
    CASE WHEN ST_Covers(z.boundary_geom, pt.g) THEN 0 ELSE 1 END,
    CASE
      WHEN z.project_law <> 'NON_REDEV'
           AND COALESCE(z.sub_type, '') NOT IN ('PROMO_DISTRICT_OUTER', 'URBAN_REGEN_AREA')
        THEN 0
      WHEN COALESCE(z.sub_type, '') = 'PROMO_DISTRICT_OUTER' THEN 1
      WHEN z.project_law = 'NON_REDEV'
           AND COALESCE(z.sub_type, '') <> 'URBAN_REGEN_AREA'
        THEN 2
      ELSE 3
    END,
    CASE WHEN z.verified_status = 'VERIFIED' THEN 0 ELSE 1 END,
    CASE z.project_law
      WHEN 'PUBLIC_COMPLEX' THEN 1
      WHEN 'MOA_TOWN' THEN 2
      WHEN 'URBAN_REDEV' THEN 3
      WHEN 'PROMOTION_DISTRICT' THEN 4
      WHEN 'PRIVATE_COMPLEX' THEN 5
      ELSE 6
    END,
    ST_Area(z.boundary_geom::geography) ASC,
    ST_Distance(z.boundary_geom::geography, pt.g::geography) ASC
  LIMIT 5;
$$;

REVOKE ALL ON FUNCTION match_zones_by_point(DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION match_zones_by_point(DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION) TO service_role;

-- 7. Layer 1 Bulk Sync 전용 PostGIS 폴리곤 안전 적재 RPC (Layer 2 검증 컬럼 절대 보호)
CREATE OR REPLACE FUNCTION upsert_seoul_zone_layer1(
  p_external_source_key VARCHAR(120),
  p_external_source_dataset VARCHAR(40),
  p_gu_code CHAR(5),
  p_gu_name VARCHAR(20),
  p_dong_name VARCHAR(30),
  p_zone_name VARCHAR(120),
  p_project_law VARCHAR(30),
  p_sub_type VARCHAR(30),
  p_current_stage VARCHAR(40),
  p_source_sclas_code VARCHAR(20),
  p_source_propel_code VARCHAR(20),
  p_zone_lifecycle_status VARCHAR(20),
  p_is_retention_zone BOOLEAN,
  p_est_total_units INTEGER,
  p_cleanup_url TEXT,
  p_boundary_source VARCHAR(60),
  p_wkt TEXT,
  p_existing_zone_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_geom GEOMETRY(MultiPolygon, 4326);
  v_target_id UUID;
BEGIN
  IF p_wkt IS NOT NULL AND length(trim(p_wkt)) > 0 THEN
    v_geom := ST_CollectionExtract(
      ST_MakeValid(ST_SetSRID(ST_GeomFromText(p_wkt), 4326)),
      3
    );
    IF v_geom IS NOT NULL AND NOT ST_IsEmpty(v_geom) THEN
      v_geom := ST_Multi(v_geom);
    ELSE
      v_geom := NULL;
    END IF;
  END IF;

  IF p_existing_zone_id IS NOT NULL THEN
    -- 기존 VERIFIED(또는 매칭된) 구역에는 Layer 1 공간·출처 정보만 결합하고 Layer 2 판정 메타는 절대 보존!
    UPDATE seoul_zones
    SET
      external_source_key = COALESCE(external_source_key, p_external_source_key),
      external_source_dataset = COALESCE(external_source_dataset, p_external_source_dataset),
      source_sclas_code = COALESCE(p_source_sclas_code, source_sclas_code),
      source_propel_code = COALESCE(p_source_propel_code, source_propel_code),
      cleanup_url = COALESCE(p_cleanup_url, cleanup_url),
      est_total_units = COALESCE(est_total_units, p_est_total_units),
      boundary_geom = COALESCE(v_geom, boundary_geom),
      boundary_source = CASE WHEN v_geom IS NOT NULL THEN p_boundary_source ELSE boundary_source END,
      boundary_updated_at = CASE WHEN v_geom IS NOT NULL THEN NOW() ELSE boundary_updated_at END,
      master_synced_at = NOW()
    WHERE zone_id = p_existing_zone_id
    RETURNING zone_id INTO v_target_id;

    IF v_target_id IS NOT NULL THEN
      RETURN v_target_id;
    END IF;
  END IF;

  INSERT INTO seoul_zones (
    external_source_key,
    external_source_dataset,
    gu_code,
    gu_name,
    dong_name,
    zone_name,
    project_law,
    sub_type,
    current_stage,
    source_sclas_code,
    source_propel_code,
    zone_lifecycle_status,
    is_retention_zone,
    est_total_units,
    cleanup_url,
    boundary_geom,
    boundary_source,
    boundary_updated_at,
    master_synced_at,
    verified_status,
    is_speculative_zone
  )
  VALUES (
    p_external_source_key,
    p_external_source_dataset,
    p_gu_code,
    p_gu_name,
    p_dong_name,
    p_zone_name,
    p_project_law,
    p_sub_type,
    p_current_stage,
    p_source_sclas_code,
    p_source_propel_code,
    COALESCE(p_zone_lifecycle_status, 'ACTIVE'),
    COALESCE(p_is_retention_zone, FALSE),
    p_est_total_units,
    p_cleanup_url,
    v_geom,
    CASE WHEN v_geom IS NOT NULL THEN p_boundary_source ELSE NULL END,
    CASE WHEN v_geom IS NOT NULL THEN NOW() ELSE NULL END,
    NOW(),
    'MASTER_SYNCED',
    TRUE
  )
  ON CONFLICT (external_source_key) WHERE external_source_key IS NOT NULL
  DO UPDATE SET
    -- Layer 2(verified_status='VERIFIED'의 기준일·토허제·고시번호 등)는 건드리지 않고 Layer 1만 최신화
    external_source_dataset = EXCLUDED.external_source_dataset,
    source_sclas_code = COALESCE(EXCLUDED.source_sclas_code, seoul_zones.source_sclas_code),
    source_propel_code = COALESCE(EXCLUDED.source_propel_code, seoul_zones.source_propel_code),
    cleanup_url = COALESCE(EXCLUDED.cleanup_url, seoul_zones.cleanup_url),
    est_total_units = COALESCE(seoul_zones.est_total_units, EXCLUDED.est_total_units),
    zone_lifecycle_status = CASE
      WHEN seoul_zones.verified_status = 'VERIFIED' THEN seoul_zones.zone_lifecycle_status
      ELSE EXCLUDED.zone_lifecycle_status
    END,
    current_stage = CASE
      WHEN seoul_zones.verified_status = 'VERIFIED' THEN seoul_zones.current_stage
      ELSE EXCLUDED.current_stage
    END,
    boundary_geom = COALESCE(EXCLUDED.boundary_geom, seoul_zones.boundary_geom),
    boundary_source = CASE
      WHEN EXCLUDED.boundary_geom IS NOT NULL THEN EXCLUDED.boundary_source
      ELSE seoul_zones.boundary_source
    END,
    boundary_updated_at = CASE
      WHEN EXCLUDED.boundary_geom IS NOT NULL THEN NOW()
      ELSE seoul_zones.boundary_updated_at
    END,
    master_synced_at = NOW()
  RETURNING zone_id INTO v_target_id;

  RETURN v_target_id;
END;
$$;

REVOKE ALL ON FUNCTION upsert_seoul_zone_layer1(
  VARCHAR, VARCHAR, CHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR,
  VARCHAR, VARCHAR, VARCHAR, BOOLEAN, INTEGER, TEXT, VARCHAR, TEXT, UUID
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION upsert_seoul_zone_layer1(
  VARCHAR, VARCHAR, CHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR,
  VARCHAR, VARCHAR, VARCHAR, BOOLEAN, INTEGER, TEXT, VARCHAR, TEXT, UUID
) TO service_role;
