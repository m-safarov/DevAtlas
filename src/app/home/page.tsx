import { PageTransition } from '@/components/layout/page-transition';
import { titleMetadata } from '@/lib/page-titles';
import { notFound, redirect } from 'next/navigation';
import { ReactDay } from '@/components/learning/react-day';
import { publishedReactDay, publishedReactPlan } from '@/lib/courses/react-day-revisions';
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
  const [initial, first, second] = await Promise.all([
    month && day ? publishedReactDay(month, day) : undefined,
    publishedReactPlan(1),
    publishedReactPlan(2),
  ]);
  const initialPractice = query.view === 'practice';
  return (
    <PageTransition>
      <ReactDay
        key={`${month ?? ''}:${day ?? ''}:${initialPractice}`}
        requestedDay={day}
        requestedMonth={month}
        initialPractice={initialPractice}
        plan={[first, second]}
        initial={initial}
      />
    </PageTransition>
  );
}
