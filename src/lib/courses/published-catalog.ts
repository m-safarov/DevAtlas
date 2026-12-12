import 'server-only';
import type { CourseCatalogEntry } from '@/content/courses/catalog';
import { catalogCourseStatuses } from './catalog-status';
import { publishedCourseText } from './course-revision';
import { publishedLessonRevisions } from './published-revisions';

export async function publishedCatalog(courses?: readonly CourseCatalogEntry[]) {
  const statuses = catalogCourseStatuses(courses);
  const edits = await publishedLessonRevisions(statuses.map(({id})=>id),true);
  return statuses.map((status) => {
    const rows = edits.get(status.id);
    return rows ? { ...status, courseText: publishedCourseText(status.id, rows) } : status;
  });
}
