import { authenticatedUser } from '@/lib/account/require-user';
import { isPrivilegedUser } from '@/lib/account/roles';
import { readBoundedJson, RequestBodyError } from '@/lib/security/request';
import { communityResponse } from '@/lib/billing/community-server';
import { readMembership } from '@/lib/billing/entitlements';
import {
  allowProviderCall,
  paymentManaged,
  paymentRow,
  siteOrigin,
  tierRank,
} from '@/lib/billing/billing-server';
import {
  changeSubscriptionPlan,
  createCheckoutSession,
  DodoApiError,
} from '@/lib/billing/dodo-client';
import { getDodoConfig } from '@/lib/billing/dodo-config';
import { getSmartPayConfig } from '@/lib/billing/smartpay';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';

const COLUMNS =
  'tier,expires_at,source,provider,provider_subscription_id,provider_status,cancel_at_period_end';

/**
 * Starts a real payment for Pro or Ultra. `tier` is the stored name (`expert` is Ultra).
 *
 * - Without the Dodo settings nothing happens (`billing_not_configured`).
 * - Someone who already has this plan or a higher one cannot buy it again (`already_subscribed`).
 * - Upgrade Pro -> Ultra with a paid Pro subscription changes THAT subscription at Dodo
 *   (charged for the difference now), so there is never a second subscription.
 * - A subscription that is on hold, past due or already scheduled to cancel is managed in the
 *   customer portal (`manage_in_portal`): a new checkout would create a second subscription.
 * - Access is never granted here. Only the verified webhook changes the database.
 */
export async function POST(request: Request) {
  const user = await authenticatedUser(request);
  if (!user || user.is_anonymous) return communityResponse({ error: 'authentication_required' }, 401);
  let body: unknown;
  try {
    body = await readBoundedJson(request, 1024);
  } catch (error) {
    return communityResponse(
      { error: 'invalid_request' },
      error instanceof RequestBodyError ? error.status : 400,
    );
  }
  if (
    !body ||
    typeof body !== 'object' ||
    !('tier' in body) ||
    (body.tier !== 'pro' && body.tier !== 'expert')
  ) {
    return communityResponse({ error: 'invalid_plan' }, 400);
  }
  const tier = body.tier;
  if (isPrivilegedUser(user)) return communityResponse({ error: 'already_subscribed' }, 409);

  const config = getDodoConfig();
  if (!config) return communityResponse({ error: 'billing_not_configured' }, 503);
  const admin = getSupabaseAdminClient();
  if (!admin) return communityResponse({ error: 'service_unavailable' }, 503);
  if (!user.email) return communityResponse({ error: 'email_required' }, 400);
  if (!allowProviderCall(user.id)) return communityResponse({ error: 'too_many_requests' }, 429);

  const found = await readMembership(admin, user.id, COLUMNS + ',paid_tier,paid_expires_at', COLUMNS);
  if (found.error) return communityResponse({ error: 'service_unavailable' }, 503);
  const row = found.data;

  if (row) {
    const now = Date.now();
    const active = Date.parse(row.expires_at) > now;
    if (active && tierRank(row.tier) >= tierRank(tier))
      return communityResponse({ error: 'already_subscribed' }, 409);
    const paid = paymentRow(row);
    if (paid && paymentManaged(paid, now)) {
      if (paid.provider === 'smartpay')
        return communityResponse({ error: 'local_payment_active' }, 409);
      // Upgrade of a paid subscription: change the plan instead of creating a second one.
      if (!(Date.parse(paid.expires_at) > now) || paid.provider !== 'dodo' || !paid.provider_subscription_id ||
        paid.provider_status !== 'active' || paid.cancel_at_period_end)
        return communityResponse({ error: 'manage_in_portal' }, 409);
      try {
        const changed = await changeSubscriptionPlan(config, paid.provider_subscription_id, tier);
        if (changed.url) return communityResponse({ url: changed.url });
        return communityResponse({ upgraded: true });
      } catch (error) {
        logProviderFailure('change-plan', error);
        return communityResponse({ error: 'provider_error' }, 502);
      }
    }
    // An admin gift of a lower plan, or an ended plan: a normal checkout is fine.
  }

  if (getSmartPayConfig()) {
    const reservation = await admin.rpc('devatlas_reserve_dodo_checkout', { p_user_id: user.id });
    if (
      reservation.data === 'local_checkout_pending' ||
      reservation.data === 'local_payment_active'
    ) {
      return communityResponse({ error: reservation.data }, 409);
    }
    if (reservation.error || reservation.data !== 'reserved')
      return communityResponse({ error: 'service_unavailable' }, 503);
  }

  const origin = siteOrigin(request);
  try {
    const session = await createCheckoutSession(config, {
      tier,
      userId: user.id,
      email: user.email,
      // `plan` only tells the page which plan to wait for. It proves nothing.
      returnUrl: `${origin}/plans?checkout=return&plan=${tier === 'expert' ? 'ultra' : 'pro'}`,
      cancelUrl: `${origin}/plans?checkout=cancelled`,
    });
    return communityResponse({ url: session.url });
  } catch (error) {
    logProviderFailure('checkout', error);
    return communityResponse({ error: 'provider_error' }, 502);
  }
}

function logProviderFailure(step: string, error: unknown) {
  // Status and code only: never the key, the email or the response body.
  console.error('billing provider call failed', {
    step,
    status: error instanceof DodoApiError ? error.status : null,
    code: error instanceof DodoApiError ? error.code : null,
  });
}
