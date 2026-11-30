import { communityResponse } from '@/lib/billing/community-server';
import {
  getSmartPayConfig,
  isSmartPayWebhookToken,
  readSmartPayPaidNotification,
} from '@/lib/billing/smartpay';
import { readBoundedJson, RequestBodyError } from '@/lib/security/request';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const config = getSmartPayConfig();
  if (!config) return communityResponse({ error: 'billing_not_configured' }, 503);
  if (!isSmartPayWebhookToken(config, request.headers.get('x-api-token'))) {
    return communityResponse({ error: 'invalid_signature' }, 403);
  }
  let raw: unknown;
  try {
    raw = await readBoundedJson(request, 16_384);
  } catch (error) {
    return communityResponse(
      { error: 'invalid_request' },
      error instanceof RequestBodyError ? error.status : 400,
    );
  }
  const payment = readSmartPayPaidNotification(config, raw);
  if (!payment) return communityResponse({ error: 'invalid_signature' }, 403);
  const admin = getSupabaseAdminClient();
  if (!admin) return communityResponse({ error: 'service_unavailable' }, 503);

  const { data, error } = await admin.rpc('devatlas_complete_smartpay_order', {
    p_order_id: payment.order_id,
    p_invoice_uuid: payment.invoice_uuid,
    p_amount_diram: payment.amount,
    p_environment: config.environment,
  });
  if (error || data === 'awaiting_invoice') {
    return communityResponse({ error: 'service_unavailable' }, 503);
  }
  if (data === 'invalid_order') return communityResponse({ error: 'invalid_order' }, 400);
  if (data === 'requires_review') {
    console.error('SmartPay order requires payment review', { orderId: payment.order_id });
  }
  if (data !== 'paid' && data !== 'duplicate' && data !== 'requires_review') {
    return communityResponse({ error: 'service_unavailable' }, 503);
  }
  return communityResponse({ ok: true });
}
