import { ArrowUpRight } from 'lucide-react';
import type { LANDING_COPY } from '@/lib/landing-copy';
import type { InterfaceLocale } from '@/lib/locale';

/** A preview of the sample lesson. The progress belongs to the example. */
export function LessonPreview({
  copy,
}: {
  copy: (typeof LANDING_COPY)[InterfaceLocale]['screen'];
}) {
  return (
    <a href="#how-it-works" className="lesson-preview glass-panel" title={copy.text}>
      <div>
        <span>{copy.lesson} 01</span>
        <ArrowUpRight size={16} aria-label={copy.action} />
      </div>
      <strong>{copy.title}</strong>
      <div>
        {copy.progress} <span>40%</span>
      </div>
      <span className="lesson-meter" />
    </a>
  );
}
