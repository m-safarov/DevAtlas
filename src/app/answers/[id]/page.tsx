import { PageTransition } from '@/components/layout/page-transition';
import { notFound } from 'next/navigation';
import { AnswerReader } from '@/components/learning/answer-reader';
import { getAnswerTopic } from '@/content/answers';
import { pageTitle } from '@/lib/page-titles';
import { getRequestLocale } from '@/lib/request-locale';
import { publishedSessionContent } from '@/lib/react-session-content';
import { buildReactLessonTranslations } from '@/lib/react-lesson-translations.server';

function* answerTexts(value: unknown): Generator<string> {
  if (typeof value === 'string') yield value;
  else if (value && typeof value === 'object')
    for (const field of Object.values(value)) yield* answerTexts(field);
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const topic = getAnswerTopic((await params).id);
  const answers = pageTitle('answers', await getRequestLocale());
  return { title: topic ? `${topic.title} · ${answers}` : answers };
}

export default async function AnswerPage({ params, searchParams }: PageProps<'/answers/[id]'>) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const topic = getAnswerTopic(id);
  if (!topic) notFound();
  const filters = new URLSearchParams();
  for (const key of ['source', 'group', 'q', 'page']) {
    const value = query[key];
    if (typeof value === 'string' && value) filters.set(key, value.slice(0, 200));
  }
  return (
    <PageTransition>
      <AnswerReader
        topic={topic}
        libraryQuery={filters.toString()}
        session={topic.lessonId ? await publishedSessionContent({ mode: 'interview', topic: topic.lessonId }) : undefined}
        translations={buildReactLessonTranslations([], [], answerTexts(topic))}
      />
    </PageTransition>
  );
}
