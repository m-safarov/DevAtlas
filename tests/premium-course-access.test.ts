// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CourseAccessTier } from '@/lib/courses/access';
const mocks = vi.hoisted(() => ({ authenticatedUser: vi.fn(), serverClient: vi.fn(), load: vi.fn() }));
vi.mock('@/lib/account/require-user', () => ({ authenticatedUser: mocks.authenticatedUser }));
vi.mock('@/lib/supabase/server', () => ({ getSupabaseServerClient: mocks.serverClient }));
vi.mock('@/lib/courses/content', () => ({ loadCourseContent: mocks.load }));

// Every course is free now. The membership guard stays and is still tested, so these ids
// are pretended to be members-only here.
vi.mock('@/lib/courses/access', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/courses/access')>();
  const members: Record<string, 'pro' | 'expert'> = {
    'javascript-pro': 'pro',
    'backend-pro': 'pro',
    'ux-pro': 'pro',
    'business-pro': 'pro',
    'architecture-expert': 'expert',
  };
  return { ...actual, courseAccessTier: (id: string) => members[id] ?? actual.courseAccessTier(id) };
});
import { courseAccessTier, hasCourseAccess } from '@/lib/courses/access';
import { GET } from '@/app/api/courses/[courseId]/route';

const secretContent = { lessons: [{ title: 'PREMIUM_PRIVATE_LESSON', solution: 'PREMIUM_PRIVATE_SOLUTION' }] };
const lessonDelivery = { lessons: [{ ...secretContent.lessons[0], practiceAvailable: false }] };
function request(courseId: string, authorization?: string, extra: HeadersInit = {}, includePractice = false) {
  return GET(new Request(`https://example.test/api/courses/${courseId}${includePractice ? '?practice=1' : ''}`, {
    headers: { ...(authorization ? { authorization } : {}), ...extra },
  }), { params: Promise.resolve({ courseId }) });
}
function membership(data: unknown, error: unknown = null) {
  const maybeSingle = vi.fn().mockResolvedValue({ data, error });
  const eq = vi.fn().mockReturnValue({ maybeSingle });
  const select = vi.fn().mockReturnValue({ eq });
  const from = vi.fn().mockReturnValue({ select });
  mocks.serverClient.mockReturnValue({ from });
  return { from, select, eq, maybeSingle };
}
async function expectDenied(response: Response, status: number, body: unknown) {
  expect(response.status).toBe(status);
  expect(response.headers.get('cache-control')).toBe('private, no-store');
  const text = await response.text();
  expect(JSON.parse(text)).toEqual(body);
  expect(text).not.toMatch(/PREMIUM_PRIVATE|lessons|solution|practice|starterCode/);
  expect(mocks.load).not.toHaveBeenCalled();
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.authenticatedUser.mockResolvedValue({ id: 'server-verified-user' });
  mocks.load.mockResolvedValue(secretContent);
});

describe('catalog access and tier hierarchy', () => {
  it('uses explicit test tiers for the protected course cases', () => {
    for (const id of ['html', 'python', 'backend', 'react', 'ux-design', 'business-foundations']) expect(courseAccessTier(id)).toBe('starter');
    for (const id of ['javascript-pro', 'backend-pro', 'ux-pro', 'business-pro']) expect(courseAccessTier(id)).toBe('pro');
    expect(courseAccessTier('architecture-expert')).toBe('expert');
    expect(courseAccessTier('unknown')).toBeNull();
  });
  it('Expert includes Pro while Pro cannot access Expert and Starter cannot access either', () => {
    const tiers: CourseAccessTier[] = ['starter', 'pro', 'expert'];
    const expected = [[true, false, false], [true, true, false], [true, true, true]];
    tiers.forEach((member, index) => tiers.forEach((required, other) => expect(hasCourseAccess(member, required)).toBe(expected[index][other])));
  });
});

describe('premium course API authorization before content loading', () => {
  it('leaves existing Starter content public without authentication or membership queries', async () => {
    const response = await request('html');
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('public, max-age=60');
    expect(mocks.authenticatedUser).not.toHaveBeenCalled();
    expect(mocks.serverClient).not.toHaveBeenCalled();
    expect(mocks.load).toHaveBeenCalledWith('html', { allowBundledFallback: true });
  });
  it.each([
    ['guest', undefined],
    ['new Start', 'Bearer synthetic-new-start'],
    ['existing Start', 'Bearer synthetic-existing-start'],
    ['Pro', 'Bearer synthetic-pro'],
    ['Ultra', 'Bearer synthetic-ultra'],
  ])('keeps the HTML course open for %s when billing is unavailable', async (_account, bearer) => {
    mocks.serverClient.mockImplementation(() => { throw new Error('Billing is down'); });
    const response = await request('html', bearer);
    expect(response.status).toBe(200);
    expect(mocks.authenticatedUser).not.toHaveBeenCalled();
    expect(mocks.serverClient).not.toHaveBeenCalled();
  });
  it('denies every premium course without bearer authentication and sends no private body', async () => {
    for (const course of ['javascript-pro', 'backend-pro', 'architecture-expert', 'ux-pro', 'business-pro']) {
      await expectDenied(await request(course), 401, { error: 'authentication_required' });
      await expectDenied(await request(course, undefined, {}, true), 401, { error: 'authentication_required' });
    }
    expect(mocks.authenticatedUser).not.toHaveBeenCalled();
  });
  it('does not trust cookies, plan headers, malformed prefixes or whitespace tokens', async () => {
    for (const header of [undefined, 'Basic fake', 'bearer fake', 'Bearer ']) {
      await expectDenied(await request('javascript-pro', header, { cookie: 'tier=expert; session=fake', 'x-membership-tier': 'expert' }), 401, { error: 'authentication_required' });
    }
    expect(mocks.authenticatedUser).not.toHaveBeenCalled();
  });
  it('requires the server-verified identity rather than a bearer prefix alone', async () => {
    mocks.authenticatedUser.mockResolvedValue(null);
    await expectDenied(await request('javascript-pro', 'Bearer forged-token'), 401, { error: 'authentication_required' });
    expect(mocks.serverClient).not.toHaveBeenCalled();
  });
  it.each([{ app_owner: true }, { app_role: 'admin' }])(
    'allows trusted staff access without a paid membership query (%o)',
    async (app_metadata) => {
      mocks.authenticatedUser.mockResolvedValue({ id: 'staff', app_metadata, email_confirmed_at: '2026-10-02T00:00:00Z' });
      const response = await request('architecture-expert', 'Bearer verified-token');
      expect(response.status).toBe(200);
      expect(response.headers.get('cache-control')).toBe('private, no-store');
      expect(mocks.serverClient).not.toHaveBeenCalled();
    },
  );
  it('does not grant staff course access to an unconfirmed account', async () => {
    mocks.authenticatedUser.mockResolvedValue({
      id: 'unconfirmed', app_metadata: { app_owner: true }, email_confirmed_at: null,
    });
    const db = membership(null);
    await expectDenied(await request('architecture-expert', 'Bearer verified-token'), 403, {
      error: 'membership_required', requiredTier: 'expert',
    });
    expect(db.eq).toHaveBeenCalledWith('user_id', 'unconfirmed');
  });
  it('queries own membership with caller JWT and denies nonexistent, expired and invalid memberships', async () => {
    for (const row of [null, { tier: 'pro', expires_at: '2001-01-01' }, { tier: 'expert', expires_at: 'invalid' }, { tier: 'admin', expires_at: '2099-01-01' }]) {
      const db = membership(row);
      await expectDenied(await request('javascript-pro', 'Bearer verified-token'), 403, { error: 'membership_required', requiredTier: 'pro' });
      expect(mocks.serverClient).toHaveBeenLastCalledWith('Bearer verified-token');
      expect(db.eq).toHaveBeenCalledWith('user_id', 'server-verified-user');
    }
  });
  it('fails closed with 503 when membership storage is missing, errors or throws', async () => {
    mocks.serverClient.mockReturnValue(null);
    await expectDenied(await request('javascript-pro', 'Bearer verified-token'), 503, { error: 'service_unavailable' });
    membership(null, { message: 'internal_database_secret', code: '42P01' });
    await expectDenied(await request('javascript-pro', 'Bearer verified-token'), 503, { error: 'service_unavailable' });
    mocks.serverClient.mockImplementation(() => { throw new Error('internal_database_secret'); });
    await expectDenied(await request('javascript-pro', 'Bearer verified-token'), 503, { error: 'service_unavailable' });
  });
  it('allows Pro content for Pro, but never loads Expert content for Pro', async () => {
    membership({ tier: 'pro', expires_at: '2099-01-01' });
    const allowed = await request('javascript-pro', 'Bearer verified-token');
    expect(allowed.status).toBe(200);
    expect(allowed.headers.get('cache-control')).toBe('private, no-store');
    expect(await allowed.json()).toEqual(lessonDelivery);
    mocks.load.mockClear();
    await expectDenied(await request('architecture-expert', 'Bearer verified-token'), 403, { error: 'membership_required', requiredTier: 'expert' });
  });
  it('allows Expert members to load both Pro and Expert with private no-store responses', async () => {
    membership({ tier: 'expert', expires_at: '2099-01-01' });
    for (const course of ['javascript-pro', 'architecture-expert']) {
      const response = await request(course, 'Bearer verified-token');
      expect(response.status).toBe(200);
      expect(response.headers.get('cache-control')).toBe('private, no-store');
      expect(await response.json()).toEqual(lessonDelivery);
    }
  });
  it('rejects unknown paths without loading any source', async () => {
    expect((await request('unknown-pro')).status).toBe(404);
    expect((await request('../javascript-pro')).status).toBe(404);
    expect(mocks.load).not.toHaveBeenCalled();
  });
});
