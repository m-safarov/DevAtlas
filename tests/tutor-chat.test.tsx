import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { TutorDrawer } from '@/components/layout/tutor-drawer';
import { useAppStore } from '@/stores/app-store';
import { useLearningStore } from '@/stores/learning-store';

const actor = vi.hoisted(() => ({
  id: 'learner' as string | null,
  access: 'open' as 'open' | 'loading' | 'locked',
}));
vi.mock('@/components/account/account-provider', () => ({
  useAccount: () => ({ configured: true, user: actor.id ? { id: actor.id } : null }),
}));
vi.mock('@/components/courses/use-practice-access', () => ({
  usePlanAccess: () => actor.access,
}));
vi.mock('@/lib/supabase/session', () => ({
  accountHeaders: async (id: string) => ({ 'X-Account': id }),
}));

const post = vi.fn<(body: Record<string, unknown>, signal: AbortSignal) => Promise<Response>>();
const input = () => screen.getByRole('textbox', { name: 'Question for Tutor' });
function submit(text: string) {
  fireEvent.change(input(), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
}

beforeEach(() => {
  actor.id = 'learner';
  actor.access = 'open';
  useLearningStore.setState({ language: 'en', contentLanguage: 'en', selectedCourse: 'react' });
  useAppStore.setState({ tutorDrawerOpen: true, tutorQuestion: null });
  post
    .mockReset()
    .mockImplementation(async () =>
      Response.json({ mode: 'online', reply: 'Answer ' + post.mock.calls.length }),
    );
  vi.stubGlobal('fetch', async (_: string, init: RequestInit) =>
    init.method === 'POST'
      ? post(JSON.parse(String(init.body)), init.signal!)
      : Response.json({ moderation: null }),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('keeps a locked guest inside the dialog with a sign-in link and the Pro plan', () => {
  actor.access = 'locked';
  actor.id = null;
  render(<TutorDrawer />);
  expect(input()).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  expect(screen.getByRole('link', { name: 'Sign in / register' })).toHaveAttribute(
    'href',
    '/login',
  );
  expect(screen.getByRole('link', { name: 'Pro' })).toHaveAttribute('href', '/plans');
  expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
  expect(post).not.toHaveBeenCalled();
});

it('retains the requested detail and style of typed follow-ups without replacing a new topic', async () => {
  render(<TutorDrawer />);
  submit('React useState');
  await screen.findByText('Answer 1');
  submit('Explain more');
  await screen.findByText('Answer 2');
  expect(post.mock.calls[1][0]).toMatchObject({
    userText: 'React useState',
    isDeep: true,
    channel: 'chat',
    interaction: 'conversation',
    history: [
      { role: 'user', content: 'React useState' },
      { role: 'assistant', content: 'Answer 1' },
    ],
  });
  submit('Simpler');
  await screen.findByText('Answer 3');
  expect(post.mock.calls[2][0]).toMatchObject({ userText: 'React useState', style: 'simpler' });
  submit('Explain CSS from scratch');
  await screen.findByText('Answer 4');
  expect(post.mock.calls[3][0]).toMatchObject({ userText: 'Explain CSS from scratch' });
  expect(post.mock.calls[3][0].history).toHaveLength(4);
});

it('does not carry a source ID into a different course or a new question', async () => {
  post.mockResolvedValueOnce(
    Response.json({
      mode: 'local',
      reply: 'Lesson from another course',
      source: { courseId: 'html', questionId: 'html-1', title: 'HTML', href: '/courses/html/home' },
    }),
  );
  render(<TutorDrawer />);
  submit('Explain HTML');
  await screen.findByText('Lesson from another course');
  fireEvent.click(screen.getByRole('button', { name: 'Explain more' }));
  await screen.findByText('Answer 2');
  expect(post.mock.calls[1][0]).toMatchObject({ courseId: 'react', userText: 'Explain HTML' });
  expect(post.mock.calls[1][0]).not.toHaveProperty('questionId');
});

it('aborts pending work and discards drafts, replies and history after changing account', async () => {
  const view = render(<TutorDrawer />);
  submit('First private question');
  await screen.findByText('Answer 1');
  let finish!: (value: Response) => void;
  post.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  submit('Private follow-up');
  await waitFor(() => expect(post).toHaveBeenCalledTimes(2));
  expect(input()).toBeDisabled();
  actor.id = 'second';
  view.rerender(<TutorDrawer />);
  expect(post.mock.calls[1][1].aborted).toBe(true);
  await act(async () => finish(Response.json({ reply: 'Previous account reply' })));
  expect(screen.queryByText(/private|answer 1|previous account/i)).not.toBeInTheDocument();
  expect(input()).toHaveValue('');
  submit('Next question');
  await screen.findByText('Answer 3');
  expect(post.mock.calls[2][0]).toMatchObject({ history: [] });
});

it('reopens a closed chat even if the cancelled transport has not settled yet', async () => {
  let finish!: (value: Response) => void;
  post.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  render(<TutorDrawer />);
  submit('Unfinished question');
  await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
  fireEvent.click(screen.getByRole('button', { name: 'Close Tutor' }));
  expect(post.mock.calls[0][1].aborted).toBe(true);
  act(() => useAppStore.getState().setTutorDrawerOpen(true));
  expect(input()).toBeEnabled();
  submit('React hooks');
  await screen.findByText('Answer 2');
  expect(post.mock.calls[1][0]).toMatchObject({ history: [] });
  await act(async () => finish(Response.json({ reply: 'Outdated answer' })));
  expect(screen.queryByText('Outdated answer')).not.toBeInTheDocument();
  expect(input()).toBeEnabled();
});

it('discards an in-flight reply when a plan refresh revokes access', async () => {
  let finish!: (value: Response) => void;
  post.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const view = render(<TutorDrawer />);
  submit('React hooks');
  await waitFor(() => expect(post).toHaveBeenCalledOnce());
  actor.access = 'locked';
  view.rerender(<TutorDrawer />);
  expect(post.mock.calls[0][1].aborted).toBe(true);
  await act(async () => finish(Response.json({ reply: 'Outdated answer' })));
  expect(screen.queryByText('Outdated answer')).not.toBeInTheDocument();
  expect(input()).toBeDisabled();
  actor.access = 'open';
  view.rerender(<TutorDrawer />);
  submit('What is JavaScript?');
  await screen.findByText('Answer 2');
  expect(post.mock.calls[1][0]).toMatchObject({ history: [] });
});

it('keeps the lesson question as the subject across brief clarifications', async () => {
  useAppStore.setState({ tutorQuestion: { id: 'quiz-q001', text: 'What is React?' } });
  render(<TutorDrawer />);
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  await screen.findByText('Answer 1');
  submit('Why?');
  await screen.findByText('Answer 2');
  expect(post.mock.calls[1][0]).toMatchObject({ userText: 'Why?', questionId: 'quiz-q001' });
  submit('Another example');
  await screen.findByText('Answer 3');
  expect(post.mock.calls[2][0]).toMatchObject({
    userText: 'What is React?',
    questionId: 'quiz-q001',
    style: 'another_example',
  });
  submit('What is CSS grid?');
  await screen.findByText('Answer 4');
  expect(post.mock.calls[3][0]).not.toHaveProperty('questionId');
});

it('shows the actual limit when a five-strike warning blocks chat', async () => {
  post.mockResolvedValueOnce(
    Response.json(
      {
        error: 'profanity_blocked',
        reply: 'This account is temporarily blocked.',
        warning: {
          kind: 'profanity',
          blocked: true,
          strikes: 5,
          maxStrikes: 5,
          blockedUntil: new Date(Date.now() + 60000).toISOString(),
        },
      },
      { status: 403 },
    ),
  );
  render(<TutorDrawer />);
  submit('Question');
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent('5/5');
  expect(screen.queryByText(/3\/3 warnings/)).not.toBeInTheDocument();
  expect(input()).toBeDisabled();
});
