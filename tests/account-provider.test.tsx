import { createElement } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AuthRetryableFetchError, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { AccountProvider, useAccount } from '@/components/account/account-provider';
import { ACCOUNT_COPY } from '@/lib/account-copy';
import { useAppStore } from '@/stores/app-store';

const mocked = vi.hoisted(() => ({
  client: null as SupabaseClient | null,
  listener: null as ((event: string, next: Session | null) => void) | null,
}));
vi.mock('@/lib/supabase/client', () => ({
  isSupabaseConfigured: true,
  getSupabaseBrowserClient: () => mocked.client,
}));
vi.mock('@/lib/supabase/config', () => ({ isSupabaseConfigured: true }));
vi.mock('@/lib/account/sync', () => ({
  startAccountSync: () => ({ stop: vi.fn(), sync: vi.fn() }),
}));
const session = {
  access_token: 'saved-access',
  refresh_token: 'saved-refresh',
  user: { id: 'account-a' },
} as Session;
function Probe() {
  const a = useAccount();
  return (
    <>
      <div data-testid="account-state">
        {JSON.stringify({
          loading: a.loading,
          userId: a.user?.id,
          profile: a.profile?.displayName,
          restoreFailed: a.restoreFailed,
          error: a.error,
          guest: a.guest,
          recovery: a.recovery,
        })}
      </div>
      <button onClick={a.reload}>Reopen account</button>
      <button onClick={a.signOut}>Sign out</button>
      <button onClick={a.continueAsGuest}>Guest</button>
    </>
  );
}
function state() {
  return JSON.parse(screen.getByTestId('account-state').textContent!);
}
function backend() {
  const getSession = vi.fn().mockResolvedValue({ data: { session }, error: null }),
    getUser = vi.fn().mockResolvedValue({ data: { user: session.user }, error: null });
  const profile = vi
    .fn()
    .mockResolvedValue({ data: { display_name: 'Мансур', avatar_path: null }, error: null });
  const builder = {
    select: () => builder,
    eq: () => builder,
    abortSignal: () => builder,
    maybeSingle: profile,
  };
  const signOut = vi.fn().mockResolvedValue({ error: null });
  mocked.client = {
    auth: {
      getSession,
      getUser,
      signOut,
      mfa: {
        getAuthenticatorAssuranceLevel: vi
          .fn()
          .mockResolvedValue({ data: { currentLevel: 'aal1', nextLevel: 'aal1' }, error: null }),
      },
      onAuthStateChange: (listener: typeof mocked.listener) => {
        mocked.listener = listener;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      },
    },
    from: () => builder,
  } as unknown as SupabaseClient;
  return { getSession, getUser, profile, signOut };
}
beforeEach(() => {
  localStorage.clear();
  mocked.listener = null;
});
afterEach(() => {
  cleanup();
  mocked.client = null;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it('keeps the account open and preserves current work on repeated tab-focus SIGNED_IN events', async () => {
  const b = backend();
  render(createElement(AccountProvider, { children: createElement(Probe) }));
  await waitFor(() => expect(state()).toMatchObject({ loading: false, profile: 'Мансур' }));
  useAppStore.setState({ activeSecondsToday: 42, tutorDrawerOpen: true });
  await act(async () => {
    mocked.listener!('SIGNED_IN', session);
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  expect(b.profile).toHaveBeenCalledTimes(1);
  expect(b.getUser).toHaveBeenCalledTimes(1);
  expect(useAppStore.getState()).toMatchObject({ activeSecondsToday: 42, tutorDrawerOpen: true });
});
it('automatically retries a temporarily unavailable saved session when the device reconnects', async () => {
  const b = backend();
  b.getSession.mockResolvedValueOnce({
    data: { session: null },
    error: new AuthRetryableFetchError('Offline', 503),
  });
  render(createElement(AccountProvider, { children: createElement(Probe) }));
  await waitFor(() => expect(state()).toMatchObject({ loading: false, restoreFailed: true }));
  expect(b.getUser).not.toHaveBeenCalled();
  await act(async () => window.dispatchEvent(new Event('online')));
  await waitFor(() =>
    expect(state()).toMatchObject({
      loading: false,
      restoreFailed: false,
      userId: 'account-a',
      profile: 'Мансур',
      error: '',
    }),
  );
  expect(b.getSession).toHaveBeenCalledTimes(2);
});
it('finishes a failed restoration when automatic token refresh recovers without an online event', async () => {
  const b = backend();
  render(createElement(AccountProvider, { children: createElement(Probe) }));
  await waitFor(() => expect(state()).toMatchObject({ loading: false, profile: 'Мансур' }));
  b.getSession.mockResolvedValueOnce({
    data: { session: null },
    error: new AuthRetryableFetchError('Service unavailable', 503),
  });
  fireEvent.click(screen.getByRole('button', { name: 'Reopen account' }));
  await waitFor(() => expect(state()).toMatchObject({ loading: false, restoreFailed: true }));
  await act(async () =>
    mocked.listener!('TOKEN_REFRESHED', { ...session, access_token: 'refreshed-access' }),
  );
  await waitFor(() =>
    expect(state()).toMatchObject({
      loading: false,
      restoreFailed: false,
      profile: 'Мансур',
      error: '',
    }),
  );
  expect(b.getUser).toHaveBeenLastCalledWith('refreshed-access');
});

it('recovers from a rejected session read without exposing raw error details', async () => {
  const b = backend();
  b.getSession.mockRejectedValueOnce(new Error('internal provider details'));
  render(
    <AccountProvider>
      <Probe />
    </AccountProvider>,
  );
  await waitFor(() =>
    expect(state()).toMatchObject({
      loading: false,
      restoreFailed: true,
      error: ACCOUNT_COPY.ru.restoreError,
    }),
  );
  expect(b.profile).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Reopen account' }));
  await waitFor(() =>
    expect(state()).toMatchObject({ loading: false, userId: 'account-a', error: '' }),
  );
});

it('closes the private workspace while a hanging session is being restored', async () => {
  const b = backend();
  render(
    <AccountProvider>
      <Probe />
    </AccountProvider>,
  );
  await waitFor(() => expect(state().userId).toBe('account-a'));
  useAppStore.setState({ tutorDrawerOpen: true, activeSecondsToday: 12 });
  b.getSession.mockImplementationOnce(() => new Promise(() => {}));
  vi.useFakeTimers();
  fireEvent.click(screen.getByRole('button', { name: 'Reopen account' }));
  await act(async () => {
    await vi.dynamicImportSettled();
    await vi.advanceTimersByTimeAsync(12_001);
  });
  expect(state()).toMatchObject({ loading: false, restoreFailed: true });
  expect(state().userId).toBeUndefined();
  expect(state().profile).toBeUndefined();
  expect(useAppStore.getState()).toMatchObject({ tutorDrawerOpen: false, activeSecondsToday: 0 });
});

it.each([
  { role: 'owner', metadata: { app_owner: true }, privileged: true },
  { role: 'admin', metadata: { app_role: 'admin' }, privileged: true },
  { role: 'student', metadata: {}, privileged: false },
])('signs out a $role even with session storage blocked', async ({ metadata, privileged }) => {
  const b = backend();
  b.getUser.mockResolvedValueOnce({
    data: { user: { ...session.user, app_metadata: metadata, email_confirmed_at: '2026-10-02T00:00:00Z' } },
    error: null,
  });
  vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
    throw new DOMException('Storage blocked', 'SecurityError');
  });
  const request = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', request);
  render(
    <AccountProvider>
      <Probe />
    </AccountProvider>,
  );
  await waitFor(() =>
    expect(state()).toMatchObject({ loading: false, userId: 'account-a', error: '' }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  await waitFor(() => expect(state().userId).toBeUndefined());
  expect(b.signOut).toHaveBeenCalledWith({ scope: 'local' });
  if (privileged) {
    expect(request).toHaveBeenCalledWith(
      '/api/admin/page-session',
      expect.objectContaining({ method: 'DELETE' }),
    );
  } else {
    expect(request).not.toHaveBeenCalled();
  }
  expect(state()).toMatchObject({ loading: false, guest: false, error: '' });
  fireEvent.click(screen.getByRole('button', { name: 'Guest' }));
  expect(state().guest).toBe(true);
});

it('allows a failed sign-out to be retried', async () => {
  const b = backend();
  b.signOut.mockRejectedValueOnce(new Error('internal details'));
  render(
    <AccountProvider>
      <Probe />
    </AccountProvider>,
  );
  await waitFor(() => expect(state().userId).toBe('account-a'));
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  await waitFor(() =>
    expect(state()).toMatchObject({ loading: false, error: ACCOUNT_COPY.ru.logoutError }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  await waitFor(() => expect(state().userId).toBeUndefined());
  expect(b.signOut).toHaveBeenCalledTimes(2);
});

it('invalidates the workspace synchronously and restores only the latest account event', async () => {
  const b = backend();
  render(
    <AccountProvider>
      <Probe />
    </AccountProvider>,
  );
  await waitFor(() => expect(state().profile).toBe('Мансур'));
  const next = {
    ...session,
    access_token: 'other-access',
    user: { ...session.user, id: 'account-b' },
  };
  b.getUser.mockResolvedValueOnce({ data: { user: next.user }, error: null });
  b.profile.mockResolvedValueOnce({
    data: { display_name: 'Саида', avatar_path: null },
    error: null,
  });
  useAppStore.setState({ tutorDrawerOpen: true });
  act(() => {
    mocked.listener!('PASSWORD_RECOVERY', session);
    mocked.listener!('SIGNED_IN', next);
  });
  expect(state().loading).toBe(true);
  expect(state().userId).toBeUndefined();
  expect(useAppStore.getState().tutorDrawerOpen).toBe(false);
  await waitFor(() =>
    expect(state()).toMatchObject({
      loading: false,
      userId: 'account-b',
      profile: 'Саида',
      recovery: false,
    }),
  );
  expect(b.getUser).toHaveBeenCalledTimes(2);
});

it('does not expose a saved identity the authentication server rejected', async () => {
  const b = backend();
  b.getUser.mockResolvedValueOnce({ data: { user: null }, error: new Error('private details') });
  render(
    <AccountProvider>
      <Probe />
    </AccountProvider>,
  );
  await waitFor(() =>
    expect(state()).toMatchObject({
      loading: false,
      restoreFailed: false,
      error: ACCOUNT_COPY.ru.sessionExpired,
    }),
  );
  expect(state().userId).toBeUndefined();
  expect(b.profile).not.toHaveBeenCalled();
});
