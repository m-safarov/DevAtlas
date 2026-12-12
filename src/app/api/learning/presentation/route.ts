import { getTopic, questionsForTopic } from '@/content/course';
import { authenticatedUser } from '@/lib/account/require-user';
import { isPrivilegedUser } from '@/lib/account/admin-users';
import { serverMembership } from '@/lib/billing/entitlements';
import { FEATURE_PLAN, planForTier, planIncludes, type PlanId } from '@/lib/billing/plans';
import { courseAccessTier, hasCourseAccess } from '@/lib/courses/access';
import { loadCourseContent } from '@/lib/courses/content';
import { publishedRevisions } from '@/lib/courses/published-revisions';
import { courseDayDelivery } from '@/lib/courses/delivery';
import { isCourseId } from '@/lib/courses/ids';
import { courseMonthPlan } from '@/lib/courses/plan';
import { courseLessonSlides, reactLessonSlides } from '@/lib/learning/presentation';
import { isInterfaceLocale } from '@/lib/locale';
import { getSupabaseServerClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'private, no-store' };
const error = (code: string, status: number, requiredPlan?: PlanId) =>
  Response.json({ error: code, ...(requiredPlan ? { requiredPlan } : {}) }, { status, headers });

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const course = query.get('course');
  const lesson = query.get('lesson');
  const lang = query.get('lang');
  if (
    !course || !isCourseId(course) || !lesson || !/^[a-z0-9][a-z0-9_-]{0,119}$/.test(lesson) ||
    !isInterfaceLocale(lang) ||
    ['course', 'lesson', 'lang'].some((key) => query.getAll(key).length !== 1)
  ) return error('invalid_presentation', 400);

  const requiredTier = courseAccessTier(course);
  if (!requiredTier) return error('course_not_found', 404);
  try {
    const user = await authenticatedUser(request);
    if (!user) return error('authentication_required', 401);
    const client = getSupabaseServerClient(request.headers.get('authorization') ?? undefined);
    if (!client) return error('service_unavailable', 503);
    const membership = isPrivilegedUser(user)
      ? { available: true, tier: 'expert' as const }
      : await serverMembership(client, user.id);
    if (!membership.available) return error('service_unavailable', 503);
    const feature = 'lessonPresentations';
    const tier = membership.tier;
    if (!hasCourseAccess(tier, requiredTier))
      return error('membership_required', 403, requiredTier === 'expert' ? 'ultra' : 'pro');
    if (!planIncludes(planForTier(tier), feature))
      return error('membership_required', 403, FEATURE_PLAN[feature]);

    if (course === 'react') {
      const topic = getTopic(lesson);
      if (!topic) return error('lesson_not_found', 404);
      const rows = await publishedRevisions('react');
      return Response.json({ slides: reactLessonSlides(topic, lang, questionsForTopic(topic.id), rows) }, { headers });
    }
    const content = await loadCourseContent(course);
    const plan = courseMonthPlan(content.lessons);
    const scheduled = plan.find((entry) => entry.lesson.id === lesson)?.lesson;
    const reference = !scheduled && plan[0]
      ? courseDayDelivery(content, plan[0].day, true, lesson)?.lesson
      : undefined;
    const selected = scheduled ?? reference;
    if (!selected) return error('lesson_not_found', 404);
    return Response.json({ slides: courseLessonSlides(selected, lang) }, { headers });
  } catch {
    return error('service_unavailable', 503);
  }
}
