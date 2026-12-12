'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { useAccount } from '@/components/account/account-provider';
import { readActivity } from '@/lib/account/activity-storage';
import { onboardingStorageKey, parseOnboarding } from '@/lib/onboarding';

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  return () => window.removeEventListener('storage', callback);
}

/** Both the plan banner and calendar must read the same account and react to changes in other tabs. */
export function useSavedOnboarding() {
  const { user } = useAccount();
  const key = onboardingStorageKey(user?.id ?? null);
  // undefined on the server; the saved plan string in the browser.
  const raw = useSyncExternalStore(
    subscribe,
    () => readActivity(key),
    () => undefined,
  );
  return useMemo(() => (raw === undefined ? undefined : parseOnboarding(raw)), [raw]);
}
