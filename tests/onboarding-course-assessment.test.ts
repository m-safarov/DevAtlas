// @vitest-environment node

import { describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/onboarding/assessment/route';
import { COURSE_CATALOG } from '@/content/courses/catalog';
import { COURSE_IDS } from '@/lib/courses/ids';
import type { authorizeCourseContent } from '@/lib/courses/access-server';
import { loadOnboardingCourseAssessment } from '@/lib/onboarding-course-assessment';

const { authorize, getCourseRelease } = vi.hoisted(() => ({
  authorize: vi.fn<typeof authorizeCourseContent>(async () => ({ allowed: true })),
  getCourseRelease: vi.fn(async () => null),
}));
vi.mock('@/lib/courses/access-server', () => ({ authorizeCourseContent: authorize }));
vi.mock('@/lib/courses/course-storage', () => ({
  getCourseRelease,
  downloadCourseObject: () => {
    throw new Error('Offline test must not request storage');
  },
}));

function request(query: string) {
  return new Request('http://localhost/api/onboarding/assessment?' + query);
}

describe('course-specific onboarding assessment', () => {
  it('samples six distinct authored questions in every published course at each claimed level', async () => {
    expect(new Set(COURSE_CATALOG.map(({ id }) => id))).toEqual(new Set(COURSE_IDS));
    for (const id of COURSE_IDS) {
      const levels = new Set<string>();
      for (const level of ['beginner', 'middle', 'advanced'] as const) {
        const questions = await loadOnboardingCourseAssessment(id, level);
        expect(questions, id + ' ' + level).toHaveLength(6);
        expect(new Set(questions.map(({ id }) => id)).size, id).toBe(6);
        levels.add(questions.map(({ id }) => id).join(','));
        expect(questions.map(({ tier }) => tier)).toEqual(
          level === 'beginner' ? [1, 1, 1, 2, 2, 3] : [1, 1, 2, 2, 3, 3],
        );
        for (const item of questions) {
          expect(item.options, item.id).toHaveLength(3);
          expect(item.options[item.correctIndex], item.id).toBeDefined();
          for (const locale of ['ru', 'en', 'tg'] as const) {
            expect(item.question[locale].trim(), item.id).toBeTruthy();
            expect(item.explanation[locale].trim(), item.id).toBeTruthy();
          }
          expect(item.explanation.en, item.id).not.toEqual(item.options[item.correctIndex].en);
        }
      }
      expect(levels.size, id).toBe(3);
    }
  }, 90_000);

  it('returns a compact course-specific set rather than unrelated first-topic questions', async () => {
    const response = await GET(request('course=ai-business-automation&level=middle'));
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(authorize).toHaveBeenLastCalledWith(expect.any(Request), 'ai-business-automation');
    const { questions } = await response.json();
    expect(questions).toHaveLength(6);
    for (const question of questions) {
      expect(question.id).toMatch(/^ai-business-automation-/);
      expect(Object.keys(question).sort()).toEqual([
        'correctIndex',
        'explanation',
        'id',
        'options',
        'question',
        'tier',
      ]);
    }
  });

  it('offers six real HTML questions while course storage is unavailable', async () => {
    getCourseRelease.mockRejectedValueOnce(new Error('Course content storage is unavailable'));
    const response = await GET(request('course=html&level=beginner'));
    expect(response.status).toBe(200);
    const { questions } = await response.json();
    expect(questions).toHaveLength(6);
    expect(questions.every(({ id }: { id: string }) => id.startsWith('html-'))).toBe(true);
  });

  it.each([
    'course=missing&level=middle',
    'course=react&level=expert',
    'course=react&course=css&level=middle',
    'course=react&level=middle&level=beginner',
    'course=react',
  ])('rejects malformed query %s before requesting course access', async (query) => {
    authorize.mockClear();
    expect((await GET(request(query))).status).toBe(400);
    expect(authorize).not.toHaveBeenCalled();
  });

  it('passes through the existing access denial without returning questions', async () => {
    const forbidden = Response.json({ error: 'membership_required' }, { status: 403 });
    authorize.mockResolvedValueOnce({ allowed: false, response: forbidden });
    const response = await GET(request('course=react&level=beginner'));
    expect(response).toBe(forbidden);
    expect(await response.json()).toEqual({ error: 'membership_required' });
  });
});
