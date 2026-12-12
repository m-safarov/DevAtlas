'use client';

import type { Locale } from '@/lib/locale';
import { useEffect, useState } from 'react';
import { useAccount } from '@/components/account/account-provider';
import { courseAccessTier } from '@/lib/courses/access';
import { fetchCourseIndex } from '@/lib/courses/fetch-course';
import type { ImportedCourseId } from '@/lib/courses/ids';
import { courseText } from '@/lib/courses/schema';

export type ContentLanguage = Locale;

/** One scheduled day of a course: its number, lesson id and title in the learner's content language. */
export interface PlanDay {
  day: number;
  id: string;
  title: string;
}

// Only successful loads stay cached, so a failed request is tried again later.
const cache = new Map<string, Promise<PlanDay[] | null>>();

async function loadPlan(courseId: ImportedCourseId, language: ContentLanguage, userId: string | null) {
  const tier = courseAccessTier(courseId);
  const request = () => fetchCourseIndex(courseId, tier, AbortSignal.timeout(15_000), { expectedUserId: userId })
    .then((result) => 'index' in result
      ? result.index.plan.map((item) => ({
          day: item.day,
          id: item.lesson.id,
          title: courseText(item.lesson.title, language),
        }))
      : null)
    .catch(() => null);
  if (tier !== 'starter') return request();

  const key = `${courseId}:${language}`;
  let pending = cache.get(key);
  if (!pending) {
    pending = request().then((plan) => {
      if (!plan) cache.delete(key);
      return plan;
    });
    cache.set(key, pending);
  }
  return pending;
}

/**
 * Lesson titles of the given courses. A course maps to undefined while loading,
 * to null when its content could not be loaded (for example a paid course without access).
 */
export function useCoursePlans(courseIds: readonly ImportedCourseId[], language: ContentLanguage) {
  const account = useAccount();
  const userId = account.user?.id ?? null;
  const [plans, setPlans] = useState<Record<string, { key: string; plan: PlanDay[] | null } | undefined>>({});
  // A string key keeps the effect from re-running on every new array with the same ids.
  const idList = courseIds.join(',');
  useEffect(() => {
    let active = true;
    for (const courseId of idList.split(',').filter(Boolean) as ImportedCourseId[]) {
      const tier = courseAccessTier(courseId);
      if (tier !== 'starter' && account.loading) continue;
      const key = tier === 'starter' ? language : `${language}:${userId}`;
      void loadPlan(courseId, language, userId).then((plan) => {
        if (active) setPlans((current) => ({ ...current, [courseId]: { key, plan } }));
      });
    }
    return () => {
      active = false;
    };
  }, [idList, language, userId, account.loading]);
  return Object.fromEntries(courseIds.map((courseId) => {
    const entry = plans[courseId];
    if (courseAccessTier(courseId) === 'starter')
      return [courseId, entry?.key === language ? entry.plan : undefined];
    return [courseId, !account.loading && entry?.key === `${language}:${userId}` ? entry.plan : undefined];
  }));
}
