'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { useAccount } from '@/components/account/account-provider';
import { billingFetch } from '@/lib/billing/billing-client';
import type { BillingStatus } from '@/lib/billing/billing-server';
import { planForTier, type PlanId } from '@/lib/billing/plans';

export type LivePlanStatus = {
  loading: boolean;
  plan: PlanId;
  active: boolean;
  expiresAt: string | null;
  source: NonNullable<BillingStatus['membership']>['source'] | null;
  isPrivileged: boolean;
  isOwner: boolean;
  refresh: () => void;
};

export const MEMBERSHIP_REFRESH_EVENT = 'devatlas:membership-refresh';
const CACHE_TTL_MS = 30_000;
const start: LivePlanStatus = {
  loading: false,
  plan: 'start',
  active: false,
  expiresAt: null,
  source: null,
  isPrivileged: false,
  isOwner: false,
  refresh: broadcastMembershipRefresh,
};
const loadingPlan = { ...start, loading: true };

function effectiveAccess(status: BillingStatus): LivePlanStatus {
  if (status.isPrivileged === true) {
    return {
      ...start,
      active: true,
      plan: 'ultra',
      isPrivileged: true,
      isOwner: status.isOwner === true,
    };
  }
  const paid = status.membership;
  if (!paid?.active || !(Date.parse(paid.expiresAt) > Date.now())) return start;
  return {
    ...start,
    plan: planForTier(paid.tier),
    active: true,
    source: paid.source,
    expiresAt: paid.expiresAt,
  };
}

// Never restore an access decision from browser storage. Share one live result per session.
let cached: { userId: string; nextRead: number; value: LivePlanStatus } | undefined;
let pending: { userId: string; controller: AbortController } | undefined;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function requestStatus(userId: string, force = false) {
  if (!force && pending?.userId === userId) return;
  if (!force && cached?.userId === userId && cached.nextRead > Date.now()) return;
  pending?.controller.abort();
  const controller = new AbortController();
  pending = { userId, controller };
  if (
    cached?.userId === userId &&
    cached.value.expiresAt &&
    Date.parse(cached.value.expiresAt) <= Date.now()
  ) {
    cached = undefined;
    listeners.forEach((listener) => listener());
  }
  const result = await billingFetch<BillingStatus>('/api/billing/status', {
    login: false,
    expectedUserId: userId,
    signal: controller.signal,
  }).catch(() => null);
  if (controller.signal.aborted) return;
  pending = undefined;
  const valid = result?.signedIn && result.userId === userId;
  const value = valid ? effectiveAccess(result) : start;
  const expires = value.expiresAt ? Date.parse(value.expiresAt) : Infinity;
  cached = { userId, value, nextRead: Math.min(expires, Date.now() + (valid ? CACHE_TTL_MS : 0)) };
  listeners.forEach((listener) => listener());
  return valid ? value : undefined;
}

/** Re-read the effective plan before showing or claiming a database event. */
export async function refreshMemberPlan(userId: string) {
  const verified = await requestStatus(userId, true);
  if (verified) window.dispatchEvent(new Event(MEMBERSHIP_REFRESH_EVENT));
  return verified;
}

/** Triggers an immediate plan re-fetch across open tabs/components (e.g., right after Admin grants a plan). */
export function broadcastMembershipRefresh() {
  pending?.controller.abort();
  pending = undefined;
  cached = undefined;
  listeners.forEach((listener) => listener());
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(MEMBERSHIP_REFRESH_EVENT));
}

/**
 * Live server-verified subscription tier for the signed-in user.
 * Shares a single deduplicated request across Header, Sidebar, and Settings, and refreshes
 * immediately on explicit refresh events or when returning to the tab after TTL expiry.
 */
export function useMembershipStatus(enabled = true): LivePlanStatus {
  const { configured, loading, user, needsMfa, recovery, restoreFailed } = useAccount();
  const userId = needsMfa || recovery || restoreFailed || user?.is_anonymous ? undefined : user?.id;
  const active = Boolean(enabled && configured && !loading && userId);
  const plan = useSyncExternalStore(
    subscribe,
    () => (cached && cached.userId === userId ? cached.value : loadingPlan),
    () => loadingPlan,
  );

  useEffect(() => {
    if (!userId && !loading) {
      pending?.controller.abort();
      pending = undefined;
      cached = undefined;
    }
    if (!active || !userId) return;
    const load = () => void requestStatus(userId);
    const onVisible = () => {
      if (!document.hidden) load();
    };
    load();
    window.addEventListener('focus', load);
    window.addEventListener('online', load);
    window.addEventListener(MEMBERSHIP_REFRESH_EVENT, load);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', load);
      window.removeEventListener('online', load);
      window.removeEventListener(MEMBERSHIP_REFRESH_EVENT, load);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [active, userId, loading]);

  useEffect(() => {
    if (!active || !userId) return;
    // Role changes don't create grant events. Revalidate while this tab remains open.
    if (plan.isPrivileged) {
      const timer = setInterval(() => {
        if (!document.hidden) void requestStatus(userId);
      }, CACHE_TTL_MS);
      return () => clearInterval(timer);
    }
    if (!plan.expiresAt) return;
    const delay = Date.parse(plan.expiresAt) - Date.now();
    if (!Number.isFinite(delay)) return;
    const timer = setTimeout(
      () => void requestStatus(userId),
      Math.min(2_147_483_000, Math.max(0, delay) + 1),
    );
    return () => clearTimeout(timer);
  }, [active, plan, userId]);

  if (!enabled || !configured || (!userId && !loading)) return start;
  return loading ? loadingPlan : plan;
}
