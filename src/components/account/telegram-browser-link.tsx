'use client';

import { useSyncExternalStore } from 'react';
import { TELEGRAM_CONTINUE_PATH } from '@/lib/integrations/telegram-continue';
import type { InterfaceLocale } from '@/lib/locale';

const copy = {
  ru: 'Открыть в системном браузере для входа через Google',
  tg: 'Барои ворид шудан бо Google дар браузери система кушоед',
  en: 'Open in your system browser to sign in with Google',
  es: 'Abrir en el navegador del sistema para iniciar sesión con Google',
} satisfies Record<InterfaceLocale, string>;

function isTelegramLaunch() {
  const { pathname, hash } = window.location;
  const launch = new URLSearchParams(hash.slice(1));
  return (
    pathname === TELEGRAM_CONTINUE_PATH &&
    (launch.has('tgWebAppPlatform') || launch.has('tgWebAppData'))
  );
}

function subscribe(callback: () => void) {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
}

export function TelegramBrowserLink({ language }: { language: InterfaceLocale }) {
  const show = useSyncExternalStore(subscribe, isTelegramLaunch, () => false);
  if (!show) return null;
  return (
    <a
      className="guest-button"
      href={TELEGRAM_CONTINUE_PATH + window.location.search}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(event) => {
        const app = (
          window as Window & { Telegram?: { WebApp?: { openLink?: (url: string) => void } } }
        ).Telegram?.WebApp;
        if (app?.openLink) {
          app.openLink(event.currentTarget.href);
          event.preventDefault();
        }
      }}
    >
      {copy[language]}
    </a>
  );
}
