import { describe, expect, it } from 'vitest';
import { checkpointProgress, courseCheckpoints } from '@/lib/practice/course-checkpoint';

const plan = Array.from({ length: 30 }, (_, index) => ({
  day: index + 1,
  lesson: { id: 'day-' + (index + 1) },
}));
const lessonIds = plan.map(({ lesson }) => lesson.id);

describe('course checkpoint eligibility and counter', () => {
  it('requires a course longer than 20 days and ten verified first-part checkpoints', () => {
    expect(courseCheckpoints(plan.slice(0, 20), lessonIds).eligible).toBe(false);
    expect(courseCheckpoints(plan, lessonIds.slice(0, 9)).eligible).toBe(false);
    expect(courseCheckpoints(plan, lessonIds.slice(0, 10)).eligible).toBe(true);
    expect(courseCheckpoints(plan, lessonIds).checkpoints).toHaveLength(20);
  });

  it.each([[0, false], [9, false], [10, true]] as const)(
    'reports %i passed days and unlocked=%s after filtering repeated and out-of-range passes',
    (passed, unlocked) => {
      const progress = checkpointProgress(courseCheckpoints(plan, lessonIds), [
        ...lessonIds.slice(0, passed),
        ...lessonIds.slice(0, passed),
        'day-21',
        'unknown',
      ]);
      expect(progress).toEqual({
        eligible: true, required: 10, available: 20, credits: passed,
        next: { day: passed + 1, lessonId: 'day-' + (passed + 1) },
        unlocked,
      });
    },
  );
});
