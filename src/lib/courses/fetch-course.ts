import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSessionWithTimeout } from '@/lib/supabase/session';
import type { CourseAccessTier } from './access';
import type { ImportedCourseId } from './ids';
import {
  courseDayDeliverySchema,
  courseIndexSchema,
  type CourseDayDelivery,
  type CourseIndex,
} from './schema';

type CourseRequestOptions = { expectedUserId?: string | null };

/**
 * Loads course content in the browser. Paid courses send the learner's
 * access token so the server can check the membership.
 * Network, timeout and invalid-data problems are thrown as errors.
 */
async function requestCourse(
  courseId: ImportedCourseId,
  requiredTier: CourseAccessTier | null,
  signal: AbortSignal,
  query: string,
  options: CourseRequestOptions,
) {
  const headers: Record<string, string> = {};
  if (requiredTier !== 'starter') {
    const client = getSupabaseBrowserClient();
    if (client) {
      const { data } = await getSessionWithTimeout(client);
      if ('expectedUserId' in options && (data.session?.user.id ?? null) !== options.expectedUserId)
        return new Response(null, { status: 401 });
      if (data.session) headers.Authorization = `Bearer ${data.session.access_token}`;
    }
  }

  if (signal.aborted) throw signal.reason;
  return fetch(`/api/courses/${courseId}${query}`, { signal, headers, cache: 'no-store' });
}

export async function fetchCourseIndex(
  courseId: ImportedCourseId,
  tier: CourseAccessTier | null,
  signal: AbortSignal,
  options: CourseRequestOptions = {},
): Promise<{ index: CourseIndex } | { status: number }> {
  const response = await requestCourse(courseId, tier, signal, '?view=index', options);
  if (!response.ok) return { status: response.status };
  return { index: courseIndexSchema.parse(await response.json()) };
}

export async function fetchCourseDay(
  courseId: ImportedCourseId,
  tier: CourseAccessTier | null,
  signal: AbortSignal,
  day: number,
  options: CourseRequestOptions & { includePractice?: boolean; lessonId?: string } = {},
): Promise<{ selected: CourseDayDelivery } | { status: number }> {
  const query = new URLSearchParams({ day: String(day) });
  if (options.includePractice) query.set('practice', '1');
  if (options.lessonId) query.set('lesson', options.lessonId);
  const response = await requestCourse(courseId, tier, signal, `?${query}`, options);
  if (!response.ok) return { status: response.status };
  const selected = courseDayDeliverySchema.parse(await response.json());
  if (selected.day !== day || (options.lessonId && selected.lesson.id !== options.lessonId))
    throw new Error('Unexpected course lesson');
  return { selected };
}
