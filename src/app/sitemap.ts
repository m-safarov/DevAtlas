import type { MetadataRoute } from 'next';
import { LAB_LISTINGS } from '@/lib/labs/listings';
import { FINAL_IDS } from '@/lib/projects/final-registry';
import { courseAccessTier } from '@/lib/courses/access';
import { labPath } from '@/lib/labs/market-copy';
import { sitemapEntries } from '@/lib/seo';
import { publicSiteUrl } from '@/lib/site-url';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = publicSiteUrl();
  const paths = [
    ...LAB_LISTINGS.map((lab) => labPath(lab.slug)),
    ...FINAL_IDS.filter((id) => courseAccessTier(id) === 'starter').map(
      (id) => '/courses/' + id + '/project',
    ),
  ];
  return [
    ...sitemapEntries(base),
    ...paths.map((path) => ({
      url: new URL(path, base).toString(),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ];
}
