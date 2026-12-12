// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const source = vi.hoisted(() => ({ client: vi.fn(), user: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ getSupabaseServerClient: source.client }));
vi.mock('@/lib/account/require-user', () => ({ authenticatedUser: source.user }));

import { GET as billing } from '@/app/api/billing/status/route';
import { GET as slides } from '@/app/api/learning/presentation/route';
import { serverMembership } from '@/lib/billing/entitlements';

const expires = '2099-01-01T00:00:00Z';
const paidPro = { tier: 'pro', expires_at: expires, source: 'payment', provider: 'dodo' };
const earnedUltra = { tier: 'expert', expires_at: expires };
const headers = { authorization: 'Bearer fixture' };

function fixtureDb(paid: unknown, reward: unknown, rewardError: unknown = null) {
  const referralQuery = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    lte: vi.fn().mockReturnThis(),
    gt: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn(async () => ({ data: reward, error: rewardError })),
  };
  const from = vi.fn((name: string) => name === 'devatlas_referral_rewards' ? referralQuery : {
    select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: paid, error: null }) }) }),
  });
  const client = { from } as unknown as Parameters<typeof serverMembership>[0];
  source.client.mockReturnValue(client);
  return { client, from, referralQuery };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('DEVATLAS_REFERRAL_SIGNING_KEY', 'local-fixture-key-for-referrals-abcdefg');
  source.user.mockResolvedValue({ id: 'member-fixture', app_metadata: {} });
});
afterEach(() => vi.unstubAllEnvs());

it.each([
  [{ app_owner: true }, true],
  [{ app_role: 'admin' }, false],
] as const)('keeps %o access separate from real payments and referrals', async (app_metadata, isOwner) => {
  source.user.mockResolvedValue({ id: 'staff', app_metadata, email_confirmed_at: '2026-10-02T00:00:00Z' });
  const request = new Request('https://example.test/api/billing/status', { headers });
  const noPlan = fixtureDb(null, null, { code: 'unavailable' });
  const response = await billing(request);
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('private, no-store');
  expect(await response.json()).toMatchObject({
    userId: 'staff', signedIn: true, isPrivileged: true, isOwner, membership: null,
  });
  expect(noPlan.referralQuery.maybeSingle).not.toHaveBeenCalled();
  fixtureDb(paidPro, earnedUltra);
  expect(await (await billing(request)).json()).toMatchObject({
    isPrivileged: true, isOwner,
    membership: { tier: 'pro', source: 'payment', expiresAt: expires, active: true },
  });
});

it('keeps authenticated staff access on billing outages and fails closed for ordinary users', async () => {
  const request = new Request('https://example.test/api/billing/status', { headers });
  source.client.mockReturnValue(null);
  source.user.mockResolvedValue({
    id: 'owner', app_metadata: { app_owner: true }, email_confirmed_at: '2026-10-02T00:00:00Z',
  });
  expect(await (await billing(request)).json()).toMatchObject({
    signedIn: true, isPrivileged: true, isOwner: true, membership: null,
  });
  source.user.mockResolvedValue({ id: 'learner', user_metadata: { app_owner: true } });
  expect((await billing(request)).status).toBe(503);
  source.user.mockResolvedValue({ id: 'unconfirmed', app_metadata: { app_owner: true }, email_confirmed_at: null });
  expect((await billing(request)).status).toBe(503);
});

it('lets an active reward unlock the real lesson presentation endpoint and keeps paid checkout provenance', async () => {
  const database = fixtureDb(paidPro, earnedUltra);
  const response = await billing(new Request('https://example.test/api/billing/status', { headers }));
  expect(await response.json()).toMatchObject({
    membership: { tier: 'expert', source: 'referral', active: true },
    paidMembership: { tier: 'pro', source: 'payment', active: true },
  });
  const presentation = await slides(new Request(
    'https://example.test/api/learning/presentation?course=html&lesson=html-day-01&lang=en', { headers },
  ));
  expect(presentation.status).toBe(200);
  expect((await presentation.json()).slides.length).toBeGreaterThan(0);
  expect(database.referralQuery.eq).toHaveBeenCalledWith('user_id', 'member-fixture');
  expect(database.referralQuery.lte).toHaveBeenCalledWith('starts_at', expect.any(String));
  expect(database.referralQuery.gt).toHaveBeenCalledWith('expires_at', expect.any(String));
});

it('restores paid Pro after expiry and keeps a paid tier if the separate reward migration is absent', async () => {
  const expired = fixtureDb(paidPro, { ...earnedUltra, expires_at: '2026-01-01T00:00:00Z' });
  expect(await serverMembership(expired.client, 'member-fixture')).toEqual({ tier: 'pro', available: true });
  const noMigration = { code: '42P01' };
  const paid = fixtureDb(paidPro, null, noMigration);
  expect(await serverMembership(paid.client, 'member-fixture')).toEqual({ tier: 'pro', available: true });
  const free = fixtureDb(null, null, noMigration);
  expect(await serverMembership(free.client, 'member-fixture')).toEqual({ tier: 'starter', available: false });
  expect((await billing(new Request('https://example.test/api/billing/status', { headers }))).status).toBe(503);
  vi.stubEnv('DEVATLAS_REFERRAL_SIGNING_KEY', '');
  expect(await serverMembership(free.client, 'member-fixture')).toEqual({ tier: 'starter', available: true });
  expect(free.referralQuery.maybeSingle).toHaveBeenCalledTimes(2);
});
