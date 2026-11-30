import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import type { PaidTier } from './dodo-config';
import { isSmartPayUrl } from './smartpay-url';

const BASE_URLS = {
  sandbox: 'https://sandbox.smartpay.tj/api/merchant',
  production: 'https://ecomm.smartpay.tj/api/merchant',
} as const;

const HEX_SHA256 = /^[a-fA-F0-9]{64}$/;
export const SMARTPAY_ORDERS = 'devatlas_smartpay_orders';
export const SMARTPAY_INVOICE_SECONDS = 15 * 60;

function parseDiram(value: string | undefined) {
  if (!value || !/^\d{3,9}$/.test(value)) return null;
  const amount = Number(value);
  return amount >= 200 ? amount : null;
}

export function getSmartPayConfig(env: Record<string, string | undefined> = process.env) {
  const environment = env.SMARTPAY_ENVIRONMENT?.trim();
  const apiToken = env.SMARTPAY_API_TOKEN?.trim();
  const webhookToken = env.SMARTPAY_WEBHOOK_TOKEN?.trim();
  const webhookSecret = env.SMARTPAY_WEBHOOK_SECRET?.trim();
  const pro = parseDiram(env.SMARTPAY_PRO_DIRAM?.trim());
  const expert = parseDiram(env.SMARTPAY_ULTRA_DIRAM?.trim());
  if (
    (environment !== 'sandbox' && environment !== 'production') ||
    (environment === 'sandbox' && env.VERCEL_ENV === 'production') ||
    !apiToken ||
    !webhookToken ||
    !HEX_SHA256.test(webhookToken) ||
    !webhookSecret ||
    !pro ||
    !expert
  ) {
    return null;
  }
  return { environment, apiToken, webhookToken, webhookSecret, amounts: { pro, expert } } as const;
}

type SmartPayConfig = NonNullable<ReturnType<typeof getSmartPayConfig>>;

const InvoiceResponse = z.object({
  result: z.literal(200),
  order_id: z.string(),
  invoice_uuid: z.uuid(),
  payment_link: z.string().refine(isSmartPayUrl),
});

export async function createSmartPayInvoice(
  config: SmartPayConfig,
  order: { id: string; tier: PaidTier; amount_diram: number },
  returnUrl: string,
) {
  const response = await fetch(BASE_URLS[config.environment] + '/invoices', {
    method: 'POST',
    headers: { 'x-app-token': config.apiToken, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      order_id: order.id,
      amount: order.amount_diram / 100,
      description: order.tier === 'expert' ? 'DevAtlas Ultra · 30 days' : 'DevAtlas Pro · 30 days',
      lifetime: SMARTPAY_INVOICE_SECONDS,
      return_url: returnUrl,
    }),
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error('SmartPay invoice request failed');
  const result = InvoiceResponse.parse(await response.json());
  const url = new URL(result.payment_link);
  if (
    result.order_id !== order.id ||
    (config.environment === 'production' && url.hostname === 'sandbox.smartpay.tj')
  ) {
    throw new Error('SmartPay returned an unexpected invoice');
  }
  return { id: result.invoice_uuid, url: result.payment_link };
}

// The provider's webhook documents success notifications with integer diram and a unique invoice UUID.
const PaidNotification = z.object({
  payment_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?$/),
  amount: z.number().int().min(200).max(999_999_999),
  order_id: z.uuid(),
  bank_id: z.number().int().nonnegative(),
  invoice_uuid: z.uuid(),
  signature: z.string().regex(HEX_SHA256),
});

function sameValue(actual: string, expected: string) {
  const left = Buffer.from(actual);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function isSmartPayWebhookToken(config: SmartPayConfig, token: string | null) {
  return Boolean(token && sameValue(token, config.webhookToken));
}

export function readSmartPayPaidNotification(config: SmartPayConfig, body: unknown) {
  const parsed = PaidNotification.safeParse(body);
  if (!parsed.success) return null;
  const payment = parsed.data;
  const date = payment.payment_date.slice(0, 19).replace('T', ' ');
  const fields = [date, payment.amount, payment.order_id, payment.bank_id, payment.invoice_uuid];
  const expected = createHmac('sha256', config.webhookSecret)
    .update(fields.join('|'))
    .digest('hex');
  return sameValue(payment.signature.toLowerCase(), expected) ? payment : null;
}
