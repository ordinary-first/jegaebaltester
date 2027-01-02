import crypto from 'crypto';

export interface MonitoredLawTarget {
  lawCode: string;
  target: 'law' | 'ordin';
  query: string;
  org?: string;
  impactRules: string[];
  sourceUrl: string;
}

/**
 * 일일 법령 Diff 감시 대상 핵심 법령·시행령·서울시 조례 (R01~R17 100% 커버).
 */
export const MONITORED_SEOUL_LAWS: MonitoredLawTarget[] = [
  {
    lawCode: 'DOJUNG_ACT',
    target: 'law',
    query: '도시 및 주거환경정비법',
    impactRules: ['R01', 'R02', 'R04', 'R05', 'R06', 'R07', 'R10', 'R15', 'R17'],
    sourceUrl: 'https://www.law.go.kr/법령/도시및주거환경정비법',
  },
  {
    lawCode: 'DOJUNG_DECREE',
    target: 'law',
    query: '도시 및 주거환경정비법 시행령',
    impactRules: ['R05', 'R06', 'R10'],
    sourceUrl: 'https://www.law.go.kr/법령/도시및주거환경정비법시행령',
  },
  {
    lawCode: 'MOA_ACT',
    target: 'law',
    query: '빈집 및 소규모주택 정비에 관한 특례법',
    impactRules: ['R01', 'R04', 'R05', 'R10', 'R14', 'R15'],
    sourceUrl: 'https://www.law.go.kr/법령/빈집및소규모주택정비에관한특례법',
  },
  {
    lawCode: 'MOA_DECREE',
    target: 'law',
    query: '빈집 및 소규모주택 정비에 관한 특례법 시행령',
    impactRules: ['R05', 'R10', 'R14'],
    sourceUrl: 'https://www.law.go.kr/법령/빈집및소규모주택정비에관한특례법시행령',
  },
  {
    lawCode: 'PUBLIC_HOUSING_ACT',
    target: 'law',
    query: '공공주택 특별법',
    impactRules: ['R03'],
    sourceUrl: 'https://www.law.go.kr/법령/공공주택특별법',
  },
  {
    lawCode: 'PUBLIC_HOUSING_DECREE',
    target: 'law',
    query: '공공주택 특별법 시행령',
    impactRules: ['R03'],
    sourceUrl: 'https://www.law.go.kr/법령/공공주택특별법시행령',
  },
  {
    lawCode: 'PRIVATE_COMPLEX_ACT',
    target: 'law',
    query: '도심 복합개발 지원에 관한 법률',
    impactRules: ['R01', 'R02', 'R04', 'R05', 'R10', 'R15', 'R17'],
    sourceUrl: 'https://www.law.go.kr/법령/도심복합개발지원에관한법률',
  },
  {
    lawCode: 'PRIVATE_COMPLEX_DECREE',
    target: 'law',
    query: '도심 복합개발 지원에 관한 법률 시행령',
    impactRules: ['R05', 'R10', 'R17'],
    sourceUrl: 'https://www.law.go.kr/법령/도심복합개발지원에관한법률시행령',
  },
  {
    lawCode: 'DOCHOK_ACT',
    target: 'law',
    query: '도시재정비 촉진을 위한 특별법',
    impactRules: ['R01', 'R05', 'R16'],
    sourceUrl: 'https://www.law.go.kr/법령/도시재정비촉진을위한특별법',
  },
  {
    lawCode: 'REAL_ESTATE_TX_ACT',
    target: 'law',
    query: '부동산 거래신고 등에 관한 법률',
    impactRules: ['R04', 'R14'],
    sourceUrl: 'https://www.law.go.kr/법령/부동산거래신고등에관한법률',
  },
  {
    lawCode: 'HOUSING_SUPPLY_RULE',
    target: 'law',
    query: '주택공급에 관한 규칙',
    impactRules: ['R07'],
    sourceUrl: 'https://www.law.go.kr/법령/주택공급에관한규칙',
  },
  {
    lawCode: 'BUILDING_AND_EXECUTION_ACT',
    target: 'law',
    query: '건축법',
    impactRules: ['R08', 'R12', 'R13'],
    sourceUrl: 'https://www.law.go.kr/법령/건축법',
  },
  {
    lawCode: 'SEOUL_DOJUNG_ORD',
    target: 'ordin',
    query: '서울특별시 도시 및 주거환경정비 조례',
    org: '6110000',
    impactRules: ['R02', 'R08', 'R09', 'R11', 'R16'],
    sourceUrl: 'https://www.law.go.kr/자치법규/서울특별시도시및주거환경정비조례',
  },
  {
    lawCode: 'SEOUL_MOA_ORD',
    target: 'ordin',
    query: '서울특별시 빈집 및 소규모주택 정비에 관한 조례',
    org: '6110000',
    impactRules: ['R02', 'R08', 'R09', 'R11', 'R14', 'R15'],
    sourceUrl: 'https://www.law.go.kr/자치법규/서울특별시빈집및소규모주택정비에관한조례',
  },
];

export function computeLawContentHash(text: string): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export async function fetchNationalLawSnapshot(
  item: MonitoredLawTarget
): Promise<{ text: string; hash: string } | null> {
  const oc = process.env.NATIONAL_LAW_OC;
  if (!oc) return null;

  const url = new URL('https://www.law.go.kr/DRF/lawSearch.do');
  url.searchParams.set('OC', oc);
  url.searchParams.set('target', item.target);
  url.searchParams.set('type', 'JSON');
  url.searchParams.set('query', item.query);
  if (item.org) url.searchParams.set('org', item.org);

  const referer =
    process.env.APP_BASE_URL ||
    process.env.VWORLD_DOMAIN ||
    'https://jegaebaltester.vercel.app';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: { Referer: referer },
    });
    if (!res.ok) return null;
    const text = await res.text();
    if (
      text.includes('필수입력요소 검증에 실패') ||
      (!text.includes('LawSearch') && !text.includes('OrdinSearch'))
    ) {
      return null;
    }
    return { text, hash: computeLawContentHash(text) };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
