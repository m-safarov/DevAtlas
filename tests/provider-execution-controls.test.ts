// @vitest-environment node
import type { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  limit: vi.fn(),
  plan: vi.fn(),
  moderate: vi.fn(),
  reserve: vi.fn(),
  fetch: vi.fn(),
}));
vi.mock('@/lib/account/require-user', () => ({ authenticatedUser: mocks.user }));
vi.mock('@/lib/security/submission-limit', () => ({ checkSubmissionLimit: mocks.limit }));
vi.mock('@/lib/practice/plan-access', () => ({ featurePlanAccess: mocks.plan }));
vi.mock('@/lib/tutor/strikes', () => ({ getModerationStatus: mocks.moderate }));
vi.mock('@/lib/tutor/quota', () => ({ reserveVoiceBudget: mocks.reserve }));

import { POST as run } from '@/app/api/code-runner/route';
import { POST as speak } from '@/app/api/voice/speak/route';

function request(path: string, body: unknown) {
  return new Request('https://devatlas.example.test' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal('fetch', mocks.fetch);
  vi.stubEnv('CODE_RUNNER_API_URL', 'https://runner.example.test/execute');
  vi.stubEnv('CODE_RUNNER_API_KEY', 'test-runner-key');
  vi.stubEnv('GEMINI_VOICE_API_KEY', 'test-voice-key');
  vi.stubEnv('AI_VOICE_PRIMARY_KEY', '');
  vi.stubEnv('AI_VOICE_SECONDARY_KEY', '');
  mocks.user.mockResolvedValue({ id: 'learner' });
  mocks.plan.mockResolvedValue({ denial: null, userId: 'learner', isPrivileged: false });
  mocks.moderate.mockResolvedValue({ blocked: false });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('remote runner controls', () => {
  const runRequest = () => request('/api/code-runner', { language: 'python', code: 'print(5)' });

  it('requires a verified account before forwarding approved learner code', async () => {
    mocks.user.mockResolvedValueOnce(null);
    expect((await run(runRequest())).status).toBe(401);
    mocks.user.mockResolvedValueOnce({ id: 'guest', is_anonymous: true });
    expect((await run(runRequest())).status).toBe(401);
    expect(mocks.limit).not.toHaveBeenCalled();
    mocks.limit.mockResolvedValueOnce(Response.json({ error: 'rate_limited' }, { status: 429 }));
    expect((await run(runRequest())).status).toBe(429);
    expect(mocks.limit).toHaveBeenCalledWith(expect.any(Request), 'runner', 'learner');
    expect(mocks.fetch).not.toHaveBeenCalled();

    mocks.fetch.mockResolvedValueOnce(Response.json({ run: { stdout: '5\n', stderr: '', code: 0 } }));
    const result = await run(runRequest());
    expect(await result.json()).toEqual({ ok: true, stdout: '5\n', stderr: '', exitCode: 0 });
    expect(mocks.fetch).toHaveBeenCalledWith('https://runner.example.test/execute', expect.objectContaining({
      redirect: 'error',
      headers: expect.objectContaining({ Authorization: 'Bearer test-runner-key' }),
    }));
  });

  it('stops overlarge upstream output and releases the account slot', async () => {
    mocks.fetch.mockResolvedValueOnce(Response.json({ run: { stdout: 'x'.repeat(257_000) } }));
    expect((await run(runRequest())).status).toBe(502);

    mocks.fetch.mockResolvedValueOnce(Response.json({ compile: { stderr: 'Compilation failed', code: 2 } }));
    const result = await run(runRequest());
    expect(await result.json()).toEqual({ ok: true, stdout: '', stderr: 'Compilation failed', exitCode: 2 });
  });

  it('allows only one running job per account on the instance', async () => {
    let respond!: (value: Response) => void;
    mocks.fetch.mockImplementationOnce(() => new Promise<Response>((resolve) => { respond = resolve; }));
    const active = run(runRequest());
    await vi.waitFor(() => expect(mocks.fetch).toHaveBeenCalledTimes(1));
    expect((await run(runRequest())).status).toBe(429);
    respond(Response.json({ run: { stdout: '5\n', stderr: '', code: 0 } }));
    expect((await active).status).toBe(200);
  });
});

describe('paid voice controls', () => {
  const voiceRequest = () => request('/api/voice/speak', { text: 'Hello learner', language: 'en' }) as NextRequest;

  it('requires an accepted durable reservation even for a privileged account', async () => {
    mocks.plan.mockResolvedValueOnce({ denial: null, userId: 'owner', isPrivileged: true });
    mocks.reserve.mockResolvedValueOnce({ allowed: false, error: 'ai_budget_exhausted', status: 429 });
    expect((await speak(voiceRequest())).status).toBe(429);
    expect(mocks.reserve).toHaveBeenCalledWith('owner');
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it('honors the moderation block before allocating voice quota', async () => {
    mocks.moderate.mockResolvedValueOnce({ blocked: true });
    expect((await speak(voiceRequest())).status).toBe(403);
    expect(mocks.reserve).not.toHaveBeenCalled();
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it('converts a valid provider PCM result to downloadable audio', async () => {
    mocks.reserve.mockResolvedValueOnce({ allowed: true });
    mocks.fetch.mockResolvedValueOnce(Response.json({
      candidates: [{ content: { parts: [{ inlineData: {
        mimeType: 'audio/L16;codec=pcm;rate=24000',
        data: Buffer.from([0, 0]).toString('base64'),
      } }] } }],
    }));
    const result = await speak(voiceRequest());
    expect(result.status).toBe(200);
    expect(result.headers.get('content-type')).toBe('audio/wav');
    expect(Buffer.from(await result.arrayBuffer()).subarray(0, 4).toString()).toBe('RIFF');
  });
});
