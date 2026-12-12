import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import TelegramContinuePage from '@/app/telegram/continue/page';
import { TelegramContinue } from '@/components/learning/telegram-continue';
import { TelegramLinkSettings } from '@/components/account/telegram-link-settings';
import { TelegramBrowserLink } from '@/components/account/telegram-browser-link';
import { TELEGRAM_CONTINUE_COPY } from '@/lib/integrations/telegram-continue';
import { useSavedLearning } from '@/stores/learning-store';

const mocks = vi.hoisted(() => ({
  account: {
    user: null as null | { id: string },
    loading: false,
    needsMfa: false,
    restoreFailed: false,
    reload: vi.fn(),
  },
  router: { replace: vi.fn() },
  session: vi.fn(),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => mocks.router,
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
vi.mock('@/components/account/account-provider', () => ({ useAccount: () => mocks.account }));
vi.mock('@/lib/supabase/client', () => ({ getSupabaseBrowserClient: () => ({}) }));
vi.mock('@/lib/supabase/session', () => ({ getSessionWithTimeout: mocks.session }));

const resume = <TelegramContinue screen={null} />;

async function renderContinuation(query: Record<string, string | string[]>) {
  const params = new URLSearchParams();
  for (const [key, values] of Object.entries(query)) {
    for (const value of [values].flat()) params.append(key, value);
  }
  window.history.replaceState(null, '', '/telegram/continue?' + params);
  return render(await TelegramContinuePage({
    params: Promise.resolve({}),
    searchParams: Promise.resolve(query),
  }));
}

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(mocks.account, {
    user: null,
    loading: false,
    needsMfa: false,
    restoreFailed: false,
  });
  window.history.replaceState(null, '', '/telegram/continue');
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  useSavedLearning.setState(useSavedLearning.getInitialState());
});

it('waits for account verification before requesting the signed-in learner’s next lesson', async () => {
  mocks.account.loading = true;
  const send = vi.fn().mockResolvedValue(Response.json({ href: '/courses/html/home?day=2' }));
  vi.stubGlobal('fetch', send);
  const { rerender } = render(resume);
  expect(mocks.router.replace).not.toHaveBeenCalled();
  expect(send).not.toHaveBeenCalled();

  const user = { id: 'restored-learner' };
  mocks.account.user = user;
  mocks.account.loading = false;
  mocks.session.mockResolvedValue({ data: { session: { user, access_token: 'fixture-session' } } });
  rerender(<TelegramContinue screen={null} />);

  await waitFor(() =>
    expect(mocks.router.replace).toHaveBeenCalledWith('/courses/html/home?day=2'),
  );
  expect(send).toHaveBeenCalledWith(
    '/api/learning/continue',
    expect.objectContaining({
      headers: { Authorization: 'Bearer fixture-session' },
    }),
  );
  expect(mocks.router.replace).toHaveBeenCalledTimes(1);
});

it('opens the catalog after checking a signed-out guest session', () => {
  render(resume);
  expect(mocks.router.replace).toHaveBeenCalledWith('/courses');
  expect(mocks.session).not.toHaveBeenCalled();
});

it.each([
  [{ lang: 'tg', screen: '/courses' }, '/courses?lang=tg'],
  [{ lang: 'ru', screen: '/settings#telegram' }, '/settings?lang=ru#telegram'],
  [{ lang: 'en', screen: 'https://outside.example' }, '/courses?lang=en'],
  [{ lang: 'tg' }, '/courses?lang=tg'],
  [{ lang: 'en' }, '/courses?lang=en'],
  [{ screen: '/plans' }, '/plans'],
  [{ lang: 'es' }, '/courses'],
  [{ lang: ['tg', 'ru'] }, '/courses'],
] as [Record<string, string | string[]>, string][])(
  'passes only an explicit supported language from %o to the screen or catalog',
  async (query, destination) => {
    await renderContinuation({ ...query, initData: 'fixture', tgWebAppData: 'fixture' });
    expect(mocks.router.replace).toHaveBeenCalledWith(destination);
    expect(mocks.session).not.toHaveBeenCalled();
  },
);

it('keeps lesson parameters and fragment when carrying the Telegram language', async () => {
  const user = { id: 'restored-learner' };
  mocks.account.user = user;
  mocks.session.mockResolvedValue({ data: { session: { user, access_token: 'fixture-session' } } });
  const send = vi.fn().mockResolvedValue(Response.json({
    href: '/home?month=1&day=2&lang=en&lang=ru#practice',
  }));
  vi.stubGlobal('fetch', send);
  await renderContinuation({ lang: 'tg', initData: 'fixture' });
  await waitFor(() =>
    expect(mocks.router.replace).toHaveBeenCalledWith('/home?month=1&day=2&lang=tg#practice'),
  );
  expect(send).toHaveBeenCalledWith('/api/learning/continue', expect.anything());
});

it('keeps the language on the catalog link when a lesson destination is rejected', async () => {
  const user = { id: 'restored-learner' };
  mocks.account.user = user;
  mocks.session.mockResolvedValue({ data: { session: { user, access_token: 'fixture-session' } } });
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ href: '//outside.example' })));
  await renderContinuation({ lang: 'ru' });
  expect(await screen.findByRole('link', { name: TELEGRAM_CONTINUE_COPY.ru.catalog }))
    .toHaveAttribute('href', '/courses?lang=ru');
  expect(mocks.router.replace).not.toHaveBeenCalled();
});

it('respects a manual language change while waiting for a lesson retry', async () => {
  const user = { id: 'restored-learner' };
  mocks.account.user = user;
  mocks.session.mockResolvedValue({ data: { session: { user, access_token: 'fixture-session' } } });
  const send = vi.fn()
    .mockResolvedValueOnce(Response.json({}, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ href: '/courses/html/home?day=2#practice' }));
  vi.stubGlobal('fetch', send);
  useSavedLearning.setState({ language: 'ru', ready: true });
  await renderContinuation({ lang: 'tg' });
  expect(await screen.findByRole('alert')).toHaveTextContent(TELEGRAM_CONTINUE_COPY.tg.failed);
  act(() => useSavedLearning.getState().setPreferences({ language: 'en' }));
  expect(window.location.search).toBe('');
  expect(screen.getByRole('alert')).toHaveTextContent(TELEGRAM_CONTINUE_COPY.en.failed);
  expect(screen.getByRole('link', { name: TELEGRAM_CONTINUE_COPY.en.catalog })).toHaveAttribute('href', '/courses');
  expect(send).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole('button', { name: TELEGRAM_CONTINUE_COPY.en.retry }));
  await waitFor(() => expect(mocks.router.replace).toHaveBeenCalledWith('/courses/html/home?day=2#practice'));
});

it('offers to retry account restoration instead of redirecting when restoration failed', () => {
  mocks.account.restoreFailed = true;
  render(resume);
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(mocks.account.reload).toHaveBeenCalledOnce();
  expect(mocks.router.replace).not.toHaveBeenCalled();
});

it('passes the clean continuation URL to Telegram’s external browser bridge', () => {
  window.history.replaceState(null, '', '/telegram/continue?lang=en#tgWebAppData=fixture');
  const openLink = vi.fn();
  vi.stubGlobal('Telegram', { WebApp: { openLink } });
  render(<TelegramBrowserLink language="en" />);
  fireEvent.click(
    screen.getByRole('link', { name: 'Open in your system browser to sign in with Google' }),
  );
  expect(openLink).toHaveBeenCalledWith(window.location.origin + '/telegram/continue?lang=en');
});

it('hides the external-browser fallback in a normal browser', () => {
  render(<TelegramBrowserLink language="en" />);
  expect(screen.queryByRole('link')).toBeNull();
});

it('shows the status, lets a learner retry an incorrect code and disconnect the account', async () => {
  const user = { id: 'signed-in-fixture' };
  mocks.session.mockResolvedValue({ data: { session: { user, access_token: 'fixture-session' } } });
  const send = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ state: 'disconnected' }))
    .mockResolvedValueOnce(
      Response.json(
        {
          state: 'waiting',
          href: 'https://t.me/devatlas_fixture_bot?start=link_fixture',
        },
        { status: 201 },
      ),
    )
    .mockResolvedValueOnce(Response.json({ state: 'invalid_code' }, { status: 400 }))
    .mockResolvedValueOnce(Response.json({ state: 'connected' }))
    .mockResolvedValueOnce(Response.json({ state: 'disconnected' }));
  const preferences = vi.fn(async (_url: string, options: RequestInit) => {
    if (options.method === 'PUT') return Response.json(JSON.parse(String(options.body)));
    return Response.json({ enabled: [], blocked: false });
  });
  vi.stubGlobal('fetch', (url: string, options: RequestInit) =>
    url.endsWith('/preferences') ? preferences(url, options) : send(url, options),
  );
  useSavedLearning.setState({ language: 'ru', ready: true });
  render(<TelegramLinkSettings userId={user.id} language="en" />);
  fireEvent.click(await screen.findByRole('button', { name: 'Connect Telegram' }));
  expect(await screen.findByRole('link', { name: 'Open the bot' })).toHaveAttribute(
    'href',
    'https://t.me/devatlas_fixture_bot?start=link_fixture',
  );
  const field = screen.getByRole('textbox', { name: 'Code from Telegram' });
  fireEvent.change(field, { target: { value: '00000000' } });
  fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('The code does not match.');
  fireEvent.change(field, { target: { value: '00000001' } });
  fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
  const rewards = await screen.findByRole('checkbox', { name: 'Invite rewards' });
  const reminders = screen.getByRole('checkbox', { name: 'Learning reminders' });
  expect(rewards).not.toBeChecked();
  expect(reminders).not.toBeChecked();
  fireEvent.click(rewards);
  await waitFor(() => expect(rewards).toBeChecked());
  const update = preferences.mock.calls.find(([, options]) => options.method === 'PUT');
  expect(JSON.parse(String(update?.[1].body))).toEqual({
    kind: 'referral_reward', enabled: true, language: 'ru',
  });
  expect(reminders).not.toBeChecked();
  fireEvent.click(await screen.findByRole('button', { name: 'Disconnect Telegram' }));
  expect(await screen.findByRole('button', { name: 'Connect Telegram' })).toBeEnabled();
  expect(send.mock.calls.map(([, options]) => options.method)).toEqual([
    'GET',
    'POST',
    'PUT',
    'PUT',
    'DELETE',
  ]);
});
