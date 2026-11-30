'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import {
  COURSE_CATEGORIES,
  PROGRAMMING_SUBTRACKS,
  categoryLabel,
  subtrackLabel,
  type CourseCategoryId,
  type ProgrammingSubtrackId,
} from '@/content/course-categories';
import { COURSE_CATALOG, type CourseCatalogEntry } from '@/content/courses/catalog';
import { courseDescription, courseDisplayName } from '@/lib/catalog-copy';
import type { CourseStatus } from '@/lib/courses/catalog-status';
import type { CourseId } from '@/lib/courses/ids';
import { INTERFACE_LOCALES, type InterfaceLocale } from '@/lib/locale';
import { useAppStore } from '@/stores/app-store';
import { useLearningStore } from '@/stores/learning-store';
import { CatalogCategoryGrid } from './catalog-filters';
import { CatalogOverview } from './catalog-overview';
import { CATEGORY_ICONS } from './category-icons';
import { CourseCard } from './course-card';
import { MyCourses } from './my-courses';
import { BROWSE_COPY, CATALOG_UI, courseCountLabel } from './course-catalog-copy';

// JavaScript month 2 is reached through the month tabs on the JS1 card.
export const CATALOG_COURSES = COURSE_CATALOG.filter((course) => course.id !== 'javascript-2');

function normalizeSearch(value: string) {
  return value.normalize('NFKC').toLowerCase().replaceAll('ё', 'е');
}

/** Search matches course names, descriptions and directions in any available language. */
export function matchesSearch(
  course: CourseCatalogEntry,
  query: string,
  language: InterfaceLocale,
) {
  const locales = language === 'es' ? [...INTERFACE_LOCALES, language] : INTERFACE_LOCALES;
  const searchable = [
    course.id,
    course.name,
    course.ru,
    course.en,
    ...locales.flatMap((locale) => [
      courseDisplayName(course.id, locale),
      courseDescription(course.id, locale),
      categoryLabel(course.category, locale),
      course.subtrack ? subtrackLabel(course.subtrack, locale) : '',
    ]),
  ];
  const text = normalizeSearch(searchable.join(' '));
  return normalizeSearch(query)
    .trim()
    .split(/\s+/)
    .every((word) => text.includes(word));
}

type CourseGroup = {
  key: string;
  category: CourseCategoryId;
  subtrack: ProgrammingSubtrackId | null;
  courses: CourseCatalogEntry[];
};

/** Programming is grouped by specialization, every other category is one group. */
export function groupCourses(courses: CourseCatalogEntry[]): CourseGroup[] {
  return COURSE_CATEGORIES.flatMap(({ id }): CourseGroup[] => {
    if (id !== 'programming') {
      const inCategory = courses.filter((course) => course.category === id);
      return [{ key: id, category: id, subtrack: null, courses: inCategory }];
    }
    return PROGRAMMING_SUBTRACKS.map((track) => ({
      key: id + '-' + track.id,
      category: id,
      subtrack: track.id,
      courses: courses.filter((course) => course.category === id && course.subtrack === track.id),
    }));
  }).filter((group) => group.courses.length > 0);
}

function useCourseChoice() {
  const router = useRouter();
  const selected = useLearningStore((state) => (state.courseChosen ? state.selectedCourse : null));

  function choose(id: CourseId) {
    useLearningStore.getState().chooseCourse(id);
    useAppStore.setState({ sidebarOpen: false, tutorDrawerOpen: false, tutorQuestion: null });
    // Straight into the course: the logo morphs from the card into the page header.
    router.push(id === 'react' ? '/courses/react' : `/courses/${id}/plan`, {
      transitionTypes: ['nav-forward'],
    });
  }

  return { selected, choose };
}

/** Course groups with a heading each; programming shows its specializations. */
export function CourseGroupList({
  courses,
  statuses,
  showCategory = true,
}: {
  courses: CourseCatalogEntry[];
  statuses: readonly CourseStatus[];
  showCategory?: boolean;
}) {
  const language = useLearningStore((state) => state.language);
  const { selected, choose } = useCourseChoice();
  const groups = groupCourses(courses);

  return (
    <div className="catalog-groups">
      {groups.map((group) => {
        const Icon = CATEGORY_ICONS[group.category];
        return (
          <section
            className="catalog-course-group"
            key={group.key}
            aria-labelledby={
              showCategory || group.subtrack ? 'catalog-group-' + group.key : undefined
            }
          >
            {/* A direction page already names the direction; only specializations need a heading. */}
            {(showCategory || group.subtrack) && (
              <div className="catalog-group-heading">
                <span className="group-category-icon" data-category={group.category}>
                  <Icon size={18} />
                </span>
                <div>
                  {group.subtrack && showCategory && (
                    <span className="group-parent-category">
                      {categoryLabel(group.category, language)}
                    </span>
                  )}
                  <h2 id={'catalog-group-' + group.key}>
                    {group.subtrack
                      ? subtrackLabel(group.subtrack, language)
                      : categoryLabel(group.category, language)}
                  </h2>
                </div>
                <span className="group-course-count">
                  {courseCountLabel(group.courses.length, language)}
                </span>
              </div>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {group.courses.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  statuses={statuses}
                  selectedCourse={selected}
                  onChoose={choose}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** The course catalog: direction cards and a search across every course. */
export function CourseCatalog({ statuses }: { statuses: readonly CourseStatus[] }) {
  const language = useLearningStore((state) => state.language);
  const labels = CATALOG_UI[language];
  const browse = BROWSE_COPY[language];
  const [query, setQuery] = useState('');

  const searching = query.trim() !== '';
  const found = searching
    ? CATALOG_COURSES.filter((course) => matchesSearch(course, query, language))
    : CATALOG_COURSES;

  return (
    <section className="course-catalog flex flex-col gap-6 sm:gap-7" aria-labelledby="all-courses">
      <header className="course-intro !mb-0">
        <h1 id="all-courses" className="!mt-0">
          {labels.title}
        </h1>
        <p>{labels.intro}</p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <label className="catalog-search w-full !max-w-sm">
          <Search size={17} aria-hidden="true" />
          <input
            aria-label={browse.searchLabel}
            placeholder={browse.search}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <span className="text-sm text-muted-foreground" aria-live="polite">
          {courseCountLabel(found.length, language)}
        </span>
      </div>

      {!searching && <CatalogCategoryGrid courses={CATALOG_COURSES} />}
      <CourseGroupList courses={found} statuses={statuses} />
      {found.length === 0 && (
        <div role="status" className="catalog-empty">
          <Search size={25} aria-hidden="true" />
          <p>{browse.noResults}</p>
          <button type="button" className="button subtle" onClick={() => setQuery('')}>
            {browse.reset}
          </button>
        </div>
      )}
      {!searching && (
        <>
          <MyCourses />
          <CatalogOverview />
        </>
      )}
    </section>
  );
}
