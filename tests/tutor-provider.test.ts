// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_GEMINI_MODEL,
  VOICE_LIVE_MODEL,
  providerFailure,
  requestTutorCompletion,
  selectTutorProvider,
  selectVoiceProvider,
  withProviderFailover,
  type TutorMessage,
} from '@/lib/tutor/provider';

const env = {
  AI_CHAT_PRIMARY_PROVIDER: 'bansos',
  AI_CHAT_PRIMARY_MODEL: 'claude-fable-5.2',
  AI_CHAT_PRIMARY_KEY: 'chat-primary-fixture',
  AI_CHAT_SECONDARY_KEY: 'chat-secondary-fixture',
  AI_VOICE_PRIMARY_KEY: 'voice-primary-fixture',
  AI_VOICE_SECONDARY_KEY: 'voice-secondary-fixture',
};
const messages: TutorMessage[] = [
  { role: 'system', content: 'Explain code in Tajik.' },
  { role: 'user', content: 'State чист?' },
  { role: 'assistant', content: 'Қимати ҷорӣ.' },
  { role: 'user', content: 'Мисол биёр.' },
];
const fetchMock = vi.fn<typeof fetch>();
const answer = (content: unknown) =>
  Response.json({
    choices: [{ message: { content, reasoning_content: 'hidden' }, finish_reason: 'stop' }],
    usage: { total_tokens: 82 },
  });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('server-side tutor configuration', () => {
  it('uses only explicit provider, model and channel credentials', () => {
    expect(selectTutorProvider(env)).toMatchObject({
      kind: 'gateway',
      model: env.AI_CHAT_PRIMARY_MODEL,
      key: env.AI_CHAT_PRIMARY_KEY,
      secondary: { kind: 'gemini', key: env.AI_CHAT_SECONDARY_KEY, model: DEFAULT_GEMINI_MODEL },
    });
    expect(selectTutorProvider(env, 'voice')).toMatchObject({
      kind: 'gemini',
      key: env.AI_VOICE_PRIMARY_KEY,
      model: DEFAULT_GEMINI_MODEL,
    });
    expect(selectVoiceProvider(env)).toMatchObject({
      key: env.AI_VOICE_PRIMARY_KEY,
      model: VOICE_LIVE_MODEL,
    });
    expect(selectVoiceProvider({ GEMINI_API_KEY: 'legacy-chat' })).toBeNull();
    expect(selectTutorProvider({ AI_CHAT_PRIMARY_KEY: 'unclassified' })).toBeNull();
    expect(selectTutorProvider({ AI_CHAT_SECONDARY_KEY: '  separate-key  ' })).toMatchObject({
      kind: 'gemini',
      key: 'separate-key',
    });
  });

  it.each([
    { AI_CHAT_PRIMARY_PROVIDER: 'unapproved' },
    { AI_CHAT_PRIMARY_MODEL: 'https://example.org' },
    { AI_CHAT_PRIMARY_MODEL: '' },
    { AI_CHAT_PRIMARY_KEY: 'value\r\ninvalid-header' },
    { AI_CHAT_PRIMARY_KEY: '  ' },
  ])('rejects malformed primary settings and avoids switching providers', (invalid) => {
    expect(selectTutorProvider({ ...env, ...invalid })).toBeNull();
  });

  it('does not access process secrets or dispatch in a browser', async () => {
    const provider = selectTutorProvider(env)!;
    vi.stubGlobal('window', {});
    expect(() => selectTutorProvider()).toThrow(/server-only/);
    await expect(requestTutorCompletion(provider, messages, 640)).rejects.toThrow(/server-only/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses malformed voice credentials instead of silently selecting the secondary slot', () => {
    const malformed = { ...env, AI_VOICE_PRIMARY_KEY: 'invalid\nvoice-header' };
    expect(selectVoiceProvider(malformed)).toBeNull();
    expect(selectTutorProvider(malformed, 'voice')).toBeNull();
    const onlySecondary = { AI_VOICE_SECONDARY_KEY: 'secondary-fixture' };
    expect(selectVoiceProvider(onlySecondary)?.key).toBe('secondary-fixture');
  });
});

describe('authorized chat transport', () => {
  it('preserves the configured model, rules and ordered turns without returning private fields', async () => {
    fetchMock.mockResolvedValueOnce(answer('  Мисол  '));
    const result = await requestTutorCompletion(selectTutorProvider(env)!, messages, 640);
    expect(result).toEqual({ reply: 'Мисол', totalTokens: 82 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://bansos.gratis/v1/chat/completions');
    expect(init).toMatchObject({
      method: 'POST',
      cache: 'no-store',
      redirect: 'error',
      headers: { Authorization: 'Bearer ' + env.AI_CHAT_PRIMARY_KEY },
    });
    expect(init?.headers).not.toHaveProperty('x-goog-api-key');
    expect(JSON.parse(String(init?.body))).toMatchObject({
      model: env.AI_CHAT_PRIMARY_MODEL,
      messages,
      max_tokens: 640,
    });
    expect(init?.body).not.toContain('fixture');
  });

  it('hands a retryable failure to one explicitly configured independent key', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response('busy', { status: 503 }))
      .mockResolvedValueOnce(
        Response.json({ candidates: [{ content: { parts: [{ text: 'OK' }] } }] }),
      );
    expect(await requestTutorCompletion(selectTutorProvider(env)!, messages, 640)).toEqual({
      reply: 'OK',
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [url, init] = fetchMock.mock.calls[1]!;
    expect(url).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/' +
        DEFAULT_GEMINI_MODEL +
        ':generateContent',
    );
    expect(init?.headers).toHaveProperty('x-goog-api-key', env.AI_CHAT_SECONDARY_KEY);
    expect(init?.headers).not.toHaveProperty('Authorization');
    expect(init?.signal).toBe(fetchMock.mock.calls[0]![1]?.signal);
    expect(
      JSON.parse(String(init?.body)).contents.map((part: { role: string }) => part.role),
    ).toEqual(['user', 'model', 'user']);
  });

  it('will not retry a secondary failure, a long wait, duplicate credential, or rejected request', async () => {
    for (const [config, status, delay, attempts] of [
      [env, 503, '0', 2],
      [env, 429, '60', 1],
      [env, 401, '0', 1],
      [env, 403, '0', 1],
      [{ ...env, AI_CHAT_SECONDARY_KEY: env.AI_CHAT_PRIMARY_KEY }, 502, '0', 1],
    ] as const) {
      fetchMock
        .mockReset()
        .mockImplementation(
          async () => new Response('secret', { status, headers: { 'Retry-After': delay } }),
        );
      await expect(
        requestTutorCompletion(selectTutorProvider(config)!, messages, 640),
      ).rejects.toMatchObject({
        status: status === 429 ? 429 : 502,
      });
      expect(fetchMock).toHaveBeenCalledTimes(attempts);
    }
  });

  it('does not repeat a possibly billable request after a transport failure or reveal its details', async () => {
    fetchMock.mockRejectedValueOnce(new Error('private transport details'));
    await expect(
      requestTutorCompletion(selectTutorProvider(env)!, messages, 640),
    ).rejects.toMatchObject({
      message: 'provider_unavailable',
      status: 502,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('stops before dispatch when the client has left', async () => {
    await expect(
      requestTutorCompletion(selectTutorProvider(env)!, messages, 640, {
        signal: AbortSignal.abort(),
      }),
    ).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects empty, truncated, oversized and credential-echoing results without re-sending the prompt', async () => {
    for (const response of [
      answer('    '),
      answer({ invalid: true }),
      answer('untrusted ' + env.AI_CHAT_PRIMARY_KEY),
      answer('x'.repeat(260_000)),
      Response.json({ choices: [{ message: { content: 'partial' }, finish_reason: 'length' }] }),
    ]) {
      fetchMock.mockReset().mockResolvedValueOnce(response);
      await expect(
        requestTutorCompletion(selectTutorProvider(env)!, messages, 640),
      ).rejects.toMatchObject({
        message: 'provider_unavailable',
        status: 502,
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    }
  });

  it('accepts only trusted HTTPS source links and ignores hidden Gemini parts', async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json({
        candidates: [
          {
            content: { parts: [{ thought: true, text: 'internal' }, { text: 'public answer' }] },
            groundingMetadata: {
              groundingChunks: [
                { web: { uri: 'https://user:pass@example.org/' } },
                { web: { uri: 'https://example.org:8443/' } },
                { web: { uri: 'https://developer.mozilla.org/' } },
                { web: { uri: 'https://developer.mozilla.org/' } },
              ],
            },
          },
        ],
      }),
    );
    await expect(
      requestTutorCompletion(
        selectTutorProvider({ GEMINI_API_KEY: 'gemini-fixture' })!,
        messages,
        640,
        { webSearch: true },
      ),
    ).resolves.toEqual({
      reply: 'public answer',
      webSources: [{ title: 'developer.mozilla.org', url: 'https://developer.mozilla.org/' }],
    });
  });

  it('uses separate voice quotas only when distinct groups were supplied', async () => {
    const shared = selectVoiceProvider(env)!;
    const call = vi.fn().mockRejectedValueOnce(providerFailure(429)).mockResolvedValueOnce('audio');
    await expect(withProviderFailover(shared, shared.secondary, call)).rejects.toMatchObject({
      reason: 'quota',
    });
    expect(call).toHaveBeenCalledTimes(1);
    const independent = selectVoiceProvider({
      ...env,
      AI_VOICE_PRIMARY_QUOTA_GROUP: 'first',
      AI_VOICE_SECONDARY_QUOTA_GROUP: 'second',
    })!;
    call.mockReset().mockRejectedValueOnce(providerFailure(503)).mockResolvedValueOnce('audio');
    await expect(withProviderFailover(independent, independent.secondary, call)).resolves.toBe(
      'audio',
    );
    expect(call.mock.calls[1]![0].key).toBe(env.AI_VOICE_SECONDARY_KEY);
  });
});
