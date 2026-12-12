import { render, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { CourseCard } from '@/components/courses/course-card';
import { ProgramsScreen } from '@/components/programs/programs-screen';
import { COURSE_CATALOG, coursePublishedDays } from '@/content/courses/catalog';
import { courseDescription, courseDisplayName } from '@/lib/catalog-copy';
import { courseDayCount } from '@/lib/course-copy';
import { LOCALES, type Locale } from '@/lib/locale';
import { CAREER_BUNDLES } from '@/lib/programs/career-bundles';
import { publicPageMetadata } from '@/lib/seo';

const state = vi.hoisted(() => ({
  language: 'en' as Locale, bookmarks: {}, courses: {}, completedTopics: [],
}));
vi.mock('@/stores/learning-store', () => ({
  useLearningStore: (select: (value: typeof state) => unknown) => select(state),
}));

const days = {
  react: 60, nextjs: 20, backend: 44, mobile: 44,
  'english-foundations': 42, 'personal-productivity': 22,
};

it.each(LOCALES)('includes each introductory duration only once in %s descriptions', (locale) => {
  for (const course of COURSE_CATALOG) {
    if (!course.introductoryDays) continue;
    const duration = courseDayCount(course.introductoryDays, locale);
    expect(courseDescription(course.id, locale).split(duration), course.id).toHaveLength(2);
  }
});

it.each(LOCALES)('shows each nonstandard duration once on cards and in %s metadata', (locale) => {
  state.language = locale;
  for (const [id, count] of Object.entries(days)) {
    const course = COURSE_CATALOG.find((entry) => entry.id === id)!;
    const duration = courseDayCount(count, locale);
    const card = render(
      <CourseCard course={course} statuses={[]} selectedCourse={null} onChoose={vi.fn()} />,
    );
    expect(card.container.textContent?.split(duration)).toHaveLength(2);
    expect(card.container.textContent).not.toContain(courseDayCount(30, locale));
    card.unmount();

    const description = courseDescription(course.id, locale);
    expect(description.split(duration)).toHaveLength(2);
    expect(description).not.toContain(courseDayCount(30, locale));
    const metadata = publicPageMetadata(locale, courseDisplayName(course.id, locale), description);
    expect(metadata.description).toBe(description);
    expect(metadata.openGraph?.description).toBe(description);
    expect(metadata.twitter?.description).toBe(description);
  }
});

it.each(LOCALES)('shows the course durations and their sum in each %s career bundle', (locale) => {
  state.language = locale;
  const page = render(<ProgramsScreen />);
  for (const bundle of CAREER_BUNDLES) {
    const heading = page.getByRole('heading', { name: bundle.title[locale] });
    const card = within(heading.parentElement!);
    const total = bundle.courses.reduce((sum, id) => sum + coursePublishedDays(id), 0);
    expect(card.getByText(courseDayCount(total, locale))).toBeInTheDocument();
    for (const id of bundle.courses) {
      const name = courseDisplayName(id, locale);
      const duration = courseDayCount(coursePublishedDays(id), locale);
      expect(card.getByText(`${name} · ${duration}`)).toBeInTheDocument();
    }
  }
});
