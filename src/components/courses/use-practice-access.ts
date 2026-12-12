'use client';

import { useAccount } from '@/components/account/account-provider';
import type { PracticeAccess } from '@/lib/billing/practice-access';
import { planIncludes, type PlanFeature } from '@/lib/billing/plans';
import { useMembershipStatus } from './use-membership-status';

/** Course exercises are available before account setup or sign-in. */
export function usePracticeAccess(): PracticeAccess {
  return 'open';
}

/** Refreshes paid feature access when the tab or membership is refreshed. */
export function usePlanAccess(feature: PlanFeature, enabled = true): PracticeAccess {
  const { configured, loading, user } = useAccount();
  const status = useMembershipStatus(enabled);
  if (!configured) return process.env.NODE_ENV === 'production' ? 'locked' : 'open';
  if (loading) return 'loading';
  if (!user) return 'locked';
  if (!enabled || status.loading) return 'loading';
  return planIncludes(status.plan, feature) ? 'open' : 'locked';
}
