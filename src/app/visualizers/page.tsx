import { VisualizersScreen } from '@/components/visualizers/visualizers-screen';
import { titleMetadata } from '@/lib/page-titles';

export function generateMetadata() {
  return titleMetadata('visualizers');
}

export default function VisualizersPage() {
  return <VisualizersScreen />;
}
