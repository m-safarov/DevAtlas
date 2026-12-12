// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/labs/[slug]/route';
import { MARKET_LABS } from '@/content/labs/marketplace';

const mocks = vi.hoisted(() => ({
  server: vi.fn(),
  user: vi.fn(),
  rpc: vi.fn(),
  from: vi.fn(),
  membership: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({ getSupabaseServerClient: mocks.server }));

const free = MARKET_LABS.find((lab) => lab.plan === 'start')!;
const pro = MARKET_LABS.find((lab) => lab.plan === 'pro')!;
const ultra = MARKET_LABS.find((lab) => lab.plan === 'ultra')!;
const authorization = { Authorization: 'Bearer learner-token' };
const userId = '11111111-1111-4111-8111-111111111111';

function labRequest(slug: string, query = '', headers?: HeadersInit) {
  return GET(new Request(`https://devatlas.test/api/labs/${slug}${query}`, { headers }), {
    params: Promise.resolve({ slug }),
  });
}

function activeMembership(tier: 'pro' | 'expert', expiresAt = '2099-01-01T00:00:00Z') {
  mocks.membership.mockResolvedValue({ data: { tier, expires_at: expiresAt }, error: null });
}

function expectNoSolutions(lessons: unknown[]) {
  for (const lesson of lessons) {
    expect(lesson).not.toHaveProperty('solution');
    expect(lesson).not.toHaveProperty('reference');
  }
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.user.mockResolvedValue({ data: { user: { id: userId } }, error: null });
  mocks.rpc.mockResolvedValue({ data: true, error: null });
  mocks.membership.mockResolvedValue({ data: null, error: null });
  mocks.from.mockReturnValue({
    select: (columns: string) => {
      expect(columns).toBe('tier,expires_at');
      return {
        eq: (column: string, value: string) => {
          expect([column, value]).toEqual(['user_id', userId]);
          return { maybeSingle: mocks.membership };
        },
      };
    },
  });
  mocks.server.mockReturnValue({ auth: { getUser: mocks.user }, rpc: mocks.rpc, from: mocks.from });
});

it('returns localized free lessons without auth, solutions or curriculum-only keys', async () => {
  const response = await labRequest(free.slug, '?locale=tg');
  expect(response.status).toBe(200);
  expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  const data = await response.json();

  expect(data).toEqual({
    slug: free.slug,
    plan: 'start',
    kind: free.kind,
    title: free.title.tg,
    summary: free.summary.tg,
    lessons: free.lessons.map((lesson) => ({
      id: lesson.id,
      title: lesson.title.tg,
      teaching: lesson.teaching.tg,
      task: lesson.task.tg,
      hint: lesson.hint.tg,
      starter: lesson.starter,
      tests: lesson.tests,
    })),
  });
  expectNoSolutions(data.lessons);
  expect(mocks.server).not.toHaveBeenCalled();
});

it('rejects invalid locale and unknown slugs before accessing account services', async () => {
  expect((await labRequest(pro.slug, '?locale=fr', authorization)).status).toBe(400);
  expect((await labRequest('missing-lab', '', authorization)).status).toBe(404);
  expect(mocks.server).not.toHaveBeenCalled();
});

it('requires a verified session and overlooks any client-supplied plan', async () => {
  expect((await labRequest(pro.slug, '?plan=ultra')).status).toBe(401);
  expect((await labRequest(pro.slug, '', { Authorization: 'Basic learner-token' })).status).toBe(
    401,
  );
  mocks.user.mockResolvedValueOnce({ data: { user: null }, error: { status: 401 } });
  expect((await labRequest(pro.slug, '?plan=ultra', authorization)).status).toBe(401);
  expect(mocks.user).toHaveBeenCalledWith('learner-token');
  expect(mocks.membership).not.toHaveBeenCalled();
});

it('rejects an unconfirmed MFA session and a banned privileged account', async () => {
  const privileged = { id: userId, app_metadata: { app_role: 'admin' }, email_confirmed_at: '2026-10-02T00:00:00Z' };
  mocks.user.mockResolvedValue({ data: { user: privileged }, error: null });
  mocks.rpc.mockResolvedValueOnce({ data: false, error: null });
  expect((await labRequest(ultra.slug, '', authorization)).status).toBe(401);
  expect(mocks.rpc).toHaveBeenCalledWith('react_mentor_session_allowed');

  mocks.user.mockResolvedValueOnce({
    data: { user: { ...privileged, banned_until: '2099-01-01T00:00:00Z' } },
    error: null,
  });
  expect((await labRequest(ultra.slug, '', authorization)).status).toBe(401);
  expect(mocks.membership).not.toHaveBeenCalled();
});

it('enforces active plan rank and includes Pro inside Ultra', async () => {
  let result = await labRequest(pro.slug, '?plan=ultra', authorization);
  expect(result.status).toBe(403);
  expect(await result.json()).toEqual({ error: 'membership_required', requiredPlan: 'pro' });

  activeMembership('expert', '2000-01-01T00:00:00Z');
  expect((await labRequest(pro.slug, '', authorization)).status).toBe(403);

  activeMembership('pro');
  result = await labRequest(pro.slug, '?locale=ru', authorization);
  expect(result.status).toBe(200);
  const proData = await result.json();
  expect(proData.title).toBe(pro.title.ru);
  expectNoSolutions(proData.lessons);
  result = await labRequest(ultra.slug, '', authorization);
  expect(result.status).toBe(403);
  expect(await result.json()).toEqual({ error: 'membership_required', requiredPlan: 'ultra' });

  activeMembership('expert');
  expect((await labRequest(pro.slug, '', authorization)).status).toBe(200);
  result = await labRequest(ultra.slug, '', authorization);
  expect(result.status).toBe(200);
  const ultraData = await result.json();
  expect(ultraData.title).toBe(ultra.title.en);
  expectNoSolutions(ultraData.lessons);
  expect(mocks.server).toHaveBeenCalledWith('Bearer learner-token');
  expect(mocks.from).toHaveBeenCalledWith('react_mentor_effective_memberships');
});

it('admits a verified owner without a membership record', async () => {
  mocks.user.mockResolvedValueOnce({
    data: { user: { id: userId, app_metadata: { app_owner: true }, email_confirmed_at: '2026-10-02T00:00:00Z' } },
    error: null,
  });
  expect((await labRequest(ultra.slug, '', authorization)).status).toBe(200);
  expect(mocks.rpc).toHaveBeenCalledWith('react_mentor_session_allowed');
  expect(mocks.membership).not.toHaveBeenCalled();
});

it('reports missing configuration and auth, session or billing outages as unavailable', async () => {
  mocks.server.mockReturnValueOnce(null);
  expect((await labRequest(pro.slug, '', authorization)).status).toBe(503);
  mocks.user.mockResolvedValueOnce({ data: { user: null }, error: { status: 502 } });
  expect((await labRequest(pro.slug, '', authorization)).status).toBe(503);
  mocks.rpc.mockResolvedValueOnce({ data: null, error: { message: 'Unavailable' } });
  expect((await labRequest(pro.slug, '', authorization)).status).toBe(503);
  mocks.membership.mockResolvedValueOnce({ data: null, error: { message: 'Unavailable' } });
  const response = await labRequest(pro.slug, '', authorization);
  expect(response.status).toBe(503);
  expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  expect(await response.json()).toEqual({ error: 'service_unavailable' });
});
