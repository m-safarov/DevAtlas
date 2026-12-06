// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
import { POST, PUT } from '@/app/api/integrations/telegram/link/route';
import { telegramLinkHash } from '@/lib/integrations/telegram-link';

const fixture = vi.hoisted(() => ({ user: vi.fn(), rpc: vi.fn() }));
vi.mock('@/lib/supabase/admin', () => ({ getSupabaseAdminClient: () => ({ rpc: fixture.rpc }) }));
vi.mock('@/lib/account/require-user', () => ({ authenticatedUser: fixture.user }));

const url = 'https://devatlas-fixture.example/api/integrations/telegram/link';

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

it('gives the signed-in account a bot link and sends only a hash to the database', async () => {
  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'disabled-test-credential');
  vi.stubEnv('NEXT_PUBLIC_TELEGRAM_BOT_USERNAME', 'devatlas_fixture_bot');
  fixture.user.mockResolvedValue({ id: 'fixture-user' });
  fixture.rpc.mockResolvedValue({ data: 'waiting', error: null });
  const result = await POST(new Request(url, { method: 'POST' }));
  expect(result.status).toBe(201);
  expect(result.headers.get('cache-control')).toBe('private, no-store');
  const link = new URL((await result.json()).href);
  expect(link.origin + link.pathname).toBe('https://t.me/devatlas_fixture_bot');
  const start = link.searchParams.get('start')!;
  expect(start).toMatch(/^link_[A-Za-z0-9_-]{32}$/);
  expect(fixture.rpc).toHaveBeenCalledWith('devatlas_begin_telegram_link', {
    account_id: 'fixture-user',
    link_hash: telegramLinkHash(start.slice(5)),
  });
});

it('confirms the active account and refuses a guest', async () => {
  const code = '00000000';
  const request = () => new Request(url, { method: 'PUT', body: JSON.stringify({ code }) });
  fixture.user.mockResolvedValueOnce({ is_anonymous: true });
  expect((await PUT(request())).status).toBe(401);
  expect(fixture.rpc).not.toHaveBeenCalled();
  fixture.user.mockResolvedValueOnce({ id: 'fixture-user' });
  fixture.rpc.mockResolvedValue({ data: 'connected', error: null });
  expect(await (await PUT(request())).json()).toEqual({ state: 'connected' });
  expect(fixture.rpc).toHaveBeenCalledWith('devatlas_confirm_telegram_link', {
    account_id: 'fixture-user',
    confirmation_hash: telegramLinkHash(code),
  });
});
