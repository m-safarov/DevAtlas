'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { PageTransition } from '@/components/layout/page-transition';
import { ACCOUNT_COPY } from '@/lib/account-copy';
import { useLearningStore } from '@/stores/learning-store';
import { WORKSPACE_AUTH_RETURN, workspaceReturnPath } from '@/lib/workspace-navigation';

/** The account shell mounts this only once the browser session can enter the app. */
export function AccountRedirect({ label }: { label: 'openingLessons' | 'signedInOpening' }) {
  const router = useRouter();
  const language = useLearningStore((state) => state.language);
  const navigating = useRef(false);
  useEffect(() => {
    if (navigating.current) return;
    navigating.current = true;
    const { origin, pathname, search } = window.location;
    let next = new URLSearchParams(search).get('next');
    if (pathname === '/auth/callback') {
      try {
        next = sessionStorage.getItem(WORKSPACE_AUTH_RETURN);
        sessionStorage.removeItem(WORKSPACE_AUTH_RETURN);
      } catch {
        // A blocked store defaults to the start of the workspace.
      }
    }
    router.replace(workspaceReturnPath(next, origin) ?? '/home');
  }, [router]);
  return (
    <PageTransition>
      <p role="status">{ACCOUNT_COPY[language][label]}</p>
    </PageTransition>
  );
}
