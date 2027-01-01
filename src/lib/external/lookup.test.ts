import { describe, expect, it } from 'vitest';
import { executeFreeLookup } from './lookupService';
import { splitPnuForBuildingHub } from './buildingHub';

describe('Task 3: 서울 25개구 게이트키퍼, 무료 조회(/api/lookup) & 건축HUB Smart Fallback', () => {
  it('서울 구역 지정 주소(영등포구 신길동 113-5) 조회 성공 및 권리산정기준일 2026-04-24 매칭', async () => {
    const res = await executeFreeLookup({
      address: '서울특별시 영등포구 신길동 113-5',
      unitName: '401호',
    });
    expect(res.status).toBe(200);
    if ('parcel' in res.body) {
      expect(res.body.parcel.pnu.startsWith('11')).toBe(true);
      expect(res.body.zone?.rightsCutoffDate).toBe('2026-04-24');
      expect(res.body.isUnassignedZone).toBe(false);
    }
  });

  it('서울 공식 구역 미지정 주소(강남구 역삼동 701-1)도 정상 200 반환 및 미등록 구역 전환 안내 제공', async () => {
    const res = await executeFreeLookup({
      address: '서울특별시 강남구 역삼동 701-1',
      unitName: '201호',
    });
    expect(res.status).toBe(200);
    if ('parcel' in res.body) {
      expect(res.body.parcel.pnu.startsWith('11')).toBe(true);
      expect(res.body.isUnassignedZone).toBe(true);
      expect(res.body.unassignedZoneNotice).toContain('현재 DB 미등록 초기 구역이거나 구역 외 매물입니다');
    }
  });

  it('신규 확장 구역(동작구 상도동 279) 조회 시 상도15구역 및 권리산정기준일 2022-01-28이 매칭된다', async () => {
    const res = await executeFreeLookup({
      address: '서울특별시 동작구 상도동 279',
      unitName: '302호',
    });
    expect(res.status).toBe(200);
    if ('parcel' in res.body) {
      expect(res.body.isUnassignedZone).toBe(false);
      expect(res.body.zone?.zoneName).toContain('상도15구역');
      expect(res.body.zone?.rightsCutoffDate).toBe('2022-01-28');
    }
  });

  it('동명 중복(은평구 신사동 vs 강남구 신사동)을 자치구 기준으로 정확히 구분한다', async () => {
    const eunpyeongRes = await executeFreeLookup({
      address: '서울특별시 은평구 신사동 237',
    });
    expect(eunpyeongRes.status).toBe(200);
    if ('parcel' in eunpyeongRes.body) {
      expect(eunpyeongRes.body.parcel.guCode).toBe('11380');
      expect(eunpyeongRes.body.zone?.zoneName).toContain('산새마을구역');
    }

    const gangnamRes = await executeFreeLookup({
      address: '서울특별시 강남구 신사동 500-1',
    });
    expect(gangnamRes.status).toBe(200);
    if ('parcel' in gangnamRes.body) {
      expect(gangnamRes.body.parcel.guCode).toBe('11680');
      expect(gangnamRes.body.isUnassignedZone).toBe(true);
    }
  });

  it('2·3단계 확장 구역(공항동 모아타운 · 양평13 공공재개발 · 방화2 재정비촉진)이 정확히 매칭된다', async () => {
    const moaRes = await executeFreeLookup({
      address: '서울특별시 강서구 공항동 55-327',
    });
    expect(moaRes.status).toBe(200);
    if ('parcel' in moaRes.body) {
      expect(moaRes.body.zone?.zoneName).toContain('공항동 55-327');
      expect(moaRes.body.zone?.rightsCutoffDate).toBe('2022-10-27');
      expect(moaRes.body.zone?.toheojeScope).toBe('ROAD_ONLY');
    }

    const publicRedevRes = await executeFreeLookup({
      address: '서울특별시 영등포구 양평동2가 33-20',
    });
    expect(publicRedevRes.status).toBe(200);
    if ('parcel' in publicRedevRes.body) {
      expect(publicRedevRes.body.zone?.zoneName).toContain('양평13구역');
      expect(publicRedevRes.body.zone?.rightsCutoffDate).toBe('2020-09-21');
    }

    const promoRes = await executeFreeLookup({
      address: '서울특별시 강서구 방화동 589-13',
    });
    expect(promoRes.status).toBe(200);
    if ('parcel' in promoRes.body) {
      expect(promoRes.body.zone?.zoneName).toContain('방화2구역');
      expect(promoRes.body.zone?.projectLaw).toBe('PROMOTION_DISTRICT');
    }
  });

  it('경기도 주소 입력 시 즉시 400 SEOUL_ONLY_SUPPORTED로 차단한다', async () => {
    const res = await executeFreeLookup({
      address: '경기도 성남시 분당구 정자동 178-1',
      unitName: '101호',
    });
    expect(res.status).toBe(400);
    if ('error' in res.body) {
      expect(res.body.error).toBe('SEOUL_ONLY_SUPPORTED');
    }
  });

  it('건축HUB 모의 타임아웃 시 requiresManualBuildingLedger: true Smart Fallback을 반환한다', async () => {
    const res = await executeFreeLookup({
      address: '서울특별시 영등포구 신길동 113-5',
      unitName: '401호',
      simulateHubTimeout: true,
    });
    expect(res.status).toBe(200);
    if ('requiresManualBuildingLedger' in res.body) {
      expect(res.body.requiresManualBuildingLedger).toBe(true);
      expect(res.body.manualBuildingLedgerReason).toContain('건축물대장 PDF');
    }
  });

  it('19자리 PNU를 건축HUB 파라미터 5종으로 정확히 분해한다', () => {
    const parts = splitPnuForBuildingHub('1156013200101130005');
    expect(parts).toEqual({
      sigunguCd: '11560',
      bjdongCd: '13200',
      platGbCd: '0',
      bun: '0113',
      ji: '0005',
    });
  });

  it('31번 패치: 동·호수 미입력 시 대표 호수 fallback을 전면 금지하고 동→층→호수 오름차순 목록을 반환한다', async () => {
    const { matchUnitOption, sortUnitOptions } = await import('./buildingHub');
    const unsorted = [
      {
        key: '1609호',
        dongName: null,
        hoName: '1609호',
        label: '1609호',
        floorNo: 16,
        mainPurposeName: '공동주택(아파트)',
        exclusiveUsage: 'RESIDENTIAL_VILLA' as const,
        exclusiveAreaM2: 37.48,
        hasViolationFlag: false,
      },
      {
        key: '101호',
        dongName: null,
        hoName: '101호',
        label: '101호',
        floorNo: 1,
        mainPurposeName: '제1종근린생활시설(소매점)',
        exclusiveUsage: 'NEIGHBORHOOD_FACILITY' as const,
        exclusiveAreaM2: 41.45,
        hasViolationFlag: false,
      },
      {
        key: '201호',
        dongName: null,
        hoName: '201호',
        label: '201호',
        floorNo: 2,
        mainPurposeName: '제2종근린생활시설(종교집회장)',
        exclusiveUsage: 'NEIGHBORHOOD_FACILITY' as const,
        exclusiveAreaM2: 334.42,
        hasViolationFlag: false,
      },
    ];

    const sorted = sortUnitOptions(unsorted);
    expect(sorted.map((u) => u.label)).toEqual(['101호', '201호', '1609호']);
    expect(matchUnitOption(sorted, '')).toBeNull();
    expect(matchUnitOption(sorted, '9999호')).toBeNull();
    expect(matchUnitOption(sorted, '1609')?.hoName).toBe('1609호');
    expect(matchUnitOption(sorted, '101호')?.exclusiveUsage).toBe('NEIGHBORHOOD_FACILITY');

    // 집합건물 호수 미입력 조회 시 대표 호수로 대체하지 않고 requiresUnitSelection: true 반환
    const res = await executeFreeLookup({
      address: '서울특별시 영등포구 신길동 113-5',
      unitName: '',
      simulateHubTimeout: true,
    });
    expect(res.status).toBe(200);
    if ('building' in res.body && res.body.building) {
      expect(res.body.building.isCollectiveBuilding).toBe(true);
      expect(res.body.building.requiresUnitSelection).toBe(true);
      expect(res.body.building.hoName).toBeNull();
      expect(res.body.building.exclusiveAreaM2).toBeNull();
      expect(res.body.building.mainPurposeName).toBe('');
      expect(res.body.building.availableUnits.length).toBeGreaterThan(0);
    }
  });

  it('하이브리드 DB PostGIS 매칭: 폴리곤 외부 일반 빌라를 타 구역 INSIDE로 오매칭하지 않고, BORDER_TOUCH와 미반영 후보를 정확히 분기한다', async () => {
    const { selectPostgisMatchResult } = await import('./lookupService');

    const baseRow = {
      zone_id: '00000000-0000-0000-0000-000000000001',
      gu_code: '11560',
      gu_name: '영등포구',
      dong_name: '신길동',
      zone_name: '신길15구역 (도심공공주택복합사업)',
      project_law: 'PUBLIC_COMPLEX',
      sub_type: 'PUBLIC_COMPLEX',
      current_stage: 'ZONE_DESIGNATED',
      rights_cutoff_date: '2021-06-29',
      cutoff_basis_type: 'PUBLIC_20210629',
      is_toheoje: true,
      toheoje_scope: 'ALL',
      toheoje_until: null,
      toheoje_area_threshold_m2: 6,
      is_speculative_zone: true,
      verified_status: 'VERIFIED',
      zone_lifecycle_status: 'ACTIVE',
      base_date_compare_target: 'SALE_ACQUISITION',
    };

    // 1) PostGIS INSIDE 히트
    const hitInside = selectPostgisMatchResult({
      rpcMatches: [{ ...baseRow, inclusion_status: 'INSIDE', distance_meters: 0 }],
      unmappedZonesInDong: [],
      jibun: '3180-1',
      address: '서울특별시 영등포구 신길동 3180-1',
    });
    expect(hitInside.zone?.projectLaw).toBe('PUBLIC_COMPLEX');
    expect(hitInside.zone?.inclusionStatus).toBe('INSIDE');
    expect(hitInside.zone?.matchMethod).toBe('POSTGIS_POLYGON');

    // 2) PostGIS 10m 경계 인접 BORDER_TOUCH 히트
    const hitBorder = selectPostgisMatchResult({
      rpcMatches: [{ ...baseRow, inclusion_status: 'BORDER_TOUCH', distance_meters: 4.2 }],
      unmappedZonesInDong: [],
      jibun: '3180-9',
      address: '서울특별시 영등포구 신길동 3180-9',
    });
    expect(hitBorder.zone?.inclusionStatus).toBe('BORDER_TOUCH');
    expect(hitBorder.zone?.distanceMeters).toBe(4.2);

    // 3) PostGIS 0건(구역 외 일반 빌라) → 강제 INSIDE 오매칭 금지, zone: null 반환
    const outsideResult = selectPostgisMatchResult({
      rpcMatches: [],
      unmappedZonesInDong: [],
      jibun: '9999-1',
      address: '서울특별시 영등포구 신길동 9999-1',
    });
    expect(outsideResult.zone).toBeNull();
    expect(outsideResult.unmappedDongCandidates).toEqual([]);

    // 4) PostGIS 0건 + 미반영 구역(boundary_geom IS NULL) 존재 시:
    //    - 일반 지번은 강제 매칭하지 않고 후보 목록만 안내
    //    - 대표 지번 일치(113-5)만 정확히 매칭
    const unmappedZone = {
      ...baseRow,
      zone_id: '00000000-0000-0000-0000-000000000002',
      zone_name: '신길동 113-5 일대 (북신길 신통기획)',
      project_law: 'URBAN_REDEV',
    };
    const otherLot = selectPostgisMatchResult({
      rpcMatches: [],
      unmappedZonesInDong: [unmappedZone],
      jibun: '500-1',
      address: '서울특별시 영등포구 신길동 500-1',
    });
    expect(otherLot.zone).toBeNull();
    expect(otherLot.unmappedDongCandidates).toContain('신길동 113-5 일대 (북신길 신통기획)');

    const exactLot = selectPostgisMatchResult({
      rpcMatches: [],
      unmappedZonesInDong: [unmappedZone],
      jibun: '113-5',
      address: '서울특별시 영등포구 신길동 113-5',
    });
    expect(exactLot.zone?.zoneName).toContain('113-5');
    expect(exactLot.zone?.matchMethod).toBe('UNMAPPED_JIBUN_EXACT');
  });

  it('폴백 오매칭 차단: 구역명 지번과 무관한 임의 지번(신길동 355-370)은 같은 동 타 구역 INSIDE로 강제 매칭하지 않는다', async () => {
    const res = await executeFreeLookup({
      address: '서울특별시 영등포구 신길동 355-370',
    });
    // 브이월드 API 키 설정 환경에서는 ADDRESS_NOT_FOUND(422), 미설정 폴백 환경에서는 zone: null(200)
    if (res.status === 422) {
      expect('error' in res.body && res.body.error).toBe('ADDRESS_NOT_FOUND');
    } else {
      expect(res.status).toBe(200);
      if ('parcel' in res.body) {
        expect(res.body.zone).toBeNull();
        expect(res.body.isUnassignedZone).toBe(true);
      }
    }
  });
});
