import { PageTransition } from '@/components/layout/page-transition';
import { titleMetadata } from '@/lib/page-titles';
import { coursePublishedDays } from '@/content/courses/catalog';
import { PracticeHub } from '@/components/learning/practice-hub';
import { PracticeEntry } from '@/components/learning/practice-entry';
import { getTopic, LEARNING_TOPICS } from '@/content/course';
import { exercisesForTopic, FUNCTION_LABS } from '@/content/practice';
import { buildReactLessonTranslations } from '@/lib/react-lesson-translations.server';
import { redirect } from 'next/navigation';
import { isCourseId } from '@/lib/courses/ids';
import { notFound } from 'next/navigation';

/**
 * Practice is part of the day page of each course ("My day": lesson + practice together).
 * Old links to /practice?course=...&day=... open that page. React keeps its practice lab.
 */
export function generateMetadata() {
  return titleMetadata('practice');
}

const REACT_TOPIC_INDEX = LEARNING_TOPICS.filter(({ month }) => month <= 2).map(
  ({ id, month, title, titleRu }) => ({ id, month, title, titleRu }),
);

export default async function PracticePage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; topic?: string; day?: string; course?: string; reviewDay?: string }>;
}) {
  const params = await searchParams;
  const month = Number(params.month);
  const topic = getTopic(params.topic || '');
  const day = typeof params.day === 'string' ? Number(params.day) : NaN;
  const reviewDay = typeof params.reviewDay === 'string' ? Number(params.reviewDay) : NaN;
  if (params.course && !isCourseId(params.course)) notFound();
  if (params.course && isCourseId(params.course) && params.course !== 'react') {
    const day = params.day !== undefined ? Number(params.day) : undefined;
    if (
      day !== undefined &&
      (!Number.isInteger(day) || day < 1 || day > coursePublishedDays(params.course))
    )
      notFound();
    redirect(
      `/courses/${params.course}/home${day !== undefined ? `?day=${day}` : ''}#day-practice`,
    );
  }
  if (month === 3 || topic?.month === 3) {
    const day =
      params.day !== undefined && params.day !== '' ? Number(params.day) : undefined;
    if (
      day !== undefined &&
      (!Number.isInteger(day) || day < 1 || day > coursePublishedDays('nextjs'))
    )
      notFound();
    redirect(`/courses/nextjs/home${day !== undefined ? `?day=${day}` : ''}#day-practice`);
  }
  const exercises = topic ? {
    tg: exercisesForTopic(topic, 'tg'),
    ru: exercisesForTopic(topic, 'ru'),
    en: exercisesForTopic(topic, 'en'),
  } : undefined;
  const translations = buildReactLessonTranslations([], [], [
    ...REACT_TOPIC_INDEX.map((item) => item.title),
    ...[...FUNCTION_LABS, ...Object.values(exercises ?? {}).flat()].flatMap((exercise) =>
      [exercise.title, exercise.task, exercise.hint, ...exercise.criteria]),
  ]);
  const practice = { topicIndex: REACT_TOPIC_INDEX, translations, functionLabs: FUNCTION_LABS };
  if (!params.course && !params.month && !params.topic && !params.day)
    return (
      <PageTransition>
        <PracticeEntry {...practice} />
      </PageTransition>
    );
  return (
    <PageTransition>
      <PracticeHub
        key={`${month}:${topic?.id ?? ''}:${params.day ?? ''}:${params.reviewDay ?? ''}`}
        initialMonth={[1, 2, 3].includes(month) ? month : undefined}
        topic={topic && { id: topic.id, month: topic.month, title: topic.title, titleRu: topic.titleRu }}
        exercises={exercises}
        {...practice}
        initialDay={Number.isInteger(day) && day >= 1 && day <= 30 ? day : undefined}
        reviewDay={Number.isInteger(reviewDay) && reviewDay >= 1 && reviewDay <= 30 ? reviewDay : undefined}
      />
    </PageTransition>
  );
}
