'use client';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { BookmarkButton } from '@/components/learning/bookmark-button';
import { courseBookmarkTarget } from '@/lib/bookmarks';
import { Progress } from '@/components/ui/progress';
import { courseDisplayName } from '@/lib/catalog-copy';
import { courseDayCount } from '@/lib/course-copy';
import type { ImportedCourseId } from '@/lib/courses/ids';
import { LEARNING_UI_COPY } from '@/lib/learning-ui-copy';
import { useLearningStore } from '@/stores/learning-store';
import { CourseIcon } from './course-icon';

/**
 * Top of every course page: a clean hero with the course logo (it flies in
 * from the catalog card), the page title and real progress in confirmed days.
 * Sections live in the sidebar, so there is no second tab strip here.
 */
export function CourseHeader({
  courseId,
  courseText,
  section,
  title,
  totalDays,
  doneDays,
}: {
  courseId: ImportedCourseId;
  courseText?: Record<string, string>;
  section: string;
  title: string;
  day: number;
  totalDays: number;
  doneDays: number;
}) {
  const language = useLearningStore((state) => state.language);
  const name = courseText?.['title.' + language] ?? courseDisplayName(courseId, language);
  const ui = LEARNING_UI_COPY[language];
  const percent = totalDays ? Math.round((doneDays / totalDays) * 100) : 0;

  return (
    <header className="workspace-heading mb-6 grid min-w-0 gap-4">
      <Link
        href="/courses"
        transitionTypes={['nav-back']}
        className="back-link"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        {ui.allCourses}
      </Link>

      <div className="flex flex-wrap items-center gap-2">
          <CourseIcon courseId={courseId} size={26} className="rounded-lg" shared />
          <span className="min-w-0 flex-1 text-sm font-semibold text-[var(--gold)]">
            {name} · {courseDayCount(totalDays, language)}
          </span>
        <BookmarkButton
          target={courseBookmarkTarget(courseId)}
          title={name}
        />
      </div>
      <h1>{title}</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        <p className="text-[15px] leading-6 text-muted-foreground">
          {section === 'plan' ? courseText?.['description.' + language] ?? ui.planIntro : ui.dayIntro}
        </p>
        {totalDays > 0 && (
          <div className="grid w-full gap-2">
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-muted-foreground">
                {doneDays} / {totalDays} {ui.completedDays}
              </span>
              <span className="font-mono text-xs font-semibold text-brand">{percent}%</span>
            </div>
            <Progress value={percent} label={`${doneDays} / ${totalDays} ${ui.completedDays}`} />
          </div>
        )}
      </div>
    </header>
  );
}
