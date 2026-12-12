'use client';

import { ArrowUpRight, CheckCircle2, ChevronDown } from 'lucide-react';
import { BookmarkButton } from '@/components/learning/bookmark-button';
import { courseBookmarkTarget } from '@/lib/bookmarks';
import { Badge } from '@/components/ui/badge';
import { COURSE_CATALOG, type CourseCatalogEntry } from '@/content/courses/catalog';
import { courseDisplayName } from '@/lib/catalog-copy';
import { courseDayCount } from '@/lib/course-copy';
import { DESCRIPTIONS } from '@/lib/course-descriptions';
import type { CourseStatus } from '@/lib/courses/catalog-status';
import type { CourseId } from '@/lib/courses/ids';
import { cn } from '@/lib/utils';
import { useLearningStore } from '@/stores/learning-store';
import { BROWSE_COPY, CATALOG_UI } from './course-catalog-copy';
import { CourseCover } from './course-card-cover';
import { CourseIcon } from './course-icon';

/** One course in the catalog. JavaScript months 1 and 2 share a single card. */
export function CourseCard({
  course,
  statuses,
  selectedCourse,
  onChoose,
}: {
  course: CourseCatalogEntry;
  statuses: readonly CourseStatus[];
  selectedCourse: CourseId | null;
  onChoose: (id: CourseId) => void;
}) {
  const language = useLearningStore((state) => state.language);
  const labels = CATALOG_UI[language];
  const browse = BROWSE_COPY[language];

  const isJavaScript = course.id === 'javascript-1';
  const parts = statuses.filter((item) =>
    isJavaScript ? item.id === 'javascript-1' || item.id === 'javascript-2' : item.id === course.id,
  );
  const status = parts.length
    ? {
        ready: parts.some((item) => item.ready),
        lessons: parts.reduce((sum, item) => sum + item.lessons, 0),
      }
    : undefined;

  const publishedDays =
    (course.publishedDays ?? 0) +
    (isJavaScript
      ? (COURSE_CATALOG.find(({ id }) => id === 'javascript-2')?.publishedDays ?? 0)
      : 0);
  const revised = parts.find((part) => part.id === course.id)?.courseText;
  const name = revised?.['title.' + language] ??
    (isJavaScript ? 'JavaScript' : courseDisplayName(course.id, language));
  const isSelected =
    selectedCourse === course.id || (isJavaScript && selectedCourse === 'javascript-2');
  const tier = course.accessTier ?? 'starter';

  const statusText = status?.ready ? labels.ready(status.lessons) : labels.wait;

  return (
    <article
      className={cn('course-card', isSelected && 'course-selected')}
      data-course={course.id}
      data-category={course.category}
      data-access-tier={tier}
    >
      <CourseCover courseId={course.id} />
      <div className="course-save">
        <BookmarkButton target={courseBookmarkTarget(course.id)} title={name} />
      </div>
      <div className="course-badges">
        <span className="course-symbol">
          <CourseIcon courseId={course.id} size={34} shared />
        </span>
        {tier !== 'starter' && <Badge>{tier === 'expert' ? 'Ultra' : 'Pro'}</Badge>}
        {isSelected ? (
          <Badge variant="active">
            <CheckCircle2 size={14} aria-hidden="true" />
            {labels.selected}
          </Badge>
        ) : course.id === 'html' ? (
          <Badge variant="active">{labels.recommended}</Badge>
        ) : course.introductoryDays ? (
          <Badge className="intro-badge">{browse.intro}</Badge>
        ) : null}
      </div>
      <div className="course-card-title">
        <h3>{name}</h3>
        {publishedDays > 0 && <span>{courseDayCount(publishedDays, language)}</span>}
      </div>
      <details className="course-description">
        <summary className="course-prerequisite">
          {course.prerequisite
            ? labels.after + courseDisplayName(course.prerequisite, language)
            : labels.fromZero}
          <ChevronDown size={13} aria-hidden="true" />
        </summary>
        <p>{revised?.['description.' + language] ??
          (isJavaScript ? labels.jsDescription : DESCRIPTIONS[course.id][language])}</p>
      </details>
      <div className="course-actions">
        <span className={cn('course-status', status?.ready && 'course-ready')}>{statusText}</span>
        {/* The whole card is the target: the button stretches over it. */}
        <button
          type="button"
          className="course-open"
          aria-pressed={isSelected}
          aria-label={labels.choose + ' ' + name}
          onClick={() =>
            // Continue month 2 if the learner is already studying it.
            onChoose(isJavaScript && selectedCourse === 'javascript-2' ? 'javascript-2' : course.id)
          }
        >
          {isSelected ? labels.continue : labels.choose}
          <ArrowUpRight size={15} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
