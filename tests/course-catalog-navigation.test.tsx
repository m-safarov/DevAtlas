import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COURSE_CATALOG } from '@/content/courses/catalog';
import { catalogCourseStatuses } from '@/lib/courses/catalog-status';
import { COURSE_CATEGORIES } from '@/content/course-categories';
import { courseDisplayName } from '@/lib/catalog-copy';
import { CourseCatalog } from '@/components/courses/course-catalog';
import { CategoryCatalog } from '@/components/courses/course-catalog-category';

const mocks = vi.hoisted(() => ({ push: vi.fn(), chooseCourse: vi.fn(), setState: vi.fn() }));
const catalog = COURSE_CATALOG.filter((course) => course.id !== 'javascript-2');
const statuses = catalogCourseStatuses();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
vi.mock('@/stores/learning-store', () => ({
  useLearningStore: Object.assign(
    (select: (state: unknown) => unknown) =>
      select({ language: 'ru', selectedCourse: 'html', courseChosen: true, bookmarks: {} }),
    { getState: () => ({ chooseCourse: mocks.chooseCourse }) },
  ),
}));
vi.mock('@/stores/app-store', () => ({ useAppStore: { setState: mocks.setState } }));

beforeEach(() => {
  vi.clearAllMocks();
  window.history.replaceState(null, '', '/courses');
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () =>
        COURSE_CATALOG.map((course) => ({ id: course.id, ready: true, lessons: 2, files: 0 })),
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('general course catalog navigation', () => {
  it('shows the full course list and keeps direct links to each direction', async () => {
    const { container } = render(<CourseCatalog statuses={statuses} />);
    const cards = container.querySelectorAll('.category-card');
    expect(cards).toHaveLength(COURSE_CATEGORIES.length);
    expect(container.querySelector('.category-card[data-category="design"]')).toHaveAttribute(
      'href',
      '/courses/category/design',
    );
    expect(container.querySelectorAll('.course-card')).toHaveLength(COURSE_CATALOG.length - 1);
    expect(container.querySelector('.course-access-filters')).not.toBeInTheDocument();
    expect(container.querySelector('.subtrack-filters')).not.toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('Проверяем материалы…')).not.toBeInTheDocument());
  });

  it('filters by category and track, supports deep links and keeps counts tied to course cards', () => {
    window.history.replaceState(null, '', '/courses?category=programming&track=frontend');
    const { container } = render(<CourseCatalog statuses={statuses} />);
    const track = screen.getByRole('combobox', { name: 'Специализация' });
    expect(track).toHaveValue('frontend');
    expect(container.querySelector('[data-course="html"]')).toBeInTheDocument();
    expect(container.querySelectorAll('.course-card')).toHaveLength(
      catalog.filter((course) => course.subtrack === 'frontend').length,
    );
    fireEvent.change(track, { target: { value: 'backend' } });
    expect(window.location.search).toBe('?category=programming&track=backend');
    expect(container.querySelector('[data-course="html"]')).not.toBeInTheDocument();
    expect(container.querySelectorAll('.course-card')).toHaveLength(
      catalog.filter((course) => course.subtrack === 'backend').length,
    );
    fireEvent.change(screen.getByRole('combobox', { name: 'Направление' }), { target: { value: 'design' } });
    expect(window.location.search).toBe('?category=design');
    expect(screen.queryByRole('combobox', { name: 'Специализация' })).not.toBeInTheDocument();
    expect(container.querySelector('[data-course="ux-design"]')).toBeInTheDocument();
  });

  it('finds Tajik course terms with a Russian interface and restores the full list', () => {
    const { container } = render(<CourseCatalog statuses={statuses} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Все курсы' })).toBeVisible();
    const search = screen.getByRole('textbox', { name: 'Найти курс' });
    fireEvent.change(search, { target: { value: 'ДОДАҲО   таҳлили' } });
    expect(container.querySelector('[data-course="data-analytics"]')).toBeInTheDocument();
    expect(container.querySelector('[data-course="html"]')).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: 'unmatched-catalog-query' } });
    fireEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }));
    expect(container.querySelectorAll('.course-card')).toHaveLength(COURSE_CATALOG.length - 1);
  });

  it('searches across every direction and opens the found course directly', async () => {
    const { container } = render(<CourseCatalog statuses={statuses} />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Найти курс' }), {
      target: { value: 'UX/UI' },
    });
    const designCard = container.querySelector('[data-course="ux-design"]') as HTMLElement;
    expect(designCard).toBeInTheDocument();
    expect(container.querySelector('[data-course="sql"]')).not.toBeInTheDocument();
    fireEvent.click(
      within(designCard).getByRole('button', {
        name: 'Выбрать ' + courseDisplayName('ux-design', 'ru'),
      }),
    );
    expect(mocks.chooseCourse).toHaveBeenCalledWith('ux-design');
    expect(mocks.push).toHaveBeenCalledWith('/courses/ux-design/plan', {
      transitionTypes: ['nav-forward'],
    });
    expect(mocks.setState).toHaveBeenCalledWith({
      sidebarOpen: false,
      tutorDrawerOpen: false,
      tutorQuestion: null,
    });
    await waitFor(() => expect(screen.queryByText('Проверяем материалы…')).not.toBeInTheDocument());
  });
});

describe('direction page', () => {
  it('shows only programming courses grouped by specialization with a back link', async () => {
    const { container } = render(<CategoryCatalog categoryId="programming" statuses={statuses} />);
    expect(screen.getByRole('link', { name: /Назад к направлениям/ })).toHaveAttribute(
      'href',
      '/courses',
    );
    expect(screen.getByRole('heading', { name: 'Фронтенд' })).toBeVisible();
    expect(container.querySelector('[data-course="html"]')).toBeInTheDocument();
    expect(container.querySelector('[data-course="ux-design"]')).not.toBeInTheDocument();
    const programming = COURSE_CATALOG.filter(
      (course) => course.category === 'programming' && course.id !== 'javascript-2',
    );
    expect(container.querySelectorAll('.course-card')).toHaveLength(programming.length);
    await waitFor(() => expect(screen.queryByText('Проверяем материалы…')).not.toBeInTheDocument());
  });

  it('uses the server-supplied statuses without requesting the materials endpoint', () => {
    const { container } = render(<CategoryCatalog categoryId="design" statuses={statuses} />);
    expect(screen.queryByText('Проверяем материалы…')).not.toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
    expect(container.querySelector('[data-course="ux-design"]')).toBeInTheDocument();
    expect(container.querySelector('[data-course="html"]')).not.toBeInTheDocument();
  });
});
