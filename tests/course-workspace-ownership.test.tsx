import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import html from '@/content/courses/html.json';
import { courseContentSchema } from '@/lib/courses/schema';
import { courseDayDelivery, courseWorkspaceDelivery } from '@/lib/courses/delivery';
import { emptyProgress } from '@/lib/account/progress';
import { useLearningStore } from '@/stores/learning-store';

const mocks = vi.hoisted(() => ({
  account: { configured: true, loading: false, user: { id: 'account-a' } as { id: string } | null },
  access: 'open' as 'open' | 'locked' | 'loading',
  index: vi.fn(),
  day: vi.fn(),
}));
vi.mock('@/components/account/account-provider', () => ({ useAccount: () => mocks.account }));
vi.mock('@/lib/courses/access', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/courses/access')>();
  return { ...actual, courseAccessTier: (id: string) => id === 'javascript-pro' ? 'pro' : actual.courseAccessTier(id) };
});
vi.mock('@/components/courses/use-practice-access', () => ({ usePracticeAccess: () => mocks.access }));
vi.mock('@/lib/courses/fetch-course', () => ({
  fetchCourseIndex: mocks.index,
  fetchCourseDay: mocks.day,
}));
vi.mock('@/components/courses/course-day', () => ({ CourseDay: ({ lesson, practiceAccess }: { lesson?: { title: { en?: string }; practiceAvailable?: boolean; practice?: unknown }; practiceAccess: string }) => <div>{lesson?.title.en}<span>{practiceAccess}</span><span>{lesson?.practiceAvailable ? 'practice-available' : ''}</span>{lesson?.practice ? <span>private-task</span> : null}</div> }));
vi.mock('@/components/courses/course-workspace-header', () => ({ CourseWorkspaceHeader: () => null }));
vi.mock('@/components/courses/course-header', () => ({ CourseHeader: () => null }));
vi.mock('@/components/courses/course-navigation', () => ({ JavaScriptMonths: () => null, TrackPath: () => null }));
import { CourseWorkspace } from '@/components/courses/course-workspace';

const canonical = courseContentSchema.parse(html);
function paid(title: string) {
  return { ...canonical, courseId: 'javascript-pro' as const, lessons: [{ ...canonical.lessons[0], title: { ru: title, tg: title, en: title } }] };
}
const paidIndex = courseWorkspaceDelivery(paid('Private lesson index'), 'plan').index;
const publicTheory = {
  ...courseWorkspaceDelivery(canonical, 'home', 1),
  selected: courseDayDelivery(canonical, 1, false),
};

beforeEach(() => {
  mocks.account = { configured: true, loading: false, user: { id: 'account-a' } };
  mocks.access = 'open';
  mocks.index.mockReset().mockResolvedValue({ index: paidIndex });
  mocks.day.mockReset();
  localStorage.clear();
  useLearningStore.setState({ ...emptyProgress(), ready: true, language: 'en', selectedCourse: 'javascript-pro', courseChosen: true });
});
afterEach(cleanup);

it('hides a loaded paid course immediately when sign-out starts and while another account loads', async () => {
  mocks.day.mockResolvedValueOnce({ selected: courseDayDelivery(paid('Account A private lesson'), 1, true) });
  const view = render(<CourseWorkspace courseId="javascript-pro" section="home" day={1} />);
  await screen.findByText('Account A private lesson');
  mocks.account.loading = true;
  mocks.access = 'loading';
  view.rerender(<CourseWorkspace courseId="javascript-pro" section="home" day={1} />);
  expect(screen.queryByText('Account A private lesson')).not.toBeInTheDocument();
  mocks.account = { configured: true, loading: false, user: null };
  mocks.access = 'locked';
  mocks.index.mockResolvedValueOnce({ status: 401 });
  view.rerender(<CourseWorkspace courseId="javascript-pro" section="home" day={1} />);
  await screen.findByRole('alert');
  expect(screen.queryByText('Account A private lesson')).not.toBeInTheDocument();
  expect(mocks.day).toHaveBeenCalledTimes(1);
});

it('ignores a late old-account response and waits for the new owner before showing private content', async () => {
  let finishA!: (value: unknown) => void;
  let finishB!: (value: unknown) => void;
  mocks.day.mockImplementationOnce(() => new Promise(resolve => { finishA = resolve; }));
  const view = render(<CourseWorkspace courseId="javascript-pro" section="home" day={1} />);
  await waitFor(() => expect(mocks.day).toHaveBeenCalledTimes(1));
  const oldSignal = mocks.day.mock.calls[0][2] as AbortSignal;
  mocks.account = { configured: true, loading: false, user: { id: 'account-b' } };
  mocks.day.mockImplementationOnce(() => new Promise(resolve => { finishB = resolve; }));
  view.rerender(<CourseWorkspace courseId="javascript-pro" section="home" day={1} />);
  expect(oldSignal.aborted).toBe(true);
  await act(async () => finishA({ selected: courseDayDelivery(paid('Late A private lesson'), 1, true) }));
  expect(screen.queryByText('Late A private lesson')).not.toBeInTheDocument();
  await waitFor(() => expect(mocks.day).toHaveBeenCalledTimes(2));
  expect(mocks.index.mock.calls[1][3]).toMatchObject({ expectedUserId: 'account-b' });
  expect(mocks.day.mock.calls[1][3]).toBe(1);
  expect(mocks.day.mock.calls[1][4]).toMatchObject({ expectedUserId: 'account-b', includePractice: true });
  await act(async () => finishB({ selected: courseDayDelivery(paid('Account B private lesson'), 1, true) }));
  await screen.findByText('Account B private lesson');
});

it('retains the public lesson when the practice payload cannot be loaded', async () => {
  mocks.account.user = null;
  mocks.day.mockResolvedValueOnce({ status: 503 });
  render(<CourseWorkspace courseId="html" section="home" day={1} initialWorkspace={publicTheory} />);
  expect(screen.getByText(canonical.lessons[0].title.en!)).toBeVisible();
  expect(screen.getByText('practice-available')).toBeVisible();
  expect(await screen.findByText('locked')).toBeVisible();
  expect(screen.queryByText('private-task')).not.toBeInTheDocument();
  expect(mocks.index).not.toHaveBeenCalled();
});

it('opens practice as a guest and keeps it visible through account changes', async () => {
  mocks.account.user = null;
  mocks.account.loading = true;
  mocks.day.mockResolvedValueOnce({ selected: courseDayDelivery(canonical, 1, true) });
  const view = render(<CourseWorkspace courseId="html" section="home" day={1} initialWorkspace={publicTheory} />);
  await screen.findByText('private-task');
  mocks.account = { configured: true, loading: false, user: { id: 'account-b' } };
  view.rerender(<CourseWorkspace courseId="html" section="home" day={1} initialWorkspace={publicTheory} />);
  expect(screen.getByText('private-task')).toBeVisible();
  expect(screen.getByText(canonical.lessons[0].title.en!)).toBeVisible();
  expect(mocks.day).toHaveBeenCalledTimes(1);
  expect(mocks.day.mock.calls[0][3]).toBe(1);
  expect(mocks.index).not.toHaveBeenCalled();
});

it('keeps free test pages on the lesson-only payload', () => {
  mocks.account.user = null;
  const initialWorkspace = courseWorkspaceDelivery(canonical, 'tests', 1);
  render(<CourseWorkspace courseId="html" section="tests" day={1} initialWorkspace={initialWorkspace} />);
  expect(screen.getByText(canonical.lessons[0].title.en!)).toBeVisible();
  expect(screen.queryByText('private-task')).not.toBeInTheDocument();
  expect(mocks.day).not.toHaveBeenCalled();
  expect(mocks.index).not.toHaveBeenCalled();
});
