import type { SupabaseClient } from '@supabase/supabase-js';
import { referralSigningKey } from '@/lib/referral-link';
import { MEMBERSHIPS, type MembershipRow } from './billing-server';

export type MembershipTier = 'starter' | 'pro' | 'expert';

export const EFFECTIVE_MEMBERSHIPS = 'react_mentor_effective_memberships';

/** A missing migration permits a legacy read. Never retry an authorization or network error. */
export function missingMembershipView(error: { code: string } | null) {
  return error?.code === '42P01' || error?.code === 'PGRST205';
}

export async function readMembership<Row = MembershipRow>(
  client: SupabaseClient,
  userId: string,
  columns: string,
  legacyColumns = columns,
) {
  const read = (table: string, fields: string) =>
    client.from(table).select(fields).eq('user_id', userId).maybeSingle<Row>();
  const result = await read(EFFECTIVE_MEMBERSHIPS, columns);
  return missingMembershipView(result.error) ? read(MEMBERSHIPS, legacyColumns) : result;
}

export async function activeReferralReward(client: SupabaseClient, userId: string, now = new Date()) {
  if (!referralSigningKey()) return { data: null, error: null };
  return client.from('devatlas_referral_rewards')
    .select('tier,expires_at')
    .eq('user_id', userId)
    .lte('starts_at', now.toISOString())
    .gt('expires_at', now.toISOString())
    .order('threshold', { ascending: false })
    .limit(1)
    .maybeSingle();
}

export function preferredReferralReward(paid: unknown, reward: unknown) {
  const tier = membershipTier(paid);
  const earned = membershipTier(reward);
  return earned !== 'starter' && (tier === 'starter' || (tier === 'pro' && earned === 'expert'));
}

export function membershipTier(row: unknown, now = Date.now()): MembershipTier {
  if (!row || typeof row !== 'object') return 'starter';
  const value = row as Record<string, unknown>;
  if (value.tier !== 'pro' && value.tier !== 'expert') return 'starter';
  if (
    typeof value.expires_at !== 'string' ||
    !Number.isFinite(Date.parse(value.expires_at)) ||
    Date.parse(value.expires_at) <= now
  )
    return 'starter';
  return value.tier;
}
/** Server query uses the caller JWT and own-row RLS, never user metadata/localStorage. */
export async function serverMembership(client: SupabaseClient, userId: string) {
  if (typeof window !== 'undefined') throw new Error('Server membership called in browser');
  const result = await readMembership(client, userId, 'tier,expires_at');
  if (result.error) return { tier: 'starter' as const, available: false };
  const reward = await activeReferralReward(client, userId);
  // A verified paid tier remains usable even if the independent reward read fails.
  const tier = membershipTier(result.data);
  if (reward.error) return { tier, available: tier !== 'starter' };
  return {
    tier: preferredReferralReward(result.data, reward.data) ? membershipTier(reward.data) : tier,
    available: true,
  };
}
