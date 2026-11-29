'use client';
import dynamic from 'next/dynamic';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { useLearningStore } from '@/stores/learning-store';
import { catalogCourseStatuses } from '@/lib/courses/catalog-status';
import { COPY } from '@/lib/i18n';
import { LoadingState } from '@/components/learning/loading-state';

function CourseLoading() {
  const language = useLearningStore((state) => state.language);
  return <LoadingState label={COPY[language].loading} />;
}

const CourseCatalog = dynamic(() => import('./course-catalog').then((module) => module.CourseCatalog), {
  loading: CourseLoading,
});
const CourseWorkspace = dynamic(() => import('./course-workspace').then((module) => module.CourseWorkspace), {
  loading: CourseLoading,
});

const sections: Record<string, string> = {
  '/home': 'home',
  '/plan': 'plan',
  '/study': 'answers',
  '/tests': 'tests',
  '/interview': 'interview',
  '/revision': 'revision',
  '/weak-topics': 'weak-topics',
  '/answers': 'answers',
};
export function CourseBoundary({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  // Legacy React month 3 URLs can be intercepted by this course-aware shell.
  // Redirect them here as well as in their server pages, preserving the selected day.
  useEffect(() => {
    if (pathname !== '/home' && pathname !== '/practice') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('month') !== '3') return;
    const value = params.get('day');
    const day =
      value !== null && /^\d+$/.test(value) && Number(value) <= 30 ? `?day=${Number(value)}` : '';
    router.replace(`/courses/nextjs/${pathname === '/home' ? 'home' : 'practice'}${day}`);
  }, [pathname, router]);
  const course = useLearningStore((state) => state.selectedCourse);
  const chosen = useLearningStore((state) => state.courseChosen);
  const previousWork = useLearningStore(
    (state) =>
      state.studied.length +
      state.completedTopics.length +
      state.completedPractice.length +
      state.notes.length +
      Object.keys(state.answers).length +
      Object.keys(state.drafts).length,
  );
  const section = sections[pathname];
  if (!section) return children;
  const legacyDayLink = pathname === '/home' && params.size === 1 && params.has('day');
  // Explicit React months, test courses and session/library filters belong to their routes.
  if (params.size > 0 && !legacyDayLink) return children;
  if (pathname === '/home' && !params.size && !chosen && !previousWork)
    return <CourseCatalog statuses={catalogCourseStatuses()} />;
  const requestedDay = legacyDayLink ? Number(params.get('day')) || 1 : undefined;
  if (course !== 'react' && section)
    return (
      <CourseWorkspace
        key={course + pathname}
        courseId={course}
        section={section}
        day={requestedDay}
      />
    );
  return children;
}
