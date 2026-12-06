import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { TelegramContinue } from '@/components/learning/telegram-continue';
import { TelegramLinkSettings } from '@/components/account/telegram-link-settings';
import { TelegramBrowserLink } from '@/components/account/telegram-browser-link';
import { TELEGRAM_CONTINUE_COPY } from '@/lib/integrations/telegram-continue';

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
vi.mock('next/navigation', () => ({ useRouter: () => mocks.router }));
vi.mock('@/components/account/account-provider', () => ({ useAccount: () => mocks.account }));
vi.mock('@/lib/supabase/client', () => ({ getSupabaseBrowserClient: () => ({}) }));
vi.mock('@/lib/supabase/session', () => ({ getSessionWithTimeout: mocks.session }));

const resume = <TelegramContinue screen={null} copy={TELEGRAM_CONTINUE_COPY.en} />;

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(mocks.account, {
    user: null,
    loading: false,
    needsMfa: false,
    restoreFailed: false,
  });
  window.history.replaceState(null, '', '/telegram/continue?lang=en');
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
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
  rerender(<TelegramContinue screen={null} copy={TELEGRAM_CONTINUE_COPY.en} />);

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
