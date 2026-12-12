import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ArenaScreen } from '@/components/arena/arena-screen';
import { ReactPracticeLibrary } from '@/components/learning/react-course-entry';
import { OnboardingBanner } from '@/components/onboarding/onboarding-banner';
import { WorkshopPlayer } from '@/components/workshops/workshop-player';
import { WORKSHOPS } from '@/content/workshops/workshops-data';
import { buildPlan, onboardingStorageKey, parseOnboarding, saveOnboarding } from '@/lib/onboarding';
import { switchLearningAccount } from '@/stores/learning-store';

const account = vi.hoisted(() => ({ user: null as { id: string } | null }));
vi.mock('@/components/account/account-provider', () => ({ useAccount: () => account }));

beforeEach(() => {
  localStorage.clear();
  switchLearningAccount(null, 'en');
  account.user = { id: 'learner-a' };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('keeps legacy guest plans separate and shows the current account’s plan across tabs', () => {
  saveOnboarding(null, buildPlan({ minutes: '45' }, undefined, 'html'));
  saveOnboarding('learner-a', buildPlan({ minutes: '90' }, undefined, 'python'));
  const stored = JSON.parse(localStorage.getItem(onboardingStorageKey('learner-a'))!);
  expect(stored).not.toHaveProperty('answers');
  expect(stored.plan).not.toHaveProperty('learnerProfile');
  const view = render(<OnboardingBanner />);
  expect(view.container).toHaveTextContent('Python');
  expect(view.container).not.toHaveTextContent('HTML + CSS');
  account.user = { id: 'learner-b' };
  view.rerender(<OnboardingBanner />);
  expect(view.container).toHaveTextContent('Start the questions');
  saveOnboarding('learner-b', buildPlan({ minutes: '45' }, undefined, 'react'));
  fireEvent(window, new StorageEvent('storage', { key: onboardingStorageKey('learner-b') }));
  expect(view.container).toHaveTextContent('React');
  account.user = null;
  view.rerender(<OnboardingBanner />);
  expect(view.container).toHaveTextContent('HTML + CSS');
  expect(view.container).not.toHaveTextContent('Python');
});

it('reads older plans safely and rejects corrupted saved fields', () => {
  const plan = { courseId: 'html', daysPerWeek: 5, minutesPerDay: 90 };
  expect(parseOnboarding(JSON.stringify({ plan }))).toMatchObject({
    level: 'beginner',
    lessonsPerSession: 2,
  });
  for (const field of [{ level: 'invalid' }, { courseId: 'missing' }, { daysPerWeek: {} }]) {
    expect(parseOnboarding(JSON.stringify({ plan: { ...plan, ...field } }))).toBeNull();
  }
  expect(parseOnboarding('{invalid')).toBeNull();
});

it('resets workshop answers without losing the other account’s completions', () => {
  const workshop = WORKSHOPS[0];
  const quiz = workshop.lessons[0].quiz;
  const view = render(<WorkshopPlayer workshop={workshop} />);
  fireEvent.click(screen.getByRole('button', { name: quiz.options.en[quiz.correctIndex] }));
  expect(screen.getByText('Done')).toBeVisible();
  account.user = { id: 'learner-b' };
  view.rerender(<WorkshopPlayer workshop={workshop} />);
  expect(screen.queryByText('Done')).toBeNull();
  account.user = { id: 'learner-a' };
  view.rerender(<WorkshopPlayer workshop={workshop} />);
  expect(screen.getByText('Done')).toBeVisible();
});

it('does not carry a weekly challenge checklist into another session', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({ configured: false, entries: [] })),
  );
  const view = render(<ArenaScreen />);
  const firstStep = () => screen.getAllByRole('checkbox')[0];
  fireEvent.click(firstStep());
  expect(firstStep()).toBeChecked();
  account.user = { id: 'learner-b' };
  view.rerender(<ArenaScreen />);
  expect(firstStep()).not.toBeChecked();
  account.user = { id: 'learner-a' };
  view.rerender(<ArenaScreen />);
  expect(firstStep()).toBeChecked();
  await screen.findAllByRole('checkbox');
});

it('restores practice only to the active frame and ignores late messages from an old account', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({ html: '<!doctype html><html></html>' })),
  );
  const view = render(<ReactPracticeLibrary />);
  async function frame() {
    const element = (await screen.findByTitle(/Practice Local/)) as HTMLIFrameElement;
    return element.contentWindow!;
  }
  const state = { mode: 'local', manager: 'redux', op: 'post' };
  function dispatch(source: Window, type: 'save' | 'ready') {
    fireEvent(
      window,
      new MessageEvent('message', {
        source,
        data: { type: 'reactmentor-practice-' + type, state },
      }),
    );
  }
  const first = await frame();
  dispatch(first, 'save');
  account.user = { id: 'learner-b' };
  view.rerender(<ReactPracticeLibrary />);
  const second = await frame();
  const postToSecond = vi.spyOn(second, 'postMessage');
  dispatch(first, 'save');
  dispatch(second, 'ready');
  expect(postToSecond).toHaveBeenCalledWith(
    { type: 'reactmentor-practice-restore', state: null },
    '*',
  );
  account.user = { id: 'learner-a' };
  view.rerender(<ReactPracticeLibrary />);
  const restored = await frame();
  const postToFirst = vi.spyOn(restored, 'postMessage');
  dispatch(restored, 'ready');
  expect(postToFirst).toHaveBeenCalledWith({ type: 'reactmentor-practice-restore', state }, '*');
});
