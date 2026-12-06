import { coursePublishedDays } from '@/content/courses/catalog';
import { courseHidden, emptyCourseProgress, progressSchema, startedCourses } from '@/lib/account/progress';
import { authenticatedUser } from '@/lib/account/require-user';
import { authorizeCourseContent } from '@/lib/courses/access-server';
import { loadCourseContent } from '@/lib/courses/content';
import { courseSectionHref } from '@/lib/courses/links';
import { courseDayProgress, courseMonthPlan } from '@/lib/courses/plan';
import { blockingCourseDay } from '@/lib/courses/strict-attempt';
import { reactDayProgress } from '@/lib/react-plan';
import { getSupabaseServerClient } from '@/lib/supabase/server';

function reply(body: { href: string } | { error: string }, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

function catalog() {
  return reply({ href: '/courses' });
}

export async function GET(request: Request) {
  const user = await authenticatedUser(request);
  if (!user || user.is_anonymous) return reply({ error: 'authentication_required' }, 401);

  try {
    const client = getSupabaseServerClient(request.headers.get('authorization') ?? undefined);
    if (!client) return reply({ error: 'service_unavailable' }, 503);
    const { data, error } = await client
      .from('react_mentor_progress')
      .select('data')
      .eq('user_id', user.id)
      .maybeSingle();
    if (error) return reply({ error: 'service_unavailable' }, 503);

    const saved = progressSchema.safeParse(data?.data ?? {});
    if (!saved.success) return catalog();
    const progress = saved.data;
    const courseId = progress.selectedCourse;
    const publishedDays = coursePublishedDays(courseId);
    if (!publishedDays || courseHidden(progress, courseId) || !startedCourses(progress).includes(courseId))
      return catalog();

    const access = await authorizeCourseContent(request, courseId);
    if (!access.allowed)
      return access.response.status === 503 ? reply({ error: 'service_unavailable' }, 503) : catalog();

    if (courseId === 'react') {
      const months = [1, 2].map((month) => ({
        month,
        days: reactDayProgress(
          month,
          progress.completedTopics,
          progress.completedPractice,
          progress.confirmedDays,
          progress.daySubmissions,
        ),
      }));
      const [rememberedMonth, rememberedDay] = (progress.drafts['react-selected-day'] ?? '').split(':').map(Number);
      for (const { month, days } of months) {
        const remembered = month === rememberedMonth && days.find(
          (item) => item.day === rememberedDay && item.status !== 'done',
        );
        if (remembered && !days.some(
          (item) => item.day < rememberedDay && !progress.confirmedDays.includes(`${month}:${item.day}`),
        )) return reply({ href: `/home?month=${month}&day=${remembered.day}` });

        const current = days.find((item) => item.status === 'current');
        if (current) return reply({ href: `/home?month=${month}&day=${current.day}` });
      }
      return catalog();
    }

    const course = progress.courses[courseId] ?? emptyCourseProgress();
    const { lessons } = await loadCourseContent(courseId, { allowBundledFallback: true });
    const plan = courseMonthPlan(lessons).filter(({ day }) => day > 0 && day <= publishedDays);
    const { current, days } = courseDayProgress(
      plan,
      course.completedTopics,
      [
        ...course.completedPractice,
        ...plan.filter(({ day }) => course.confirmedDays.includes(String(day))).map(({ lesson }) => lesson.id),
      ],
      course.confirmedDays,
    );
    const oldSelection = course.drafts['selected-day-v2'];
    const rememberedDay = Number(course.drafts['selected-day-v3'] ??
      (courseId === 'html' && oldSelection !== undefined
        ? Number(oldSelection) + 1
        : course.drafts['selected-day']));
    const remembered = days.find(({ day, status }) => day === rememberedDay && status !== 'done');
    const item = remembered && !blockingCourseDay(plan, rememberedDay, course.confirmedDays) ? remembered : current;
    return item ? reply({ href: courseSectionHref(courseId, 'home', item.day) }) : catalog();
  } catch {
    return reply({ error: 'service_unavailable' }, 503);
  }
}
