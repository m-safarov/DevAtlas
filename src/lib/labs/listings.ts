import { MARKET_LABS } from '@/content/labs/marketplace';
import type { LabListing } from './market-copy';

/** Server projection used by the catalog. Lesson source and reference answers stay on the server. */
export const LAB_LISTINGS: LabListing[] = MARKET_LABS.map(
  ({ slug, plan, kind, title, summary, relatedCourses, lessons }) => ({
    slug,
    plan,
    kind,
    title,
    summary,
    relatedCourses,
    lessonCount: lessons.length,
  }),
);
