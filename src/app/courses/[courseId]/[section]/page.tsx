import { PageTransition } from '@/components/layout/page-transition';
import { courseAccessTier } from '@/lib/courses/access';
import { notFound } from 'next/navigation';
import { isCourseId } from '@/lib/courses/ids';
import { AppliedCase, AppliedCaseLink } from '@/components/labs/applied-case';
import { APPLIED_CASES } from '@/content/labs/applied-cases';
import { LabCards } from '@/components/labs/lab-cards';
import { LAB_LISTINGS } from '@/lib/labs/listings';
import { CourseWorkspace } from '@/components/courses/course-workspace';
import { preparationLinks, projectFor } from '@/lib/projects/final-registry';
import { FinalLink } from '@/components/projects/final-link';
import { loadCourseContent } from '@/lib/courses/content';
import { publishedCourseText } from '@/lib/courses/course-revision';
import { publishedRevisions } from '@/lib/courses/published-revisions';
import { courseWorkspaceDelivery } from '@/lib/courses/delivery';
import { coursePublishedDays } from '@/content/courses/catalog';
import { redirect } from 'next/navigation';
import { courseDescription, courseDisplayName } from '@/lib/catalog-copy';
import { pageTitle, type PageTitleKey } from '@/lib/page-titles';
import { getRequestLocale } from '@/lib/request-locale';
import { publicPageMetadata } from '@/lib/seo';

/** Sections that render a page; the others redirect to one of these. */
const SECTION_TITLES: Record<string, PageTitleKey> = {
  home: 'home',
  plan: 'plan',
  answers: 'answers',
  tests: 'tests',
  revision: 'revision',
};

type CoursePageProps = PageProps<'/courses/[courseId]/[section]'>;

export async function generateMetadata({
  params,
}: Pick<CoursePageProps, 'params'>) {
  const { courseId, section } = await params;
  if (!isCourseId(courseId) || courseId === 'react' || !Object.hasOwn(SECTION_TITLES, section))
    return {};
  const locale = await getRequestLocale();
  const text = publishedCourseText(courseId, await publishedRevisions(courseId));
  return publicPageMetadata(
    locale,
    `${text['title.' + locale] ?? courseDisplayName(courseId, locale)} · ${pageTitle(SECTION_TITLES[section], locale)}`,
    text['description.' + locale] ?? courseDescription(courseId, locale),
    // Day pages differ by ?day=, so only the plan has one canonical address.
    section === 'plan' ? `/courses/${courseId}/plan` : undefined,
  );
}

export default async function CoursePage({
  params,
  searchParams,
}: CoursePageProps) {
  const { courseId, section } = await params;
  if (
    !isCourseId(courseId) ||
    courseId === 'react' ||
    ![
      'home',
      'plan',
      'answers',
      'practice',
      'tests',
      'interview',
      'revision',
      'weak-topics',
    ].includes(section)
  )
    notFound();
  const { day: dayParam } = await searchParams;
  if (Array.isArray(dayParam)) notFound();
  const day = dayParam !== undefined ? Number(dayParam) : undefined;
  // The bound is the course's real published schedule, not a fixed calendar cap.
  if (
    day !== undefined &&
    (!Number.isInteger(day) || day < 0 || day > coursePublishedDays(courseId))
  )
    notFound();
  if (day === 0) redirect(`/courses/${courseId}/${section}?day=1`);
  const dayQuery = day !== undefined ? '?day=' + day : '';
  if (section === 'interview') redirect(`/courses/${courseId}/tests${dayQuery}`);
  // Old links: practice lives on the day page, weak topics are part of the review page.
  if (section === 'practice') redirect(`/courses/${courseId}/home${dayQuery}#day-practice`);
  if (section === 'weak-topics') redirect(`/courses/${courseId}/revision`);
  const publicCourse = courseAccessTier(courseId) === 'starter';
  const published = await publishedRevisions(courseId);
  const content = publicCourse
    ? await loadCourseContent(courseId, { allowBundledFallback: true, published }).catch(() => undefined)
    : undefined;
  const exercise = APPLIED_CASES[courseId];
  const final = publicCourse && (section === 'plan' || section === 'home') ? projectFor(courseId) : null;
  const relatedLabs = LAB_LISTINGS.filter((lab) => lab.relatedCourses.includes(courseId));
  const showExtras = publicCourse && (section === 'plan' || (section === 'home' && (day === undefined || day === 1)));
  return (
    <PageTransition>
      <CourseWorkspace
        key={courseId + section + day}
        courseId={courseId}
        section={section}
        courseText={publishedCourseText(courseId, published)}
        day={day}
        initialWorkspace={content ? courseWorkspaceDelivery(content, section, day) : undefined}
        finalLink={final ? <FinalLink courseId={courseId} title={final.title} preparation={preparationLinks(courseId)} /> : undefined}
        practiceExtras={showExtras && (exercise || relatedLabs.length > 0) ? (
          <>
            {exercise && (section === 'plan'
              ? <AppliedCaseLink courseId={courseId} />
              : <AppliedCase key={courseId} courseId={courseId} exercise={exercise} />)}
            {relatedLabs.length > 0 && <LabCards labs={relatedLabs} />}
          </>
        ) : undefined}
      />
    </PageTransition>
  );
}
