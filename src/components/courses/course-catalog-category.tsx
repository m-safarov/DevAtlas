import type { CourseCategoryId } from '@/content/course-categories';
import type { CourseStatus } from '@/lib/courses/catalog-status';
import { CourseCatalog } from './course-catalog';

export function CategoryCatalog({
  categoryId,
  statuses,
}: {
  categoryId: CourseCategoryId;
  statuses: readonly CourseStatus[];
}) {
  return <CourseCatalog categoryId={categoryId} statuses={statuses} />;
}
