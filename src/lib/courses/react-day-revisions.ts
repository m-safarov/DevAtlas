import { reactDayTopics, reactMonthDays } from '@/lib/react-plan';
import type { ReactDayIndex } from '@/lib/react-day-index';
import { buildReactLessonTranslations } from '@/lib/react-lesson-translations.server';
import { publishedRevisions } from './published-revisions';
import { editedDayTitle, reactFieldEdits, reactRevised, withReactTranslations } from './react-revisions';

export async function publishedReactPlan(month: number): Promise<ReactDayIndex[]> {
  const edits = reactFieldEdits(await publishedRevisions('react'), 'lesson');
  return reactMonthDays(month).map((entry) => {
    const titles = editedDayTitle(entry, edits);
    return {
      ...entry,
      topics: entry.topics.map(({ id }) => ({ id })),
      ...(titles ? { title: titles.ru, titles } : {}),
    };
  });
}

export async function publishedReactDay(month: number, day: number) {
  const originals = reactDayTopics(month, day);
  if (!originals) return undefined;
  const rows = await publishedRevisions('react');
  if (!rows.length)
    return { topics: originals, translations: buildReactLessonTranslations(originals) };
  const revised = originals.map((topic) => reactRevised(topic, [], 'lesson', rows));
  const topics = revised.map((item) => item.topic);
  return {
    topics,
    translations: withReactTranslations(
      buildReactLessonTranslations(originals),
      revised.map((item) => item.translations),
    ),
  };
}
