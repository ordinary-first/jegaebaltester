# 03. Database Schema (Supabase PostgreSQL + PostGIS) & 시드 명세

---

## 1. 전체 SQL 마이그레이션 DDL (`supabase/migrations/0001_initial_schema.sql`)

안티그래비티는 본 SQL을 그대로 마이그레이션 파일로 생성하고 로컬/원격 Supabase에 적용한다.

```sql
-- 0. 필수 확장 모듈
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 공통 updated_at 자동 갱신 트리거 함수
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =========================================================
-- 1. legal_provisions: 국가법령·서울시 조례 시계열 버전 스냅샷
-- =========================================================
CREATE TABLE legal_provisions (
    id              BIGSERIAL PRIMARY KEY,
    law_code        VARCHAR(40) NOT NULL,           -- 'DOJUNG_ACT', 'MOA_ACT', 'PUBLIC_HOUSING_ACT', 'PRIVATE_COMPLEX_ACT', 'SEOUL_DOJUNG_ORD', 'SEOUL_MOA_ORD'
    article_no      VARCHAR(60) NOT NULL,           -- '제36조제1항', '부칙 제5조(2003.12.30)'
    law_version     VARCHAR(30) NOT NULL,           -- '2026-07-01_rev1'
    effective_from  DATE NOT NULL,
    effective_to    DATE NOT NULL DEFAULT '9999-12-31',
    content_text    TEXT NOT NULL,
    content_hash    CHAR(64) NOT NULL,              -- SHA-256 Diff 감지용
    source_url      TEXT NOT NULL,                  -- 국가법령정보센터 원문 링크
    impact_rules    TEXT[] NOT NULL DEFAULT '{}',   -- 연결된 룰 ID 예: ARRAY['R01','R02']
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (law_code, article_no, effective_from)
);
CREATE INDEX idx_legal_lookup ON legal_provisions(law_code, effective_from, effective_to);

-- =========================================================
-- 2. seoul_zones: 서울특별시 정비구역 마스터 DB (SSOT)
-- =========================================================
CREATE TABLE seoul_zones (
    zone_id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gu_code             CHAR(5) NOT NULL CHECK (gu_code LIKE '11%'), -- 서울특별시 자치구 코드 강제
    gu_name             VARCHAR(20) NOT NULL,
    dong_name           VARCHAR(30) NOT NULL,
    zone_name           VARCHAR(120) NOT NULL,
    project_law         VARCHAR(30) NOT NULL CHECK (project_law IN (
                            'URBAN_REDEV', 'MOA_TOWN', 'PUBLIC_COMPLEX', 'PRIVATE_COMPLEX'
                        )),
    sub_type            VARCHAR(30),                -- 'SHINTONG', 'MOA_INTEGRATED', 'GARO', 'GENERAL', 'PUBLIC_REDEV'
    current_stage       VARCHAR(40) NOT NULL CHECK (current_stage IN (
                            'PRE_CANDIDATE', 'CANDIDATE', 'ZONE_DESIGNATED',
                            'UNION_OR_TRUST', 'CONTRACTOR_SELECTED', 'PROJECT_APPROVED', 'MGMT_DISPOSAL'
                        )),
    rights_cutoff_date  DATE,                       -- 권리산정기준일 / 우선공급기준일
    cutoff_basis_type   VARCHAR(30),                -- 'GU_RECOMMEND_RETRO', 'BULK_20220128', 'PUBLIC_20210629', 'ZONE_NOTICE'
    is_toheoje          BOOLEAN NOT NULL DEFAULT FALSE,
    toheoje_scope       VARCHAR(20) NOT NULL DEFAULT 'NONE' CHECK (toheoje_scope IN ('ALL', 'ROAD_ONLY', 'NONE')),
    toheoje_until       DATE,
    is_speculative_zone BOOLEAN NOT NULL DEFAULT TRUE,
    est_total_units     INTEGER,                    -- 예상 총 건립세대수
    est_owners_count    INTEGER,                    -- 추정 토지등소유자 수
    boundary_geom       GEOMETRY(MultiPolygon, 4326),
    source_notice_no    VARCHAR(80),                -- 예: '서울시고시 제2026-265호'
    source_notice_url   TEXT,
    verified_status     VARCHAR(20) NOT NULL DEFAULT 'AI_DRAFT' CHECK (verified_status IN ('AI_DRAFT', 'VERIFIED', 'ARCHIVED')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_zones_gu_dong ON seoul_zones(gu_code, dong_name, verified_status);
CREATE INDEX idx_zones_geom ON seoul_zones USING GIST(boundary_geom);
CREATE TRIGGER set_timestamp_seoul_zones BEFORE UPDATE ON seoul_zones FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

-- =========================================================
-- 3. parcel_zone_map: 19자리 PNU <-> 정비구역 초고속 매핑
-- =========================================================
CREATE TABLE parcel_zone_map (
    pnu                 CHAR(19) NOT NULL CHECK (pnu LIKE '11%'),
    zone_id             UUID NOT NULL REFERENCES seoul_zones(zone_id) ON DELETE CASCADE,
    inclusion_status    VARCHAR(20) NOT NULL CHECK (inclusion_status IN ('INSIDE', 'BORDER_TOUCH', 'EXCLUDED_RISK')),
    land_category       VARCHAR(10),                -- '대', '도', '잡' 등
    PRIMARY KEY (pnu, zone_id)
);
CREATE INDEX idx_parcel_pnu ON parcel_zone_map(pnu);

-- =========================================================
-- 4. external_api_cache: 건축HUB·브이월드 API 응답 캐시
-- =========================================================
CREATE TABLE external_api_cache (
    cache_key           VARCHAR(160) PRIMARY KEY,   -- 'hub:1156013200101130005:401' | 'vworld:1156013200101130005'
    provider            VARCHAR(20) NOT NULL CHECK (provider IN ('BUILDING_HUB', 'VWORLD')),
    payload_json        JSONB NOT NULL,
    expires_at          TIMESTAMPTZ NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_cache_expires ON external_api_cache(expires_at);

-- =========================================================
-- 5. audit_reports: 진단 리포트 & 법적 감사 추적(Audit Trail)
-- =========================================================
CREATE TABLE audit_reports (
    report_id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    guest_session_hash  CHAR(64),                   -- 비회원 세션 토큰 SHA-256 해시
    pnu                 CHAR(19) NOT NULL,
    full_address        TEXT NOT NULL,
    unit_name           VARCHAR(50),
    zone_id             UUID REFERENCES seoul_zones(zone_id),
    rule_engine_version VARCHAR(20) NOT NULL,       -- 예: 'v1.0.0'
    law_snapshot_date   DATE NOT NULL,
    normalized_input    JSONB NOT NULL,             -- PII 완전 제거된 정규화 스펙
    zone_snapshot_json  JSONB NOT NULL,             -- 판정 시점 구역 정보 영구 박제
    rule_results_json   JSONB NOT NULL,             -- Stage 2 불변 판정 배열
    defense_kit_json    JSONB,                      -- Stage 3 방어 특약·구청 대본·분담금 추정
    overall_grade       VARCHAR(10) NOT NULL CHECK (overall_grade IN ('RED', 'ORANGE', 'YELLOW', 'PASS')),
    red_count           SMALLINT NOT NULL DEFAULT 0,
    orange_count        SMALLINT NOT NULL DEFAULT 0,
    yellow_count        SMALLINT NOT NULL DEFAULT 0,
    pass_count          SMALLINT NOT NULL DEFAULT 0,
    is_unlocked         BOOLEAN NOT NULL DEFAULT FALSE,
    unlocked_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_reports_user ON audit_reports(user_id, created_at DESC);
CREATE INDEX idx_reports_guest ON audit_reports(guest_session_hash);

-- =========================================================
-- 6. orders: 결제 주문 및 3건 패스 크레딧 관리
-- =========================================================
CREATE TABLE orders (
    order_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    guest_session_hash  CHAR(64),
    report_id           UUID REFERENCES audit_reports(report_id),
    provider            VARCHAR(20) NOT NULL CHECK (provider IN ('LATPEED', 'PORTONE_V2', 'COUPON')),
    external_tx_id      VARCHAR(120) UNIQUE,        -- 웹훅 멱등성(Idempotency) 보장 키
    redeem_code         VARCHAR(32) UNIQUE,         -- 래피드 수동/이메일 코드 백업용
    plan_type           VARCHAR(20) NOT NULL CHECK (plan_type IN ('SINGLE_49K', 'PACK3_99K')),
    amount_krw          INTEGER NOT NULL,
    status              VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PAID', 'FAILED', 'REFUNDED')),
    total_credits       SMALLINT NOT NULL DEFAULT 1,
    remaining_credits   SMALLINT NOT NULL DEFAULT 0,
    buyer_email         VARCHAR(120),
    paid_at             TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_orders_tx ON orders(external_tx_id);

-- =========================================================
-- 7. admin_sync_logs: 일일 법령 Diff & 목요일 서울시보 감지 로그
-- =========================================================
CREATE TABLE admin_sync_logs (
    log_id              BIGSERIAL PRIMARY KEY,
    job_type            VARCHAR(30) NOT NULL CHECK (job_type IN ('LAW_DIFF', 'SEOUL_GAZETTE')),
    target_ref          VARCHAR(140) NOT NULL,      -- 법령명 또는 고시번호
    diff_summary        TEXT,
    ai_impact_level     VARCHAR(25) NOT NULL CHECK (ai_impact_level IN ('NO_IMPACT', 'ACTION_REQUIRED', 'NEW_ZONE_DRAFT')),
    linked_zone_id      UUID REFERENCES seoul_zones(zone_id) ON DELETE SET NULL,
    status              VARCHAR(20) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'APPROVED', 'DISMISSED')),
    raw_source_url      TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================
-- 8. Row Level Security (RLS) 정책
-- =========================================================
ALTER TABLE legal_provisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE seoul_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE parcel_zone_map ENABLE ROW LEVEL SECURITY;
ALTER TABLE external_api_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_sync_logs ENABLE ROW LEVEL SECURITY;

-- 공개 읽기 허용: 검증 완료된 구역·법령·필지 매핑만
CREATE POLICY "Public read verified zones" ON seoul_zones FOR SELECT USING (verified_status = 'VERIFIED');
CREATE POLICY "Public read parcel map" ON parcel_zone_map FOR SELECT USING (true);
CREATE POLICY "Public read legal provisions" ON legal_provisions FOR SELECT USING (true);

-- audit_reports, orders, cache, admin_sync_logs는 브라우저 직접 접근 전면 차단!
-- 반드시 Next.js Server Route (SUPABASE_SERVICE_ROLE_KEY)를 통해서만
-- is_unlocked 및 소유권/세션 검증 후 필터링된 DTO를 반환한다.
```

---

## 2. 초기 서울 핵심 정비구역 시드 데이터 (`supabase/seed/seoul_zones_seed.json`)

Phase 1 출시 전 거래가 활발한 서울 주요 자치구 핵심 구역 12곳을 1차 시드(대표 샘플)로 적재하고, 운영 전 50~80곳으로 확장한다.

```json
[
  {
    "gu_code": "11560", "gu_name": "영등포구", "dong_name": "신길동",
    "zone_name": "신길동 113-5 일대 (북신길 신통기획)",
    "project_law": "URBAN_REDEV", "sub_type": "SHINTONG", "current_stage": "CANDIDATE",
    "rights_cutoff_date": "2026-04-24", "cutoff_basis_type": "GU_RECOMMEND_RETRO",
    "is_toheoje": true, "toheoje_scope": "ALL", "toheoje_until": "2027-06-30",
    "is_speculative_zone": true, "verified_status": "VERIFIED"
  },
  {
    "gu_code": "11560", "gu_name": "영등포구", "dong_name": "신길동",
    "zone_name": "신길16-2구역 (신길동 314-14 일대)",
    "project_law": "URBAN_REDEV", "sub_type": "SHINTONG", "current_stage": "ZONE_DESIGNATED",
    "rights_cutoff_date": "2022-01-28", "cutoff_basis_type": "BULK_20220128",
    "is_toheoje": true, "toheoje_scope": "ALL", "toheoje_until": "2027-06-30",
    "is_speculative_zone": true, "est_total_units": 937, "verified_status": "VERIFIED"
  },
  {
    "gu_code": "11560", "gu_name": "영등포구", "dong_name": "신길동",
    "zone_name": "신길15구역 (도심공공주택복합사업)",
    "project_law": "PUBLIC_COMPLEX", "sub_type": "PUBLIC_COMPLEX", "current_stage": "ZONE_DESIGNATED",
    "rights_cutoff_date": "2021-06-29", "cutoff_basis_type": "PUBLIC_20210629",
    "is_toheoje": true, "toheoje_scope": "ALL", "toheoje_until": "2027-06-30",
    "is_speculative_zone": true, "est_total_units": 2792, "verified_status": "VERIFIED"
  },
  {
    "gu_code": "11560", "gu_name": "영등포구", "dong_name": "신길동",
    "zone_name": "신길동 90-31 일대 (여의대방로변 신통기획)",
    "project_law": "URBAN_REDEV", "sub_type": "SHINTONG", "current_stage": "CANDIDATE",
    "rights_cutoff_date": "2024-03-28", "cutoff_basis_type": "GU_RECOMMEND_RETRO",
    "is_toheoje": true, "toheoje_scope": "ALL", "toheoje_until": "2027-06-30",
    "is_speculative_zone": true, "est_total_units": 1163, "verified_status": "VERIFIED"
  },
  {
    "gu_code": "11545", "gu_name": "금천구", "dong_name": "시흥동",
    "zone_name": "독산시흥구역 (시흥1동 871 일대)",
    "project_law": "URBAN_REDEV", "sub_type": "SHINTONG", "current_stage": "UNION_OR_TRUST",
    "rights_cutoff_date": "2022-01-28", "cutoff_basis_type": "BULK_20220128",
    "is_toheoje": true, "toheoje_scope": "ALL", "toheoje_until": "2027-06-30",
    "is_speculative_zone": true, "est_total_units": 2072, "est_owners_count": 964, "verified_status": "VERIFIED"
  },
  {
    "gu_code": "11590", "gu_name": "동작구", "dong_name": "사당동",
    "zone_name": "사당17구역 (사당동 63-1 일대)",
    "project_law": "URBAN_REDEV", "sub_type": "SHINTONG", "current_stage": "UNION_OR_TRUST",
    "rights_cutoff_date": "2022-01-28", "cutoff_basis_type": "BULK_20220128",
    "is_toheoje": true, "toheoje_scope": "ALL", "toheoje_until": "2027-06-30",
    "is_speculative_zone": true, "verified_status": "VERIFIED"
  },
  {
    "gu_code": "11590", "gu_name": "동작구", "dong_name": "사당동",
    "zone_name": "사당동 모아타운 시범구역 (사당5동 일대)",
    "project_law": "MOA_TOWN", "sub_type": "MOA_INTEGRATED", "current_stage": "CANDIDATE",
    "rights_cutoff_date": "2022-01-28", "cutoff_basis_type": "BULK_20220128",
    "is_toheoje": true, "toheoje_scope": "ROAD_ONLY", "toheoje_until": "2027-06-30",
    "is_speculative_zone": true, "verified_status": "VERIFIED"
  },
  {
    "gu_code": "11170", "gu_name": "용산구", "dong_name": "청파동",
    "zone_name": "청파2구역 (청파동1가 89-18 일대)",
    "project_law": "URBAN_REDEV", "sub_type": "SHINTONG", "current_stage": "ZONE_DESIGNATED",
    "rights_cutoff_date": "2022-01-28", "cutoff_basis_type": "BULK_20220128",
    "is_toheoje": true, "toheoje_scope": "ALL", "toheoje_until": "2027-06-30",
    "is_speculative_zone": true, "est_total_units": 1905, "verified_status": "VERIFIED"
  },
  {
    "gu_code": "11230", "gu_name": "동대문구", "dong_name": "청량리동",
    "zone_name": "청량리동 19 일대 (신통기획)",
    "project_law": "URBAN_REDEV", "sub_type": "SHINTONG", "current_stage": "CANDIDATE",
    "rights_cutoff_date": "2022-01-28", "cutoff_basis_type": "BULK_20220128",
    "is_toheoje": true, "toheoje_scope": "ALL", "toheoje_until": "2027-06-30",
    "is_speculative_zone": true, "verified_status": "VERIFIED"
  },
  {
    "gu_code": "11380", "gu_name": "은평구", "dong_name": "갈현동",
    "zone_name": "갈현동 510-1 일대 (신통기획)",
    "project_law": "URBAN_REDEV", "sub_type": "SHINTONG", "current_stage": "CANDIDATE",
    "rights_cutoff_date": "2026-07-01", "cutoff_basis_type": "GU_RECOMMEND_RETRO",
    "is_toheoje": true, "toheoje_scope": "ALL", "toheoje_until": "2027-06-30",
    "is_speculative_zone": true, "verified_status": "VERIFIED"
  },
  {
    "gu_code": "11740", "gu_name": "강동구", "dong_name": "천호동",
    "zone_name": "천호동 모아타운 관리지역 일대",
    "project_law": "MOA_TOWN", "sub_type": "MOA_INTEGRATED", "current_stage": "ZONE_DESIGNATED",
    "rights_cutoff_date": "2022-01-28", "cutoff_basis_type": "BULK_20220128",
    "is_toheoje": true, "toheoje_scope": "ROAD_ONLY", "toheoje_until": "2027-06-30",
    "is_speculative_zone": true, "verified_status": "VERIFIED"
  },
  {
    "gu_code": "11290", "gu_name": "성북구", "dong_name": "장위동",
    "zone_name": "장위11구역 (민간 도심복합개발 검토권)",
    "project_law": "PRIVATE_COMPLEX", "sub_type": "PRIVATE_COMPLEX", "current_stage": "PRE_CANDIDATE",
    "rights_cutoff_date": null, "cutoff_basis_type": null,
    "is_toheoje": false, "toheoje_scope": "NONE", "toheoje_until": null,
    "is_speculative_zone": true, "verified_status": "VERIFIED"
  }
]
```
