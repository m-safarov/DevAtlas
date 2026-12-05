import { describe, expect, it } from 'vitest';
import { QUIZ_QUESTIONS } from '@/content/course';
import quizSource from '@/content/imported/quiz.json';
import { reactQuizFeedback, reactQuizRevisions } from '@/content/react-quiz-feedback';
import { reactAssessmentPlan } from '@/lib/courses/react-assessment-day';
import { buildReactLessonTranslations } from '@/lib/react-lesson-translations.server';
import { translateReactLesson } from '@/lib/react-lesson-translations';

const imported = quizSource.groups.flatMap(({ items }) => items);
const questions = QUIZ_QUESTIONS.filter(({ sourceId }) => /^q\d{3}$/.test(sourceId));

describe('React quiz feedback', () => {
  it('preserves imported question IDs and grading order and explains every correct answer', () => {
    expect(questions.map(({ id }) => id)).toEqual(imported.map(({ id }) => `quiz-${id}`));
    for (const [index, question] of questions.entries()) {
      const source = reactQuizRevisions[question.sourceId] ?? imported[index];
      expect(question.question, question.id).toBe(source.question);
      expect(question.options, question.id).toEqual([source.correctAnswer, ...source.distractors]);
      expect(question.explanation.trim(), question.id).not.toBe('');
      expect(question.explanation.trim(), question.id).not.toBe(question.answer.trim());
    }
  });

  it('uses authored feedback in each learner locale in sessions and scheduled assessments', () => {
    const translations = buildReactLessonTranslations([], questions);
    const checked = new Set<string>();
    for (const question of questions) {
      const feedback = reactQuizFeedback.get(question.sourceId);
      if (!feedback) continue;
      checked.add(question.sourceId);
      for (const language of ['tg', 'ru', 'en'] as const) {
        expect(translateReactLesson(translations, question.explanation, language), question.id)
          .toBe(feedback[language]);
      }
    }
    expect(checked.size).toBe(reactQuizFeedback.size);
    const checks = [1, 2].flatMap((month) =>
      reactAssessmentPlan(month).plan.flatMap(({ lesson }) => lesson.questions),
    );
    const jsx = checks.find(({ id }) => id === 'quiz-q015');
    expect(jsx?.answer).toEqual(reactQuizFeedback.get('q015'));
  });
});
