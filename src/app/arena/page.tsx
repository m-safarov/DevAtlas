import { ArenaScreen } from '@/components/arena/arena-screen';
import { titleMetadata } from '@/lib/page-titles';

export function generateMetadata() {
  return titleMetadata('arena');
}

export default function ArenaPage() {
  return <ArenaScreen />;
}
