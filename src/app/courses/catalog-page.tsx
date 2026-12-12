import { Suspense } from 'react';
import { PageTransition } from '@/components/layout/page-transition';
import { LAB_LISTINGS } from '@/lib/labs/listings';
import { CourseCatalog } from '@/components/courses/course-catalog';
import { catalogCourseStatuses } from '@/lib/courses/catalog-status';
import { revisionsEnabled } from '@/lib/courses/published-revisions';
export default function CoursesPage() {
  return (
    <PageTransition>
      <Suspense>
        <CourseCatalog
          statuses={catalogCourseStatuses()}
          labs={LAB_LISTINGS}
          refreshPublished={revisionsEnabled()}
        />
      </Suspense>
    </PageTransition>
  );
}
