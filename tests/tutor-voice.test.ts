// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/voice/speak/route';

const mocks = vi.hoisted(() => ({
  access: vi.fn(),
  moderation: vi.fn(),
  budget: vi.fn(),
}));
vi.mock('@/lib/practice/plan-access', () => ({ featurePlanAccess: mocks.access }));
vi.mock('@/lib/tutor/strikes', () => ({ getModerationStatus: mocks.moderation }));
vi.mock('@/lib/tutor/quota', () => ({ reserveVoiceBudget: mocks.budget }));

const socketList: VoiceSocket[] = [];
class VoiceSocket {
  static readonly CLOSING = 2;
  readyState = 1;
  binaryType = '';
  sent: string[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onclose: ((event: { code: number }) => void) | null = null;
  close = vi.fn(() => {
    this.readyState = 3;
  });
  constructor(readonly url: URL) {
    socketList.push(this);
  }
  send(body: string) {
    this.sent.push(body);
  }
  receive(message: unknown, binary = false) {
    const text = JSON.stringify(message);
    this.onmessage?.({ data: binary ? new TextEncoder().encode(text).buffer : text });
  }
}
const fetchMock = vi.fn<typeof fetch>();
const eventId = 'bd229ee9-4ed0-4ef9-90cc-e701385e0f6a';
const body = { text: '**Салом** ба шумо!', language: 'tg', eventId };
const token = () => Response.json({ name: 'auth_tokens/once-only' });
const frame = (data: number[], mimeType = 'audio/pcm;rate=24000') => ({
  parts: [{ inlineData: { data: Buffer.from(data).toString('base64'), mimeType } }],
});
const send = (payload: unknown = body, signal?: AbortSignal) =>
  POST(
    new Request('https://devatlas.example.test/api/voice/speak', {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: { 'Content-Type': 'application/json' },
      signal,
    }),
  );

async function waitForSocket() {
  await vi.waitFor(() => expect(socketList).toHaveLength(1), { interval: 5 });
  const socket = socketList[0];
  socket.onopen?.();
  socket.receive({ setupComplete: {} });
  return socket;
}

beforeEach(() => {
  vi.resetAllMocks();
  socketList.length = 0;
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('WebSocket', VoiceSocket);
  vi.stubEnv('GEMINI_API_KEY', 'unrelated-chat');
  vi.stubEnv('GEMINI_VOICE_API_KEY', '');
  vi.stubEnv('AI_VOICE_PRIMARY_KEY', 'voice-primary-fixture');
  vi.stubEnv('AI_VOICE_SECONDARY_KEY', 'voice-secondary-fixture');
  vi.stubEnv('AI_VOICE_PRIMARY_QUOTA_GROUP', '');
  vi.stubEnv('AI_VOICE_SECONDARY_QUOTA_GROUP', '');
  mocks.access.mockResolvedValue({
    userId: 'learner',
    isPrivileged: false,
    isOwner: false,
    denial: null,
  });
  mocks.moderation.mockResolvedValue({ blocked: false });
  mocks.budget.mockResolvedValue({ allowed: true });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('voice request authorization', () => {
  it('rejects unauthenticated accounts before checking provider capacity', async () => {
    mocks.access.mockResolvedValueOnce({ userId: null, denial: null });
    expect((await send()).status).toBe(401);
    mocks.access.mockResolvedValueOnce({
      denial: Response.json({ error: 'plan_required' }, { status: 403 }),
    });
    expect((await send()).status).toBe(403);
    expect(mocks.budget).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('does not borrow an unrelated chat key for speech playback', async () => {
    vi.stubEnv('AI_VOICE_PRIMARY_KEY', '');
    vi.stubEnv('AI_VOICE_SECONDARY_KEY', '');
    expect((await send()).status).toBe(503);
    expect(mocks.budget).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('stops malformed or aborted turns and empty spoken content before budget reservation', async () => {
    expect((await send({ ...body, eventId: 'bad' })).status).toBe(400);
    expect((await send({ ...body, text: 'https://example.com' })).status).toBe(400);
    expect((await send({ ...body, text: 'x'.repeat(4100) })).status).toBe(413);
    expect((await send(body, AbortSignal.abort())).status).toBe(408);
    expect(mocks.budget).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reserves a verified owner turn and honors even an owner budget denial', async () => {
    mocks.access.mockResolvedValueOnce({
      userId: 'owner',
      isPrivileged: true,
      isOwner: true,
      denial: null,
    });
    mocks.budget.mockResolvedValueOnce({
      allowed: false,
      status: 429,
      error: 'ai_budget_exhausted',
    });
    const response = await send();
    expect(response.status).toBe(429);
    expect(mocks.moderation).not.toHaveBeenCalled();
    expect(mocks.budget).toHaveBeenCalledWith('owner', {
      owner: true,
      speech: true,
      turnId: eventId,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('keeps a verified owner’s standalone command under the site cap without a paired answer', async () => {
    mocks.access.mockResolvedValueOnce({
      userId: 'owner',
      isPrivileged: true,
      isOwner: true,
      denial: null,
    });
    mocks.budget.mockResolvedValueOnce({
      allowed: false,
      status: 429,
      error: 'ai_budget_exhausted',
    });
    const result = await send({ text: 'Opening courses', language: 'en' });
    expect(result.status).toBe(429);
    expect(mocks.budget).toHaveBeenCalledWith('owner', expect.objectContaining({
      owner: true,
      speech: true,
    }));
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('Gemini voice synthesis', () => {
  it('requests one constrained session and returns only a complete mono PCM turn as WAV', async () => {
    fetchMock.mockResolvedValueOnce(token());
    const response = send({ ...body, owner: true });
    const socket = await waitForSocket();
    expect(mocks.budget).toHaveBeenCalledWith('learner', {
      owner: false,
      speech: true,
      turnId: eventId,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/auth_tokens');
    expect(init).toMatchObject({
      cache: 'no-store',
      redirect: 'error',
      method: 'POST',
      headers: { 'x-goog-api-key': 'voice-primary-fixture' },
    });
    const request = JSON.parse(String(init?.body));
    expect(request).toMatchObject({
      uses: 1,
      bidiGenerateContentSetup: {
        model: 'models/gemini-4-live',
        generationConfig: { responseModalities: ['AUDIO'], maxOutputTokens: 400 },
      },
    });
    expect(Date.parse(request.expireTime) - Date.parse(request.newSessionExpireTime)).toBe(60_000);
    expect(init?.body).not.toContain('fixture');
    expect(socket.url.protocol).toBe('wss:');
    expect(socket.url.hostname).toBe('generativelanguage.googleapis.com');
    expect(socket.url.pathname).toContain('BidiGenerateContentConstrained');
    expect(socket.url.searchParams.get('access_token')).toBe('auth_tokens/once-only');
    expect(socket.url.href).not.toContain('fixture');
    expect(socket.binaryType).toBe('arraybuffer');
    expect(socket.sent.map((message) => JSON.parse(message))).toEqual([
      { setup: request.bidiGenerateContentSetup },
      { realtimeInput: { text: 'Салом ба шумо!' } },
    ]);
    socket.receive({ serverContent: { modelTurn: frame([1, 2]) } }, true);
    socket.receive({ serverContent: { modelTurn: frame([3, 4]), turnComplete: true } });
    const result = await response;
    expect(result.status).toBe(200);
    expect(result.headers.get('content-type')).toBe('audio/wav');
    expect(result.headers.get('cache-control')).toBe('private, no-store');
    const wav = Buffer.from(await result.arrayBuffer());
    expect(wav.readUInt32LE(24)).toBe(24_000);
    expect(wav.readUInt32LE(40)).toBe(4);
    expect([...wav.subarray(44)]).toEqual([1, 2, 3, 4]);
    expect(socket.close).toHaveBeenCalledTimes(1);
    expect(socket.onmessage).toBeNull();
  });

  it('permits one fallback before dispatch only for separately configured quotas', async () => {
    vi.stubEnv('AI_VOICE_PRIMARY_QUOTA_GROUP', 'primary');
    vi.stubEnv('AI_VOICE_SECONDARY_QUOTA_GROUP', 'independent');
    fetchMock
      .mockResolvedValueOnce(new Response('busy', { status: 503 }))
      .mockResolvedValueOnce(token());
    const response = send();
    const socket = await waitForSocket();
    socket.receive({ serverContent: { modelTurn: frame([4, 5]), turnComplete: true } });
    expect((await response).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][1]?.headers).toHaveProperty(
      'x-goog-api-key',
      'voice-secondary-fixture',
    );
    expect(mocks.budget).toHaveBeenCalledTimes(1);
  });

  it('suppresses provider error details and malformed credentials before opening a socket', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response('private-provider-details', { status: 429 }))
      .mockResolvedValueOnce(Response.json({ name: 'not-a-live-session' }));
    const limit = await send();
    expect(limit.status).toBe(429);
    expect(await limit.json()).toEqual({ error: 'provider_quota' });
    expect((await send()).status).toBe(502);
    expect(socketList).toHaveLength(0);
  });

  it('cancels pending synthesis on disconnect and closes the upstream session', async () => {
    fetchMock.mockResolvedValueOnce(token());
    const abort = new AbortController();
    const response = send(body, abort.signal);
    const socket = await waitForSocket();
    abort.abort();
    expect((await response).status).toBe(502);
    expect(socket.close).toHaveBeenCalledTimes(1);
    expect(socket.onclose).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    { serverContent: { turnComplete: true } },
    { serverContent: { modelTurn: frame([1]), turnComplete: true } },
    { serverContent: { modelTurn: frame([1, 2], 'audio/pcm;rate=48000'), turnComplete: true } },
    { serverContent: { modelTurn: frame([1, 2]), interrupted: true } },
    { setupComplete: {} },
  ])(
    'rejects incomplete, interrupted and invalid output before serving any audio',
    async (message) => {
      fetchMock.mockResolvedValueOnce(token());
      const response = send();
      const socket = await waitForSocket();
      socket.receive(message);
      expect((await response).status).toBe(502);
      expect(socket.close).toHaveBeenCalledTimes(1);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it('uses a single direct HTTP request for a legacy voice key, keeping Tajik text intact', async () => {
    vi.stubEnv('AI_VOICE_PRIMARY_KEY', '');
    vi.stubEnv('AI_VOICE_SECONDARY_KEY', '');
    vi.stubEnv('GEMINI_VOICE_API_KEY', 'legacy-voice-fixture');
    fetchMock.mockResolvedValueOnce(
      Response.json({ candidates: [{ content: frame([1, 2], 'audio/L16;codec=pcm;rate=24000') }] }),
    );
    expect((await send()).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent',
    );
    expect(init?.headers).toHaveProperty('x-goog-api-key', 'legacy-voice-fixture');
    expect(JSON.parse(String(init?.body))).toMatchObject({
      contents: [{ parts: [{ text: 'Салом ба шумо!' }] }],
      generationConfig: { responseFormat: { audio: { mimeType: 'AUDIO_L16' } } },
    });
    expect(socketList).toHaveLength(0);
  });
});
