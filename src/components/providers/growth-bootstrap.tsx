'use client';

import { createPortal } from 'react-dom';
import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { useAccount } from '@/components/account/account-provider';
import { billingFetch } from '@/lib/billing/billing-client';
import { useLearningStore } from '@/stores/learning-store';
import type { InterfaceLocale } from '@/lib/locale';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const INSTALL_COPY: Record<InterfaceLocale, { label: string; dismiss: string }> = {
  tg: { label: 'Насб ба телефон (App)', dismiss: 'Пӯшидан' },
  ru: { label: 'Установить приложение', dismiss: 'Закрыть' },
  en: { label: 'Install DevAtlas App', dismiss: 'Dismiss' },
};

const REF_STORAGE_KEY = 'devatlas-captured-ref-v1';
const DISMISS_KEY = 'devatlas-pwa-dismissed-v1';
const INVITE_COPY = {
  en: {
    attributed: 'Your invitation has been recorded.',
    rejected: 'This invitation could not be applied.',
    failed: 'Your invitation could not be checked.',
    retry: 'Retry',
  },
  ru: {
    attributed: 'Ваше приглашение учтено.',
    rejected: 'Не удалось применить это приглашение.',
    failed: 'Не удалось проверить приглашение.',
    retry: 'Повторить',
  },
  tg: {
    attributed: 'Даъвати шумо сабт шуд.',
    rejected: 'Ин даъват истифода нашуд.',
    failed: 'Даъватро санҷидан муяссар нашуд.',
    retry: 'Боз кӯшиш кунед',
  },
};

export function GrowthBootstrap({ installHost }: { installHost?: HTMLDivElement | null }) {
  const locale = useLearningStore((s) => s.language);
  const { user, loading, needsMfa } = useAccount();
  const userId = user && !user.is_anonymous ? user.id : null;
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [invite, setInvite] = useState<{
    userId: string;
    result: 'attributed' | 'rejected' | 'failed';
  } | null>(null);
  const [inviteRetry, setInviteRetry] = useState(0);

  useEffect(() => {
    if (
      loading ||
      needsMfa ||
      !userId ||
      !document.cookie.split('; ').includes('devatlas-pending-invite=1')
    )
      return;
    const controller = new AbortController();
    billingFetch<{ attribution: string }>('/api/referrals', {
      method: 'POST',
      body: { action: 'claim' },
      signal: controller.signal,
    })
      .then(({ attribution }) => {
        if (controller.signal.aborted) return;
        if (attribution === 'attributed') setInvite({ userId, result: 'attributed' });
        else if (attribution === 'ineligible' || attribution === 'invalid_code')
          setInvite({ userId, result: 'rejected' });
      })
      .catch(() => {
        if (!controller.signal.aborted) setInvite({ userId, result: 'failed' });
      });
    return () => controller.abort();
  }, [loading, needsMfa, userId, inviteRetry]);

  useEffect(() => {
    // Referral attribution uses the public referral link, independent of Telegram identity.
    try {
      const params = new URLSearchParams(window.location.search);
      const ref = (params.get('ref') || '').trim();
      if (/^[a-zA-Z0-9_-]{2,32}$/.test(ref)) {
        const previous = window.localStorage.getItem(REF_STORAGE_KEY);
        if (previous !== ref) {
          window.localStorage.setItem(REF_STORAGE_KEY, ref);
          const visitorHash = `v_${Math.random().toString(36).slice(2, 12)}`;
          void fetch('/api/referrals/track', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              code: ref,
              landingPath: window.location.pathname,
              visitorHash,
            }),
          }).catch(() => undefined);
        }
      }
    } catch {
      // Ignore storage/URL errors.
    }

    // Register PWA Service Worker
    if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }

    // Listen for PWA Install prompt
    try {
      if (window.sessionStorage.getItem(DISMISS_KEY) === '1') {
        queueMicrotask(() => setDismissed(true));
      }
    } catch {
      // Ignore sessionStorage errors.
    }

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const visibleInvite = invite?.userId === userId ? invite : null;
  if (!visibleInvite && (!installEvent || dismissed)) return null;
  const copy = INSTALL_COPY[locale];
  const inviteCopy = INVITE_COPY[locale];

  async function handleInstall() {
    if (!installEvent) return;
    await installEvent.prompt().catch(() => undefined);
    setInstallEvent(null);
  }

  function handleDismiss() {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors.
    }
  }

  const installPrompt = (
    <div className={installHost ? 'install-actions' : 'install-actions install-floating'}>
      <button type="button" onClick={() => void handleInstall()} className="install-action">
        <Download size={14} aria-hidden="true" />
        {copy.label}
      </button>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label={copy.dismiss}
        className="install-dismiss"
      >
        <X size={15} aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <>
      {visibleInvite && (
        <div className="fixed bottom-36 left-4 z-40 flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2">
          <p role="status">{inviteCopy[visibleInvite.result]}</p>
          {visibleInvite.result === 'failed' && (
            <button
              type="button"
              className="button subtle"
              onClick={() => {
                setInvite(null);
                setInviteRetry((value) => value + 1);
              }}
            >
              {inviteCopy.retry}
            </button>
          )}
          <button
            type="button"
            className="button subtle"
            aria-label={copy.dismiss}
            onClick={() => setInvite(null)}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}
      {installEvent &&
        !dismissed &&
        (installHost ? createPortal(installPrompt, installHost) : installPrompt)}
    </>
  );
}
