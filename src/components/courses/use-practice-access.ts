'use client';

import { useEffect, useState } from 'react';
import { useAccount } from '@/components/account/account-provider';
import { billingFetch } from '@/lib/billing/billing-client';
import type { BillingStatus } from '@/lib/billing/billing-server';
import type { PracticeAccess } from '@/lib/billing/practice-access';
import { planForTier, planIncludes, type PlanFeature } from '@/lib/billing/plans';
import { MEMBERSHIP_REFRESH_EVENT } from './use-membership-status';

/** Course exercises are available before account setup or sign-in. */
export function usePracticeAccess(): PracticeAccess {
  return 'open';
}

/** Refreshes paid feature access when the tab or membership is refreshed. */
export function usePlanAccess(feature: PlanFeature, enabled = true): PracticeAccess {
  const { configured, loading, user } = useAccount();
  const userId = user?.id ?? null;
  const [result, setResult] = useState<{
    userId: string;
    feature: PlanFeature;
    access: PracticeAccess;
  } | null>(null);

  useEffect(() => {
    if (!configured || loading || !userId || !enabled) return;
    let active = true;
    const load = () => {
      billingFetch<BillingStatus & { isPrivileged?: boolean }>('/api/billing/status', {
        login: false,
      })
        .then((status) => {
          const membership = status?.membership;
          const isPriv = Boolean(status?.isPrivileged);
          const access =
            isPriv || (membership?.active && planIncludes(planForTier(membership.tier), feature))
              ? 'open'
              : 'locked';
          if (active) setResult({ userId, feature, access });
        })
        .catch(() => {
          if (active) setResult({ userId, feature, access: 'locked' });
        });
    };
    load();
    const onFocus = () => load();
    const onVisible = () => {
      if (!document.hidden) load();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener(MEMBERSHIP_REFRESH_EVENT, load);
    return () => {
      active = false;
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener(MEMBERSHIP_REFRESH_EVENT, load);
    };
  }, [configured, loading, userId, feature, enabled]);

  if (!configured) return process.env.NODE_ENV === 'production' ? 'locked' : 'open';
  if (loading) return 'loading';
  if (!userId) return 'locked';
  return result?.userId === userId && result.feature === feature ? result.access : 'loading';
}
