// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/integrations/telegram/webhook/route';

const db = vi.hoisted(() => ({
  from: vi.fn().mockReturnThis(),
  select: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  maybeSingle: vi.fn(),
  upsert: vi.fn(),
  insert: vi.fn(),
}));
const claim = vi.hoisted(() => vi.fn());
vi.mock('@/lib/supabase/admin', () => ({ getSupabaseAdminClient: () => db }));
vi.mock('@/lib/integrations/telegram-link', () => ({ claimTelegramLink: claim }));

const chat = { id: 10001, type: 'private' };
const group = { id: -10002, type: 'group' };
const from = { id: chat.id, language_code: 'es' };
const challenge = 'a'.repeat(32);
const proof = 'fixture-language-webhook';

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('TELEGRAM_WEBHOOK_SECRET', proof);
  vi.stubEnv('TELEGRAM_BOT_TOKEN', '');
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Unexpected network call')));
  db.maybeSingle.mockReset().mockResolvedValue({ data: { language_code: 'tg' }, error: null });
  claim.mockResolvedValue('delivered');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function send(update: unknown) {
  const response = await POST(new Request('https://devatlas.example/api/integrations/telegram/webhook', {
    method: 'POST',
    headers: { 'X-Telegram-Bot-Api-Secret-Token': proof },
    body: JSON.stringify(update),
  }));
  expect(response.status).toBe(200);
  return response.json();
}

function click(data: string, target = chat) {
  return send({ callback_query: { id: 'button', from, data, message: { message_id: 2, chat: target } } });
}

it('uses the saved chat language for the private account link without changing the profile', async () => {
  await send({ message: { chat, from, text: '/start link_' + challenge } });
  expect(db.eq).toHaveBeenCalledWith('chat_id', chat.id);
  expect(claim).toHaveBeenCalledWith(db, challenge, from.id, 'tg');
  expect(db.upsert).not.toHaveBeenCalled();
});

it('uses a saved chat preference without writing it back during an ordinary command', async () => {
  const reply = await send({ message: { chat: group, from, text: '/help@fixture_bot' } });
  expect(reply.lang).toBe('tg');
  expect(db.eq).toHaveBeenCalledWith('chat_id', group.id);
  expect(db.upsert.mock.calls[0][0]).not.toHaveProperty('language_code');
});

it('checks link format, chat type and identity before reading the language', async () => {
  const text = '/start link_' + challenge;
  for (const message of [
    { chat, from, text: '/start link_invalid' },
    { chat: { ...chat, type: 'group' }, from, text },
    { chat, from: { ...from, id: 20002 }, text },
  ]) {
    expect(await send({ message })).toEqual({ ok: true, ignored: true });
  }
  expect(db.from).not.toHaveBeenCalled();
  expect(claim).not.toHaveBeenCalled();
});

it.each([chat, group])('respects the latest choice on an older card in a $type chat', async (target) => {
  expect(await click('view:courses:ru', target)).toMatchObject({ lang: 'tg' });
  expect(db.eq).toHaveBeenCalledWith('chat_id', target.id);
  expect(db.upsert.mock.calls[0][0]).not.toHaveProperty('language_code');
  expect(await click('lang:en:friend77', target)).toMatchObject({ lang: 'en' });
  expect(db.maybeSingle).toHaveBeenCalledTimes(1);
  expect(db.upsert.mock.calls[1][0]).toMatchObject({
    chat_id: target.id, language_code: 'en', referral_code: 'friend77',
  });
});

it('uses the card language if there is no preference', async () => {
  db.maybeSingle.mockResolvedValueOnce({ data: null, error: null });
  expect(await click('view:home:ru')).toMatchObject({ lang: 'ru' });
  expect(db.upsert.mock.calls[0][0]).not.toHaveProperty('language_code');
});

it('keeps referral tracking without overwriting a preference after a failed read', async () => {
  db.maybeSingle.mockResolvedValueOnce({ data: null, error: { message: 'Unavailable' } });
  const reply = await send({ message: { chat, from, text: '/start ref_friend77' } });
  expect(reply.lang).toBe('en');
  expect(db.upsert.mock.calls[0][0]).not.toHaveProperty('language_code');
  expect(db.upsert.mock.calls[0][0]).toMatchObject({ chat_id: chat.id, referral_code: 'friend77' });
  expect(db.insert).toHaveBeenCalledWith({
    referral_code: 'friend77', visitor_hash: 'tg_10001', landing_path: '/telegram-bot',
  });
});

it.each(['es', 'uk', 'ja', 'ko'])('resolves the old %s preference from the sender on a command', async (code) => {
  db.maybeSingle.mockResolvedValueOnce({ data: { language_code: code }, error: null });
  const reply = await send({ message: { chat, from: { ...from, language_code: 'ru-RU' }, text: '/help' } });
  expect(reply.lang).toBe('ru');
  expect(db.upsert.mock.calls[0][0]).not.toHaveProperty('language_code');
});
