import { describe, expect, it } from 'vitest';
import { getAllSeoGuides, getSeoGuideBySlug } from './guides';

describe('SEO 가이드 10편 자동 파서 (guides.ts)', () => {
  it('10편의 실전 가이드가 누락 없이 고유 슬러그와 메타데이터로 파싱된다', () => {
    const guides = getAllSeoGuides();
    expect(guides).toHaveLength(10);

    const slugs = new Set(guides.map((g) => g.slug));
    expect(slugs.size).toBe(10);

    for (const guide of guides) {
      expect(guide.title.length).toBeGreaterThan(10);
      expect(guide.description.length).toBeGreaterThan(20);
      expect(guide.targetKeywords.length).toBeGreaterThan(0);
      expect(guide.blocks.length).toBeGreaterThan(5);
      expect(guide.disclaimer).toContain('법률 자문이 아닙니다');
    }
  });

  it('상도15구역 가이드 슬러그 조회가 정상 동작하고 금지어가 0건이다', () => {
    const sangdo = getSeoGuideBySlug('sangdo15-retroactive-cutoff');
    expect(sangdo).not.toBeNull();
    expect(sangdo?.title).toContain('상도15구역');

    const serialized = JSON.stringify(getAllSeoGuides());
    expect(serialized).not.toMatch(/오파싱|R0[1-9]|R1[0-7]|—/);
  });
});
