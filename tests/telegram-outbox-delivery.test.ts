// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/integrations/telegram/outbox/route';

const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('@/lib/supabase/admin', () => ({ getSupabaseAdminClient: () => ({ rpc: mocks.rpc }) }));

const credential = 'worker-fixture-verifier-not-a-real-credential';
const url = 'https://devatlas-preview.example/api/integrations/telegram/outbox';
const job = { job_id: 1, job_attempt: 1 };
const run = () =>
  POST(
    new Request(url, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + credential },
    }),
  );

function worker() {
  vi.stubEnv('TELEGRAM_OUTBOX_SECRET', credential);
  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'disabled-bot-fixture');
}

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it('requires the configured worker credential before claiming jobs', async () => {
  worker();
  const response = await POST(new Request(url, { method: 'POST' }));
  expect(response.status).toBe(401);
  expect(mocks.rpc).not.toHaveBeenCalled();
});

it('records Telegram throttling as a retry and never echoes provider data', async () => {
  worker();
  mocks.rpc
    .mockResolvedValueOnce({ data: [job], error: null })
    .mockReturnValueOnce({
      maybeSingle: async () => ({
        data: { chat_id: 10001, language: 'en', kind: 'referral_reward' },
        error: null,
      }),
    })
    .mockResolvedValueOnce({ data: true, error: null });
  const transport = vi.fn().mockResolvedValue(
    Response.json(
      {
        ok: false,
        parameters: { retry_after: 120 },
        description: 'Provider-only fixture detail',
      },
      { status: 429 },
    ),
  );
  vi.stubGlobal('fetch', transport);

  const response = await run();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    delivered: 0,
    deferred: 1,
    suppressed: 0,
    failed: 0,
    unresolved: 0,
  });
  expect(transport).toHaveBeenCalledOnce();
  const [remote, options] = transport.mock.calls[0];
  expect(new URL(remote).origin).toBe('https://api.telegram.org');
  expect(JSON.parse(options.body)).toMatchObject({
    chat_id: 10001,
    text: expect.stringContaining('invite reward'),
  });
  expect(mocks.rpc).toHaveBeenLastCalledWith('devatlas_finish_telegram_notification', {
    ...job,
    outcome: 'transient',
    retry_seconds: 120,
  });
});

it('delivers a queued legacy preference in the default language without changing consent', async () => {
  worker();
  mocks.rpc
    .mockResolvedValueOnce({ data: [job], error: null })
    .mockReturnValueOnce({
      maybeSingle: async () => ({
        data: { chat_id: 10001, language: 'es', kind: 'referral_reward' },
        error: null,
      }),
    })
    .mockResolvedValueOnce({ data: true, error: null });
  const transport = vi.fn().mockResolvedValue(Response.json({ ok: true }));
  vi.stubGlobal('fetch', transport);
  const response = await run();
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ delivered: 1, unresolved: 0 });
  expect(JSON.parse(transport.mock.calls[0][1].body).text).toContain('invite reward');
  expect(mocks.rpc).toHaveBeenCalledTimes(3);
});

it('does not send if consent changes before delivery', async () => {
  worker();
  const transport = vi.fn();
  vi.stubGlobal('fetch', transport);
  mocks.rpc
    .mockResolvedValueOnce({ data: [job], error: null })
    .mockReturnValueOnce({ maybeSingle: async () => ({ data: null, error: null }) })
    .mockResolvedValueOnce({ data: true, error: null });
  const response = await run();
  expect(await response.json()).toMatchObject({ delivered: 0, suppressed: 1 });
  expect(transport).not.toHaveBeenCalled();
  expect(mocks.rpc).toHaveBeenLastCalledWith('devatlas_finish_telegram_notification', {
    ...job,
    outcome: 'consent_changed',
    retry_seconds: 0,
  });
});
