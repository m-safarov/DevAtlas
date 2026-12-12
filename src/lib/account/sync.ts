import type { SupabaseClient } from '@supabase/supabase-js';
import {
  accountStorageKey,
  mergeProgress,
  progressSnapshot,
  updateBookmark,
  type Progress,
} from './progress';
import { bookmarkKey, type BookmarkEdit } from '@/lib/bookmarks';
import { getSessionWithTimeout } from '@/lib/supabase/session';
import { useLearningStore } from '@/stores/learning-store';

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'offline' | 'error';

/** A stopped coordinator never reads or updates the next account's store. */
export function startAccountSync(
  client: SupabaseClient,
  userId: string,
  status: (value: SyncStatus) => void,
) {
  const storageKey = accountStorageKey(userId);
  const lifetime = new AbortController();
  const requestSignal = () => AbortSignal.any([lifetime.signal, AbortSignal.timeout(15_000)]);
  let busy = false,
    queued = false,
    applying = false,
    revision = 0,
    initialized = false;
  let lastSaved = '',
    timer: ReturnType<typeof setTimeout> | undefined;

  const bookmarkChanges = new Map<
    string,
    { edit: BookmarkEdit; saved: boolean; resolve: (confirmed: boolean) => void }
  >();
  let bookmarkConflicts = 0;

  function current() {
    return !lifetime.signal.aborted && useLearningStore.persist.getOptions().name === storageKey;
  }

  function applyProgress(progress: Partial<Progress>) {
    applying = true;
    try {
      useLearningStore.setState(progress);
    } finally {
      applying = false;
    }
  }

  function failBookmarks() {
    for (const change of bookmarkChanges.values()) change.resolve(false);
    bookmarkChanges.clear();
    bookmarkConflicts = 0;
  }

  function schedule(delay: number) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      void sync();
    }, delay);
  }

  async function sync() {
    if (!current()) return;
    if (busy) {
      // An edit's debounce may expire before the previous request has finished.
      queued = true;
      return;
    }
    if (!navigator.onLine) {
      failBookmarks();
      status('offline');
      return;
    }
    clearTimeout(timer);
    timer = undefined;
    queued = false;
    busy = true;
    status('syncing');
    try {
      // Read remote on each pass: handles concurrent devices without losing edits.
      const { data, error } = await client
        .from('react_mentor_progress')
        .select('data,revision')
        .eq('user_id', userId)
        .abortSignal(requestSignal())
        .maybeSingle();
      if (!current()) return;
      if (error) throw error;
      if (!initialized || (data?.revision ?? 0) !== revision) {
        const remote = progressSnapshot(data?.data || {});
        const local = progressSnapshot(useLearningStore.getState());
        applyProgress(data ? mergeProgress(remote, local) : local);
        revision = data?.revision || 0;
        lastSaved = JSON.stringify(remote);
        initialized = true;
      }
      if (!current()) return;
      const snapshot = progressSnapshot(useLearningStore.getState());
      const edits = [...bookmarkChanges.entries()];
      for (const [, { edit, saved }] of edits) {
        Object.assign(snapshot, updateBookmark(snapshot, edit, saved));
      }
      const serialized = JSON.stringify(snapshot);
      if (serialized !== lastSaved) {
        // The RPC chooses its recipient from auth.uid(). Pin this save to the intended
        // learner even if a different tab changes the shared session before dispatch.
        const { data: auth, error: sessionError } = await getSessionWithTimeout(
          client,
          lifetime.signal,
        );
        if (!current()) return;
        if (sessionError || auth.session?.user.id !== userId || !auth.session.access_token) {
          throw new Error('Progress session changed');
        }
        const { data: saved, error: writeError } = await client
          .rpc('react_mentor_save_progress', {
            expected_revision: revision,
            progress_data: snapshot,
          })
          .setHeader('Authorization', 'Bearer ' + auth.session.access_token)
          .abortSignal(requestSignal());
        if (!current()) return;
        if (writeError?.code === 'PT409' || writeError?.code === '40001') {
          if (edits.length && ++bookmarkConflicts >= 3) failBookmarks();
          schedule(200);
          return;
        }
        if (writeError || !saved?.[0]) throw writeError || new Error('Missing sync response');
        revision = saved[0].revision;
        lastSaved = serialized;
      }
      if (edits.length) {
        const { bookmarks, deletedBookmarks } = mergeProgress(
          snapshot,
          progressSnapshot(useLearningStore.getState()),
        );
        applyProgress({ bookmarks, deletedBookmarks });
        for (const [key, change] of edits) {
          bookmarkChanges.delete(key);
          change.resolve(true);
        }
        bookmarkConflicts = 0;
      }
      if (current() && !queued && timer === undefined) status('synced');
    } catch {
      failBookmarks();
      if (current()) status(navigator.onLine ? 'error' : 'offline');
    } finally {
      busy = false;
      if (current() && queued && timer === undefined) schedule(0);
    }
  }

  function stop() {
    lifetime.abort();
    failBookmarks();
    clearTimeout(timer);
    clearInterval(interval);
    unsubscribe();
    window.removeEventListener('online', sync);
    document.removeEventListener('visibilitychange', visible);
  }

  const unsubscribe = useLearningStore.subscribe(() => {
    if (!current()) return stop();
    if (!applying) schedule(1500);
  });
  const interval = setInterval(sync, 30000);
  const visible = () => {
    if (!document.hidden) void sync();
  };
  window.addEventListener('online', sync);
  document.addEventListener('visibilitychange', visible);
  void sync();
  return {
    sync,
    saveBookmark(edit: BookmarkEdit, saved: boolean) {
      const key = bookmarkKey(edit);
      if (!current() || bookmarkChanges.has(key)) return Promise.resolve(false);
      return new Promise<boolean>((resolve) => {
        bookmarkChanges.set(key, { edit, saved, resolve });
        void sync();
      });
    },
    stop,
  };
}
