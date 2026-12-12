'use client';
import { useParams } from 'next/navigation';
import { isInterfaceLocale, type ActiveInterfaceLocale } from '@/lib/locale';
import { GrowthBootstrap } from '@/components/providers/growth-bootstrap';
import { LearningProvider } from '@/components/providers/learning-provider';
import { TelegramMiniApp } from '@/components/providers/telegram-mini-app';
import { AccountProvider } from '@/components/account/account-provider';
import { Atmosphere } from '@/components/layout/atmosphere';
import { AccountShell } from '@/components/account/account-shell';

// This small presentation-only cache lets the browser paint the last theme
// before account-scoped progress has finished loading. The store remains the
// source of truth once the active account is ready.
const themeBootstrap = `(function(){try{var theme=localStorage.getItem('devatlas-theme');if(!theme){var saved=localStorage.getItem('react-mentor-learning-v2');theme=saved?JSON.parse(saved).state?.theme:null}if(theme==='dark'||theme==='light')document.documentElement.dataset.theme=theme}catch(_){}})();`;

export function RootDocument({
  children,
  fallback,
  className,
}: {
  children: React.ReactNode;
  fallback: ActiveInterfaceLocale;
  className: string;
}) {
  const { landingLocale, catalogLocale } = useParams();
  const segment = landingLocale ?? catalogLocale;
  const locale = isInterfaceLocale(segment) ? segment : fallback;
  return (
    <html lang={locale} data-theme="dark" suppressHydrationWarning className={className}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body>
        <Atmosphere />
        <TelegramMiniApp />
        <AccountProvider initialLocale={locale}>
          <LearningProvider initialLocale={locale}>
            {landingLocale ? (
              <>
                <GrowthBootstrap />
                {children}
              </>
            ) : (
              <AccountShell initialLocale={locale}>{children}</AccountShell>
            )}
          </LearningProvider>
        </AccountProvider>
      </body>
    </html>
  );
}
