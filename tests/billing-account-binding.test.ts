// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { billingFetch } from '@/lib/billing/billing-client';

const session = vi.hoisted(() => vi.fn());
vi.mock('@/lib/supabase/lazy-client', () => ({
  loadSupabaseBrowserClient: async () => ({ auth: { getSession: session } }),
}));

const request = vi.fn();
const changed = { code: 'account_changed', status: 409 };

function signIn(userId: string | null) {
  session.mockResolvedValue({
    data: { session: userId ? { user: { id: userId }, access_token: 'fixture' } : null },
    error: null,
  });
}

beforeEach(() => {
  vi.stubGlobal('fetch', request);
  signIn('owner');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

it('does not send a cross-account payment request or a signed-in request for a guest view', async () => {
  await expect(
    billingFetch('/api/billing/checkout', { method: 'POST', expectedUserId: 'learner' }),
  ).rejects.toMatchObject(changed);
  await expect(
    billingFetch('/api/referrals', {
      method: 'POST',
      body: { action: 'rotate' },
      expectedUserId: 'learner',
    }),
  ).rejects.toMatchObject(changed);
  await expect(
    billingFetch('/api/learning/presentation?course=html', { expectedUserId: 'learner' }),
  ).rejects.toMatchObject(changed);
  await expect(
    billingFetch('/api/billing/status', { login: false, expectedUserId: null }),
  ).rejects.toMatchObject(changed);
  signIn(null);
  await expect(
    billingFetch('/api/billing/status', { login: false, expectedUserId: 'owner' }),
  ).rejects.toMatchObject(changed);
  expect(request).not.toHaveBeenCalled();
});

it('cancels before sending when the view closes during session lookup', async () => {
  const controller = new AbortController();
  session.mockImplementationOnce(async () => {
    controller.abort();
    return { data: { session: { user: { id: 'owner' }, access_token: 'fixture' } }, error: null };
  });
  await expect(
    billingFetch('/api/referrals', {
      method: 'POST',
      expectedUserId: 'owner',
      signal: controller.signal,
      body: { action: 'claim' },
    }),
  ).rejects.toMatchObject({ name: 'AbortError' });
  expect(request).not.toHaveBeenCalled();
});

it.each([
  { signedIn: true, userId: 'other', isPrivileged: true },
  { signedIn: false, membership: null },
  { signedIn: true, isPrivileged: true },
])('rejects a status response for a different identity (%o)', async (status) => {
  request.mockResolvedValue(Response.json(status));
  await expect(
    billingFetch('/api/billing/status', { expectedUserId: 'owner' }),
  ).rejects.toMatchObject(changed);
});

it('accepts matching authenticated and guest status without sharing credentials', async () => {
  const user = { signedIn: true, userId: 'owner', isPrivileged: true, membership: null };
  const guest = { signedIn: false, membership: null };
  request.mockResolvedValueOnce(Response.json(user)).mockResolvedValueOnce(Response.json(guest));
  await expect(billingFetch('/api/billing/status', { expectedUserId: 'owner' })).resolves.toEqual(
    user,
  );
  expect(request.mock.calls[0][1].headers).toEqual({ Authorization: 'Bearer fixture' });
  signIn(null);
  await expect(
    billingFetch('/api/billing/status', { login: false, expectedUserId: null }),
  ).resolves.toEqual(guest);
  expect(request.mock.calls[1][1].headers).toEqual({});
});
