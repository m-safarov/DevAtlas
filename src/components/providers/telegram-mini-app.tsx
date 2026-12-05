'use client';

import { useEffect } from 'react';

type TelegramClient = Window & {
  Telegram?: { WebApp?: { ready?: () => void; expand?: () => void } };
};

export function TelegramMiniApp() {
  useEffect(() => {
    const launch = new URLSearchParams(window.location.hash.slice(1));
    if (!launch.has('tgWebAppData') && !launch.has('tgWebAppPlatform')) return;

    // Launch parameters only enable the SDK. DevAtlas authenticates its own account.
    function signalReady() {
      const app = (window as TelegramClient).Telegram?.WebApp;
      app?.ready?.();
      app?.expand?.();
    }

    if ((window as TelegramClient).Telegram?.WebApp) {
      signalReady();
      return;
    }

    const sdk = document.createElement('script');
    sdk.src = 'https://telegram.org/js/telegram-web-app.js';
    sdk.async = true;
    sdk.addEventListener('load', signalReady, { once: true });
    document.head.append(sdk);
    return () => {
      sdk.removeEventListener('load', signalReady);
      sdk.remove();
    };
  }, []);

  return null;
}
