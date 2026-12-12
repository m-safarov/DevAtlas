'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAccount } from '@/components/account/account-provider';
import { LoadingState } from '@/components/learning/loading-state';
import { TELEGRAM_CONTINUE_COPY } from '@/lib/integrations/telegram-continue';
import { DEFAULT_LOCALE, localeFromLink } from '@/lib/locale';
import { useSavedLearning } from '@/stores/learning-store';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSessionWithTimeout } from '@/lib/supabase/session';
import { workspaceReturnPath } from '@/lib/workspace-navigation';

export function TelegramContinue({ screen }: { screen: string | null }) {
  const { user, loading, needsMfa, restoreFailed, reload } = useAccount();
  const userId = user?.is_anonymous ? undefined : user?.id;
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const language = localeFromLink(useSearchParams());
  const savedLanguage = useSavedLearning((state) => state.ready ? state.language : DEFAULT_LOCALE);
  const copy = TELEGRAM_CONTINUE_COPY[language ?? savedLanguage];
  const catalogHref = language ? `/courses?lang=${language}` : '/courses';

  useEffect(() => {
    // Only carry the validated language. Telegram launch data stays on the entry page.
    function openDestination(path: string) {
      if (!language) return router.replace(path);
      const url = new URL(path, window.location.origin);
      url.searchParams.set('lang', language);
      router.replace(url.pathname + url.search + url.hash);
    }

    if (screen) {
      openDestination(screen);
      return;
    }
    if (loading || needsMfa || restoreFailed) return;
    if (!userId) {
      router.replace(catalogHref);
      return;
    }
    // Switching the interface language must not retry a failed request.
    if (failed) return;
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
      if (!controller.signal.aborted) openDestination(path);
    }

    void openLesson().catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [failed, catalogHref, language, loading, needsMfa, restoreFailed, router, screen, userId]);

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
              }}
            >
              {copy.retry}
            </button>
            <Link className="button" href={catalogHref}>{copy.catalog}</Link>
          </div>
        </>
      ) : <LoadingState label={screen ? copy.opening : copy.loading} />}
    </section>
  );
}
