import { LOCALES } from '@/lib/locale';
import { describe, expect, it } from 'vitest';
import { buildPlan, courseRoute } from '@/lib/onboarding';
import {
  onboardingAssessmentDirection,
  onboardingAssessmentQuestions,
  scoreCourseAssessment,
  scoreOnboardingAssessment,
  UNSURE_OPTION,
} from '@/lib/onboarding-assessment';

const directions = ['frontend', 'backend', 'mobile', 'data', 'design', 'business'] as const;
const locales = LOCALES;

describe('onboarding self-assessment', () => {
  it.each(directions)(
    'adapts the %s check to experience and localizes every question',
    (direction) => {
      const beginner = onboardingAssessmentQuestions(direction, 'beginner');
      const middle = onboardingAssessmentQuestions(direction, 'middle');
      const advanced = onboardingAssessmentQuestions(direction, 'advanced');

      expect(beginner.filter((item) => item.tier === 1)).toHaveLength(3);
      expect(middle[0].tier).toBe(1);
      expect(advanced[0].tier).toBe(3);
      expect(middle.some((item) => item.id === beginner.at(-1)?.id)).toBe(false);
      for (const questions of [beginner, middle, advanced]) {
        expect(questions).toHaveLength(6);
        expect(new Set(questions.map(({ id }) => id)).size).toBe(6);
        for (const question of questions) {
          for (const text of [question.question, ...question.options]) {
            for (const locale of locales) expect(text[locale]?.trim()).toBeTruthy();
          }
        }
      }
    },
  );

  it('counts submitted choices, includes explicit uncertainty in review, and ignores stale answers', () => {
    const preferences = { direction: 'backend', claimedLevel: 'middle' };
    const [correct, missed, unsure, invalid] = onboardingAssessmentQuestions('backend', 'middle');
    const result = scoreOnboardingAssessment(preferences, {
      [correct.id]: correct.correctIndex,
      [missed.id]: (missed.correctIndex + 1) % missed.options.length,
      [unsure.id]: UNSURE_OPTION,
      [invalid.id]: -1,
      'fe-1a': 1,
    });

    expect(result).toMatchObject({ correct: 1, total: 3, courseId: 'backend' });
    expect(result?.review.map(({ item }) => item.id)).toEqual([correct.id, missed.id, unsure.id]);
    expect(result?.review[2].selected).toBe(UNSURE_OPTION);
    expect(buildPlan(preferences, result ?? undefined).score).toEqual({ correct: 1, total: 3 });
    expect(scoreOnboardingAssessment(preferences, { 'fe-1a': 1 })).toBeNull();
  });

  it('uses evidence in design even when the learner has never coded', () => {
    const preferences = { direction: 'design', claimedLevel: 'middle', coded: 'never' };
    const questions = onboardingAssessmentQuestions('design', 'middle');
    const submitted = Object.fromEntries(
      questions.map(({ id, correctIndex }) => [id, correctIndex]),
    );
    const result = scoreOnboardingAssessment(preferences, submitted);
    const plan = buildPlan(preferences, result ?? undefined);

    expect(result?.review).toHaveLength(6);
    expect(plan).toMatchObject({
      courseId: 'ux-pro',
      level: 'advanced',
      levelSource: 'test',
      selfMismatch: 'higher',
      beginner: false,
      score: { correct: 6, total: 6 },
    });
    expect(courseRoute(plan.courseId)).toBe('/courses/ux-pro/plan');
  });

  it('confirms the selected course and suggests a prerequisite when the check calls for it', () => {
    const questions = onboardingAssessmentQuestions('frontend', 'advanced').map((item) => ({
      ...item,
      explanation: item.options[item.correctIndex],
    }));
    const correctAnswers = Object.fromEntries(questions.map(({ id, correctIndex }) => [id, correctIndex]));
    const confirmed = scoreCourseAssessment('javascript-pro', 'javascript-2', 'advanced', questions, correctAnswers);
    expect(confirmed).toMatchObject({ courseId: 'javascript-pro', level: 'advanced', correct: 6, total: 6 });
    const lower = scoreCourseAssessment('javascript-pro', 'javascript-2', 'advanced', questions, {});
    expect(lower).toMatchObject({ courseId: 'javascript-2', level: 'beginner', correct: 0, total: 6 });
    expect(lower.review.every(({ selected }) => selected === UNSURE_OPTION)).toBe(true);
  });

  it('recommends the real CSS follow-on only when the HTML check is fully correct', () => {
    const questions = onboardingAssessmentQuestions('frontend', 'beginner').map((item) => ({
      ...item,
      explanation: item.options[item.correctIndex],
    }));
    const correct = Object.fromEntries(questions.map(({ id, correctIndex }) => [id, correctIndex]));
    const { id, correctIndex } = questions[0];
    expect(scoreCourseAssessment('html', null, 'beginner', questions, correct).courseId).toBe('css');
    expect(scoreCourseAssessment('html', null, 'beginner', questions, {
      ...correct, [id]: (correctIndex + 1) % questions[0].options.length,
    }).courseId).toBe('html');
    expect(scoreCourseAssessment('html', null, 'beginner', questions, {}).courseId).toBe('html');
  });

  it('uses the goal for an undecided learner and retains a score-free estimate when skipped', () => {
    const answers = { direction: 'unknown', goal: 'own', claimedLevel: 'beginner' };
    const direction = onboardingAssessmentDirection(answers);
    expect(direction).toBe('business');
    expect(onboardingAssessmentDirection({ direction: 'unknown' })).toBe('frontend');
    const plan = buildPlan({ ...answers, direction });
    expect(plan).toMatchObject({ courseId: 'business-foundations', levelSource: 'self' });
    expect(plan.score).toBeUndefined();
  });

  it('uses an explicitly selected course track when it differs from the initial direction', () => {
    const plan = buildPlan(
      { direction: 'frontend', claimedLevel: 'beginner', coded: 'never' },
      undefined,
      'ai-business-automation',
    );
    expect(plan.courseId).toBe('ai-business-automation');
    expect(plan.beginner).toBe(false);
    expect(plan.roadmap?.map(({ courseId }) => courseId)).toEqual(['ai-business-automation']);
  });
});
