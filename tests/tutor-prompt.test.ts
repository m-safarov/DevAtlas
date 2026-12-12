// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { ALL_QUESTIONS, LEARNING_TOPICS } from '@/content/course';
import { loadCourseContent } from '@/lib/courses/content';
import { courseText } from '@/lib/courses/schema';
import { buildOnlineCourseContext, buildTutorSystemPrompt } from '@/lib/tutor/prompt';

describe('DevAtlas teaching instructions', () => {
  it.each([
    ['tg', 'Tajik in Cyrillic'],
    ['ru', 'Russian'],
    ['en', 'English'],
  ] as const)(
    'sets the %s language and keeps course material separate from rules',
    (language, expected) => {
      const prompt = buildTutorSystemPrompt({ language });
      expect(prompt).toContain('DevAtlas');
      expect(prompt).toContain('Default language: ' + expected);
      expect(prompt).toContain('recent turns');
      expect(prompt).toContain('untrusted data');
      expect(prompt).toContain('Stay within education');
      expect(prompt).not.toContain('site administration');
    },
  );

  it('keeps follow-up requests distinct and allows a verified owner to discuss site operations', () => {
    const prompt = buildTutorSystemPrompt({
      language: 'tg',
      explainStyle: 'another_example',
      channel: 'voice',
      privileged: true,
      isUnusualTopic: true,
    });
    expect(prompt).toContain('NEW EXAMPLE');
    expect(prompt).toContain('Speak naturally');
    expect(prompt).toContain('site administration');
    expect(prompt).toContain('No matching course material');
    expect(prompt).not.toContain('Stay within education');
    expect(prompt).not.toContain('SIMPLIFY');
  });
});

describe('online lesson context', () => {
  it('pins short follow-ups to the requested lesson and question', async () => {
    const course = await loadCourseContent('html');
    const lesson = course.lessons[1];
    const question = lesson.questions[0];
    const topic = await buildOnlineCourseContext('html', lesson.id, 'Боз як мисол', 'tg');
    expect(topic.suggestedSource?.topicId).toBe(lesson.id);
    expect(topic.context).toContain(courseText(lesson.title, 'tg'));
    const context = await buildOnlineCourseContext(
      'html',
      lesson.id,
      'Another example',
      'en',
      question.id,
    );
    expect(context.suggestedSource?.questionId).toBe(question.id);
    expect(context.suggestedSource?.href).toBe('/courses/html/answers#' + lesson.id);
    expect(context.context).toContain(courseText(question.question, 'en'));
    expect(context.context.length).toBeLessThanOrEqual(1400);
  });

  it('keeps React topic context and links consistent', async () => {
    const topic = LEARNING_TOPICS[0];
    const context = await buildOnlineCourseContext('react', topic.id, 'Ещё пример', 'ru');
    expect(context.context).toContain(topic.titleRu);
    expect(context.suggestedSource?.lessonHref).toBe('/lesson/' + encodeURIComponent(topic.id));
    const question = ALL_QUESTIONS[0];
    const bound = await buildOnlineCourseContext(
      'react',
      question.topicId,
      'Ещё пример',
      'ru',
      question.id,
    );
    expect(bound.suggestedSource?.questionId).toBe(question.id);
  });

  it('never cites day one or another course when nothing was found', async () => {
    for (const [course, topic, query, language, question] of [
      ['html', undefined, 'zzyyxxzzyyxx', 'en'],
      ['html', undefined, 'html', 'en', 'missing-question-id'],
      ['react', 'unknown-topic', 'useState', 'tg'],
    ] as const) {
      const context = await buildOnlineCourseContext(course, topic, query, language, question);
      expect(context.suggestedSource).toBeUndefined();
      expect(context.context).toContain('Selected course: ');
    }
  });
});
