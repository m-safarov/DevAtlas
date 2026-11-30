// @vitest-environment node
import type { PGlite } from '@electric-sql/pglite';
import { createHmac, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { resetProviderCalls } from '@/lib/billing/billing-server';
import { POST as checkout } from '@/app/api/billing/local-checkout/route';
import { POST as webhook } from '@/app/api/billing/smartpay-webhook/route';
import { applyEvent, createBillingDb, resetBillingDb } from './billing-db';
import { DAY, USER_A } from './billing-helpers';

const WEBHOOK_TOKEN = 'c'.repeat(64);
const WEBHOOK_SECRET = 'local-test-secret';
const INVOICE = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const CHECKOUT_URL = 'https://sandbox.smartpay.tj/invoice/003-000000125';
const FEE = 5250;

let db: PGlite;
let signedIn: boolean;

vi.mock('@/lib/account/require-user', () => ({
  authenticatedUser: async () => (signedIn ? { id: USER_A } : null),
}));

// PostgREST's RPC and table calls execute against the same PostgreSQL as the migration.
vi.mock('@/lib/supabase/admin', () => ({
  getSupabaseAdminClient: () => ({
    rpc: async (functionName: string, args: Record<string, string | number>) => {
      const values = Object.values(args);
      const placeholders = values.map((_, index) => '$' + (index + 1)).join(',');
      const result = await db.query<{ result: unknown }>(
        `select public.${functionName}(${placeholders}) as result`,
        values,
      );
      return { data: result.rows[0].result, error: null };
    },
    from: (table: string) => ({
      update: (invoice: { invoice_uuid: string; payment_url: string }) => ({
        eq: (_key: string, id: string) => ({
          is: async () => {
            await db.query(
              `update public.${table} set invoice_uuid = $1, payment_url = $2 where id = $3 and invoice_uuid is null`,
              [invoice.invoice_uuid, invoice.payment_url, id],
            );
            return { error: null };
          },
        }),
      }),
      select: () => ({
        eq: (_key: string, id: string) => ({
          single: async () => {
            const result = await db.query(
              `select invoice_uuid, payment_url from public.${table} where id = $1`,
              [id],
            );
            return { data: result.rows[0], error: null };
          },
        }),
      }),
    }),
  }),
}));

beforeAll(async () => {
  db = await createBillingDb();
  await db.exec(
    await readFile(
      new URL('../supabase/migrations/20261130000000_billing_smartpay.sql', import.meta.url),
      'utf8',
    ),
  );
}, 30_000);

beforeEach(async () => {
  await resetBillingDb(db);
  signedIn = true;
  resetProviderCalls();
  vi.stubEnv('VERCEL_ENV', 'preview');
  vi.stubEnv('SMARTPAY_ENVIRONMENT', 'sandbox');
  vi.stubEnv('SMARTPAY_API_TOKEN', 'local-api-key');
  vi.stubEnv('SMARTPAY_WEBHOOK_TOKEN', WEBHOOK_TOKEN);
  vi.stubEnv('SMARTPAY_WEBHOOK_SECRET', WEBHOOK_SECRET);
  vi.stubEnv('SMARTPAY_PRO_DIRAM', String(FEE));
  vi.stubEnv('SMARTPAY_ULTRA_DIRAM', '12500');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

afterAll(async () => db?.close());

function request(path: string, body: unknown, extraHeaders: Record<string, string> = {}) {
  return new Request('https://devatlas.test' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...extraHeaders },
    body: JSON.stringify(body),
  });
}

function buy(body: unknown = { tier: 'pro' }) {
  return checkout(request('/api/billing/local-checkout', body));
}

function notification(orderId: string, amount = FEE, invoice = INVOICE) {
  const payment_date = '2026-11-30T11:01:06.123456';
  const bank_id = 8;
  const signature = createHmac('sha256', WEBHOOK_SECRET)
    .update([`2026-11-30 11:01:06`, amount, orderId, bank_id, invoice].join('|'))
    .digest('hex');
  return { payment_date, amount, order_id: orderId, bank_id, invoice_uuid: invoice, signature };
}

function notify(body: ReturnType<typeof notification>, token = WEBHOOK_TOKEN) {
  return webhook(request('/api/billing/smartpay-webhook', body, { 'X-Api-Token': token }));
}

function provider() {
  const calls: Record<string, unknown>[] = [];
  const fetch = vi.fn(async (url: string, options: RequestInit) => {
    expect(url).toBe('https://sandbox.smartpay.tj/api/merchant/invoices');
    expect(options.headers).toMatchObject({ 'x-app-token': 'local-api-key' });
    const body = JSON.parse(String(options.body));
    calls.push(body);
    return Response.json({
      result: 200,
      order_id: body.order_id,
      invoice_uuid: INVOICE,
      payment_link: CHECKOUT_URL,
    });
  });
  vi.stubGlobal('fetch', fetch);
  return { calls, fetch };
}

async function membership() {
  return (
    await db.query<{ tier: string; provider: string; expires_at: Date; granted_at: Date }>(
      'select tier, provider, expires_at, granted_at from public.react_mentor_memberships where user_id = $1',
      [USER_A],
    )
  ).rows[0];
}

async function reserveDodoCheckout() {
  return (
    await db.query<{ result: string }>(
      'select public.devatlas_reserve_dodo_checkout($1) as result',
      [USER_A],
    )
  ).rows[0].result;
}

it('starts one signed-in order at the server price, grants exactly 30 days once, and rejects altered events', async () => {
  const { calls, fetch } = provider();
  const response = await buy({ tier: 'pro', amount: 2 });
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ url: CHECKOUT_URL });
  expect(calls[0]).toMatchObject({
    amount: 52.5,
    lifetime: 900,
    return_url: 'https://devatlas.test/plans?checkout=return&plan=pro&provider=smartpay',
  });
  expect(await buy()).toMatchObject({ status: 200 });
  expect(fetch).toHaveBeenCalledTimes(1);
  const orderId = String(calls[0].order_id);
  const paid = notification(orderId);

  expect(await notify(paid, 'forged')).toMatchObject({ status: 403 });
  expect(await notify({ ...paid, amount: FEE + 1 })).toMatchObject({ status: 403 });
  expect(await notify(notification(orderId, FEE + 1))).toMatchObject({ status: 400 });
  expect(await notify(notification(orderId, FEE, randomUUID()))).toMatchObject({ status: 400 });
  expect(await membership()).toBeUndefined();

  expect(await notify(paid)).toMatchObject({ status: 200 });
  const first = await membership();
  expect(first).toMatchObject({ tier: 'pro', provider: 'smartpay' });
  expect(first.expires_at.getTime() - first.granted_at.getTime()).toBe(30 * DAY);
  expect(await notify(paid)).toMatchObject({ status: 200 });
  expect(await membership()).toEqual(first);
  expect(await applyEvent(db)).toBe('conflict');
  expect(await membership()).toEqual(first);
});

it('blocks concurrent checkout across providers and keeps active Dodo access when a paid SmartPay webhook arrives', async () => {
  const { calls } = provider();
  expect(await reserveDodoCheckout()).toBe('reserved');
  expect(await (await buy()).json()).toEqual({ error: 'local_checkout_pending' });
  await db.exec(
    "update public.devatlas_dodo_checkout_reservations set expires_at = now() - interval '1 second'",
  );
  expect(await buy()).toMatchObject({ status: 200 });
  expect(await reserveDodoCheckout()).toBe('local_checkout_pending');
  expect(await (await buy({ tier: 'expert' })).json()).toEqual({ error: 'local_checkout_pending' });

  // A previously opened provider page can still succeed after its reservation window.
  expect(await applyEvent(db, { tier: 'expert' })).toBe('applied');
  const before = await membership();
  const orderId = String(calls[0].order_id);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  expect(await notify(notification(orderId))).toMatchObject({ status: 200 });
  expect(await membership()).toEqual(before);
  const { rows } = await db.query(
    'select requires_review from public.devatlas_smartpay_orders where id = $1',
    [orderId],
  );
  expect(rows).toEqual([{ requires_review: true }]);
});

it('withholds expired URLs, anonymous calls and sandbox configuration on production', async () => {
  const { calls, fetch } = provider();
  signedIn = false;
  expect(await buy()).toMatchObject({ status: 401 });
  signedIn = true;
  expect(await buy()).toMatchObject({ status: 200 });
  await db.exec(
    "update public.devatlas_smartpay_orders set created_at = now() - interval '16 minutes'",
  );
  expect(await (await buy()).json()).toEqual({ error: 'local_checkout_pending' });
  expect(fetch).toHaveBeenCalledTimes(1);

  vi.stubEnv('VERCEL_ENV', 'production');
  expect(await buy()).toMatchObject({ status: 503 });
  expect(await notify(notification(String(calls[0].order_id)))).toMatchObject({ status: 503 });
  expect(await membership()).toBeUndefined();
});
