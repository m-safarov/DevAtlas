'use client';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useAccount } from './account-provider';
import { useAppStore } from '@/stores/app-store';
import { CourseBoundary } from '@/components/courses/course-boundary';
import { useLearningStore } from '@/stores/learning-store';
import { ACCOUNT_COPY, accountErrorKey } from '@/lib/account-copy';
import type { InterfaceLocale } from '@/lib/locale';
import { PublicToolbar } from '@/components/layout/public-toolbar';
import { Brand } from '@/components/layout/brand';
import { PageTransition } from '@/components/layout/page-transition';
import { LoadingState } from '@/components/learning/loading-state';
import { GrowthBootstrap } from '@/components/providers/growth-bootstrap';
import { HELPDESK_PATH } from '@/lib/projects/helpdesk-copy';

type AppShellParts = typeof import('./app-shell-parts');
let loadedParts: AppShellParts | null = null;
let partsRequest: Promise<AppShellParts> | null = null;
function loadAppShellParts() {
  partsRequest ??= import('./app-shell-parts').then(
    (parts) => (loadedParts = parts),
    (cause) => {
      partsRequest = null;
      throw cause;
    },
  );
  return partsRequest;
}

function isPublicPath(pathname: string) {
  return (
    pathname === '/' ||
    pathname === '/privacy' ||
    pathname === '/terms' ||
    pathname === '/onboarding' ||
    pathname === '/career-test' ||
    pathname.startsWith('/verify/') ||
    pathname.startsWith('/u/')
  );
}

function SignInRedirect({ pathname }: { pathname: string }) {
  const router = useRouter();
  useEffect(() => {
    // Only carry the known private route. Query strings and fragments can contain auth data.
    router.replace('/login?next=' + encodeURIComponent(pathname));
  }, [pathname, router]);
  return <AccountGateLoading />;
}

function AccountGateLoading() {
  const language = useLearningStore((state) => state.language);
  return (
    <div className="account-screen flex min-h-[100dvh] items-center justify-center">
      <LoadingState label={ACCOUNT_COPY[language].opening} size="lg" />
    </div>
  );
}

const AuthScreen = dynamic(() => import('./auth-screen').then((module) => module.AuthScreen), {
  loading: AccountGateLoading,
});
const FirstProfileScreen = dynamic(
  () => import('./account-gates').then((module) => module.FirstProfileScreen),
  {
    loading: AccountGateLoading,
  },
);
const MfaChallengeScreen = dynamic(
  () => import('./account-gates').then((module) => module.MfaChallengeScreen),
  {
    loading: AccountGateLoading,
  },
);
const PasswordRecoveryScreen = dynamic(
  () => import('./account-gates').then((module) => module.PasswordRecoveryScreen),
  {
    loading: AccountGateLoading,
  },
);
const TutorDrawer = dynamic(() =>
  import('@/components/layout/tutor-drawer').then((module) => module.TutorDrawer),
);
const NotificationToaster = dynamic(
  () => import('./notification-toaster').then((module) => module.NotificationToaster),
  { ssr: false },
);

export function AccountShell({
  children,
  initialLocale = 'ru',
}: {
  children: React.ReactNode;
  /** Language negotiated by the server, used until the saved profile is loaded. */
  initialLocale?: InterfaceLocale;
}) {
  const account = useAccount();
  const pathname = usePathname();
  const course = useLearningStore((state) => state.selectedCourse);
  // While the account loads, the store still holds its Russian default, so the loading
  // screen follows the server-negotiated language until the saved profile is ready.
  const storeReady = useLearningStore((state) => state.ready);
  const storeLanguage = useLearningStore((state) => state.language);
  const copy = ACCOUNT_COPY[account.loading && !storeReady ? initialLocale : storeLanguage];
  const tutorOpen = useAppStore((state) => state.tutorDrawerOpen);
  const [tutorMounted, setTutorMounted] = useState(false);
  if (tutorOpen && !tutorMounted) setTutorMounted(true);
  const [parts, setParts] = useState(loadedParts);
  const [partsFailed, setPartsFailed] = useState(false);
  const [installHost, setInstallHost] = useState<HTMLDivElement | null>(null);
  const isAdminPath =
    pathname === '/__devatlas_missing__' || pathname === '/admin' || pathname.startsWith('/admin/');
  const needsParts = !parts && !partsFailed && !isAdminPath && !isPublicPath(pathname);
  useEffect(() => {
    // Starts together with the account restore, so both are usually ready at the same time.
    if (!needsParts) return;
    let active = true;
    loadAppShellParts().then(
      (loaded) => active && setParts(loaded),
      () => active && setPartsFailed(true),
    );
    return () => {
      active = false;
    };
  }, [needsParts]);
  // Admin routes render their own shell and are authorized before this component.
  if (isAdminPath) return <div className="min-h-svh text-foreground">{children}</div>;
  // Public pages must remain readable without Supabase, guest mode or login.
  if (isPublicPath(pathname))
    return (
      <>
        <GrowthBootstrap />
        {children}
      </>
    );
  if (account.loading)
    return (
      <div className="account-screen flex min-h-[100dvh] items-center justify-center">
        <LoadingState label={copy.opening} size="lg" />
      </div>
    );
  if (account.restoreFailed)
    return (
      <div className="account-screen">
        <section className="auth-card">
          <Brand variant="auth" />
          <h1>{copy.restoring}</h1>
          <p role="alert" className="error-message">
            {copy[accountErrorKey(account.error, 'restoreError')]}
          </p>
          <button className="button primary" onClick={account.reload}>
            {copy.retry}
          </button>
        </section>
      </div>
    );
  if (account.needsMfa) return <MfaChallengeScreen />;
  if (account.user && account.recovery) return <PasswordRecoveryScreen />;
  if (account.user && account.error)
    return (
      <div className="account-screen">
        <section className="auth-card">
          <Brand variant="auth" />
          <h1>{copy.openFailed}</h1>
          <p role="alert" className="error-message">
            {copy[accountErrorKey(account.error, 'openError')]}
          </p>
          <button className="button primary" onClick={account.reload}>
            {copy.retry}
          </button>
          <button className="guest-button" onClick={account.signOut}>
            {copy.logout}
          </button>
        </section>
      </div>
    );
  if (account.user && !account.profile) return <FirstProfileScreen />;
  if (
    !account.user &&
    !account.guest &&
    (pathname === HELPDESK_PATH ||
      pathname.startsWith('/labs/') ||
      /^\/courses\/[^/]+\/project$/.test(pathname) ||
      pathname === '/arena' ||
      pathname === '/workshops' ||
      pathname.startsWith('/workshops/') ||
      pathname === '/programs' ||
      pathname === '/sandbox' ||
      pathname === '/visualizers')
  ) {
    return (
      <div className="min-h-[100dvh] px-4 py-8 text-foreground sm:px-8">
        <GrowthBootstrap />
        <div className="mx-auto max-w-6xl">
          <PublicToolbar />
          {children}
        </div>
      </div>
    );
  }
  if (
    !account.user &&
    !account.guest &&
    ['/profile', '/profile/edit', '/settings', '/bookmarks', '/progress'].includes(pathname)
  )
    return <SignInRedirect pathname={pathname} />;
  if (partsFailed)
    return (
      <div className="account-screen">
        <section className="auth-card">
          <Brand variant="auth" />
          <h1>{copy.openFailed}</h1>
          <button
            className="button primary"
            onClick={() => {
              setPartsFailed(false);
            }}
          >
            {copy.retry}
          </button>
        </section>
      </div>
    );
  if (!parts)
    return (
      <div className="account-screen flex min-h-[100dvh] items-center justify-center">
        <LoadingState label={copy.opening} size="lg" />
      </div>
    );
  const { ActivityTracker, Header, MobileTabBar, Sidebar, SiteAgent } = parts;
  if (!account.user && (!account.guest || pathname === '/login' || pathname === '/auth/callback'))
    return (
      <PageTransition>
        <GrowthBootstrap installHost={installHost} />
        <AuthScreen installRef={setInstallHost} />
      </PageTransition>
    );
  return (
    <>
      <GrowthBootstrap installHost={installHost} />
      <ActivityTracker key={'activity:' + (account.user?.id || 'guest') + course} />
      <Header />
      <Sidebar installRef={setInstallHost} />
      <main className="app-main">
        <div className="page-container">
          <Suspense fallback={children}>
            <CourseBoundary>{children}</CourseBoundary>
          </Suspense>
        </div>
      </main>
      <MobileTabBar />
      <SiteAgent key={'agent:' + (account.user?.id || 'guest') + course} />
      {tutorMounted && <TutorDrawer key={'tutor:' + (account.user?.id || 'guest') + course} />}
      {account.user && !account.user.is_anonymous && (
        <NotificationToaster key={'notes:' + account.user.id} userId={account.user.id} />
      )}
    </>
  );
}
