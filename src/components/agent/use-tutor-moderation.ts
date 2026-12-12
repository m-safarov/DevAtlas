'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ModerationSummary, TutorStrikeNotice } from '@/lib/tutor/shared';
import { accountHeaders } from '@/lib/supabase/session';

/** Load the active block for either panel. A newer warning supersedes the initial read. */
export function useTutorModeration(owner: string | null, open: boolean) {
  const [notice, setNotice] = useState<TutorStrikeNotice | null>(null);
  const pending = useRef<AbortController | null>(null);
  const update = useCallback((warning: TutorStrikeNotice | null) => {
    pending.current?.abort();
    setNotice(warning);
  }, []);

  useEffect(() => {
    if (!open || !owner) return;
    const controller = new AbortController();
    pending.current = controller;
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(8_000)]);
    async function load() {
      const headers = await accountHeaders(owner, signal);
      const res = await fetch('/api/tutor', {
        headers,
        cache: 'no-store',
        redirect: 'error',
        signal,
      });
      if (!res.ok) return;
      const { moderation }: { moderation?: ModerationSummary } = await res.json();
      if (signal.aborted) return;
      const active =
        moderation?.blockReason === 'profanity' ? moderation.profanity : moderation?.offTopic;
      setNotice(moderation?.blocked && active ? active : null);
    }
    // The API rechecks access on every question, even if this preview is unavailable.
    void load().catch(() => undefined);
    return () => controller.abort();
  }, [owner, open]);

  return [notice, update] as const;
}
