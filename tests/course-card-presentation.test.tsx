import { fireEvent, render, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { CourseCard } from '@/components/courses/course-card';
import { COURSE_CATALOG } from '@/content/courses/catalog';
import { DESCRIPTIONS } from '@/lib/course-descriptions';

vi.mock('@/stores/learning-store', () => ({
  useLearningStore: (select: (state: unknown) => unknown) => select({ language: 'en', bookmarks: {} }),
}));

it('expands the course description independently of choosing a course', () => {
  const course = COURSE_CATALOG.find(({ id }) => id === 'html')!;
  const choose = vi.fn();
  const { container } = render(
    <CourseCard course={course} statuses={[]} selectedCourse={null} onChoose={choose} />,
  );
  const card = within(container);
  const description = card.getByText(DESCRIPTIONS.html.en);
  expect(description).not.toBeVisible();
  fireEvent.click(card.getByText('Start from scratch'));
  expect(description).toBeVisible();
  expect(choose).not.toHaveBeenCalled();
  fireEvent.click(card.getByRole('button', { name: 'Choose course HTML + CSS' }));
  expect(choose).toHaveBeenCalledExactlyOnceWith('html');
});
