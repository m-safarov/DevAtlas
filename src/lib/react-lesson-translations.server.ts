import type { LearningQuestion, LearningTopic } from '@/content/course';
import { reactQuizFeedback } from '@/content/react-quiz-feedback';
import type { ReactLessonTranslations } from './react-lesson-translations';
import { tr } from './translate';

/** Return translations only for the text this route can display. */
export function buildReactLessonTranslations(
  topics: readonly LearningTopic[],
  questions: readonly LearningQuestion[] = [],
  extraTexts: Iterable<string> = [],
): ReactLessonTranslations {
  const texts = new Set(extraTexts);
  for (const topic of topics) {
    texts.add(topic.title);
    for (const { title, text } of topic.explanation) {
      texts.add(title);
      texts.add(text);
    }
    for (const step of topic.flow) texts.add(step);
    for (const { question, answer, deeper } of topic.questions) {
      texts.add(question);
      texts.add(answer);
      texts.add(deeper);
    }
  }
  for (const { question, answer, explanation, options } of questions) {
    texts.add(question);
    texts.add(answer);
    texts.add(explanation);
    for (const option of options) texts.add(option);
  }
  const translations = (language: 'ru' | 'en') => {
    const entries: [string, string][] = [];
    for (const text of texts) {
      const translated = tr(text, language);
      if (typeof translated === 'string' && text !== translated) entries.push([text, translated]);
    }
    for (const { sourceId, explanation } of questions) {
      const feedback = reactQuizFeedback.get(sourceId);
      if (feedback?.tg === explanation) entries.push([explanation, feedback[language]]);
    }
    return Object.fromEntries(entries);
  };
  return { ru: translations('ru'), en: translations('en') };
}
