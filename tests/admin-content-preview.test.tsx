import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CourseWorkspace } from '@/components/courses/course-workspace';
import { ReactDayAssessment } from '@/components/learning/react-day-assessment';
import html from '@/content/courses/html.json';
import { emptyCourseProgress, emptyProgress } from '@/lib/account/progress';
import { courseWorkspaceDelivery } from '@/lib/courses/delivery';
import { reactAssessmentPlan } from '@/lib/courses/react-assessment-day';
import { courseContentSchema } from '@/lib/courses/schema';
import { useLearningStore } from '@/stores/learning-store';

const access = vi.hoisted(() => ({ isOwner: true, active: true }));
vi.mock('@/components/courses/use-membership-status', () => ({
  useMembershipStatus: () => access,
}));
vi.mock('@/components/courses/use-practice-access', () => ({ usePracticeAccess: () => 'open' }));
vi.mock('@/components/account/account-provider', () => ({
  useAccount: () => ({ configured: true, loading: false, user: { id: 'viewer' } }),
}));

const workspace = courseWorkspaceDelivery(courseContentSchema.parse(html), 'answers', 6);
const react = reactAssessmentPlan(2, 1);

beforeEach(() => {
  access.isOwner = true;
  useLearningStore.setState({
    ...emptyProgress(),
    ready: true,
    language: 'ru',
    contentLanguage: 'ru',
    selectedCourse: 'html',
    courseChosen: true,
    courses: { html: emptyCourseProgress() },
  });
});

afterEach(cleanup);

it('keeps the owner’s timed checkpoint draft, answers and score out of learner progress', async () => {
  const before = useLearningStore.getState().courses.html;
  const view = render(
    <CourseWorkspace courseId="html" section="answers" initialWorkspace={workspace} day={6} />,
  );
  expect(await screen.findByText(/Предпросмотр владельца/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Начать' }));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Preview only' } });
  expect(useLearningStore.getState().courses.html).toBe(before);
  fireEvent.click(screen.getByRole('button', { name: 'Отправить ответы' }));
  expect(screen.getByRole('region', { name: 'Разбор результата' })).toBeVisible();
  expect(useLearningStore.getState().courses.html).toBe(before);
  view.unmount();
  render(
    <CourseWorkspace courseId="html" section="answers" initialWorkspace={workspace} day={6} />,
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Начать' }));
  expect(screen.getByRole('textbox')).toHaveValue('');
});

it('lets only the owner preview month two without completing month one or earning credit', () => {
  const before = useLearningStore.getState();
  const assessment = () => <ReactDayAssessment month={2} day={1} {...react} studied={[]} />;
  access.isOwner = false;
  const view = render(assessment());
  expect(screen.queryByRole('button', { name: 'Начать' })).toBeNull();
  expect(screen.queryByRole('link', { name: 'Редактировать' })).toBeNull();
  access.isOwner = true;
  view.rerender(assessment());
  expect(screen.getByRole('link', { name: 'Редактировать' })).toHaveAttribute(
    'href',
    expect.stringContaining('/admin/courses/react?record=quiz%2F'),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Начать' }));
  fireEvent.click(screen.getAllByRole('radio')[0]);
  fireEvent.click(screen.getByRole('button', { name: 'Отправить ответы' }));
  expect(screen.getByRole('region', { name: 'Разбор результата' })).toBeVisible();
  expect(useLearningStore.getState()).toBe(before);
  access.isOwner = false;
  view.rerender(assessment());
  expect(screen.queryByRole('region', { name: 'Разбор результата' })).toBeNull();
});
