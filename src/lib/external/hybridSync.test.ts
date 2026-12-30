import { describe, expect, it } from 'vitest';
import {
  mapPropelCodeToStage,
  mapSclasToLawMeta,
} from '../../../scripts/sync-seoulplan-master.mjs';
import {
  buildPatchDedupKey,
  extractGazetteNoticeBlocks,
  matchExistingZone,
} from '../../../scripts/sync-seoul-gazette.mjs';

describe('하이브리드 DB Layer 1/2 수집·파싱 순수 함수 검증', () => {
  it('서울플랜+ 공식 SCLAS_CL 코드를 5대 법률 엔진 + NON_REDEV로 정확히 분류한다', () => {
    expect(mapSclasToLawMeta('BZ101').projectLaw).toBe('URBAN_REDEV');
    expect(mapSclasToLawMeta('BZ201').projectLaw).toBe('MOA_TOWN');
    expect(mapSclasToLawMeta('BZ404')).toMatchObject({
      projectLaw: 'PROMOTION_DISTRICT',
      isRetention: true,
    });
    expect(mapSclasToLawMeta('BZ502').projectLaw).toBe('PUBLIC_COMPLEX');
    expect(mapSclasToLawMeta('BZ302').projectLaw).toBe('NON_REDEV');
    expect(mapSclasToLawMeta('BZ306').projectLaw).toBe('NON_REDEV');
    expect(mapSclasToLawMeta('BZ604')).toMatchObject({
      projectLaw: 'NON_REDEV',
      subType: 'URBAN_REGEN_AREA',
    });
  });

  it('서울플랜+ PROPEL_CD의 준공(COMPLETED)·후보지철회(CANCELLED) 및 활성 단계를 정확히 분류한다', () => {
    expect(mapPropelCodeToStage('PP0211')).toEqual({
      currentStage: 'MGMT_DISPOSAL',
      lifecycle: 'COMPLETED',
    });
    expect(mapPropelCodeToStage('PP1209')).toEqual({
      currentStage: 'PRE_CANDIDATE',
      lifecycle: 'CANCELLED',
    });
    expect(mapPropelCodeToStage('PP1203')).toEqual({
      currentStage: 'ZONE_DESIGNATED',
      lifecycle: 'ACTIVE',
    });
    expect(mapPropelCodeToStage('PP0208')).toEqual({
      currentStage: 'PROJECT_APPROVED',
      lifecycle: 'ACTIVE',
    });
  });

  it('서울시보(OA-23063) PDF 공백 포함 텍스트에서 정비사업·권리산정기준일 고시 블록만 정밀 분리한다', () => {
    const samplePdfText = `
      서울시보 제 4201 호 2026. 12. 30.(수)
      ◈ 서울특별시조례 제 10223 호
      서울특별시 행정기구 설치 조례 일부개정조례...
      ◈ 서울특별시고시 제 2026 - 512 호
      영등포구 신길동 113-5 일대 신속통합기획 주택정비형 재개발사업 정비구역 지정 및 권리산정기준일(2026.04.24) 고시.
      ◈ 서울특별시고시 제 2026 - 513 호
      단순 도로명주소 부여 안내 공고입니다.
    `;

    const blocks = extractGazetteNoticeBlocks(
      samplePdfText,
      '제4201호',
      '2026-12-30',
      'https://www.seoul.go.kr/test.pdf'
    );
    expect(blocks).toHaveLength(1);
    expect(blocks[0]?.sourceNoticeNo).toContain('서울특별시고시 제2026-512호');
    expect(blocks[0]?.keywords).toContain('권리산정기준일');
  });

  it('matchExistingZone이 기존 구역을 정확히 매칭하고 dedup_key를 결정론적으로 생성한다', () => {
    const existing = [
      {
        zone_id: 'zone-15',
        gu_code: '11560',
        zone_name: '신길15구역 (도심공공주택복합사업)',
        verified_status: 'VERIFIED',
      },
      {
        zone_id: 'zone-16-2',
        gu_code: '11560',
        zone_name: '신길16-2구역 (신길동 314-14 일대)',
        verified_status: 'VERIFIED',
      },
    ];

    const matched = matchExistingZone(existing, '11560', '舊신길15구역 도심공공주택복합사업');
    expect(matched?.zone_id).toBe('zone-15');

    const unmatched = matchExistingZone(existing, '11680', '강남 신규구역');
    expect(unmatched).toBeNull();

    expect(
      buildPatchDedupKey('OA_23063_GAZETTE', '서울특별시고시 제2026-512호', 'zone-15', '신길15구역')
    ).toBe('OA_23063_GAZETTE:서울특별시고시제2026-512호:zone-15');
  });
});
