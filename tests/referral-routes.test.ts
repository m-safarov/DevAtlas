// @vitest-environment node
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => ({ user: vi.fn(), rpc: vi.fn(), admin: vi.fn(), limit: vi.fn() }));
vi.mock('@/lib/account/require-user', () => ({ authenticatedUser: fake.user }));
vi.mock('@/lib/supabase/admin', () => ({ getSupabaseAdminClient: fake.admin }));
vi.mock('@/lib/security/submission-limit', () => ({ checkSubmissionLimit: fake.limit }));

import { GET as land } from '@/app/invite/[code]/route';
import { GET as summary, POST as action } from '@/app/api/referrals/route';
import { REFERRAL_COOKIE, signedReferralLink, verifyReferralLink } from '@/lib/referral-link';

const site = 'https://example.test';
const code = 'a'.repeat(32);
const fixtureKey = 'referral-only-local-fixture-aaaaaaaaaa';
const clientAction = (value: Record<string, unknown>, cookie = '') =>
  new NextRequest(site + '/api/referrals', {
    method: 'POST',
    body: JSON.stringify(value),
    headers: { cookie, 'Content-Type': 'application/json' },
  });

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('DEVATLAS_REFERRAL_SIGNING_KEY', fixtureKey);
  fake.user.mockResolvedValue({ id: 'fixture-verified-user', email_confirmed_at: '2026-01-01' });
  fake.admin.mockReturnValue({ rpc: fake.rpc });
  fake.limit.mockResolvedValue(null);
});
afterEach(() => vi.unstubAllEnvs());

it('captures only an active invite and binds its signed timestamp to the verified learner', async () => {
  fake.rpc.mockResolvedValueOnce({ data: true, error: null });
  const result = await land(new NextRequest(site + '/invite/' + code), {
    params: Promise.resolve({ code }),
  });
  expect(result.headers.get('location')).toBe(site + '/login');
  expect(result.headers.get('cache-control')).toBe('private, no-store');
  expect(result.headers.get('set-cookie')).toMatch(/HttpOnly/i);
  expect(result.headers.get('set-cookie')).toMatch(/Secure/i);
  const cookie = result.cookies.get(REFERRAL_COOKIE)?.value;
  expect(cookie).toBeTruthy();
  fake.rpc.mockResolvedValueOnce({ data: 'attributed', error: null });
  const reply = await action(clientAction({
    action: 'claim', invitee: 'other-fixture', code: 'b'.repeat(32),
  }, REFERRAL_COOKIE + '=' + cookie));
  expect(await reply.json()).toEqual({ attribution: 'attributed' });
  expect(fake.rpc).toHaveBeenLastCalledWith('devatlas_claim_referral', {
    learner_id: 'fixture-verified-user', link_code: code, captured_at: expect.any(String),
  });
  expect(reply.headers.get('set-cookie')).toContain(REFERRAL_COOKIE + '=;');
});

it('rejects retimed and expired cookies or a revoked link without recording an attribution', async () => {
  const now = Date.now();
  const signed = signedReferralLink(code, now, fixtureKey);
  const retimed = signed.replace(String(now), String(now - 60_000));
  expect(verifyReferralLink(retimed, fixtureKey)).toBeNull();
  expect(verifyReferralLink(signedReferralLink(code, now - 15 * 86_400_000, fixtureKey), fixtureKey)).toBeNull();
  const response = await action(clientAction({ action: 'claim' }, REFERRAL_COOKIE + '=' + retimed));
  expect(await response.json()).toEqual({ attribution: 'invalid_code' });
  expect(fake.rpc).not.toHaveBeenCalled();
  fake.rpc.mockResolvedValueOnce({ data: false, error: null });
  const revoked = await land(new NextRequest(site + '/invite/' + code), { params: Promise.resolve({ code }) });
  expect(revoked.headers.get('location')).toBe(site + '/start');
  expect(revoked.headers.has('set-cookie')).toBe(false);
});

it('does not read or rotate an account selected by the request', async () => {
  fake.rpc.mockResolvedValue({ data: { code, qualified: 6, rewards: [] }, error: null });
  const response = await summary(new Request(site + '/api/referrals?userId=other-fixture'));
  expect(response.status).toBe(200);
  expect(fake.rpc).toHaveBeenLastCalledWith('devatlas_referral_status', {
    account_id: 'fixture-verified-user', rotate: false,
  });
  await action(clientAction({ action: 'rotate', userId: 'other-fixture' }));
  expect(fake.rpc).toHaveBeenLastCalledWith('devatlas_referral_status', {
    account_id: 'fixture-verified-user', rotate: true,
  });
  fake.user.mockResolvedValueOnce(null);
  expect((await summary(new Request(site + '/api/referrals'))).status).toBe(401);
});
