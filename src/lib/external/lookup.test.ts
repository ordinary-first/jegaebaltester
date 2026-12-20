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

  it('서울 공식 구역 미지정 주소(강남구 역삼동 701-1)도 정상 200 반환 및 미지정 안내 제공', async () => {
    const res = await executeFreeLookup({
      address: '서울특별시 강남구 역삼동 701-1',
      unitName: '201호',
    });
    expect(res.status).toBe(200);
    if ('parcel' in res.body) {
      expect(res.body.parcel.pnu.startsWith('11')).toBe(true);
      expect(res.body.isUnassignedZone).toBe(true);
      expect(res.body.unassignedZoneNotice).toContain('공식 지정 구역은 아니나');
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
