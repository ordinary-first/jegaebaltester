import { NextRequest, NextResponse } from 'next/server';
import { getAllSeoGuideSlugs } from '@/lib/seo/guides';
import { getVerifiedZones, SITE_BASE_URL } from '@/lib/seo/zones';

const INDEXNOW_KEY = '4f9c2a8e7b1d4c6a9e3f5b2d8a1c7e4f';

function isAuthorized(req: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) return false;
  const authHeader = req.headers.get('authorization') ?? '';
  return authHeader === `Bearer ${cronSecret}`;
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  }

  const zones = await getVerifiedZones();
  const guideSlugs = getAllSeoGuideSlugs();
  const host = new URL(SITE_BASE_URL).host;

  const urlList = [
    `${SITE_BASE_URL}/`,
    `${SITE_BASE_URL}/zones`,
    `${SITE_BASE_URL}/guides`,
    `${SITE_BASE_URL}/sample-report`,
    `${SITE_BASE_URL}/inspect/new`,
    `${SITE_BASE_URL}/compare`,
    ...guideSlugs.map((slug) => `${SITE_BASE_URL}/guides/${slug}`),
    ...zones.map((z) => `${SITE_BASE_URL}/zones/${z.slug}`),
  ];

  const payload = {
    host,
    key: INDEXNOW_KEY,
    keyLocation: `${SITE_BASE_URL}/${INDEXNOW_KEY}.txt`,
    urlList,
  };

  const endpoints = [
    'https://api.indexnow.org/indexnow',
    'https://searchadvisor.naver.com/indexnow',
  ];

  const results = await Promise.all(
    endpoints.map(async (endpoint) => {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify(payload),
        });
        return { endpoint, status: res.status, ok: res.ok };
      } catch (err) {
        return {
          endpoint,
          status: 0,
          ok: false,
          error: err instanceof Error ? err.message : 'UNKNOWN_ERROR',
        };
      }
    })
  );

  return NextResponse.json({
    submittedCount: urlList.length,
    results,
  });
}
