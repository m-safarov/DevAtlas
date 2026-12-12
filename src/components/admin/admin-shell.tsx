'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { useAccount } from '@/components/account/account-provider';
import { errorText, ERRORS, useAdminCall } from './admin-api';
import { AdminNavigation } from './admin-navigation';
import { ResourceStatus } from './admin-resource';
import styles from './admin.module.css';

function VerifiedPanel({ children }: { children: ReactNode }) {
  const adminCall = useAdminCall();
  const [error, setError] = useState('');
  const [verified, setVerified] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let busy = false;
    async function check() {
      if (busy || document.hidden || controller.signal.aborted) return;
      busy = true;
      try {
        // Recheck the current token, role and MFA before renewing the 15-minute cookie.
        await adminCall('/api/admin/page-session', { method: 'POST', body: {} }, controller.signal);
        if (!controller.signal.aborted) {
          setVerified(true);
          setError('');
        }
      } catch (cause) {
        if (!controller.signal.aborted) setError(errorText(cause));
      } finally {
        busy = false;
      }
    }
    void check();
    const timer = setInterval(check, 10 * 60_000);
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      controller.abort();
      clearInterval(timer);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, [adminCall]);
  if (error) return <AccessError error={error} />;
  if (!verified) return <ResourceStatus />;
  return (
    <div className={styles.console}>
      <AdminNavigation />
      <div className={styles.consolePage}>{children}</div>
    </div>
  );
}

function AccessError({ error }: { error: string }) {
  return (
    <div className={styles.section}>
      <ResourceStatus error={error} />
      <Link href="/settings" className="button subtle">Танзимоти ҳисоб</Link>
    </div>
  );
}

/** A server-rendered page cookie can outlive a browser account switch. */
export function AdminShell({ actorId, children }: { actorId: string; children: ReactNode }) {
  const account = useAccount();
  if (account.loading) return <ResourceStatus />;
  if (account.needsMfa) return <AccessError error={ERRORS.mfa_required} />;
  if (account.restoreFailed || account.recovery || account.user?.id !== actorId)
    return <AccessError error={ERRORS.account_changed} />;
  return <VerifiedPanel key={actorId}>{children}</VerifiedPanel>;
}
