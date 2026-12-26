import fs from 'node:fs';
import path from 'node:path';

export interface GuideDefinition {
  order: number;
  filename: string;
  slug: string;
  category: string;
  publishedAt: string;
}

export type GuideBlock =
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'p'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'hr' };

export interface SeoGuideArticle {
  order: number;
  slug: string;
  category: string;
  publishedAt: string;
  title: string;
  targetKeywords: string[];
  tags: string[];
  description: string;
  blocks: GuideBlock[];
  disclaimer: string;
}

const GUIDE_DEFINITIONS: GuideDefinition[] = [
  {
    order: 1,
    filename: '01_brand_story_and_17_rules.md',
    slug: 'brand-story-17-rules',
    category: '17대 점검 기준',
    publishedAt: '2026-12-21',
  },
  {
    order: 2,
    filename: '02_sangdo15_retroactive_cutoff.md',
    slug: 'sangdo15-retroactive-cutoff',
    category: '소급 기준일',
    publishedAt: '2026-12-21',
  },
  {
    order: 3,
    filename: '03_geunsaeng_villa_cash_liquidation.md',
    slug: 'geunsaeng-villa-cash-liquidation',
    category: '근생빌라',
    publishedAt: '2026-12-21',
  },
  {
    order: 4,
    filename: '04_moatown_road_parcel_toheoje.md',
    slug: 'moatown-road-parcel-toheoje',
    category: '모아타운 · 사도',
    publishedAt: '2026-12-21',
  },
  {
    order: 5,
    filename: '05_multi_property_seller_trap.md',
    slug: 'multi-property-seller-trap',
    category: '다물권 방어',
    publishedAt: '2026-12-21',
  },
  {
    order: 6,
    filename: '06_redev_contract_defense_clauses.md',
    slug: 'redev-contract-defense-clauses',
    category: '가계약 특약',
    publishedAt: '2026-12-21',
  },
  {
    order: 7,
    filename: '07_district_office_30sec_script.md',
    slug: 'district-office-30sec-script',
    category: '구청 확인 대본',
    publishedAt: '2026-12-21',
  },
  {
    order: 8,
    filename: '08_cutoff_4_timestamps_guide.md',
    slug: 'cutoff-4-timestamps-guide',
    category: '기준일 4시점',
    publishedAt: '2026-12-21',
  },
  {
    order: 9,
    filename: '09_registry_cancelled_entries_guide.md',
    slug: 'registry-cancelled-entries-guide',
    category: '등기부 말소이력',
    publishedAt: '2026-12-21',
  },
  {
    order: 10,
    filename: '10_shintong_toheoje_live_in_check.md',
    slug: 'shintong-toheoje-live-in-check',
    category: '토허제 실거주',
    publishedAt: '2026-12-21',
  },
];

const GUIDES_DIR = path.join(
  process.cwd(),
  'docs',
  'content',
  'seo_footprint_10_articles'
);

function stripInlineMarkdown(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanInternalLinks(text: string): string {
  return text.replace(/\?utm_source=naver_blog/g, '');
}

function parseGuideMarkdown(def: GuideDefinition, raw: string): SeoGuideArticle {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  let title = '';
  const targetKeywords: string[] = [];
  const tags: string[] = [];
  let disclaimer =
    '공개 법령·고시 기반 정보 정리이며 개별 계약의 법률 자문이 아닙니다.';
  const blocks: GuideBlock[] = [];

  let i = 0;
  let seenFirstHr = false;

  while (i < lines.length) {
    const line = (lines[i] ?? '').trim();

    if (!line) {
      i += 1;
      continue;
    }

    if (!title && line.startsWith('# ')) {
      title = line.slice(2).trim();
      i += 1;
      continue;
    }

    if (line.startsWith('>')) {
      const content = line.replace(/^>\s*/, '').trim();
      if (content.includes('타깃 검색어')) {
        const matches = [...content.matchAll(/`([^`]+)`/g)].map((m) =>
          (m[1] ?? '').trim()
        );
        targetKeywords.push(...matches.filter(Boolean));
      } else if (content.includes('권장 태그')) {
        const tagMatches = [...content.matchAll(/#([^\s#`]+)/g)].map((m) =>
          (m[1] ?? '').trim()
        );
        tags.push(...tagMatches.filter(Boolean));
      }
      i += 1;
      continue;
    }

    if (line === '---') {
      if (!seenFirstHr) {
        seenFirstHr = true;
      } else {
        blocks.push({ type: 'hr' });
      }
      i += 1;
      continue;
    }

    if (line.startsWith('*') && line.endsWith('*') && !line.startsWith('**')) {
      const stripped = line.slice(1, -1).trim();
      if (stripped.includes('법률 자문이 아닙니다')) {
        disclaimer = stripped;
        i += 1;
        continue;
      }
    }

    if (line.startsWith('## ')) {
      blocks.push({ type: 'h2', text: line.slice(3).trim() });
      i += 1;
      continue;
    }

    if (line.startsWith('### ')) {
      blocks.push({ type: 'h3', text: line.slice(4).trim() });
      i += 1;
      continue;
    }

    if (line.startsWith('- ')) {
      const items: string[] = [];
      while (i < lines.length) {
        const cur = (lines[i] ?? '').trim();
        if (!cur.startsWith('- ')) break;
        items.push(cleanInternalLinks(cur.slice(2).trim()));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length) {
        const cur = (lines[i] ?? '').trim();
        const match = /^\d+\.\s+(.*)$/.exec(cur);
        if (!match) break;
        items.push(cleanInternalLinks((match[1] ?? '').trim()));
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    blocks.push({ type: 'p', text: cleanInternalLinks(line) });
    i += 1;
  }

  // 마지막 HR이 고지 직전 구분선이면 깔끔히 제거
  if (blocks.length > 0 && blocks[blocks.length - 1]?.type === 'hr') {
    blocks.pop();
  }

  const firstParagraphs = blocks
    .filter((b): b is { type: 'p'; text: string } => b.type === 'p')
    .slice(0, 2)
    .map((b) => stripInlineMarkdown(b.text))
    .join(' ');

  const description =
    firstParagraphs.length > 155
      ? `${firstParagraphs.slice(0, 152).trim()}...`
      : firstParagraphs || title;

  return {
    order: def.order,
    slug: def.slug,
    category: def.category,
    publishedAt: def.publishedAt,
    title,
    targetKeywords,
    tags,
    description,
    blocks,
    disclaimer,
  };
}

let cachedGuides: SeoGuideArticle[] | null = null;

export function getAllSeoGuides(): SeoGuideArticle[] {
  if (cachedGuides) return cachedGuides;

  const articles = GUIDE_DEFINITIONS.map((def) => {
    const filePath = path.join(GUIDES_DIR, def.filename);
    const raw = fs.readFileSync(filePath, 'utf8');
    return parseGuideMarkdown(def, raw);
  });

  cachedGuides = articles;
  return articles;
}

export function getSeoGuideBySlug(slug: string): SeoGuideArticle | null {
  return getAllSeoGuides().find((g) => g.slug === slug) ?? null;
}

export function getAllSeoGuideSlugs(): string[] {
  return GUIDE_DEFINITIONS.map((d) => d.slug);
}
