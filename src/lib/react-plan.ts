import { LEARNING_TOPICS, type LearningTopic } from '@/content/course';
import { reactDayIndexProgress, type ReactDayIndex } from './react-day-index';
export interface ReactDay {
  day: number;
  title: string;
  topics: LearningTopic[];
  practiceOnly: boolean;
}
export function reactDayComplete(
  day: ReactDay,
  completedTopics: readonly string[],
  completedPractice: readonly string[],
) {
  return day.practiceOnly
    ? day.topics.every((topic) =>
        completedPractice.some((id) => id.startsWith(topic.id + '-exercise-')),
      )
    : day.topics.every((topic) => completedTopics.includes(topic.id));
}
const projectSteps = [
  'Собираем интерфейс',
  'Работа с формой',
  'Обработка ошибок',
  'Связываем компоненты',
  'Данные и загрузка',
  'Проверяем крайние случаи',
  'Адаптируем телефон',
  'Проверяем регрессии',
  'Объясняем проект',
];
export function reactMonthDays(month: number): ReactDay[] {
  const topics = LEARNING_TOPICS.filter((topic) => topic.month === month);
  return Array.from({ length: 30 }, (_, index) => {
    const start = topics.length >= 30 ? Math.floor((index * topics.length) / 30) : index;
    const end = topics.length >= 30 ? Math.floor(((index + 1) * topics.length) / 30) : index + 1;
    const learning = topics.slice(start, end);
    const practiceOnly = learning.length === 0;
    const selected = learning.length
      ? learning
      : [topics[(index - topics.length) % topics.length]].filter(Boolean);
    const projectIndex = Math.max(0, index - topics.length);
    return {
      day: index + 1,
      title: practiceOnly
        ? projectSteps[projectIndex % projectSteps.length] + ': ' + selected[0]?.titleRu
        : selected.map((t) => t.titleRu).join(' · '),
      topics: selected,
      practiceOnly,
    };
  });
}

export function reactMonthDayIndex(month: number): ReactDayIndex[] {
  return reactMonthDays(month).map((entry) => ({
    ...entry,
    topics: entry.topics.map(({ id }) => ({ id })),
  }));
}

export function reactDayTopics(month: number, day: number) {
  return reactMonthDays(month).find((entry) => entry.day === day)?.topics;
}

/**
 * Every day is open. `current` is the first day that is not confirmed yet, the rest
 * of the unfinished days are `open`. A day is `done` only when it is confirmed and ready.
 */
export function reactDayProgress(
  month: number,
  completedTopics: readonly string[],
  completedPractice: readonly string[],
  confirmedDays: readonly string[],
  daySubmissions: Readonly<Record<string, unknown>> = {},
) {
  return reactDayIndexProgress(
    month,
    reactMonthDays(month),
    completedTopics,
    completedPractice,
    confirmedDays,
    daySubmissions,
  );
}

/** First React day (month 1, then month 2) that is not confirmed yet. */
export function reactCurrentDay(
  completedTopics: readonly string[],
  completedPractice: readonly string[],
  confirmedDays: readonly string[],
) {
  for (const month of [1, 2]) {
    const current = reactDayProgress(month, completedTopics, completedPractice, confirmedDays).find(
      (item) => item.status === 'current',
    );
    if (current) return { month, day: current.day };
  }
  return null;
}
