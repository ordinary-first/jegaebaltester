import { getAllSeoGuides } from '@/lib/seo/guides';
import { formatCutoffDate, getVerifiedZones, SITE_BASE_URL } from '@/lib/seo/zones';

export const revalidate = 3600;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET() {
  const [zones, guides] = await Promise.all([
    getVerifiedZones(),
    Promise.resolve(getAllSeoGuides()),
  ]);

  const nowRfc2822 = new Date().toUTCString();

  const guideItems = guides.map((guide) => {
    const link = `${SITE_BASE_URL}/guides/${guide.slug}`;
    const pubDate = new Date(`${guide.publishedAt}T00:00:00+09:00`).toUTCString();
    return `    <item>
      <title>${escapeXml(guide.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <category>${escapeXml(guide.category)}</category>
      <description>${escapeXml(guide.description)}</description>
      <pubDate>${pubDate}</pubDate>
    </item>`;
  });

  const zoneItems = zones.map((zone) => {
    const link = `${SITE_BASE_URL}/zones/${zone.slug}`;
    const cutoffText = formatCutoffDate(zone.rights_cutoff_date);
    const title = `${zone.zone_name} 권리산정기준일(${cutoffText}) · 토허제 · 현금청산 확인`;
    const description = `서울 ${zone.gu_name} ${zone.dong_name} ${zone.zone_name}의 공식 권리산정기준일(${cutoffText}), 토지거래허가구역 여부, 가계약 전 반드시 확인할 물딱지 패턴 3가지를 정리했습니다.`;
    const pubDate = new Date(zone.updated_at).toUTCString();
    return `    <item>
      <title>${escapeXml(title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <category>${escapeXml(`${zone.gu_name} 정비구역`)}</category>
      <description>${escapeXml(description)}</description>
      <pubDate>${pubDate}</pubDate>
    </item>`;
  });

  const sampleItem = `    <item>
      <title>${escapeXml('100% 공개 샘플 정밀 X-ray 리포트 (상도15구역 사례) | 물딱지검사기')}</title>
      <link>${escapeXml(`${SITE_BASE_URL}/sample-report`)}</link>
      <guid isPermaLink="true">${escapeXml(`${SITE_BASE_URL}/sample-report`)}</guid>
      <category>${escapeXml('샘플 리포트')}</category>
      <description>${escapeXml('로그인·결제 없이 17대 법령·공부 전수 점검표, 계약 현장 방어 키트 4종, A4 2장 진단서·확인서 구성을 100% 미리 확인하세요.')}</description>
      <pubDate>${nowRfc2822}</pubDate>
    </item>`;

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml('물딱지검사기 | 서울 재개발 권리산정기준일 · 현금청산 실전 가이드')}</title>
    <link>${escapeXml(SITE_BASE_URL)}</link>
    <atom:link href="${escapeXml(`${SITE_BASE_URL}/rss.xml`)}" rel="self" type="application/rss+xml" />
    <description>${escapeXml('서울 50개 핵심 정비구역 권리산정기준일·토허제 고시 정보와 재개발 빌라 현금청산(물딱지) 방어 실전 가이드를 제공합니다.')}</description>
    <language>ko</language>
    <lastBuildDate>${nowRfc2822}</lastBuildDate>
${sampleItem}
${guideItems.join('\n')}
${zoneItems.join('\n')}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
