// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getTopic, questionsForTopic } from '@/content/course';
import { reactQuizFeedback } from '@/content/react-quiz-feedback';
import { reactAssessmentPlan } from '@/lib/courses/react-assessment-day';
import { makeSnapshot, type PublishedRow } from '@/lib/courses/editor-fields';
import { editorSource } from '@/lib/courses/editor-source';
import { publishedReactDay, publishedReactPlan } from '@/lib/courses/react-day-revisions';
import { reactRevised, reactTopicRecord } from '@/lib/courses/react-revisions';
import { localizedReactLessonTitle, translateReactLesson } from '@/lib/react-lesson-translations';
import { publishedSessionContent } from '@/lib/react-session-content';
import { reactMonthDays } from '@/lib/react-plan';

const published = vi.hoisted(() => vi.fn());
vi.mock('@/lib/courses/published-revisions', () => ({ publishedRevisions: published }));
afterEach(() => vi.resetAllMocks());

const topic = reactMonthDays(1)[0].topics[0];
const questions = questionsForTopic(topic.id);
const quiz = reactTopicRecord(topic, questions, 'quiz');
const lesson = reactTopicRecord(topic, [], 'lesson');
const question = questions.find((q) => q.options.length)!;
const promptKey = question.id + '.question';
const feedbackKey = question.id + '.explanation';
const publishedRows: PublishedRow[] = [
  {
    record_id: lesson.id,
    published: makeSnapshot(lesson.fields, { 'title.ru': 'Обновлённый урок', 'title.en': 'New lesson' }),
  },
  {
    record_id: quiz.id,
    published: makeSnapshot(quiz.fields, {
      [promptKey + '.ru']: 'Новый вопрос?',
      [feedbackKey + '.en']: 'New explanation',
    }),
  },
];

describe('published React material', () => {
  it('opens the right lesson on each month and keeps the original source independent of edits', async () => {
    const { selected, records } = await editorSource('react', '', 31);
    expect(selected?.id).toBe('lesson/' + reactMonthDays(2)[0].topics[0].id);
    expect(new Set(records.map((entry) => entry.id)).size).toBe(records.length);
    expect((await editorSource('react', quiz.id)).selected?.fields).toEqual(quiz.fields);
    expect(published).not.toHaveBeenCalled();
  });

  it('delivers the same lesson title on the plan, day and scoped test without changing source data', async () => {
    published.mockResolvedValue(publishedRows);
    const day = (await publishedReactDay(1, 1))!;
    expect(day.topics[0].titleRu).toBe('Обновлённый урок');
    expect(localizedReactLessonTitle(day.translations, day.topics[0], 'en')).toBe('New lesson');
    expect((await publishedReactPlan(1))[0].title).toContain('Обновлённый урок');
    const session = await publishedSessionContent({ mode: 'test', topic: topic.id });
    expect(session.titles[topic.id].titleRu).toBe('Обновлённый урок');
    expect(translateReactLesson(session.translations, question.question, 'ru', promptKey)).toBe('Новый вопрос?');
    expect(translateReactLesson(session.translations, question.explanation, 'en', feedbackKey)).toBe('New explanation');
    expect(getTopic(topic.id)?.titleRu).toBe(lesson.fields['title.ru']);
    expect(questionsForTopic(topic.id)).toEqual(questions);
  });

  it('reuses those questions for the day assessment and preserves grading order and original feedback', () => {
    const base = reactAssessmentPlan(1, 1).plan[0].lesson;
    const edited = reactAssessmentPlan(1, 1, publishedRows).plan[0].lesson;
    expect(edited.title.ru).toContain('Обновлённый урок');
    expect(edited.questions[0]).toEqual({
      ...base.questions[0],
      question: { ...base.questions[0].question, ru: 'Новый вопрос?' },
      answer: { ...base.questions[0].answer, en: 'New explanation' },
    });
    expect(edited.questions.slice(1)).toEqual(base.questions.slice(1));
    expect(edited.interview).toEqual(base.interview);
    for (const item of questions) {
      const feedback = reactQuizFeedback.get(item.sourceId);
      if (feedback) expect(quiz.fields[item.id + '.explanation.ru']).toBe(feedback.ru);
    }
  });

  it('scopes duplicate source text to its field instead of replacing unrelated translations', () => {
    const duplicate = { ...question, id: 'another-question' };
    const pair = [question, duplicate];
    const record = reactTopicRecord(topic, pair, 'quiz');
    const changes = { [promptKey + '.ru']: 'Первый', 'another-question.question.ru': 'Второй' };
    const { translations } = reactRevised(topic, pair, 'quiz', [
      { record_id: record.id, published: makeSnapshot(record.fields, changes) },
    ]);
    expect(translateReactLesson(translations, question.question, 'ru', promptKey)).toBe('Первый');
    expect(translateReactLesson(translations, duplicate.question, 'ru', 'another-question.question')).toBe('Второй');
  });

  it('fails closed on obsolete or malformed React records and keeps a valid practice edit isolated', () => {
    const current = makeSnapshot(lesson.fields, { 'title.ru': 'Обновление' });
    for (const snapshot of [
      { ...current, base: '0'.repeat(64) },
      { ...current, fields: { 'title.ru': ' ' } },
      { ...current, fields: { 'title.ru': 'Подмена', id: 'wrong' } },
    ]) {
      const revised = reactRevised(topic, [], 'lesson', [{ record_id: lesson.id, published: snapshot }]);
      expect(revised.revised).toBe(false);
      expect(revised.topic).toEqual(topic);
    }
    const practice = reactTopicRecord(topic, [], 'practice');
    const key = practice.exercises[1][0].id + '.task.ru';
    const revised = reactRevised(topic, [], 'practice', [
      { record_id: practice.id, published: makeSnapshot(practice.fields, { [key]: 'Новая задача' }) },
    ]);
    expect(revised.exercises[1][0].task).toBe('Новая задача');
    expect(revised.exercises[0]).toEqual(practice.exercises[0]);
    expect(revised.exercises[2]).toEqual(practice.exercises[2]);
  });
});
