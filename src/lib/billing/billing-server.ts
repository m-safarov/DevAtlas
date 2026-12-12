import type { PaidTier } from './dodo-config';

/** Small helpers shared by the billing routes. Server only. */

export const MEMBERSHIPS = 'react_mentor_memberships';

export const tierRank = (tier: unknown) => (tier === 'expert' ? 2 : tier === 'pro' ? 1 : 0);

export type MembershipRow = {
  tier: string;
  expires_at: string;
  source?: string | null;
  paid_tier?: string | null;
  paid_expires_at?: string | null;
  provider?: string | null;
  provider_customer_id?: string | null;
  provider_subscription_id?: string | null;
  provider_status?: string | null;
  cancel_at_period_end?: boolean | null;
};

/** A stronger grant may hide a renewing payment in the effective access fields. */
export function paymentRow(row: MembershipRow | null): MembershipRow | null {
  if (row?.source === 'payment') return row;
  if (!row?.paid_expires_at || (row.paid_tier !== 'pro' && row.paid_tier !== 'expert')) return null;
  return { ...row, tier: row.paid_tier, expires_at: row.paid_expires_at, source: 'payment' };
}

/** Keep renewing subscriptions attached to their provider, even during a payment hold. */
export function paymentManaged(row: MembershipRow, now = Date.now()) {
  if (row.source !== 'payment') return false;
  const end = Date.parse(row.expires_at);
  if (!Number.isFinite(end) || end > now) return true;
  if (row.provider === 'smartpay') return false;
  return row.provider_status !== 'cancelled' && row.provider_status !== 'expired';
}

export type BillingStatus = {
  configured: boolean;
  signedIn: boolean;
  userId?: string;
  isPrivileged?: boolean;
  isOwner?: boolean;
  localPrices?: Record<PaidTier, number>;
  paidMembership?: BillingStatus['membership'];
  membership: null | {
    tier: PaidTier;
    expiresAt: string;
    active: boolean;
    source: 'admin' | 'payment' | 'referral';
    provider?: 'smartpay';
    status: string | null;
    cancelAtPeriodEnd: boolean;
    /** True when the customer portal can be opened for this account. */
    canManage: boolean;
  };
};

/** What the plans page may show. The truth is the database row, never the redirect. */
export function toBillingStatus(
  row: MembershipRow | null | undefined,
  configured: boolean,
  signedIn: boolean,
  nowMs = Date.now(),
): BillingStatus {
  if (!row || (row.tier !== 'pro' && row.tier !== 'expert')) {
    return { configured, signedIn, membership: null };
  }
  const end = Date.parse(row.expires_at);
  const payment = row.source === 'payment';
  return {
    configured,
    signedIn,
    membership: {
      tier: row.tier,
      expiresAt: row.expires_at,
      active: Number.isFinite(end) && end > nowMs,
      source: payment ? 'payment' : row.source === 'referral' ? 'referral' : 'admin',
      ...(payment && row.provider === 'smartpay' ? { provider: 'smartpay' as const } : {}),
      status: payment ? (row.provider_status ?? null) : null,
      cancelAtPeriodEnd: payment && row.cancel_at_period_end === true,
      canManage: configured && payment && row.provider === 'dodo' && !!row.provider_customer_id,
    },
  };
}

/** Where Dodo sends the customer back to. Always this site, never a value from the request body. */
export function siteOrigin(
  request: Request,
  env: Record<string, string | undefined> = process.env,
): string {
  const configured = env.REACT_MENTOR_SITE_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' && !parsed.username && !parsed.password) return parsed.origin;
    } catch {
      // Ignore malformed env value and fall back to request origin.
    }
  }
  return new URL(request.url).origin;
}

const attempts = new Map<string, number[]>();
/**
 * A tiny per-instance throttle (5 provider calls per minute and account), so one signed-in
 * user cannot use up the provider's API rate limit for everybody. It is a guard against
 * accidents and abuse, not a security boundary.
 */
export function allowProviderCall(userId: string, nowMs = Date.now()): boolean {
  const recent = (attempts.get(userId) ?? []).filter((time) => nowMs - time < 60_000);
  if (recent.length >= 5) {
    attempts.set(userId, recent);
    return false;
  }
  recent.push(nowMs);
  attempts.set(userId, recent);
  if (attempts.size > 5000) {
    for (const [key, times] of attempts)
      if (times.every((time) => nowMs - time >= 60_000)) attempts.delete(key);
  }
  return true;
}
export const resetProviderCalls = () => attempts.clear();
