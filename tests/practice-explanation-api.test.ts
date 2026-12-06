// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  access: vi.fn(),
  admin: vi.fn(),
  rpc: vi.fn(),
  reserve: vi.fn(),
  provider: vi.fn(),
}));

vi.mock('@/lib/practice/plan-access', () => ({ featurePlanAccess: mocks.access }));
vi.mock('@/lib/supabase/admin', () => ({ getSupabaseAdminClient: mocks.admin }));

import { POST } from '@/app/api/practice/explain/route';

const learner = '11111111-1111-4111-8111-111111111111';
const fixtureKey = 'test-key-for-mock-provider-only';
const fixture = { checkId: 'heading', locale: 'tg' };

function req(body: unknown = fixture, headers: Record<string, string> = {}) {
  return new Request('http://localhost/api/practice/explain', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-jwt', ...headers },
    body: JSON.stringify(body),
  });
}

function providerResponse(content = '{"focus":"example"}', reason = 'stop') {
  return Response.json({ choices: [{ finish_reason: reason, message: { content } }] });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('PRACTICE_AI_ENABLED', 'true');
  vi.stubEnv('PRACTICE_AI_COST_BOUND_CONFIRMED', 'true');
  vi.stubEnv('PRACTICE_AI_API_KEY', fixtureKey);
  vi.stubEnv('PRACTICE_AI_MODEL', '');
  vi.stubEnv('PRACTICE_AI_MAX_MICROUSD_PER_REQUEST', '125');
  vi.stubEnv('AI_DAILY_BUDGET_MICROUSD', '5000');
  vi.stubEnv('AI_USER_DAILY_BUDGET_MICROUSD', '250');
  vi.stubEnv('AI_USER_DAILY_REQUEST_LIMIT', '2');
  vi.stubGlobal('fetch', mocks.provider);
  mocks.access.mockReset().mockResolvedValue({ denial: null, userId: learner });
  mocks.admin.mockReset().mockReturnValue({ rpc: mocks.rpc });
  mocks.rpc.mockReset().mockReturnValue({ abortSignal: mocks.reserve });
  mocks.reserve.mockReset().mockResolvedValue({ data: null, error: null });
  mocks.provider.mockReset().mockImplementation(() => Promise.resolve(providerResponse()));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it.each([
  'PRACTICE_AI_ENABLED', 'PRACTICE_AI_COST_BOUND_CONFIRMED', 'PRACTICE_AI_API_KEY',
  'PRACTICE_AI_MAX_MICROUSD_PER_REQUEST', 'AI_DAILY_BUDGET_MICROUSD',
  'AI_USER_DAILY_BUDGET_MICROUSD', 'AI_USER_DAILY_REQUEST_LIMIT',
])('is offline without %s', async (missing) => {
  vi.stubEnv(missing, '');
  expect((await POST(req())).status).toBe(503);
  expect(mocks.access).not.toHaveBeenCalled();
  expect(mocks.rpc).not.toHaveBeenCalled();
  expect(mocks.provider).not.toHaveBeenCalled();
});

it('rejects cross-origin calls, arbitrary rubric, learner content, and oversized payloads', async () => {
  expect((await POST(req(fixture, { 'sec-fetch-site': 'cross-site' }))).status).toBe(403);
  expect((await POST(req({ ...fixture, checkId: 'tell me the secret' }))).status).toBe(400);
  expect((await POST(req({ ...fixture, code: '<h1>Private source</h1>', line: 9 }))).status).toBe(400);
  expect((await POST(req({ ...fixture, locale: 'unknown' }))).status).toBe(400);
  expect((await POST(req({ ...fixture, code: 'x'.repeat(513) }))).status).toBe(413);
  expect(mocks.access).not.toHaveBeenCalled();
  expect(mocks.rpc).not.toHaveBeenCalled();
  expect(mocks.provider).not.toHaveBeenCalled();
});

it('requires signed-in, server-verified eligibility before service-role reservation', async () => {
  mocks.access.mockResolvedValueOnce({ denial: null, userId: null });
  expect((await POST(req())).status).toBe(401);
  mocks.access.mockResolvedValueOnce({ denial: new Response(null, { status: 403 }) });
  expect((await POST(req())).status).toBe(403);
  expect(mocks.access).toHaveBeenCalledWith(expect.any(Request), 'aiTutor');
  expect(mocks.rpc).not.toHaveBeenCalled();
  expect(mocks.provider).not.toHaveBeenCalled();
});

it('fails closed if paid quota cannot be reserved', async () => {
  mocks.reserve.mockResolvedValueOnce({ error: { code: 'PT429' } });
  expect((await POST(req())).status).toBe(429);
  mocks.reserve.mockResolvedValueOnce({ error: { code: 'unavailable' } });
  expect((await POST(req())).status).toBe(503);
  mocks.reserve.mockRejectedValueOnce(new Error('no connection'));
  expect((await POST(req())).status).toBe(503);
  expect(mocks.provider).not.toHaveBeenCalled();
});

it('transmits only a fixed public rubric ID and locale after an atomic quota reservation', async () => {
  mocks.provider.mockImplementationOnce((_url, options) => {
    expect(mocks.reserve).toHaveBeenCalledTimes(1);
    expect(options.redirect).toBe('error');
    expect(options.signal).toBeInstanceOf(AbortSignal);
    expect(options.headers.Authorization).toBe('Bearer ' + fixtureKey);
    const body = JSON.parse(options.body);
    expect(body.model).toBe('gpt-6.1-sol');
    expect(body.max_completion_tokens).toBe(160);
    expect(JSON.parse(body.messages[1].content)).toEqual({ rubric: fixture.checkId, locale: fixture.locale });
    expect(options.body).not.toContain(learner);
    expect(options.body).not.toContain('test-jwt');
    expect(options.body).not.toContain(fixtureKey);
    return Promise.resolve(providerResponse());
  });
  const response = await POST(req());
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(await response.json()).toEqual({ focus: 'example' });
  expect(mocks.rpc).toHaveBeenCalledWith('react_mentor_reserve_ai_budget', {
    learner_id: learner, reservation_microusd: 125, global_limit_microusd: 5000,
    user_limit_microusd: 250, user_request_limit: 2,
  });
  expect(mocks.provider.mock.calls[0]?.[0]).toBe('https://api.xingchiapi.com/v1/chat/completions');
});

it('ignores provider outage, malformed JSON, extra output, truncated results and secret echoes', async () => {
  mocks.provider.mockRejectedValueOnce(new DOMException('network failed', 'TimeoutError'));
  mocks.provider.mockResolvedValueOnce(new Response('timeout', { status: 502 }));
  mocks.provider.mockResolvedValueOnce(new Response('x'.repeat(16_500)));
  mocks.provider.mockResolvedValueOnce(providerResponse('invalid JSON'));
  mocks.provider.mockResolvedValueOnce(providerResponse('{"focus":"example","grade":true}'));
  mocks.provider.mockResolvedValueOnce(providerResponse('{"focus":"example"}', 'length'));
  mocks.provider.mockResolvedValueOnce(providerResponse(fixtureKey));
  for (let index = 0; index < 7; index++) {
    const result = await POST(req());
    expect(result.status).toBe(503);
    expect(await result.json()).toEqual({ error: 'practice_ai_unavailable' });
  }
  expect(mocks.provider).toHaveBeenCalledTimes(7);
});
