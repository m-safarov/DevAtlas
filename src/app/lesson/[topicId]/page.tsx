import { PageTransition } from '@/components/layout/page-transition';
import { notFound, redirect } from 'next/navigation';
import { getTopic, questionsForTopic, topicTitle } from '@/content/course';
import { getRequestLocale } from '@/lib/request-locale';
import { LessonView } from '@/components/learning/lesson-view';
import { buildReactLessonTranslations } from '@/lib/react-lesson-translations.server';
import { reactDayTopics } from '@/lib/react-plan';
export async function generateMetadata({ params }: { params: Promise<{ topicId: string }> }) {
  const topic = getTopic((await params).topicId);
  return topic ? { title: topicTitle(topic, await getRequestLocale()) } : {};
}

export default async function LessonPage({ params, searchParams }: PageProps<'/lesson/[topicId]'>) {
  const [{ topicId }, query] = await Promise.all([params, searchParams]);
  const topic = getTopic(topicId);
  if (!topic) notFound();
  if (topic.month === 3) redirect('/courses/nextjs/plan');
  const questions = questionsForTopic(topicId);
  const day = typeof query.reviewDay === 'string' ? Number(query.reviewDay) : NaN;
  const reviewDay = Number.isInteger(day) && day >= 1 && day <= 30
    && reactDayTopics(topic.month, day)?.some((item) => item.id === topicId)
    ? day
    : undefined;
  return (
    <PageTransition>
      <LessonView topic={topic} questions={questions} reviewDay={reviewDay} translations={buildReactLessonTranslations([topic], questions)} />
    </PageTransition>
  );
}
