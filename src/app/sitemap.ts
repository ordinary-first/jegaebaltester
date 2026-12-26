import type { MetadataRoute } from 'next';
import { getAllSeoGuides } from '@/lib/seo/guides';
import { getVerifiedZones, SITE_BASE_URL } from '@/lib/seo/zones';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const zones = await getVerifiedZones();
  const guides = getAllSeoGuides();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_BASE_URL}/`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${SITE_BASE_URL}/zones`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${SITE_BASE_URL}/guides`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${SITE_BASE_URL}/sample-report`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${SITE_BASE_URL}/inspect/new`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${SITE_BASE_URL}/compare`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
  ];

  const guideRoutes: MetadataRoute.Sitemap = guides.map((guide) => ({
    url: `${SITE_BASE_URL}/guides/${guide.slug}`,
    lastModified: new Date(`${guide.publishedAt}T00:00:00+09:00`),
    changeFrequency: 'monthly',
    priority: 0.85,
  }));

  // VERIFIED 구역만 사이트맵에 포함 (AI_DRAFT는 getVerifiedZones 내부에서 엄격 제외됨)
  const zoneRoutes: MetadataRoute.Sitemap = zones.map((zone) => ({
    url: `${SITE_BASE_URL}/zones/${zone.slug}`,
    lastModified: new Date(zone.updated_at),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  return [...staticRoutes, ...guideRoutes, ...zoneRoutes];
}
