import { COURSE_CATALOG, type CourseCatalogEntry } from '@/content/courses/catalog';
import type { CourseId } from './ids';

export type CourseStatus = {
  id: CourseId;
  courseText?: Record<string, string>;
  ready: boolean;
  lessons: number;
  files: number;
  accessTier?: CourseCatalogEntry['accessTier'];
};

// The course audit checks these metadata counts against the actual curriculum.
const courseFileCounts: Partial<Record<CourseId, number>> = { backend: 1 };

export function catalogCourseStatuses(
  courses: readonly CourseCatalogEntry[] = COURSE_CATALOG,
): CourseStatus[] {
  return courses.map((course) => {
    const lessons = course.publishedDays ?? 0;
    const status = {
      id: course.id,
      ready: lessons > 0,
      lessons,
      files: courseFileCounts[course.id] ?? 0,
    };

    return course.id === 'react' ? status : { ...status, accessTier: course.accessTier ?? 'starter' };
  });
}
