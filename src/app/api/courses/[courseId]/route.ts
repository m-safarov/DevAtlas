import { revisionsEnabled } from '@/lib/courses/published-revisions';
import { isCourseId } from '@/lib/courses/ids';
import { loadCourseContent } from '@/lib/courses/content';
import { courseAccessTier } from '@/lib/courses/access';
import { authorizeCourseContent } from '@/lib/courses/access-server';
import { courseDayDelivery, courseIndex, publicCourseContent } from '@/lib/courses/delivery';

export async function GET(request: Request, { params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const privateHeaders = { 'Cache-Control': 'private, no-store' };
  if (!isCourseId(courseId) || courseId === 'react')
    return Response.json({ error: 'Course not found' }, { status: 404, headers: privateHeaders });
  const access = await authorizeCourseContent(request, courseId);
  if (!access.allowed) return access.response;
  const query = new URL(request.url).searchParams;
  const includePractice = query.get('practice') === '1';
  const dayParam = query.get('day');
  const referenceId = query.get('lesson');
  const day = dayParam === null ? undefined : Number(dayParam);
  if (
    (dayParam !== null &&
      (!/^[1-9]\d*$/.test(dayParam) || !Number.isSafeInteger(day) || query.getAll('day').length > 1)) ||
    (referenceId !== null &&
      (day === undefined || !/^[a-z0-9][a-z0-9_-]{0,119}$/.test(referenceId) ||
        query.getAll('lesson').length > 1))
  )
    return Response.json({ error: 'invalid_course_day' }, { status: 400, headers: privateHeaders });
  // Authorize the course before loading either delivery format.
  const content = await loadCourseContent(courseId, { allowBundledFallback: true }).catch(() => null);
  if (!content)
    return Response.json({ error: 'course_unavailable' }, {
      status: 503,
      headers: privateHeaders,
    });
  const headers = {
    'Cache-Control':
      !revisionsEnabled() && !includePractice && courseAccessTier(courseId) === 'starter' ? 'public, max-age=60' : 'private, no-store',
  };
  if (day !== undefined) {
    const selected = courseDayDelivery(content, day, includePractice, referenceId ?? undefined);
    return selected
      ? Response.json(selected, { headers })
      : Response.json({ error: 'course_day_not_found' }, { status: 404, headers: privateHeaders });
  }
  if (query.get('view') === 'index')
    return Response.json(courseIndex(content), { headers });
  return Response.json(includePractice ? content : publicCourseContent(content), { headers });
}
