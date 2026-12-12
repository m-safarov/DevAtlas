import {
  INTERVIEW_QUESTIONS,
  LEARNING_TOPICS,
  QUIZ_QUESTIONS,
  type LearningQuestion,
  type LearningTopic,
} from '@/content/course';
import { publishedRevisions } from './courses/published-revisions';
import { reactFieldEdits } from './courses/react-revisions';
import type { SessionConfig } from '@/components/learning/study-session';
import type { ReactFieldEdits, ReactLessonTranslations } from './react-lesson-translations';
import { buildReactLessonTranslations } from './react-lesson-translations.server';

export type ReactSessionContent = {
  choices: LearningQuestion[];
  written: LearningQuestion[];
  titles: Record<string, Pick<LearningTopic, 'title' | 'titleRu'>>;
  translations: ReactLessonTranslations;
};

export type ReactSessionCounts = {
  total: number;
  groups: number[];
};

export function reactSessionContent(config: SessionConfig): ReactSessionContent {
  const matches = (question: LearningQuestion) =>
    config.daily ||
    (config.topic ? question.topicId === config.topic : !config.group || question.group === config.group);
  const choices = QUIZ_QUESTIONS.filter(matches);
  const written =
    config.daily || config.mode === 'interview' ? INTERVIEW_QUESTIONS.filter(matches) : [];
  const ids = new Set([...choices, ...written].map((question) => question.topicId));
  const titles = Object.fromEntries(
    LEARNING_TOPICS.filter(({ id }) => ids.has(id)).map(({ id, title, titleRu }) => [
      id,
      { title, titleRu },
    ]),
  );
  return { choices, written, titles, translations: buildReactLessonTranslations([], [...choices, ...written], Object.values(titles).map(({title}) => title)) };
}

function counts(bank: LearningQuestion[]): ReactSessionCounts {
  return {
    total: bank.length,
    groups: [1, 2, 3].map((group) => bank.filter((question) => question.group === group).length),
  };
}

export const REACT_SESSION_COUNTS = {
  test: counts(QUIZ_QUESTIONS),
  interview: counts([...INTERVIEW_QUESTIONS, ...QUIZ_QUESTIONS]),
};

export async function publishedSessionContent(config: SessionConfig) {
  const content = reactSessionContent(config);
  const rows = await publishedRevisions('react');
  if (!rows.length) return content;
  const all = reactFieldEdits(rows);
  const edits: ReactFieldEdits = {};
  for (const id of Object.keys(content.titles)) {
    const key = id + '.title';
    if (!all[key]) continue;
    edits[key] = all[key];
    content.titles[id] = { title: all[key].tg, titleRu: all[key].ru };
  }
  function revised(item: LearningQuestion) {
    const question = item.id + '.question';
    const explanation = item.id + '.explanation';
    if (all[question]) edits[question] = all[question];
    if (all[explanation]) edits[explanation] = all[explanation];
    return {
      ...item,
      question: all[question]?.tg ?? item.question,
      explanation: all[explanation]?.tg ?? item.explanation,
    };
  }
  return { ...content, choices: content.choices.map(revised), written: content.written.map(revised),
    translations: { ...content.translations, edits } };
}
