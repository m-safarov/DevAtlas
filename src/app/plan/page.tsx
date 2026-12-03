import { PageTransition } from '@/components/layout/page-transition';
import { MonthCards, ReactPlanHeading } from '@/components/learning/month-cards';
import { MONTHS } from '@/content/course';
import { FinalLink } from '@/components/projects/final-link';
import { REACT_TITLE } from '@/lib/projects/react-title';
/** React course: choose month 1 or month 2. */
export default function PlanPage() {
  return (
    <PageTransition>
      <>
        <ReactPlanHeading />
        <MonthCards months={MONTHS.filter(({ id }) => id <= 2)} />
        <FinalLink courseId="react" title={REACT_TITLE} />
      </>
    </PageTransition>
  );
}
