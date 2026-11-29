import { ProgramsScreen } from '@/components/programs/programs-screen';
import { titleMetadata } from '@/lib/page-titles';

export function generateMetadata() {
  return titleMetadata('programs');
}

export default function ProgramsPage() {
  return <ProgramsScreen />;
}
