'use client';
import { Bookmark, Trash2 } from 'lucide-react';
import { useContext, useState } from 'react';
import { BOOKMARKS_COPY, bookmarkKey, type BookmarkTarget } from '@/lib/bookmarks';
import { cn } from '@/lib/utils';
import { useLearningStore } from '@/stores/learning-store';
import { BookmarkSyncContext } from './bookmark-sync-context';

export function BookmarkButton({
  target,
  title,
  remove = false,
}: {
  target: BookmarkTarget;
  title: string;
  remove?: boolean;
}) {
  const language = useLearningStore((state) => state.language);
  const committed = useLearningStore((state) => Boolean(state.bookmarks?.[bookmarkKey(target)]));
  const sync = useContext(BookmarkSyncContext);
  const [pending, setPending] = useState<{ accountId?: string; saved: boolean }>();
  const [failure, setFailure] = useState<{ accountId?: string }>();
  const currentEdit = pending?.accountId === sync.accountId ? pending : undefined;
  const saved = currentEdit?.saved ?? committed;
  const copy = BOOKMARKS_COPY[language];
  const course = target.day === undefined;
  const iconOnly = course || remove;
  const label = remove
    ? copy.remove + ': ' + title
    : course
      ? saved
        ? copy.savedCourse(title)
        : copy.saveCourse(title)
      : saved
        ? copy.saved
        : copy.save;
  const Icon = remove ? Trash2 : Bookmark;

  async function toggle() {
    if (currentEdit || sync.disabled) return;
    const edit = { ...target, title };
    if (!sync.save) {
      useLearningStore.getState().toggleBookmark(edit);
      return;
    }
    setFailure(undefined);
    const change = { accountId: sync.accountId, saved: !saved };
    setPending(change);
    let confirmed = false;
    try {
      confirmed = await sync.save(edit, change.saved);
    } catch {
      confirmed = false;
    } finally {
      setPending((value) => (value === change ? undefined : value));
      if (!confirmed) setFailure({ accountId: change.accountId });
    }
  }

  return (
    <span className={cn('relative justify-self-start', iconOnly && 'z-10 shrink-0')}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={remove ? undefined : saved}
        aria-busy={Boolean(currentEdit)}
        title={iconOnly ? label : undefined}
        disabled={Boolean(currentEdit) || sync.disabled}
        className={iconOnly ? 'icon-button min-h-11 min-w-11' : 'button subtle'}
        onClick={toggle}
      >
        <Icon size={17} fill={saved && !remove ? 'currentColor' : 'none'} aria-hidden="true" />
        {!iconOnly && label}
      </button>
      {failure && failure.accountId === sync.accountId && (
        <span role="status" className="block max-w-64 py-1 text-sm text-muted-foreground">
          {copy.failed}
        </span>
      )}
    </span>
  );
}
