import type { SupabaseClient } from '@supabase/supabase-js';
import { authenticatedUser } from '@/lib/account/require-user';
import { isOwnerUser, isPrivilegedUser } from '@/lib/account/roles';
import { communityResponse } from '@/lib/billing/community-server';
import { MEMBERSHIPS, paymentRow, toBillingStatus, type MembershipRow } from '@/lib/billing/billing-server';
import { getDodoConfig } from '@/lib/billing/dodo-config';
import { getSmartPayConfig } from '@/lib/billing/smartpay';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { activeReferralReward, preferredReferralReward, readMembership } from '@/lib/billing/entitlements';

export const runtime = 'nodejs';

const FULL =
  'tier,expires_at,source,provider,provider_customer_id,provider_status,cancel_at_period_end';

async function readStatus(client: SupabaseClient, userId: string) {
  const result = await readMembership(client, userId, FULL + ',paid_tier,paid_expires_at', FULL);
  // Before the billing migration is applied the provider columns do not exist yet.
  if (result.error && ['42703', 'PGRST204'].includes(result.error.code)) {
    return client.from(MEMBERSHIPS).select('tier,expires_at,source')
      .eq('user_id', userId).maybeSingle<MembershipRow>();
  }
  return result;
}

/**
 * What the plans page and workspace badges need: are payments switched on, and what does
 * the database say about the signed-in user's plan. Guests only receive availability and prices.
 * Verified owner/admin accounts retain unrestricted Ultra entitlements.
 */
export async function GET(request: Request) {
  const configured = Boolean(getDodoConfig());
  const localPrices = getSmartPayConfig()?.amounts;
  const localPayment = localPrices ? { localPrices } : {};
  const user = await authenticatedUser(request);
  if (!user)
    return communityResponse({ ...toBillingStatus(null, configured, false), ...localPayment });
  const staff = isPrivilegedUser(user);
  const role = staff ? { isPrivileged: true, isOwner: isOwnerUser(user) } : {};
  const unavailable = () =>
    staff
      ? communityResponse({ ...toBillingStatus(null, false, true), userId: user.id, ...role })
      : communityResponse({ error: 'service_unavailable' }, 503);

  const client = getSupabaseServerClient(request.headers.get('authorization') || undefined);
  if (!client) return unavailable();
  const result = await readStatus(client, user.id).catch(() => null);
  if (!result || result.error) return unavailable();

  const effective = toBillingStatus(result.data, configured, true);
  const paidMembership = toBillingStatus(paymentRow(result.data), configured, true).membership;
  const status = {
    ...effective,
    ...(effective.membership?.source === 'admin' && paidMembership
      ? {
          paidMembership,
          membership: { ...effective.membership, canManage: paidMembership.canManage },
        }
      : {}),
    userId: user.id,
    ...role,
    ...localPayment,
  };
  // Staff access is independent of any paid subscription, including its tier and end date.
  if (staff) return communityResponse(status);
  const reward = await activeReferralReward(client, user.id);
  if (reward.error && !status.membership?.active)
    return communityResponse({ error: 'service_unavailable' }, 503);
  if (reward.data && preferredReferralReward(result.data, reward.data)) {
    const earned = toBillingStatus({ ...reward.data, source: 'referral' }, configured, true);
    if (earned.membership) {
      return communityResponse({
        ...status,
        paidMembership,
        membership: { ...earned.membership, canManage: Boolean(paidMembership?.canManage) },
      });
    }
  }
  return communityResponse(status);
}
