import { describe, expect, it } from 'vitest';
import {
  buildZoneFaqs,
  buildZoneJsonLd,
  buildZoneTopRisks,
  filterVerifiedZones,
  formatCutoffDate,
  getNearbyZones,
  getSeedVerifiedZones,
  MISSING_CUTOFF_LABEL,
  withKoreanParticle,
  type RawSeoulZone,
} from './zones';

describe('pSEO zones library (Agent 02)', () => {
  it('시드 50개 VERIFIED 구역이 모두 고유한 ASCII 슬러그로 생성된다', () => {
    const zones = getSeedVerifiedZones();
    expect(zones.length).toBe(50);

    const slugs = zones.map((z) => z.slug);
    expect(new Set(slugs).size).toBe(50);
    for (const slug of slugs) {
      expect(slug).toMatch(/^[a-z0-9-]+$/);
    }
    expect(slugs).toContain('yeongdeungpo-singil-113-5');
    expect(slugs).toContain('yeongdeungpo-singil-15');
    expect(slugs).toContain('seongbuk-jangwi-11');
    expect(slugs).toContain('dongjak-sangdo-15');
    expect(slugs).toContain('gwangjin-jayang-4a');
    expect(slugs).toContain('yongsan-seogye-33');
    expect(slugs).toContain('eunpyeong-sinsa-237');
    expect(slugs).toContain('gangseo-gonghang-55-327-moatown');
    expect(slugs).toContain('mapo-ahyeon-1');
    expect(slugs).toContain('jung-sindang-10');
    expect(slugs).toContain('gangseo-banghwa-2');
    expect(slugs).toContain('seocho-yangjae-374-moatown');
  });

  it('withKoreanParticle이 받침 유무에 따라 자연스러운 조사를 붙인다', () => {
    expect(withKoreanParticle('천호동 모아타운 관리지역 일대', '은/는')).toBe(
      '천호동 모아타운 관리지역 일대는'
    );
    expect(withKoreanParticle('상도15구역', '은/는')).toBe('상도15구역은');
    expect(withKoreanParticle('사당17구역 (사당동 63-1 일대)', '은/는')).toBe(
      '사당17구역 (사당동 63-1 일대)는'
    );
  });

  it('AI_DRAFT 등 미검수 구역은 절대 노출되지 않도록 엄격 제외한다', () => {
    const mockRows: RawSeoulZone[] = [
      {
        gu_code: '11560',
        gu_name: '영등포구',
        dong_name: '신길동',
        zone_name: '검수완료 테스트 구역',
        project_law: 'URBAN_REDEV',
        sub_type: 'SHINTONG',
        current_stage: 'CANDIDATE',
        rights_cutoff_date: '2026-04-24',
        cutoff_basis_type: 'GU_RECOMMEND_RETRO',
        is_toheoje: true,
        toheoje_scope: 'ALL',
        toheoje_until: '2027-06-30',
        is_speculative_zone: true,
        est_total_units: null,
        est_owners_count: null,
        source_notice_no: '서울시고시 제2026-265호',
        verified_status: 'VERIFIED',
      },
      {
        gu_code: '11560',
        gu_name: '영등포구',
        dong_name: '신길동',
        zone_name: '미검수 AI 초안 구역',
        project_law: 'URBAN_REDEV',
        sub_type: 'SHINTONG',
        current_stage: 'CANDIDATE',
        rights_cutoff_date: '2026-12-01',
        cutoff_basis_type: 'GU_RECOMMEND_RETRO',
        is_toheoje: true,
        toheoje_scope: 'ALL',
        toheoje_until: null,
        is_speculative_zone: true,
        est_total_units: null,
        est_owners_count: null,
        source_notice_no: null,
        verified_status: 'AI_DRAFT',
      },
    ];

    const filtered = filterVerifiedZones(mockRows);
    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.zone_name).toBe('검수완료 테스트 구역');
  });

  it('rights_cutoff_date가 null이면 임의 날짜를 만들지 않고 정직한 미지정 문구를 출력한다', () => {
    expect(formatCutoffDate(null)).toBe(MISSING_CUTOFF_LABEL);
    expect(formatCutoffDate('')).toBe(MISSING_CUTOFF_LABEL);
    expect(formatCutoffDate('2026-04-24')).toBe('2026-04-24');

    const zones = getSeedVerifiedZones();
    const jangwi11 = zones.find((z) => z.slug === 'seongbuk-jangwi-11');
    expect(jangwi11).toBeDefined();
    expect(formatCutoffDate(jangwi11!.rights_cutoff_date)).toBe(
      '미지정(향후 자치구 추천일 소급 주의)'
    );
  });

  it('사업유형(신통기획·도심공공복합·모아타운·민간복합)별로 고유한 TOP 3 리스크와 4문항 FAQ를 생성한다', () => {
    const zones = getSeedVerifiedZones();
    const singil113 = zones.find((z) => z.slug === 'yeongdeungpo-singil-113-5')!;
    const singil15 = zones.find((z) => z.slug === 'yeongdeungpo-singil-15')!;
    const sadangMoa = zones.find((z) => z.slug === 'dongjak-sadang-moatown')!;

    const risks113 = buildZoneTopRisks(singil113);
    const risks15 = buildZoneTopRisks(singil15);
    const risksMoa = buildZoneTopRisks(sadangMoa);

    expect(risks113).toHaveLength(3);
    expect(risks15).toHaveLength(3);
    expect(risksMoa).toHaveLength(3);

    expect(risks15[0]?.ruleCode).toBe('R03');
    expect(risksMoa.some((r) => r.ruleCode === 'R05')).toBe(true);
    expect(risks113[0]?.description).toContain('자치구 추천일 소급');

    const faqs = buildZoneFaqs(singil113);
    expect(faqs).toHaveLength(4);
    expect(faqs[0]?.answer).toContain('2026-04-24');
  });

  it('WebPage 및 FAQPage JSON-LD 스키마가 유효하고 인근 구역 5곳 내부 링크가 생성된다', () => {
    const zones = getSeedVerifiedZones();
    const singil113 = zones.find((z) => z.slug === 'yeongdeungpo-singil-113-5')!;
    const { webPage, faqPage } = buildZoneJsonLd(singil113, 'https://jegaebaltester.vercel.app');

    expect(webPage['@type']).toBe('WebPage');
    expect(webPage.url).toBe('https://jegaebaltester.vercel.app/zones/yeongdeungpo-singil-113-5');
    expect(webPage.dateModified).toBeTruthy();
    expect(faqPage['@type']).toBe('FAQPage');
    expect(faqPage.mainEntity).toHaveLength(4);

    const nearby = getNearbyZones(zones, singil113, 5);
    expect(nearby).toHaveLength(5);
    expect(nearby.every((z) => z.slug !== singil113.slug)).toBe(true);
    // 같은 영등포구 나머지 3개 구역이 우선 배치되어야 한다
    expect(nearby.slice(0, 3).every((z) => z.gu_name === '영등포구')).toBe(true);
  });

  it('31번 패치: 상도15구역은 2026.12 실제 단계(사업시행계획인가 공람·신탁방식)와 2027-01-28을 유지하고, 미검증 구역에 임의 2027-06-30이 0건이다', async () => {
    const { formatStageLabel, formatToheojeLabel } = await import('./zones');
    const zones = getSeedVerifiedZones();
    const sangdo15 = zones.find((z) => z.slug === 'dongjak-sangdo-15');
    expect(sangdo15).toBeDefined();
    expect(sangdo15?.current_stage).toBe('PROJECT_APPROVED');
    expect(sangdo15?.toheoje_until).toBe('2027-01-28');
    expect(formatStageLabel(sangdo15!.current_stage, sangdo15!.zone_name)).toContain(
      '사업시행계획인가(공람) 단계 (신탁방식 · 관리처분인가 이전)'
    );

    // 시드 전역에 일괄 하드코딩된 2027-06-30이 0건이어야 한다
    expect(zones.filter((z) => z.toheoje_until === '2027-06-30')).toHaveLength(0);

    // 만료일 미확인 토허제 구역은 임의 날짜 대신 최신 고시 확인 필요 문구 출력
    expect(formatToheojeLabel(true, 'ALL', null)).toContain('만료일 최신 고시 확인 필요');

    // /zones 목록 및 상세에서 후보지·조합설립·신탁지정 단계 문자열 0건
    for (const z of zones) {
      const stageLabel = formatStageLabel(z.current_stage, z.zone_name);
      expect(stageLabel).not.toContain('후보지');
      expect(stageLabel).not.toContain('조합설립·신탁지정 단계');
    }
  });
});
