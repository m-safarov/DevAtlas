import { expect, it, vi } from 'vitest';

const loaded = vi.hoisted(() => vi.fn());
vi.mock('zod', async (importOriginal) => {
  loaded();
  return importOriginal<typeof import('zod')>();
});

it('keeps both landing page progress imports free of Zod', async () => {
  const { switchLearningAccount, useLearningStore } = await import('@/stores/learning-store');
  await import('@/lib/account/sync');
  switchLearningAccount(null);
  useLearningStore.getState().saveDraft('demo', 'saved');
  switchLearningAccount(null);
  expect(useLearningStore.getState().drafts.demo).toBe('saved');
  expect(loaded).not.toHaveBeenCalled();
});

it('validates nested data and strips transient store fields on both read paths', async () => {
  const { progressSchema, progressSnapshot } = await import('@/lib/account/progress');
  for (const value of [
    { courses: { react: {} } },
    { courses: { html: { studied: [''] } } },
    { drafts: { demo: 'x'.repeat(200001) } },
    { courseVisibility: { unknown: { hidden: false, at: 0 } } },
    { studySeconds: { day: 1.5 } },
    { awards: { key: Infinity } },
    { theme: 'purple' },
    { reviews: [] },
    { answers: { id: null } },
    { dailySets: { a: [3] } },
  ]) {
    expect(progressSchema.safeParse(value).success).toBe(false);
    expect(() => progressSnapshot(value)).toThrow();
  }
  const a = progressSnapshot({ ready: true, courses: { html: { ready: true } } });
  expect(a).not.toHaveProperty('ready');
  expect(a.courses.html).not.toHaveProperty('ready');
  a.studied.push('q');
  expect(progressSnapshot({}).studied).toEqual([]);
});
