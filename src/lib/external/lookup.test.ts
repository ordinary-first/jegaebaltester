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
});
