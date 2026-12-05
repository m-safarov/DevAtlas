import { authorizeCourseContent } from '@/lib/courses/access-server';
import { isCourseId } from '@/lib/courses/ids';
import { loadOnboardingCourseAssessment } from '@/lib/onboarding-course-assessment';

export const runtime = 'nodejs';

const headers = { 'Cache-Control': 'private, no-store' };

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const [courseId] = query.getAll('course');
  const [level] = query.getAll('level');
  if (
    query.getAll('course').length !== 1 ||
    query.getAll('level').length !== 1 ||
    !isCourseId(courseId) ||
    (level !== 'beginner' && level !== 'middle' && level !== 'advanced')
  ) {
    return Response.json({ error: 'invalid_assessment' }, { status: 400, headers });
  }

  const access = await authorizeCourseContent(request, courseId);
  if (!access.allowed) return access.response;

  const questions = await loadOnboardingCourseAssessment(courseId, level).catch(() => []);
  if (questions.length !== 6) {
    return Response.json({ error: 'assessment_unavailable' }, { status: 503, headers });
  }
  return Response.json({ questions }, { headers });
}
