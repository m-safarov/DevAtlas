// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { POST as tutor } from '@/app/api/tutor/route';
import { POST as speech } from '@/app/api/voice/speak/route';

const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  membership: vi.fn(),
  reserve: vi.fn(),
  audio: vi.fn(),
  fetch: vi.fn(),
}));
vi.mock('@/lib/account/require-user', () => ({ authenticatedUser: mocks.user }));
vi.mock('@/lib/supabase/server', () => ({ getSupabaseServerClient: () => ({}) }));
vi.mock('@/lib/billing/entitlements', () => ({ serverMembership: mocks.membership }));
vi.mock('@/lib/tutor/quota', () => ({
  TUTOR_MAX_OUTPUT_TOKENS: 640,
  reserveTutorBudget: mocks.reserve,
  reserveVoiceBudget: mocks.audio,
}));

const confirmed = { id: 'staff', email_confirmed_at: '2026-10-12T00:00:00.000Z' };
const owner = { app_owner: true };
const eventId = '57059699-bbc4-4679-b831-d80ad98de219';
const denied = { allowed: false, status: 429, error: 'ai_budget_exhausted' };

function request(body: object, path = 'tutor') {
  return new Request('https://devatlas.example.test/api/' + path, {
    method: 'POST',
    headers: { Authorization: 'Bearer test-fixture', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}
function ask(channel: 'chat' | 'voice', extra: object = {}) {
  return tutor(request({
    eventId,
    action: 'ask',
    channel,
    interaction: 'conversation',
    userText: 'Hello!',
    language: 'en',
    ...extra,
  }));
}
function play() {
  return speech(request({ eventId, text: 'Hello!', language: 'en', owner: true }, 'voice/speak'));
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal('fetch', mocks.fetch);
  vi.stubEnv('AI_TUTOR_ENABLED', 'true');
  vi.stubEnv('AI_TUTOR_PROVIDER', '');
  vi.stubEnv('AI_CHAT_PRIMARY_PROVIDER', 'bansos');
  vi.stubEnv('AI_CHAT_PRIMARY_MODEL', 'chat-fixture-model');
  vi.stubEnv('AI_CHAT_PRIMARY_KEY', 'chat-key-fixture');
  vi.stubEnv('AI_VOICE_PRIMARY_KEY', 'voice-key-fixture');
  vi.stubEnv('AI_TUTOR_WEB_SEARCH', 'false');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'public-example');
  mocks.user.mockResolvedValue({ ...confirmed, app_metadata: owner });
  mocks.membership.mockResolvedValue({ available: true, tier: 'starter' });
  mocks.reserve.mockResolvedValue(denied);
  mocks.audio.mockResolvedValue(denied);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it.each([
  [{ app_owner: true }, true],
  [{ app_role: 'admin' }, false],
] as const)('checks the same verified %o identity for all three paid paths', async (app_metadata, isOwner) => {
  mocks.user.mockResolvedValue({ ...confirmed, app_metadata });
  for (const channel of ['chat', 'voice'] as const) {
    const response = await ask(channel, { owner: true, userId: 'not-the-actor' });
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ error: 'ai_budget_exhausted' });
    expect(mocks.reserve).toHaveBeenLastCalledWith(
      confirmed.id,
      expect.any(Array),
      expect.objectContaining({ channel, turnId: eventId, owner: isOwner }),
    );
  }
  expect((await play()).status).toBe(429);
  expect(mocks.audio).toHaveBeenCalledWith(confirmed.id, {
    owner: isOwner, speech: true, turnId: eventId,
  });
  expect(mocks.membership).not.toHaveBeenCalled();
  expect(mocks.fetch).not.toHaveBeenCalled();
});

it.each([
  { id: 'unconfirmed', app_metadata: owner },
  { ...confirmed, app_metadata: owner, is_anonymous: true },
  { ...confirmed, user_metadata: owner },
])('does not grant staff access to an unverified role on $id', async (user) => {
  mocks.user.mockResolvedValue(user);
  expect((await ask('chat', { owner: true })).status).toBe(403);
  expect((await ask('voice', { owner: true })).status).toBe(403);
  expect((await play()).status).toBe(403);
  expect(mocks.reserve).not.toHaveBeenCalled();
  expect(mocks.audio).not.toHaveBeenCalled();
  expect(mocks.fetch).not.toHaveBeenCalled();
});

it('keeps configured conversations live, using dedicated keys, and serves explicit references for free', async () => {
  const reference = await ask('chat', { interaction: 'reference' });
  expect(await reference.json()).toMatchObject({ mode: 'local', usage: { totalTokens: 0 } });
  expect(mocks.reserve).not.toHaveBeenCalled();
  expect(mocks.fetch).not.toHaveBeenCalled();
  mocks.reserve.mockResolvedValue({ allowed: true });
  mocks.fetch
    .mockResolvedValueOnce(Response.json({ choices: [{ message: { content: 'Chat answer' } }] }))
    .mockResolvedValueOnce(Response.json({
      candidates: [{ content: { parts: [{ text: 'Spoken answer' }] } }],
    }));
  const chat = await ask('chat');
  const voice = await ask('voice');
  expect(await chat.json()).toMatchObject({ mode: 'online', reply: 'Chat answer' });
  expect(await voice.json()).toMatchObject({ mode: 'online', reply: 'Spoken answer' });
  expect(mocks.fetch).toHaveBeenCalledTimes(2);
  const [[, sentChat], [, sentVoice]] = mocks.fetch.mock.calls;
  expect(sentChat.headers.Authorization).toBe('Bearer chat-key-fixture');
  expect(sentChat.headers).not.toHaveProperty('x-goog-api-key');
  expect(sentVoice.headers['x-goog-api-key']).toBe('voice-key-fixture');
  expect(sentVoice.headers).not.toHaveProperty('Authorization');
  expect(sentVoice.body).toContain('Speak naturally');
  for (const sent of [sentChat, sentVoice]) {
    expect(sent.body).toContain('site administration');
    expect(sent.body).not.toContain('key-fixture');
    expect(sent.body).not.toContain(confirmed.id);
  }
});
