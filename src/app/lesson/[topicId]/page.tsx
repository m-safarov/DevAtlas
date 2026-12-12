import { publishedRevisions } from '@/lib/courses/published-revisions';
import { reactRevised, withReactTranslations } from '@/lib/courses/react-revisions';
import { PageTransition } from '@/components/layout/page-transition';
import { notFound, redirect } from 'next/navigation';
import { getTopic, questionsForTopic, topicTitle } from '@/content/course';
import { getRequestLocale } from '@/lib/request-locale';
import { LessonView } from '@/components/learning/lesson-view';
import { buildReactLessonTranslations } from '@/lib/react-lesson-translations.server';
import { reactDayTopics } from '@/lib/react-plan';
export async function generateMetadata({ params }: { params: Promise<{ topicId: string }> }) {
  const topic = getTopic((await params).topicId);
  if (!topic) return {};
  const locale = await getRequestLocale();
  const lesson = reactRevised(topic, [], 'lesson', await publishedRevisions('react'));
  return { title: lesson.translations.edits?.[topic.id + '.title']?.[locale] ?? topicTitle(topic, locale) };
}

export default async function LessonPage({ params, searchParams }: PageProps<'/lesson/[topicId]'>) {
  const [{ topicId }, query] = await Promise.all([params, searchParams]);
  const topic = getTopic(topicId);
  if (!topic) notFound();
  if (topic.month === 3) redirect('/courses/nextjs/plan');
  const rows = await publishedRevisions('react');
  const lesson = reactRevised(topic, [], 'lesson', rows);
  const originalQuiz = questionsForTopic(topicId);
  const quiz = reactRevised(topic, originalQuiz, 'quiz', rows);
  const day = typeof query.reviewDay === 'string' ? Number(query.reviewDay) : NaN;
  const reviewDay = Number.isInteger(day) && day >= 1 && day <= 30
    && reactDayTopics(topic.month, day)?.some((item) => item.id === topicId)
    ? day
    : undefined;
  return (
    <PageTransition>
      <LessonView topic={lesson.topic} questions={quiz.questions} reviewDay={reviewDay} translations={withReactTranslations(buildReactLessonTranslations([topic], originalQuiz),[lesson.translations,quiz.translations])} />
    </PageTransition>
  );
}
