import learningIndex from '@/content/learning-index.json';
import type { Locale } from './locale';

export const REACT_TOPICS = learningIndex.topics.filter((topic) => topic.month <= 2);

export interface ReactDayIndex {
  day: number;
  title: string;
  titles?: Record<Locale, string>;
  topics: { id: string }[];
  practiceOnly: boolean;
}

/** Acknowledging theory alone does not finish a day: apply each topic in practice. */
function reactDayReady(
  day: ReactDayIndex,
  completedTopics: readonly string[],
  completedPractice: readonly string[],
) {
  return (
    day.topics.length > 0 &&
    day.topics.every(
      (topic) =>
        (day.practiceOnly || completedTopics.includes(topic.id)) &&
        completedPractice.some(
          (id) =>
            id.startsWith(topic.id + '-exercise-') ||
            (topic.id === 'local-practice' && id.startsWith('local-project-')),
        ),
    )
  );
}

/** `current` is the first unfinished day. Confirmed days count when ready or submitted. */
export function reactDayIndexProgress<Day extends ReactDayIndex>(
  month: number,
  days: Day[],
  completedTopics: readonly string[],
  completedPractice: readonly string[],
  confirmedDays: readonly string[],
  daySubmissions: Readonly<Record<string, unknown>> = {},
) {
  let currentFound = false;
  return days.map((day) => {
    const done =
      confirmedDays.includes(`${month}:${day.day}`) &&
      (Object.hasOwn(daySubmissions, `react-month-${month}-day-${day.day}`) ||
        reactDayReady(day, completedTopics, completedPractice));
    const status: 'done' | 'current' | 'open' = done ? 'done' : currentFound ? 'open' : 'current';
    if (!done) currentFound = true;
    return { ...day, status };
  });
}
