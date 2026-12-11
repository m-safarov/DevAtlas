// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { COURSE_CATALOG } from '@/content/courses/catalog';
import { MEMBERSHIP_COPY } from '@/lib/billing/copy';
import { planName } from '@/lib/billing/plans';
import { courseAccessTier } from '@/lib/courses/access';
import { GET } from '@/app/api/courses/[courseId]/route';

describe('published course access tiers', () => {
  it('includes every catalog course in free access', () => {
    for (const course of COURSE_CATALOG) {
      expect(courseAccessTier(course.id), course.id).toBe('starter');
    }
    expect(courseAccessTier('unknown')).toBeNull();
  });

  it('serves every Advanced course with practice to signed-out learners', async () => {
    const advanced = COURSE_CATALOG.filter((course) => course.learningStage === 'advanced');
    expect(advanced.map((course) => course.id)).toEqual([
      'javascript-pro', 'backend-pro', 'architecture-expert', 'ux-pro', 'business-pro',
      'react-advanced', 'nextjs-advanced', 'python-advanced', 'nodejs-advanced', 'sql-advanced', 'typescript-advanced', 'css-advanced', 'html-advanced', 'git-advanced', 'algorithms-advanced', 'cpp-advanced', 'java-advanced', 'csharp-advanced', 'go-advanced', 'rust-advanced', 'php-advanced', 'ruby-advanced', 'swift-advanced', 'bash-advanced',
    ]);
    for (const { id: courseId } of advanced) {
      const response = await GET(new Request(`https://example.test/api/courses/${courseId}?practice=1`), {
        params: Promise.resolve({ courseId }),
      });
      expect(response.status, courseId).toBe(200);
      const { lessons } = await response.json();
      expect(lessons, courseId).toEqual(expect.arrayContaining([
        expect.objectContaining({ practice: expect.any(Object) }),
      ]));
    }
  });

  it('describes the old Pro Ultra plan as Pro and Ultra in every language', () => {
    for (const [locale, copy] of Object.entries(MEMBERSHIP_COPY)) {
      const text = JSON.stringify(copy);
      expect(text, locale).not.toContain('Pro Ultra');
      expect(copy.communityIntro, locale).toContain('Ultra');
      expect(copy.membership, locale).toContain('Ultra');
    }
  });

  it('keeps display names distinct from stored tiers', () => {
    expect(planName('starter')).toBe('Start');
    expect(planName('pro')).toBe('Pro');
    expect(planName('expert')).toBe('Ultra');
  });
});
