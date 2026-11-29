import { PageTransition } from '@/components/layout/page-transition';
import { notFound, redirect } from 'next/navigation';
import { MonthPlan } from '@/components/learning/month-plan';
import { reactMonthDayIndex } from '@/lib/react-plan';
export default async function MonthPage({ params }: { params: Promise<{ month: string }> }) {
  const { month } = await params;
  if (month === '3') redirect('/courses/nextjs/plan');
  if (!['1', '2'].includes(month)) notFound();
  return (
    <PageTransition>
      <MonthPlan month={Number(month)} plan={reactMonthDayIndex(Number(month))} />
    </PageTransition>
  );
}
