import { PageTransition } from '@/components/layout/page-transition';
import { titleMetadata } from '@/lib/page-titles';
import { AssessmentHub } from '@/components/learning/assessment-hub';
import { CourseWorkspace } from '@/components/courses/course-workspace';
import { isCourseId } from '@/lib/courses/ids';
import { coursePublishedDays } from '@/content/courses/catalog';
import { courseAccessTier } from '@/lib/courses/access';
import { loadCourseContent } from '@/lib/courses/content';
import { publishedRevisions } from '@/lib/courses/published-revisions';
import { publishedCourseText } from '@/lib/courses/course-revision';
import { courseWorkspaceDelivery } from '@/lib/courses/delivery';
import { notFound } from 'next/navigation';
import { sessionConfig } from '@/lib/session-config';
import { publishedSessionContent, REACT_SESSION_COUNTS } from '@/lib/react-session-content';
export function generateMetadata() {
  return titleMetadata('tests');
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  if (
    params.course !== undefined &&
    (typeof params.course !== 'string' || !isCourseId(params.course))
  )
    notFound();
  if (typeof params.course === 'string' && isCourseId(params.course) && params.course !== 'react') {
    if (Array.isArray(params.day)) notFound();
    const day = params.day !== undefined ? Number(params.day) : undefined;
    if (
      day !== undefined &&
      (!Number.isInteger(day) || day < 1 || day > coursePublishedDays(params.course))
    )
      notFound();
    const publicCourse = courseAccessTier(params.course) === 'starter';
    const published = await publishedRevisions(params.course);
    const content = publicCourse
      ? await loadCourseContent(params.course, { allowBundledFallback: true, published }).catch(() => undefined)
      : undefined;
    return (
      <PageTransition>
        <CourseWorkspace
          key={params.course + day}
          courseId={params.course}
          courseText={publishedCourseText(params.course, published)}
          section="tests"
          day={day}
          initialWorkspace={content ? courseWorkspaceDelivery(content, 'tests', day) : undefined}
        />
      </PageTransition>
    );
  }
  const config = sessionConfig('interview', params);
  const scoped = config.daily || config.topic || config.group || config.review;
  return (
    <PageTransition>
      <AssessmentHub
        params={params}
        counts={REACT_SESSION_COUNTS}
        content={scoped ? await publishedSessionContent(config) : undefined}
      />
    </PageTransition>
  );
}
