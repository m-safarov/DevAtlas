'use client';
import Link from 'next/link';
import { LabCards } from '@/components/labs/lab-cards';
import type { LabListing } from '@/lib/labs/market-copy';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { ArrowLeft, ArrowUpRight, ChevronDown, Search } from 'lucide-react';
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
import { contentLocaleFor, LOCALES } from '@/lib/locale';
import { HELPDESK_COPY, HELPDESK_PATH } from '@/lib/projects/helpdesk-copy';
import { useAppStore } from '@/stores/app-store';
import { useLearningStore } from '@/stores/learning-store';
import { CatalogCategoryGrid } from './catalog-filters';
import { CatalogOverview } from './catalog-overview';
import { CourseCard } from './course-card';
import { MyCourses } from './my-courses';
import { BROWSE_COPY, CATALOG_UI, FILTER_COPY, courseCountLabel } from './course-catalog-copy';

// JavaScript month 2 is reached through the month tabs on the JS1 card.
const CATALOG_COURSES = COURSE_CATALOG.filter((course) => course.id !== 'javascript-2');

function normalizeSearch(value: string) {
  return value.normalize('NFKC').toLowerCase().replaceAll('ё', 'е');
}

/** Search matches course names, descriptions and directions in any available language. */
function matchesSearch(course: CourseCatalogEntry, query: string, courseText?: CourseStatus['courseText']) {
  const searchable = [
    course.id,
    course.name,
    ...Object.values(courseText ?? {}),
    course.ru,
    course.en,
    ...LOCALES.flatMap((locale) => [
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
function groupCourses(courses: CourseCatalogEntry[]): CourseGroup[] {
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
                <h2 id={'catalog-group-' + group.key}>
                  {group.subtrack
                    ? subtrackLabel(group.subtrack, language)
                    : categoryLabel(group.category, language)}
                </h2>
                <span className="group-course-count">
                  {courseCountLabel(group.courses.length, language)}
                </span>
              </div>
            )}
            <div className="catalog-card-grid">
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

const CATALOG_FILTER_CHANGE = 'devatlas:catalog-filter-change';

function subscribeToCatalogFilters(notify: () => void) {
  window.addEventListener('popstate', notify);
  window.addEventListener(CATALOG_FILTER_CHANGE, notify);
  return () => {
    window.removeEventListener('popstate', notify);
    window.removeEventListener(CATALOG_FILTER_CHANGE, notify);
  };
}

/** The canonical catalog, including the existing category URLs. */
export function CourseCatalog({
  statuses: initialStatuses,
  labs = [],
  categoryId,
  refreshPublished = false,
}: {
  statuses: readonly CourseStatus[];
  labs?: readonly LabListing[];
  categoryId?: CourseCategoryId;
  refreshPublished?: boolean;
}) {
  // Localized catalog routes are static. Keep them usable offline and load only public text.
  const [published, setPublished] = useState<Map<CourseId, CourseStatus['courseText']>>();
  useEffect(() => {
    if (!refreshPublished) return;
    const controller = new AbortController();
    async function refresh() {
      try {
        const response = await fetch('/api/courses', { cache: 'no-store', signal: controller.signal });
        if (!response.ok) return;
        const rows: CourseStatus[] = await response.json();
        if (!controller.signal.aborted && Array.isArray(rows))
          setPublished(new Map(rows.map(({ id, courseText }) => [id, courseText])));
      } catch {
        // Continue showing the bundled catalog when the optional editor is unavailable.
      }
    }
    void refresh();
    return () => controller.abort();
  }, [refreshPublished]);
  const statuses = refreshPublished && published
    ? initialStatuses.map((status) => ({ ...status, courseText: published.get(status.id) }))
    : initialStatuses;
  const language = useLearningStore((state) => state.language);
  const router = useRouter();
  const serverSearch = useSearchParams().toString();
  const search = useSyncExternalStore(
    subscribeToCatalogFilters,
    () => window.location.search,
    () => serverSearch,
  );
  const params = new URLSearchParams(search);
  const labels = CATALOG_UI[language];
  const browse = BROWSE_COPY[language];
  const filter = FILTER_COPY[language];
  const helpdesk = HELPDESK_COPY[contentLocaleFor(language)];
  const query = (params.get('q') ?? '').slice(0, 160);
  const track = PROGRAMMING_SUBTRACKS.find(({ id }) => id === params.get('track'))?.id;
  const category =
    categoryId ??
    COURSE_CATEGORIES.find(({ id }) => id === params.get('category'))?.id ??
    (track ? 'programming' : undefined);
  const selectedTrack = category === 'programming' ? track : undefined;

  function updateFilters(values: Record<string, string>, history: 'push' | 'replace' = 'push') {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const search = next.size ? '?' + next.toString() : '';
    if (categoryId && 'category' in values && values.category !== categoryId) {
      router.push('/courses' + search);
    } else {
      if (categoryId) next.delete('category');
      const url = window.location.pathname + (next.size ? '?' + next.toString() : '');
      if (history === 'push') window.history.pushState(null, '', url);
      else window.history.replaceState(null, '', url);
      window.dispatchEvent(new Event(CATALOG_FILTER_CHANGE));
    }
  }

  const reset = () => updateFilters({ category: '', track: '', q: '' });
  const searchTerm = normalizeSearch(query.trim());
  const searching = searchTerm !== '';
  const candidates = CATALOG_COURSES.filter((course) =>
    !searching || matchesSearch(course, query, statuses.find(({ id }) => id === course.id)?.courseText),
  );
  const found = candidates.filter(
    (course) =>
      (!category || course.category === category) &&
      (!selectedTrack || course.subtrack === selectedTrack),
  );
  const words = searchTerm.split(/\s+/);
  const labMatches = category
    ? []
    : labs.filter((lab) => {
        const text = normalizeSearch(
          [lab.slug, lab.kind, ...Object.values(lab.title), ...Object.values(lab.summary)].join(
            ' ',
          ),
        );
        return words.every((word) => text.includes(word));
      });
  const matchesHelpdesk =
    searchTerm.length >= 3 &&
    ['helpdesk', 'full-stack', 'full stack'].some(
      (term) => term.includes(searchTerm) || searchTerm.includes(term),
    );
  const showHelpdesk = !category && (!searching || matchesHelpdesk);
  const unfiltered = !category && !searching;

  return (
    <section
      className="course-catalog"
      aria-labelledby="all-courses"
      data-category-page={categoryId}
    >
      {categoryId && (
        <Link
          href="/courses"
          transitionTypes={['nav-back']}
          className="back-link inline-flex w-fit items-center gap-2 text-sm font-medium text-muted-foreground no-underline hover:text-foreground"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {browse.back}
        </Link>
      )}
      <header className="course-intro">
        <h1 id="all-courses">{categoryId ? categoryLabel(categoryId, language) : labels.title}</h1>
        <p>{labels.intro}</p>
        <Link href="/plans">
          {filter.compare} <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </header>

      <div className="catalog-filter-panel">
        <div className="catalog-filter-controls">
          <label className="catalog-filter-field">
            <span className="sr-only">{browse.searchLabel}</span>
            <span className="catalog-search max-w-none">
              <Search size={17} aria-hidden="true" />
              <input
                aria-label={browse.searchLabel}
                placeholder={browse.searchLabel}
                value={query}
                maxLength={160}
                onChange={(event) => updateFilters({ q: event.target.value }, 'replace')}
              />
            </span>
          </label>
          <label className="catalog-filter-field">
            <span className="sr-only">{filter.category}</span>
            <span className="catalog-select">
              <select
                value={category ?? ''}
                onChange={(event) => updateFilters({ category: event.target.value, track: '' })}
              >
                <option value="">
                  {browse.all} ({candidates.length})
                </option>
                {COURSE_CATEGORIES.map(({ id }) => (
                  <option key={id} value={id}>
                    {categoryLabel(id, language)} (
                    {candidates.filter((course) => course.category === id).length})
                  </option>
                ))}
              </select>
              <ChevronDown size={16} aria-hidden="true" />
            </span>
          </label>
          {(!category || category === 'programming') && (
            <label className="catalog-filter-field">
              <span className="sr-only">{filter.track}</span>
              <span className="catalog-select">
                <select
                  value={selectedTrack ?? ''}
                  onChange={(event) =>
                    updateFilters({
                      category: event.target.value ? 'programming' : (category ?? ''),
                      track: event.target.value,
                    })
                  }
                >
                  <option value="">{browse.allTracks}</option>
                  {PROGRAMMING_SUBTRACKS.map(({ id }) => (
                    <option key={id} value={id}>
                      {subtrackLabel(id, language)} (
                      {candidates.filter((course) => course.subtrack === id).length})
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} aria-hidden="true" />
              </span>
            </label>
          )}
        </div>
        <div className="catalog-filter-summary">
          <span aria-live="polite">{courseCountLabel(found.length, language)}</span>
          {!unfiltered && (
            <button type="button" onClick={reset}>
              {browse.reset}
            </button>
          )}
        </div>
      </div>

      {unfiltered && <CatalogCategoryGrid courses={CATALOG_COURSES} />}
      {found.length > 0 ? (
        <CourseGroupList courses={found} statuses={statuses} showCategory={!category} />
      ) : (
        <div role="status" className="catalog-empty">
          <Search size={25} aria-hidden="true" />
          <p>{searching ? browse.noResults : browse.empty}</p>
        </div>
      )}
      {(labMatches.length > 0 || showHelpdesk) && (
        <section className="grid gap-4" aria-label={filter.projects}>
          <LabCards labs={labMatches} />
          {showHelpdesk && (
            <Link href={HELPDESK_PATH} className="button subtle w-fit text-sm no-underline">
              {helpdesk.open}
            </Link>
          )}
        </section>
      )}
      {unfiltered && (
        <>
          <MyCourses />
          <CatalogOverview />
        </>
      )}
    </section>
  );
}
