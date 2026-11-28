import { PageTransition } from '@/components/layout/page-transition';
import { notFound } from 'next/navigation';
import { AnswerReader } from '@/components/learning/answer-reader';
import { getAnswerTopic } from '@/content/answers';
import { pageTitle } from '@/lib/page-titles';
import { getRequestLocale } from '@/lib/request-locale';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const topic = getAnswerTopic((await params).id);
  const answers = pageTitle('answers', await getRequestLocale());
  return { title: topic ? `${topic.title} · ${answers}` : answers };
}

export default async function AnswerPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const topic = getAnswerTopic(id);
  if (!topic) notFound();
  const filters = new URLSearchParams();
  for (const key of ['source', 'group', 'q', 'page']) {
    const value = query[key];
    if (typeof value === 'string') filters.set(key, value.slice(0, 200));
  }
  return (
    <PageTransition>
      <AnswerReader topic={topic} libraryQuery={filters.toString()} />
    </PageTransition>
  );
}
