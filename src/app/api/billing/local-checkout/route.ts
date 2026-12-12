import { z } from 'zod';
import { authenticatedUser } from '@/lib/account/require-user';
import { isPrivilegedUser } from '@/lib/account/roles';
import { allowProviderCall, siteOrigin } from '@/lib/billing/billing-server';
import { communityResponse } from '@/lib/billing/community-server';
import {
  createSmartPayInvoice,
  getSmartPayConfig,
  SMARTPAY_INVOICE_SECONDS,
  SMARTPAY_ORDERS,
} from '@/lib/billing/smartpay';
import { isSmartPayUrl } from '@/lib/billing/smartpay-url';
import { readBoundedJson, RequestBodyError } from '@/lib/security/request';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';

const CheckoutInput = z.object({ tier: z.enum(['pro', 'expert']) });
const OrderResult = z.object({
  id: z.uuid(),
  tier: CheckoutInput.shape.tier,
  amount_diram: z.number().int(),
  invoice_uuid: z.uuid().nullable(),
  payment_url: z.string().nullable(),
  created_at: z.string(),
});

export async function POST(request: Request) {
  const user = await authenticatedUser(request);
  if (!user || user.is_anonymous)
    return communityResponse({ error: 'authentication_required' }, 401);
  if (isPrivilegedUser(user)) return communityResponse({ error: 'already_subscribed' }, 409);
  const config = getSmartPayConfig();
  if (!config) return communityResponse({ error: 'billing_not_configured' }, 503);
  const admin = getSupabaseAdminClient();
  if (!admin) return communityResponse({ error: 'service_unavailable' }, 503);

  let body: unknown;
  try {
    body = await readBoundedJson(request, 1024);
  } catch (error) {
    return communityResponse(
      { error: 'invalid_request' },
      error instanceof RequestBodyError ? error.status : 400,
    );
  }
  const parsed = CheckoutInput.safeParse(body);
  if (!parsed.success) return communityResponse({ error: 'invalid_plan' }, 400);
  if (!allowProviderCall(user.id)) return communityResponse({ error: 'too_many_requests' }, 429);
  const { tier } = parsed.data;

  const { data, error } = await admin.rpc('devatlas_start_smartpay_plan_order', {
    p_user_id: user.id,
    p_tier: tier,
    p_amount_diram: config.amounts[tier],
    p_environment: config.environment,
  });
  if (error) return communityResponse({ error: 'service_unavailable' }, 503);
  if (
    data?.error === 'already_subscribed' ||
    data?.error === 'local_payment_active' ||
    data?.error === 'local_checkout_pending'
  ) {
    return communityResponse({ error: data.error }, 409);
  }

  const result = OrderResult.safeParse(data);
  if (!result.success) return communityResponse({ error: 'service_unavailable' }, 503);
  const order = result.data;
  const orderAge = Date.now() - Date.parse(order.created_at);
  if (!Number.isFinite(orderAge)) return communityResponse({ error: 'service_unavailable' }, 503);
  if (
    order.invoice_uuid &&
    isSmartPayUrl(order.payment_url) &&
    orderAge < SMARTPAY_INVOICE_SECONDS * 1000
  ) {
    return communityResponse({ url: order.payment_url });
  }
  // Start the invoice early enough for its lifetime to fit inside the reservation.
  if (order.invoice_uuid || orderAge > 2 * 60_000) {
    return communityResponse({ error: 'local_checkout_pending' }, 409);
  }

  const plan = tier === 'expert' ? 'ultra' : 'pro';
  const returnUrl = `${siteOrigin(request)}/plans?checkout=return&plan=${plan}&provider=smartpay`;
  try {
    const invoice = await createSmartPayInvoice(config, order, returnUrl);
    // Either link the new invoice, or let a concurrent request with the same invoice finish first.
    const saved = await admin
      .from(SMARTPAY_ORDERS)
      .update({ invoice_uuid: invoice.id, payment_url: invoice.url })
      .eq('id', order.id)
      .is('invoice_uuid', null);
    if (saved.error) return communityResponse({ error: 'service_unavailable' }, 503);
    const linked = await admin
      .from(SMARTPAY_ORDERS)
      .select('invoice_uuid,payment_url')
      .eq('id', order.id)
      .single();
    if (
      linked.error ||
      linked.data?.invoice_uuid !== invoice.id ||
      !isSmartPayUrl(linked.data.payment_url)
    ) {
      return communityResponse({ error: 'service_unavailable' }, 503);
    }
    return communityResponse({ url: linked.data.payment_url });
  } catch {
    console.error('SmartPay checkout request failed', { orderId: order.id });
    return communityResponse({ error: 'provider_error' }, 502);
  }
}
