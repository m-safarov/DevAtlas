import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useArenaLeaderboard } from '@/components/arena/use-arena-leaderboard';
import { accountHeaders } from '@/lib/supabase/session';

const auth = vi.hoisted(() => ({ available: true, getSession: vi.fn() }));
vi.mock('@/lib/supabase/client', () => ({
  getSupabaseBrowserClient: () => (auth.available ? { auth } : null),
}));

const learner = { user: { id: 'a' }, access_token: 'session-a' };
const jsonHeaders = { 'Content-Type': 'application/json' };

beforeEach(() => {
  auth.available = true;
  auth.getSession.mockReset().mockResolvedValue({ data: { session: learner }, error: null });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('accepts a guest only while the browser is signed out', async () => {
  await expect(accountHeaders(null)).rejects.toThrow('Account changed');
  auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
  await expect(accountHeaders(null)).resolves.toEqual(jsonHeaders);
  await expect(accountHeaders('a')).rejects.toThrow('Account changed');
  auth.available = false;
  await expect(accountHeaders(null)).resolves.toEqual(jsonHeaders);
  await expect(accountHeaders('a')).rejects.toThrow('Account changed');
});

it('requires an exact user match and a usable session before sending a draft', async () => {
  await expect(accountHeaders('a')).resolves.toEqual({
    ...jsonHeaders,
    Authorization: 'Bearer session-a',
  });
  await expect(accountHeaders('b')).rejects.toThrow('Account changed');
  auth.getSession.mockResolvedValueOnce({ data: { session: { ...learner, access_token: ' ' } } });
  await expect(accountHeaders('a')).rejects.toThrow('Account changed');
  auth.getSession.mockResolvedValueOnce({
    data: { session: learner },
    error: new Error('private details'),
  });
  await expect(accountHeaders('a')).rejects.toThrow('Session unavailable');
});

it('cancels a pending session lookup when the caller closes', async () => {
  const controller = new AbortController();
  auth.getSession.mockReturnValueOnce(new Promise(() => {}));
  const pending = accountHeaders('a', controller.signal);
  await vi.waitFor(() => expect(auth.getSession).toHaveBeenCalledOnce());
  controller.abort();
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  await expect(accountHeaders('a', controller.signal)).rejects.toMatchObject({
    name: 'AbortError',
  });
  expect(auth.getSession).toHaveBeenCalledOnce();
});

function leaderboard(start = Promise.resolve(Response.json({ token: 'round' }))) {
  const finish = vi.fn();
  vi.stubGlobal(
    'fetch',
    vi.fn((_url: string, init: RequestInit) => {
      if (!init.body) return Promise.resolve(Response.json({ configured: true, entries: [] }));
      const body = JSON.parse(String(init.body));
      if (body.action === 'start') return start;
      finish(body, init.headers);
      return Promise.resolve(Response.json({ persisted: true, score: 721 }));
    }),
  );
  return finish;
}

it.each([
  { userId: 'a', session: learner, headers: { ...jsonHeaders, Authorization: 'Bearer session-a' } },
  { userId: null, session: null, headers: jsonHeaders },
])(
  'submits the arena score under its original actor ($userId)',
  async ({ userId, session, headers }) => {
    auth.getSession.mockResolvedValueOnce({ data: { session }, error: null });
    const finish = leaderboard();
    const { result } = renderHook(() => useArenaLeaderboard(userId, 'Learner'));
    const answers = [0, 1, 2, 3, 0, 1];
    await act(async () => {
      result.current.beginRound('frontend');
      await result.current.submitScore(answers);
    });
    expect(finish).toHaveBeenCalledWith(
      {
        action: 'finish',
        displayName: 'Learner',
        track: 'frontend',
        token: 'round',
        answers,
      },
      headers,
    );
    expect(result.current.rankedScore).toBe(721);
  },
);

it('does not send a score after another tab switches accounts', async () => {
  const finish = leaderboard();
  const { result } = renderHook(() => useArenaLeaderboard('b', 'Learner B'));
  await act(async () => {
    result.current.beginRound('frontend');
    await result.current.submitScore([1, 1, 1, 1, 1, 1]);
  });
  expect(finish).not.toHaveBeenCalled();
  expect(result.current.rankedScore).toBeNull();
});

it('discards a delayed round after the learner leaves the arena', async () => {
  const start = Promise.withResolvers<Response>();
  const finish = leaderboard(start.promise);
  const { result, unmount } = renderHook(() => useArenaLeaderboard('a', 'Learner A'));
  act(() => result.current.beginRound('mixed'));
  const pending = result.current.submitScore([0, 1, 2, 3, 0, 1]);
  unmount();
  start.resolve(Response.json({ token: 'old-round' }));
  await pending;
  expect(finish).not.toHaveBeenCalled();
  expect(auth.getSession).not.toHaveBeenCalled();
});
