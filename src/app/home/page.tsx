import { PageTransition } from '@/components/layout/page-transition';
import { titleMetadata } from '@/lib/page-titles';
import { notFound, redirect } from 'next/navigation';
import { ReactDay } from '@/components/learning/react-day';
import { reactDayTopics, reactMonthDayIndex } from '@/lib/react-plan';
import { buildReactLessonTranslations } from '@/lib/react-lesson-translations.server';
export function generateMetadata() {
  return titleMetadata('home');
}

export default async function HomePage({
  searchParams,
}: PageProps<'/home'>) {
  const query = await searchParams,
    day = query.day === undefined ? undefined : Number(query.day),
    month = query.month === undefined ? undefined : Number(query.month);
  if (
    Array.isArray(query.day) ||
    Array.isArray(query.month) ||
    (day !== undefined && (!Number.isInteger(day) || day < 0 || day > 30)) ||
    (month !== undefined && ![1, 2, 3].includes(month))
  )
    notFound();
  if (month === 3) redirect(`/courses/nextjs/${day === undefined ? 'plan' : `home?day=${day}`}`);
  const topics = month && day ? reactDayTopics(month, day) : undefined;
  const initialPractice = query.view === 'practice';
  return (
    <PageTransition>
      <ReactDay
        key={`${month ?? ''}:${day ?? ''}:${initialPractice}`}
        requestedDay={day}
        requestedMonth={month}
        initialPractice={initialPractice}
        plan={[reactMonthDayIndex(1), reactMonthDayIndex(2)]}
        initial={topics ? { topics, translations: buildReactLessonTranslations(topics) } : undefined}
      />
    </PageTransition>
  );
}
