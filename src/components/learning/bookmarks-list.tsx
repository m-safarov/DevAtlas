'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, Bookmark } from 'lucide-react';
import { CourseCover } from '@/components/courses/course-card-cover';
import { courseDisplayName } from '@/lib/catalog-copy';
import { BOOKMARKS_COPY, bookmarkHref } from '@/lib/bookmarks';
import { COPY } from '@/lib/i18n';
import { LEARNING_UI_COPY } from '@/lib/learning-ui-copy';
import { useLearningStore } from '@/stores/learning-store';
import { BookmarkButton } from './bookmark-button';
import { PageHeading } from './page-heading';

type BookmarkFilter = 'all' | 'courses' | 'lessons';

const FILTERS = {
  ru: { courses: 'Курсы', lessons: 'Уроки' },
  tg: { courses: 'Курсҳо', lessons: 'Дарсҳо' },
  en: { courses: 'Courses', lessons: 'Lessons' },
};

export function BookmarksList() {
  const [filter, setFilter] = useState<BookmarkFilter>('all');
  const language = useLearningStore((state) => state.language);
  const ready = useLearningStore((state) => state.ready);
  const bookmarks = useLearningStore((state) => state.bookmarks);
  const chooseCourse = useLearningStore((state) => state.chooseCourse);
  const copy = BOOKMARKS_COPY[language];
  const ui = LEARNING_UI_COPY[language];
  const monthLabel = COPY[language].month;
  // Newest first: the lesson saved last is usually the one to return to.
  const entries = Object.entries(bookmarks).sort(([, a], [, b]) => b.at - a.at);
  const courses = entries.filter(([, bookmark]) => bookmark.day === undefined);
  const lessons = entries.filter(([, bookmark]) => bookmark.day !== undefined);
  const groups = { all: entries, courses, lessons };
  // Removing the last bookmark of a kind should reveal the remaining bookmarks.
  const active = groups[filter].length ? filter : 'all';
  const header = <PageHeading title={copy.title} subtitle={copy.subtitle} />;

  // Saved progress is not loaded yet: an empty list now would be wrong.
  if (!ready) return header;
  if (!entries.length)
    return (
      <>
        {header}
        <section className="rounded-2xl border border-dashed border-border bg-card p-8 text-center shadow-[var(--depth-1)]">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-brand">
            <Bookmark size={24} aria-hidden="true" />
          </span>
          <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">{copy.empty}</p>
          <Link href="/courses" className="button primary mt-5 inline-flex no-underline">
            {ui.allCourses}
          </Link>
        </section>
      </>
    );

  return (
    <>
      {header}
      <div
        role="group"
        aria-label={copy.title}
        className="bookmark-filters mb-5 flex flex-wrap gap-2"
      >
        {(['all', 'courses', 'lessons'] as const).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === active}
            disabled={!groups[id].length}
            className="button subtle"
            onClick={() => setFilter(id)}
          >
            {id === 'all' ? COPY[language].all : FILTERS[language][id]} ({groups[id].length})
          </button>
        ))}
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {groups[active].map(([key, bookmark]) => {
          const courseName =
            bookmark.courseId === 'javascript-1' && bookmark.day === undefined
              ? 'JavaScript'
              : courseDisplayName(bookmark.courseId, language);
          const day =
            bookmark.day === undefined
              ? copy.course
              : `${bookmark.month ? `${monthLabel} ${bookmark.month} · ` : ''}${ui.day} ${bookmark.day}`;
          const title = bookmark.day === undefined ? courseName : bookmark.title || day;
          return (
            <li key={key} className="bookmark-tile glass-panel relative min-w-0">
              <Link
                href={bookmarkHref(bookmark)}
                aria-label={bookmark.day === undefined ? copy.course + ' ' + title : undefined}
                // React days live at /home, which shows the selected course: select React first.
                onClick={() => {
                  if (bookmark.courseId === 'react' && bookmark.day !== undefined)
                    chooseCourse('react');
                }}
                className="flex h-full min-w-0 flex-col gap-3 rounded-2xl pb-4 no-underline"
              >
                <CourseCover courseId={bookmark.courseId} className="bookmark-cover" />
                <span className="grid min-w-0 gap-2 px-4">
                  <span className="text-xs text-muted-foreground">
                    {bookmark.day === undefined ? day : courseName + ' · ' + day}
                  </span>
                  <strong className="font-semibold text-foreground [overflow-wrap:anywhere]">
                    {title}
                  </strong>
                </span>
                <span aria-hidden="true" className="button primary mx-4 mt-auto">
                  {COPY[language].continue}
                  <ArrowUpRight size={16} />
                </span>
              </Link>
              <BookmarkButton target={bookmark} title={title} remove />
            </li>
          );
        })}
      </ul>
      <Link href="/courses" className="button subtle mt-5">
        {ui.allCourses} <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
    </>
  );
}
