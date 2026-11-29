import { PageTransition } from '@/components/layout/page-transition';
import { notFound, redirect } from 'next/navigation';
import { getTopic, topicTitle } from '@/content/course';
import { reactMonthDays } from '@/lib/react-plan';
import { getRequestLocale } from '@/lib/request-locale';
import { LessonView } from '@/components/learning/lesson-view';
export async function generateMetadata({ params }: { params: Promise<{ topicId: string }> }) {
  const topic = getTopic((await params).topicId);
  return topic ? { title: topicTitle(topic, await getRequestLocale()) } : {};
}

export default async function LessonPage({
  params,
  searchParams,
}: {
  params: Promise<{ topicId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ topicId }, query] = await Promise.all([params, searchParams]);
  const topic = getTopic(topicId);
  if (!topic) notFound();
  if (topic.month === 3) redirect('/courses/nextjs/plan');
  const day = typeof query.reviewDay === 'string' ? Number(query.reviewDay) : NaN;
  const reviewDay = reactMonthDays(topic.month)
    .find((entry) => entry.day === day)
    ?.topics.some((entry) => entry.id === topicId)
    ? day
    : undefined;
  return (
    <PageTransition>
      <LessonView topicId={topicId} reviewDay={reviewDay} />
    </PageTransition>
  );
}
