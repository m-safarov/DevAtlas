'use client';

import { useEffect, useRef, useState } from 'react';

/** Cancel a pending page-session request when the account or the selected lesson changes. */
export function useOpenAdminPage(
  userId: string | undefined,
  path: '/admin' | `/admin/courses/${string}`,
) {
  const [request, setRequest] = useState<{ key: string; state: 'loading' | 'error' }>();
  const pending = useRef<AbortController | null>(null);
  const key = userId + '|' + path;
  // Returning to the same account or lesson must not revive a cancelled request.
  if (request && request.key !== key) setRequest(undefined);
  useEffect(() => {
    return () => {
      pending.current?.abort();
      pending.current = null;
    };
  }, [key]);

  async function open() {
    if (!userId || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setRequest({ key, state: 'loading' });
    try {
      const { openAdminPage } = await import('./admin-api');
      await openAdminPage(path, userId, controller.signal);
    } catch {
      if (controller.signal.aborted) return;
      pending.current = null;
      setRequest({ key, state: 'error' });
    }
  }

  return { state: request?.state ?? 'idle', open };
}
