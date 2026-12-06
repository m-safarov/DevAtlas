'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAccount } from '@/components/account/account-provider';
import { LoadingState } from '@/components/learning/loading-state';
import type { TELEGRAM_CONTINUE_COPY } from '@/lib/integrations/telegram-continue';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSessionWithTimeout } from '@/lib/supabase/session';
import { workspaceReturnPath } from '@/lib/workspace-navigation';

export function TelegramContinue({ copy, screen }: { copy: typeof TELEGRAM_CONTINUE_COPY.ru; screen: string | null }) {
  const { user, loading, needsMfa, restoreFailed, reload } = useAccount();
  const userId = user?.is_anonymous ? undefined : user?.id;
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (screen) {
      router.replace(screen);
      return;
    }
    if (loading || needsMfa || restoreFailed) return;
    if (!userId) {
      router.replace('/courses');
      return;
    }
    const controller = new AbortController();

    async function openLesson() {
      const client = getSupabaseBrowserClient();
      if (!client) throw new Error('Account unavailable');
      const { data, error } = await getSessionWithTimeout(client);
      if (error || !data.session || data.session.user.id !== userId)
        throw new Error('Account session changed');
      const response = await fetch('/api/learning/continue', {
        headers: { Authorization: 'Bearer ' + data.session.access_token },
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]),
      });
      if (!response.ok) throw new Error('Lesson unavailable');
      const { href } = (await response.json()) as { href?: string };
      const path = workspaceReturnPath(href ?? null, window.location.origin);
      if (!path) throw new Error('Invalid lesson destination');
      if (!controller.signal.aborted) router.replace(path);
    }

    void openLesson().catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [attempt, loading, needsMfa, restoreFailed, router, screen, userId]);

  return (
    <section className="flex min-h-56 flex-col items-center justify-center gap-4 text-center">
      {failed || restoreFailed ? (
        <>
          <p role="alert">{copy.failed}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              className="button primary"
              type="button"
              onClick={() => {
                setFailed(false);
                if (restoreFailed) void reload();
                else setAttempt((value) => value + 1);
              }}
            >
              {copy.retry}
            </button>
            <Link className="button" href="/courses">{copy.catalog}</Link>
          </div>
        </>
      ) : <LoadingState label={screen ? copy.opening : copy.loading} />}
    </section>
  );
}
