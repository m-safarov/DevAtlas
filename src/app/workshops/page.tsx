import { WorkshopsHub } from '@/components/workshops/workshops-hub';
import { WORKSHOPS } from '@/content/workshops/workshops-data';

export default function WorkshopsPage() {
  const workshops = WORKSHOPS.map(({ slug, badge, durationLabel, title, summary, lessons }) => ({
    slug,
    badge,
    durationLabel,
    title,
    summary,
    lessonCount: lessons.length,
  }));
  return <WorkshopsHub workshops={workshops} />;
}
