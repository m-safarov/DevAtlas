'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { BookmarkSyncContext } from '@/components/learning/bookmark-sync-context';
import type { Session, SupabaseClient, User } from '@supabase/supabase-js';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { isRetryableAuthError, loadSupabaseBrowserClient } from '@/lib/supabase/lazy-client';
import { getSessionWithTimeout } from '@/lib/supabase/session';
import { isPrivilegedUser } from '@/lib/account/roles';
import { ACCOUNT_COPY, accountErrorKey } from '@/lib/account-copy';
import { verifySavedSession } from '@/lib/account/session';
import { startAccountSync, type SyncStatus } from '@/lib/account/sync';
import { switchLearningAccount, useLearningStore } from '@/stores/learning-store';
import { useAppStore } from '@/stores/app-store';
import { dateKey } from '@/lib/learning';
import { getManualLocale, type ActiveInterfaceLocale } from '@/lib/locale';

export interface AccountProfile {
  displayName: string;
  avatarPath: string | null;
  avatarUrl: string | null;
}
interface AccountContext {
  configured: boolean;
  loading: boolean;
  user: User | null;
  profile: AccountProfile | null;
  guest: boolean;
  restoreFailed: boolean;
  error: string;
  needsMfa: boolean;
  syncStatus: SyncStatus;
  recovery: boolean;
  reload: () => Promise<void>;
  saveProfile: (name: string, avatarPath?: string | null) => Promise<void>;
  signOut: () => Promise<void>;
  continueAsGuest: () => void;
  syncNow: () => Promise<void>;
}
const Context = createContext<AccountContext | null>(null);
const GUEST_KEY = 'react-mentor-guest';
const errors = ACCOUNT_COPY.ru;

function guestInThisTab() {
  try {
    return sessionStorage.getItem(GUEST_KEY) === 'true';
  } catch {
    return false;
  }
}

function rememberGuest(guest: boolean) {
  try {
    if (guest) sessionStorage.setItem(GUEST_KEY, 'true');
    else sessionStorage.removeItem(GUEST_KEY);
  } catch {
    // Guest access still works in memory when browser storage is unavailable.
  }
}

async function signedAvatar(client: SupabaseClient, path: string) {
  const result = await client.storage
    .from('react-mentor-avatars')
    .createSignedUrl(path, 3600)
    .catch(() => null);
  return result?.data?.signedUrl ?? null;
}

async function readProfile(client: SupabaseClient, userId: string, active: () => boolean) {
  const { data, error } = await client
    .from('react_mentor_profiles')
    .select('display_name,avatar_path')
    .eq('user_id', userId)
    .abortSignal(AbortSignal.timeout(15_000))
    .maybeSingle();
  if (error) throw new Error(errors.profileLoadError);
  if (!data || !active()) return null;
  const avatarPath =
    typeof data.avatar_path === 'string' && data.avatar_path.startsWith(userId + '/')
      ? data.avatar_path
      : null;
  const avatarUrl = avatarPath ? await signedAvatar(client, avatarPath) : null;
  return { displayName: data.display_name, avatarPath, avatarUrl };
}

export function useAccount() {
  const context = useContext(Context);
  if (!context) throw new Error('AccountProvider required');
  return context;
}

export function AccountProvider({
  children,
  initialLocale = 'ru',
}: {
  children: React.ReactNode;
  initialLocale?: ActiveInterfaceLocale;
}) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true),
    [profile, setProfile] = useState<AccountProfile | null>(null);
  const [guest, setGuest] = useState(false),
    [error, setError] = useState(''),
    [needsMfa, setNeedsMfa] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local'),
    [recoveryUser, setRecoveryUser] = useState<string | null>(null);
  const [restoreFailed, setRestoreFailed] = useState(false);
  const generation = useRef(0),
    scope = useRef<string | null | undefined>(undefined);
  const coordinator = useRef<ReturnType<typeof startAccountSync> | null>(null);
  const currentSession = useRef<Session | null>(null);
  const sessionReady = useRef(false),
    retryRestoration = useRef(false);

  const selectWorkspace = useCallback(
    (userId: string | null) => {
      if (scope.current === userId) return;
      switchLearningAccount(userId, getManualLocale() || initialLocale);
      scope.current = userId;
    },
    [initialLocale],
  );

  const beginRestore = useCallback(() => {
    const run = ++generation.current;
    sessionReady.current = false;
    retryRestoration.current = false;
    setRestoreFailed(false);
    setLoading(true);
    setError('');
    setProfile(null);
    setNeedsMfa(false);
    setGuest(false);
    setSession(null);
    currentSession.current = null;
    coordinator.current?.stop();
    coordinator.current = null;
    // Invalidate private UI before any asynchronous authentication operation.
    useAppStore.setState({
      tutorDrawerOpen: false,
      tutorQuestion: null,
      activeSecondsToday: 0,
      sidebarOpen: false,
    });
    return run;
  }, []);

  const loadSession = useCallback(
    async (next: Session | null, run = beginRestore()) => {
      try {
        const client = next ? await loadSupabaseBrowserClient() : null;
        if (run !== generation.current) return;
        if (next && client) {
          if (scope.current && scope.current !== next.user.id) selectWorkspace(null);
          next = await verifySavedSession(client, next);
          if (run !== generation.current) return;
          currentSession.current = next;
          setSession(next);
          const { data: assurance, error: aalError } =
            await client.auth.mfa.getAuthenticatorAssuranceLevel(next.access_token);
          if (run !== generation.current) return;
          if (aalError || !assurance) throw new Error(errors.assuranceError);
          const required = assurance.nextLevel === 'aal2' && assurance.currentLevel !== 'aal2';
          setNeedsMfa(required);
          if (required) return;
          selectWorkspace(next.user.id);
          const profile = await readProfile(client, next.user.id, () => run === generation.current);
          if (run !== generation.current) return;
          setProfile(profile);
          rememberGuest(false);
          coordinator.current = startAccountSync(client, next.user.id, setSyncStatus);
        } else {
          setSyncStatus('local');
          setRecoveryUser(null);
          selectWorkspace(null);
          setGuest(!isSupabaseConfigured || guestInThisTab());
        }
        useAppStore.setState({
          activeSecondsToday: useLearningStore.getState().studySeconds[dateKey()] || 0,
        });
        sessionReady.current = true;
      } catch (cause) {
        if (run === generation.current) {
          const retry = isRetryableAuthError(cause);
          retryRestoration.current = retry;
          if (!currentSession.current) {
            selectWorkspace(null);
            setRestoreFailed(retry);
          }
          const fallback = currentSession.current ? 'openError' : 'sessionExpired';
          setError(retry ? errors.connectionError : errors[accountErrorKey(cause, fallback)]);
        }
      } finally {
        if (run === generation.current) setLoading(false);
      }
    },
    [beginRestore, selectWorkspace],
  );

  const reload = useCallback(async () => {
    const run = beginRestore();
    try {
      const client = await loadSupabaseBrowserClient();
      if (run !== generation.current) return;
      if (!client) return loadSession(null, run);
      const { data, error } = await getSessionWithTimeout(client);
      if (run !== generation.current) return;
      if (error && isRetryableAuthError(error)) throw error;
      await loadSession(error ? null : data.session, run);
      if (run !== generation.current) return;
      if (error) setError(errors.sessionExpired);
      else if (!data.session && new URLSearchParams(window.location.search).has('error'))
        setError(errors.loginIncomplete);
    } catch {
      // The sign-in code could not be downloaded, usually because the device is offline.
      if (run !== generation.current) return;
      retryRestoration.current = true;
      setRestoreFailed(true);
      setLoading(false);
      setError(errors.restoreError);
    }
  }, [beginRestore, loadSession]);

  useEffect(() => {
    let active = true;
    let scheduled: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
      generation.current++;
      coordinator.current?.stop();
    };
    let listener: ReturnType<SupabaseClient['auth']['onAuthStateChange']> | undefined;
    const listen = (event: string, next: Session | null) => {
      if (event === 'PASSWORD_RECOVERY') setRecoveryUser(next?.user.id ?? null);
      if (event === 'SIGNED_OUT') setRecoveryUser(null);
      // Supabase callbacks hold its auth lock. Never await auth calls inside them.
      if (event === 'INITIAL_SESSION') return;
      // Supabase repeats SIGNED_IN on tab focus. Keep the already verified UI.
      const previous = currentSession.current;
      const repeated = event === 'SIGNED_IN' && next?.access_token === previous?.access_token;
      if (
        next &&
        next.user.id === previous?.user.id &&
        sessionReady.current &&
        !retryRestoration.current &&
        (event === 'TOKEN_REFRESHED' || repeated)
      ) {
        currentSession.current = next;
        setSession(next);
        return;
      }
      // Close the previous workspace immediately. Only the latest event may reopen it.
      clearTimeout(scheduled);
      const run = beginRestore();
      scheduled = setTimeout(() => {
        if (active && run === generation.current) void loadSession(next, run);
      }, 0);
    };
    // supabase-js is downloaded here, after the page is shown. The listener is attached
    // before the saved session is read, as before; a failed download is retried online.
    const connect = async () => {
      const client = await loadSupabaseBrowserClient().catch(() => null);
      if (active && client && !listener) listener = client.auth.onAuthStateChange(listen);
      if (active) await reload();
    };
    const online = () => {
      if (active && retryRestoration.current) void connect();
    };
    const pageShow = (event: PageTransitionEvent) => {
      if (active && event.persisted) void connect();
    };
    window.addEventListener('online', online);
    window.addEventListener('pageshow', pageShow);
    void Promise.resolve().then(() => {
      if (active) return connect();
    });
    return () => {
      active = false;
      clearTimeout(scheduled);
      stop();
      listener?.data.subscription.unsubscribe();
      window.removeEventListener('online', online);
      window.removeEventListener('pageshow', pageShow);
    };
  }, [beginRestore, loadSession, reload]);

  async function saveProfile(name: string, avatarPath?: string | null) {
    const active = currentSession.current;
    const client = await loadSupabaseBrowserClient().catch(() => null);
    const trimmed = name.trim();
    if (
      !client ||
      !active ||
      active.user.id !== session?.user.id ||
      currentSession.current?.user.id !== active.user.id
    )
      throw new Error(errors.profileRetry);
    if (trimmed.length < 2 || trimmed.length > 60)
      throw new Error('Имя должно содержать от 2 до 60 символов.');
    const path = avatarPath === undefined ? profile?.avatarPath || null : avatarPath;
    if (path && !path.startsWith(active.user.id + '/')) throw new Error('Недопустимое фото.');
    const { error: saveError } = await client.from('react_mentor_profiles').upsert({
      user_id: active.user.id,
      display_name: trimmed,
      avatar_path: path,
      updated_at: new Date().toISOString(),
    });
    if (saveError) throw new Error(errors.profileRetry);
    if (currentSession.current?.user.id !== active.user.id) return;
    let avatarUrl = path === profile?.avatarPath ? (profile?.avatarUrl ?? null) : null;
    if (path && !avatarUrl) {
      // The profile has already been saved. A signing failure only affects its preview.
      avatarUrl = await signedAvatar(client, path);
    }
    if (currentSession.current?.user.id === active.user.id)
      setProfile({ displayName: trimmed, avatarPath: path, avatarUrl });
  }
  async function signOut() {
    setLoading(true);
    coordinator.current?.stop();
    rememberGuest(false);
    const run = generation.current;
    const clearAdminSession = isPrivilegedUser(currentSession.current?.user);
    try {
      const client = await loadSupabaseBrowserClient();
      if (run !== generation.current) return;
      const result = await client?.auth.signOut({ scope: 'local' });
      if (result?.error) throw result.error;
    } catch {
      if (run !== generation.current) return;
      setError(errors.logoutError);
      setLoading(false);
      return;
    }
    if (clearAdminSession) {
      await fetch('/api/admin/page-session', {
        method: 'DELETE',
        keepalive: true,
        signal: AbortSignal.timeout(8000),
      }).catch(() => {});
    }
    if (run === generation.current) await loadSession(null);
  }
  function continueAsGuest() {
    if (currentSession.current) return;
    rememberGuest(true);
    setGuest(true);
    setError('');
  }
  return (
    <Context.Provider
      value={{
        configured: isSupabaseConfigured,
        loading,
        user: session?.user || null,
        profile,
        guest,
        restoreFailed,
        error,
        needsMfa,
        syncStatus,
        recovery: Boolean(session && recoveryUser === session.user.id),
        reload,
        saveProfile,
        signOut,
        continueAsGuest,
        syncNow: async () => {
          await coordinator.current?.sync();
        },
      }}
    >
      <BookmarkSyncContext.Provider
        value={{
          accountId: session?.user.id,
          disabled: loading || needsMfa || restoreFailed,
          save: session
            ? (edit, saved) =>
                coordinator.current?.saveBookmark(edit, saved) ?? Promise.resolve(false)
            : undefined,
        }}
      >
        {children}
      </BookmarkSyncContext.Provider>
    </Context.Provider>
  );
}
