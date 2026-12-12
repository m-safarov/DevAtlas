'use client';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { BookmarkButton } from '@/components/learning/bookmark-button';
import { courseBookmarkTarget } from '@/lib/bookmarks';
import { Progress } from '@/components/ui/progress';
import { courseDisplayName } from '@/lib/catalog-copy';
import type { ImportedCourseId } from '@/lib/courses/ids';
import { LEARNING_UI_COPY } from '@/lib/learning-ui-copy';
import { useLearningStore } from '@/stores/learning-store';
import { CourseCover } from './course-card-cover';

/**
 * Slim top of the course pages that are used every day (My day, Review, Answers, Tests):
 * back link, course name, page title and one progress bar. No long text before the lesson.
 */
export function CourseWorkspaceHeader({
  courseId,
  courseText,
  title,
  compact = false,
  backLink,
  totalDays,
  doneDays,
}: {
  courseId: ImportedCourseId;
  courseText?: Record<string, string>;
  title: string;
  compact?: boolean;
  backLink: { href: string; label: string };
  totalDays: number;
  doneDays: number;
}) {
  const language = useLearningStore((state) => state.language);
  const name = courseText?.['title.' + language] ?? courseDisplayName(courseId, language);
  const ui = LEARNING_UI_COPY[language];
  const percent = totalDays ? Math.round((doneDays / totalDays) * 100) : 0;

  return (
    <header className="workspace-heading mb-5 grid min-w-0 gap-4">
      <Link
        href={backLink.href}
        prefetch={false}
        transitionTypes={['nav-back']}
        className="back-link group"
      >
        <ArrowLeft
          size={16}
          aria-hidden="true"
          className="transition-transform motion-safe:group-hover:-translate-x-0.5"
        />
        {backLink.label}
      </Link>
      <div className={compact ? 'compact-workspace' : 'grid min-w-0 gap-4'}>
        <h1>{title}</h1>
      <div className={compact ? 'workspace-chip' : 'glass-panel flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 p-3 sm:p-4'}>
        {!compact && <CourseCover courseId={courseId} className="workspace-cover" />}
        <strong className="min-w-0 flex-1 leading-tight [overflow-wrap:anywhere] sm:text-lg">
          {name}
        </strong>
        <BookmarkButton
          target={courseBookmarkTarget(courseId)}
          title={name}
        />
        {totalDays > 0 && (
          <div className={compact ? 'workspace-score' : 'grid w-full gap-1.5 sm:w-44'}>
            <div className="flex items-baseline justify-between text-sm tabular-nums">
              <span className="text-muted-foreground">
                {doneDays} / {totalDays}
              </span>
              <span className="font-mono text-xs font-semibold text-brand">{percent}%</span>
            </div>
            <Progress value={percent} label={`${doneDays} / ${totalDays} ${ui.completedDays}`} />
          </div>
        )}
      </div>
      </div>
    </header>
  );
}
