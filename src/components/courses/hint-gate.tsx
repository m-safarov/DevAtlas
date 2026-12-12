'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { activityStorageKey } from '@/lib/account/activity-storage';
import { Lightbulb, Lock } from 'lucide-react';
import type { InterfaceLocale } from '@/lib/locale';
import { useLearningStore } from '@/stores/learning-store';

/** A hint opens three minutes after the task was first shown. */
const HINT_DELAY_MS = 3 * 60 * 1000;

const COPY: Record<InterfaceLocale, { hint: string; in: string }> = {
  ru: { hint: 'Подсказка', in: 'Подсказка через' },
  tg: { hint: 'Ишора', in: 'Ишора баъд аз' },
  en: { hint: 'Hint', in: 'Hint in' },
};

/** "2:41" for the remaining milliseconds. */
export function formatCountdown(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** When the task was first opened in this tab; kept across reloads so a refresh does not reset it. */
function taskStartedAt(taskId: string, now = Date.now()) {
  const key = 'devatlas-task-start:' + taskId;
  try {
    const saved = Number(sessionStorage.getItem(key));
    if (Number.isFinite(saved) && saved > 0 && saved <= now) return saved;
    sessionStorage.setItem(key, String(now));
  } catch {
    // Blocked storage: the timer starts now.
  }
  return now;
}

const block = (event: React.SyntheticEvent) => event.preventDefault();

/**
 * Locked hint with a visible countdown. Once open, the text cannot be selected, copied or
 * dragged. This only discourages copying: a browser can never fully prevent it.
 */
export function HintGate({
  taskId,
  label,
  userId,
  immediate = false,
  children,
}: {
  taskId: string;
  label?: string;
  userId?: string;
  immediate?: boolean;
  children: ReactNode;
}) {
  const copy = COPY[useLearningStore((state) => state.language)];
  const task = activityStorageKey(taskId, userId ?? null);
  const [countdown, setCountdown] = useState({ task, remaining: HINT_DELAY_MS });
  const remaining = countdown.task === task ? countdown.remaining : HINT_DELAY_MS;

  useEffect(() => {
    if (immediate) return;
    const startedAt = taskStartedAt(task);
    const tick = () => {
      const ms = startedAt + HINT_DELAY_MS - Date.now();
      setCountdown({task, remaining: ms});
      if (ms <= 0) clearInterval(timer);
    };
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [task, immediate]);

  const title = label ?? copy.hint;

  if (immediate) return <details className="practice-hint"><summary>{title}</summary>{children}</details>;
  if (remaining > 0)
    return (
      <p
        className="m-0 inline-flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground"
        role="timer"
        aria-live="off"
      >
        <Lock size={15} aria-hidden="true" />
        {copy.in} {formatCountdown(remaining)}
      </p>
    );

  return (
    <details className="practice-hint">
      <summary className="inline-flex items-center gap-1.5">
        <Lightbulb size={15} aria-hidden="true" />
        {title}
      </summary>
      <div
        className="select-none [-webkit-touch-callout:none]"
        data-protected-hint=""
        onCopy={block}
        onCut={block}
        onContextMenu={block}
        onDragStart={block}
      >
        {children}
      </div>
    </details>
  );
}
