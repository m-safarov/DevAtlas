import { authorizeCourseContent } from '@/lib/courses/access-server';
import { reactDayTopics } from '@/lib/react-plan';
import { buildReactLessonTranslations } from '@/lib/react-lesson-translations.server';

export async function GET(request: Request) {
  const access = await authorizeCourseContent(request, 'react');
  if (!access.allowed) return access.response;

  const query = new URL(request.url).searchParams;
  const months = query.getAll('month');
  const days = query.getAll('day');
  if (months.length !== 1 || !/^[12]$/.test(months[0]) ||
      days.length !== 1 || !/^(?:[1-9]|[12]\d|30)$/.test(days[0])) {
    return Response.json({ error: 'invalid_course_day' }, { status: 400 });
  }
  const topics = reactDayTopics(Number(months[0]), Number(days[0]));
  if (!topics) return Response.json({ error: 'course_day_not_found' }, { status: 404 });
  return Response.json({ topics, translations: buildReactLessonTranslations(topics) }, {
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
