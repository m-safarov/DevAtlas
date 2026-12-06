'use client';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Code2, Copy, Paperclip, SendHorizontal, Trash2, X } from 'lucide-react';
import { useAccount } from '@/components/account/account-provider';
import { BlockCountdown } from '@/components/ui/block-countdown';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSessionWithTimeout } from '@/lib/supabase/session';
import type { InterfaceLocale } from '@/lib/locale';
import { useLearningStore } from '@/stores/learning-store';
import { highlightCode } from '@/lib/community/highlight';
import {
  COMMUNITY_BUCKET,
  COMMUNITY_CODE_MAX,
  COMMUNITY_TEXT_MAX,
  communityMediaProblem,
} from '@/lib/community/limits';
import type { TutorStrikeNotice } from '@/lib/tutor/shared';
import { cn } from '@/lib/utils';
import { CommunityProfileTrigger } from './community-profile';
import { COMMUNITY_COPY } from './community-copy';
const StudentShowcase = dynamic(() => import('./student-showcase').then((module) => module.StudentShowcase));

/** Touch targets stay at least 44×44 px. */
const TOUCH = { width: 44, height: 44 };

export type CommunityMessage = {
  id: string;
  author_id: string;
  author_name: string;
  body: string;
  created_at: string;
  reply_to?: string | null;
  edited_at?: string | null;
  kind: 'text' | 'code' | 'image' | 'video';
  code_language: string | null;
  media_type: string | null;
  media_url: string | null;
  mine: boolean;
};
type ErrorKey =
  'login' | 'membership' | 'setup' | 'service' | 'rate' | 'invalid' | 'type' | 'size' | 'upload';

export function errorKey(status: number, code?: string): ErrorKey {
  if (code === 'setup_required') return 'setup';
  if (code === 'invalid_type') return 'type';
  if (code === 'too_large') return 'size';
  return status === 401
    ? 'login'
    : status === 403
      ? 'membership'
      : status === 429
        ? 'rate'
        : status === 400 || status === 413
          ? 'invalid'
          : 'service';
}

class CommunityError extends Error {
  constructor(
    readonly key: ErrorKey,
    readonly moderationMessage?: string,
    readonly warning?: TutorStrikeNotice,
  ) {
    super(key);
  }
}

async function session(userId: string) {
  const client = getSupabaseBrowserClient();
  if (!client) throw new CommunityError('login');
  const { data, error } = await getSessionWithTimeout(client);
  if (error || !data.session || data.session.user.id !== userId) throw new CommunityError('login');
  return { client, token: data.session.access_token };
}

type ChatPage = {
  messages: CommunityMessage[];
  online: number;
  moderation?: TutorStrikeNotice | null;
  nextCursor?: string | null;
};

async function request<T = { ok: true }>(
  userId: string,
  body?: Record<string, unknown>,
  search?: URLSearchParams,
) {
  const { token } = await session(userId);
  const response = await fetch('/api/community' + (search ? '?' + search.toString() : ''), {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new CommunityError(
      errorKey(response.status, data?.error),
      typeof data?.message === 'string' ? data.message : undefined,
      data?.warning && typeof data.warning === 'object'
        ? (data.warning as TutorStrikeNotice)
        : undefined,
    );
  }
  return data as T;
}

function mergeRecent(current: CommunityMessage[], recent: CommunityMessage[], paginated: boolean) {
  const oldest = recent[0];
  if (!paginated || !oldest) return recent;
  const ids = new Set(recent.map((item) => item.id));
  return [...current.filter((item) => item.created_at <= oldest.created_at && !ids.has(item.id)), ...recent];
}

const failure = (cause: unknown): ErrorKey =>
  cause instanceof CommunityError ? cause.key : 'service';

const LANGUAGES = ['js', 'ts', 'jsx', 'html', 'css', 'python', 'sql', 'json', 'bash'];

const REPORT_REASONS = ['spam', 'abuse', 'other'] as const;
type ReportReason = (typeof REPORT_REASONS)[number];
const CHAT_ACTIONS = {
  ru: { reply: 'Ответить', replying: 'Ответ пользователю', earlier: 'Предыдущее сообщение', jump: 'Новые сообщения',
    edit: 'Редактировать', edited: 'Изменено', save: 'Сохранить', cancel: 'Отмена',
    report: 'Пожаловаться', reported: 'Жалоба отправлена', reason: 'Причина жалобы',
    spam: 'Спам', abuse: 'Оскорбление или преследование', other: 'Другое' },
  tg: { reply: 'Ҷавоб додан', replying: 'Ҷавоб ба', earlier: 'Паёми пешина', jump: 'Паёмҳои нав',
    edit: 'Вироиш', edited: 'Вироиш шуд', save: 'Захира кардан', cancel: 'Бекор кардан',
    report: 'Шикоят кардан', reported: 'Шикоят фиристода шуд', reason: 'Сабаби шикоят',
    spam: 'Спам', abuse: 'Таҳқир ё озор', other: 'Дигар' },
  en: { reply: 'Reply', replying: 'Reply to', earlier: 'Earlier message', jump: 'New messages',
    edit: 'Edit', edited: 'Edited', save: 'Save', cancel: 'Cancel',
    report: 'Report', reported: 'Report submitted', reason: 'Report reason',
    spam: 'Spam', abuse: 'Abuse or harassment', other: 'Other' },
  es: { reply: 'Responder', replying: 'Responder a', earlier: 'Mensaje anterior', jump: 'Mensajes nuevos',
    edit: 'Editar', edited: 'Editado', save: 'Guardar', cancel: 'Cancelar',
    report: 'Denunciar', reported: 'Denuncia enviada', reason: 'Motivo de la denuncia',
    spam: 'Spam', abuse: 'Abuso o acoso', other: 'Otro' },
};


export function CommunityScreen() {
  const { user } = useAccount();
  return <CommunitySession key={user?.id || 'guest'} />;
}

function CommunitySession() {
  const { user } = useAccount();
  const locale = useLearningStore((state) => state.language);
  const copy = COMMUNITY_COPY[locale];
  const chat = CHAT_ACTIONS[locale];
  const [reply, setReply] = useState<CommunityMessage | null>(null);
  const [messages, setMessages] = useState<CommunityMessage[]>([]);
  const [online, setOnline] = useState(0);
  const [state, setState] = useState<'loading' | 'ready' | ErrorKey>('loading');
  const [attempt, setAttempt] = useState(0);
  const [activeView, setActiveView] = useState<'chat' | 'showcase'>('chat');
  const [text, setText] = useState('');
  const [codeMode, setCodeMode] = useState(false);
  const [codeLanguage, setCodeLanguage] = useState('js');
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [pending, setPending] = useState('');
  const [cursor, setCursor] = useState<string | null>(null);
  const [awayFromLatest, setAwayFromLatest] = useState<CommunityMessage | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const paginated = useRef(false);
  const retryMessage = useRef<{ id: string; draft: string; file: File | null } | null>(null);
  const [notice, setNotice] = useState<ErrorKey | 'failed' | ''>('');
  const [moderationWarning, setModerationWarning] = useState<TutorStrikeNotice | null>(null);
  const [moderationText, setModerationText] = useState('');
  const list = useRef<HTMLOListElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const uid = user?.id;

  const muted = Boolean(moderationWarning?.blocked);
  const actions = {
    ru: ['Загрузить предыдущие', 'Отправляем…'],
    tg: ['Боргирии паёмҳои пешина', 'Фиристода мешавад…'],
    en: ['Load older messages', 'Sending…'],
    es: ['Cargar mensajes anteriores', 'Enviando…'],
  }[locale];

  async function loadOlder() {
    if (!uid || !cursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const data = await request<ChatPage>(uid, undefined, new URLSearchParams({ before: cursor }));
      paginated.current = true;
      setMessages((current) => {
        const ids = new Set(current.map((item) => item.id));
        return [...data.messages.filter((item) => !ids.has(item.id)), ...current];
      });
      setCursor(data.nextCursor ?? null);
    } catch {
      setNotice('service');
    } finally {
      setLoadingOlder(false);
    }
  }

  async function reload() {
    if (!uid) return;
    const result = await request<ChatPage>(uid);
    setMessages((current) => mergeRecent(current, result.messages, paginated.current));
    if (!paginated.current) setCursor(result.nextCursor ?? null);
    setOnline(result.online);
    if (result.moderation?.blocked) setModerationWarning(result.moderation);
    setState('ready');
  }

  useEffect(() => {
    if (activeView !== 'chat') return;
    let active = true;
    let busy = false;
    let refreshAgain = false;
    let connected = false;
    let realtime = false;
    const client = uid ? getSupabaseBrowserClient() : null;
    let lastHeartbeat = 0;
    async function refresh() {
      if (!uid) {
        if (active) setState('login');
        return;
      }
      if (document.hidden) return;
      if (busy) {
        refreshAgain = true;
        return;
      }
      busy = true;
      try {
        const result = await request<ChatPage>(uid);
        if (!active) return;
        setMessages((current) => mergeRecent(current, result.messages, paginated.current));
        if (!paginated.current) setCursor(result.nextCursor ?? null);
        setOnline(result.online);
        if (result.moderation?.blocked) setModerationWarning(result.moderation);
        else if (result.moderation && !result.moderation.blocked) setModerationWarning(null);
        setState('ready');
        if (Date.now() - lastHeartbeat > 30_000) {
          lastHeartbeat = Date.now();
          void request(uid, { kind: 'heartbeat' })
            .then(() => { if (active) connected = true; })
            .catch(() => { if (active) lastHeartbeat = 0; });
        }
      } catch (cause) {
        if (active) setState(failure(cause));
      } finally {
        busy = false;
        if (active && refreshAgain) {
          refreshAgain = false;
          void refresh();
        }
      }
    }
    void refresh();
    const channel = client?.channel('devatlas-community-chat')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'react_mentor_chat_messages' }, () => { void refresh(); })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'react_mentor_chat_messages' }, () => { void refresh(); })
      .subscribe((status) => {
        realtime = status === 'SUBSCRIBED';
        if (realtime) void refresh();
      });
    // Low-frequency reconciliation also refreshes media links, deletes and presence.
    const timer = setInterval(() => {
      if (!realtime || Date.now() - lastHeartbeat >= 30_000) void refresh();
    }, 5_000);
    const onVisible = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      active = false;
      clearInterval(timer);
      if (client && channel) void client.removeChannel(channel);
      document.removeEventListener('visibilitychange', onVisible);
      if (uid && connected) void request(uid, { kind: 'leave' }).catch(() => undefined);
    };
  }, [uid, attempt, activeView]);

  // Follow new messages only while the learner is near the bottom of the list.
  const latest = messages.at(-1);
  const lastId = pending ? 'pending' : latest?.id;
  const newWhileAway = awayFromLatest && latest && (
    Date.parse(latest.created_at) > Date.parse(awayFromLatest.created_at) ||
    (latest.created_at === awayFromLatest.created_at && latest.id > awayFromLatest.id)
  );
  useEffect(() => {
    const element = list.current;
    if (element && !awayFromLatest) element.scrollTop = element.scrollHeight;
  }, [activeView, lastId, awayFromLatest]);

  function markScroll(event: React.UIEvent<HTMLOListElement>) {
    const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
    const nearBottom = scrollHeight - scrollTop - clientHeight <= 56;
    setAwayFromLatest((previous) => nearBottom ? null : previous ?? latest ?? null);
  }

  function pickFile(next: File | null) {
    setNotice('');
    if (!next) return setFile(null);
    const problem = communityMediaProblem(next.type, next.size);
    if (problem) {
      setNotice(problem);
      if (fileInput.current) fileInput.current.value = '';
      return;
    }
    setCodeMode(false);
    setFile(next);
  }

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!uid || sending || muted) return;
    const value = text.trim();
    const max = codeMode ? COMMUNITY_CODE_MAX : COMMUNITY_TEXT_MAX;
    if ((!file && !value) || value.length > max) return setNotice('invalid');
    const replyFields = reply ? { replyTo: reply.id } : {};
    const draft = JSON.stringify([value, codeMode, codeLanguage, reply?.id]);
    const retry = retryMessage.current;
    const requestId = retry?.draft === draft && retry.file === file ? retry.id : crypto.randomUUID();
    retryMessage.current = { id: requestId, draft, file };
    setAwayFromLatest(null);
    setSending(true);
    setPending(value || file?.name || '');
    setNotice('');
    setModerationText('');
    try {
      let result: { id?: string };
      if (file) {
        const ticket = await request<{ path: string; token: string }>(uid, {
          kind: 'upload',
          type: file.type,
          size: file.size,
        });
        const { client } = await session(uid);
        const uploaded = await client.storage
          .from(COMMUNITY_BUCKET)
          .uploadToSignedUrl(ticket.path, ticket.token, file, { contentType: file.type });
        if (uploaded.error) throw new CommunityError('upload');
        result = await request<{ id?: string }>(uid, { kind: 'media', requestId, ...replyFields, path: ticket.path, ...(value ? { text: value } : {}) });
      } else if (codeMode) {
        result = await request<{ id?: string }>(uid, { kind: 'code', requestId, ...replyFields, text: value, language: codeLanguage });
      } else {
        result = await request<{ id?: string }>(uid, { kind: 'message', requestId, ...replyFields, text: value, language: locale });
      }
      retryMessage.current = null;
      setReply(null);
      setText('');
      setFile(null);
      if (fileInput.current) fileInput.current.value = '';
      // A read failure must not make an accepted message look unsent.
      if (result.id) {
        const confirmed = await request<ChatPage>(uid, undefined, new URLSearchParams({ id: result.id }))
          .catch(() => null);
        const message = confirmed?.messages[0];
        if (message) setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message]);
      }
      void reload().catch(() => {});
    } catch (cause) {
      if (cause instanceof CommunityError && (cause.warning || cause.moderationMessage)) {
        if (cause.warning) setModerationWarning(cause.warning);
        if (cause.moderationMessage) setModerationText(cause.moderationMessage);
      } else {
        const key = failure(cause);
        setNotice(key === 'service' ? 'failed' : key);
      }
    } finally {
      setSending(false);
      setPending('');
    }
  }

  async function editMessage(id: string, draft: string) {
    if (!uid) return;
    const body = draft.trim();
    try {
      const result = await request<{ editedAt: string | null }>(uid, {
        kind: 'edit', id, text: body, language: locale,
      });
      setMessages((current) => current.map((message) =>
        message.id === id ? { ...message, body, edited_at: result.editedAt } : message,
      ));
    } catch (cause) {
      if (cause instanceof CommunityError && cause.warning) setModerationWarning(cause.warning);
      if (cause instanceof CommunityError && cause.moderationMessage) setModerationText(cause.moderationMessage);
      throw cause;
    }
  }

  async function reportMessage(id: string, reason: ReportReason) {
    if (uid) await request(uid, { kind: 'report', id, reason });
  }

  const messagesById = new Map(messages.map((message) => [message.id, message]));

  async function remove(id: string) {
    if (!uid || !window.confirm(copy.confirmDelete)) return;
    try {
      await request(uid, { kind: 'delete', id });
      setMessages((current) => current.filter((message) => message.id !== id));
    } catch (cause) {
      setNotice(failure(cause));
    }
  }

  return (
    <section className="mx-auto grid max-w-[880px] gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0 text-2xl font-semibold tracking-tight">{copy.title}</h1>
        <div className="flex items-center gap-2">
          <div role="tablist" className="inline-flex rounded-xl border border-border bg-muted/50 p-1">
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'chat'}
              onClick={() => {
                if (activeView !== 'chat') setAwayFromLatest(null);
                setActiveView('chat');
              }}
              className={cn(
                'min-h-11 min-w-11 rounded-lg px-3 py-1 text-xs font-semibold transition',
                activeView === 'chat' ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground',
              )}
            >
              {locale === 'tg' ? 'Чат' : locale === 'ru' ? 'Чат' : 'Chat'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'showcase'}
              onClick={() => setActiveView('showcase')}
              className={cn(
                'min-h-11 min-w-11 rounded-lg px-3 py-1 text-xs font-semibold transition',
                activeView === 'showcase' ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground',
              )}
            >
              {locale === 'tg' ? 'Showcase (Корҳо)' : locale === 'ru' ? 'Showcase (Проекты)' : 'Showcase'}
            </button>
          </div>
          {activeView === 'chat' && state === 'ready' && (
            <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
              <span aria-hidden="true" className="size-2 rounded-full bg-success" />
              {online} {copy.online}
            </span>
          )}
        </div>
      </header>

      {activeView === 'showcase' ? (
        <StudentShowcase locale={locale} userId={uid} />
      ) : (
      <div className="flex min-h-[60vh] flex-col overflow-hidden rounded-2xl border border-border bg-card">
        {state === 'loading' ? (
          <p role="status" className="m-auto text-sm text-muted-foreground">
            {copy.loading}
          </p>
        ) : state !== 'ready' ? (
          <div className="m-auto grid justify-items-center gap-3 p-6 text-center">
            <p role="status" className="m-0">
              {copy[state]}
            </p>
            {state === 'login' ? (
              <Link href="/login" className="button primary">
                {copy.signin}
              </Link>
            ) : (
              <button className="button primary" onClick={() => setAttempt((n) => n + 1)}>
                {copy.retry}
              </button>
            )}
          </div>
        ) : (
          <>
            <ol
              ref={list}
              onScroll={markScroll}
              aria-label={copy.title}
              className="m-0 flex max-h-[60vh] flex-1 list-none flex-col gap-2 overflow-y-auto bg-muted/40 p-3 sm:p-4"
            >
              {cursor && (
                <li>
                  <button type="button" className="button subtle" disabled={loadingOlder} onClick={loadOlder}>
                    {actions[0]}
                  </button>
                </li>
              )}
              {messages.length === 0 && !pending && (
                <li className="m-auto text-sm text-muted-foreground">{copy.empty}</li>
              )}
              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  accountId={uid}
                  locale={locale}
                  target={message.reply_to ? messagesById.get(message.reply_to) : undefined}
                  onReply={sending || muted ? undefined : () => {
                    setReply(message);
                    composer.current?.focus();
                  }}
                  onEdit={muted ? undefined : (draft) => editMessage(message.id, draft)}
                  onReport={(reason) => reportMessage(message.id, reason)}
                  onDelete={() => void remove(message.id)}
                />
              ))}
              {pending && (
                <li aria-live="polite" className="ml-auto max-w-[88%] rounded-xl border border-border p-3 text-sm">
                  <p className="m-0 whitespace-pre-wrap break-words">{pending}</p>
                  <small className="text-muted-foreground">{actions[1]}</small>
                </li>
              )}
            </ol>
            {newWhileAway && (
              <button
                type="button"
                className="button subtle m-2 min-h-11 self-center text-sm"
                onClick={() => setAwayFromLatest(null)}
              >
                {chat.jump}
              </button>
            )}

            {muted && (
              <div className="border-t border-destructive/30 bg-destructive/5 p-3 grid gap-2">
                {moderationText && (
                  <p role="alert" className="m-0 flex items-start gap-2 text-sm text-destructive">
                    <AlertTriangle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                    <span>{moderationText}</span>
                  </p>
                )}
                <BlockCountdown
                  blockedUntil={moderationWarning?.blockedUntil}
                  language={locale}
                  onExpire={() => {
                    setModerationWarning(null);
                    setModerationText('');
                  }}
                />
              </div>
            )}

            <form onSubmit={send} className="grid gap-2 border-t border-border p-3">
              {reply && (
                <div className="flex items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2 text-sm">
                  <span className="min-w-0 truncate">{chat.replying} {reply.author_name}</span>
                  <button type="button" className="button subtle min-h-11" disabled={sending} onClick={() => setReply(null)}>
                    {chat.cancel}
                  </button>
                </div>
              )}
              {file && (
                <div className="flex items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2 text-sm">
                  <span className="truncate">{file.name}</span>
                  <button
                    type="button"
                    className="icon-button"
                    style={TOUCH}
                    aria-label={copy.remove}
                    onClick={() => {
                      setFile(null);
                      if (fileInput.current) fileInput.current.value = '';
                    }}
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
              {codeMode && (
                <label className="flex items-center gap-2 text-sm">
                  {copy.language}
                  <select
                    value={codeLanguage}
                    onChange={(event) => setCodeLanguage(event.target.value)}
                    className="rounded-md border border-border bg-card px-2 py-1"
                  >
                    {LANGUAGES.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="flex items-end gap-2">
                <input
                  ref={fileInput}
                  type="file"
                  hidden
                  disabled={muted}
                  accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                  aria-label={copy.attach}
                  onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
                />
                <button
                  type="button"
                  className="icon-button shrink-0"
                  style={TOUCH}
                  disabled={muted}
                  aria-label={copy.attach}
                  title={copy.attach}
                  onClick={() => fileInput.current?.click()}
                >
                  <Paperclip size={19} />
                </button>
                <button
                  type="button"
                  className={cn('icon-button shrink-0', codeMode && 'bg-primary-soft text-brand')}
                  style={TOUCH}
                  aria-label={copy.codeOn}
                  aria-pressed={codeMode}
                  title={copy.code}
                  disabled={!!file || muted}
                  onClick={() => setCodeMode((value) => !value)}
                >
                  <Code2 size={19} />
                </button>
                <textarea
                  ref={composer}
                  aria-label={file ? copy.caption : copy.message}
                  placeholder={file ? copy.caption : copy.message}
                  rows={codeMode ? 6 : 1}
                  disabled={muted}
                  maxLength={codeMode ? COMMUNITY_CODE_MAX : COMMUNITY_TEXT_MAX}
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey && !codeMode) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                  className={cn(
                    'min-h-11 flex-1 resize-y rounded-xl border border-border bg-background px-3 py-2.5 text-[15px]',
                    codeMode && 'font-mono text-[13px]',
                  )}
                />
                <button
                  className="button primary shrink-0"
                  aria-label={copy.send}
                  disabled={sending || muted || (!text.trim() && !file)}
                >
                  <SendHorizontal size={18} />
                  <span className="max-sm:sr-only">{sending ? copy.sending : copy.send}</span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>
      )}
      {activeView === 'chat' && !muted && moderationText && (
        <p
          className="m-0 flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 px-3.5 py-2.5 text-sm text-warning"
          role="alert"
        >
          <AlertTriangle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>{moderationText}</span>
        </p>
      )}
      <p className="m-0 min-h-5 text-sm text-warning" role="status">
        {notice ? copy[notice] : ''}
      </p>
    </section>
  );
}

function MessageBubble({
  message,
  accountId,
  locale,
  target,
  onReply,
  onEdit,
  onReport,
  onDelete,
}: {
  message: CommunityMessage;
  accountId?: string;
  locale: InterfaceLocale;
  target?: CommunityMessage;
  onReply?: () => void;
  onEdit?: (draft: string) => Promise<void>;
  onReport: (reason: ReportReason) => Promise<void>;
  onDelete: () => void;
}) {
  const copy = COMMUNITY_COPY[locale];
  const chat = CHAT_ACTIONS[locale];
  const [action, setAction] = useState<'edit' | 'report' | null>(null);
  const [draft, setDraft] = useState('');
  const [reason, setReason] = useState<ReportReason>('spam');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState<ErrorKey | ''>('');
  const editable = message.mine && onEdit && (message.kind === 'text' || message.kind === 'code');
  const max = message.kind === 'code' ? COMMUNITY_CODE_MAX : COMMUNITY_TEXT_MAX;

  async function commitAction(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setFailed('');
    try {
      if (action === 'edit' && onEdit) await onEdit(draft);
      if (action === 'report') {
        await onReport(reason);
        setSent(true);
      }
      setAction(null);
    } catch (cause) {
      setFailed(failure(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li id={'community-message-' + message.id} className={cn('flex', message.mine ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'group grid max-w-[min(85%,640px)] gap-1.5 rounded-2xl px-3 py-2 shadow-sm',
          message.mine ? 'rounded-br-md bg-primary-soft' : 'rounded-bl-md bg-card',
        )}
      >
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <strong className="text-foreground">
            {accountId ? (
              <CommunityProfileTrigger accountId={accountId} authorId={message.author_id} locale={locale}>
                {message.mine ? copy.you : message.author_name}
              </CommunityProfileTrigger>
            ) : message.author_name}
          </strong>
          <time dateTime={message.created_at}>
            {new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(
              new Date(message.created_at),
            )}
          </time>
          {message.edited_at && <span>{chat.edited}</span>}
          {message.mine && (
            <button
              type="button"
              className="ml-auto inline-flex items-center text-muted-foreground hover:text-destructive"
              aria-label={copy.delete}
              title={copy.delete}
              onClick={onDelete}
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
        {message.reply_to && (
          target ? (
            <a href={'#community-message-' + target.id} className="grid min-w-0 gap-1 rounded-md border-l-2 border-primary bg-muted px-2 py-1 text-xs">
              <strong className="truncate">{chat.replying} {target.author_name}</strong>
              {target.body && <span className="truncate">{target.body.slice(0, 100)}</span>}
            </a>
          ) : <span className="text-xs text-muted-foreground">{chat.earlier}</span>
        )}
        {message.kind === 'image' && message.media_url && (
          // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
          <img
            src={message.media_url}
            alt=""
            loading="lazy"
            className="max-h-80 w-auto max-w-full rounded-xl object-contain"
          />
        )}
        {message.kind === 'video' && message.media_url && (
          <video
            src={message.media_url}
            controls
            preload="none"
            className="max-h-80 w-full rounded-xl bg-black"
          />
        )}
        {message.kind === 'code' ? (
          <CodeBlock code={message.body} language={message.code_language} />
        ) : (
          message.body && (
            <p className="m-0 text-[15px] leading-6 break-words whitespace-pre-wrap">
              {message.body}
            </p>
          )
        )}
        <div className="flex flex-wrap gap-x-3">
          {onReply && <button type="button" className="min-h-11 text-xs underline" onClick={onReply}>{chat.reply}</button>}
          {editable && (
            <button type="button" className="min-h-11 text-xs underline" disabled={busy} onClick={() => {
              setDraft(message.body);
              setFailed('');
              setAction('edit');
            }}>{chat.edit}</button>
          )}
          {!message.mine && !sent && (
            <button type="button" className="min-h-11 text-xs underline" disabled={busy} onClick={() => {
              setFailed('');
              setAction('report');
            }}>{chat.report}</button>
          )}
        </div>
        {action && (
          <form onSubmit={commitAction} className="grid min-w-0 gap-2">
            {action === 'edit' ? (
              <textarea aria-label={chat.edit} className="min-h-20 w-full rounded-md border p-2" value={draft}
                disabled={busy} maxLength={max} onChange={(event) => setDraft(event.target.value)} />
            ) : (
              <label className="grid gap-1 text-xs">
                {chat.reason}
                <select className="min-h-11 w-full rounded-md border bg-background px-2" value={reason}
                  disabled={busy} onChange={(event) => setReason(event.target.value as ReportReason)}>
                  {REPORT_REASONS.map((item) => <option key={item} value={item}>{chat[item]}</option>)}
                </select>
              </label>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="button primary min-h-11"
                disabled={busy || (action === 'edit' && (!onEdit || !draft.trim()))}>
                {busy ? copy.sending : action === 'edit' ? chat.save : chat.report}
              </button>
              <button type="button" className="button subtle min-h-11" disabled={busy} onClick={() => setAction(null)}>
                {chat.cancel}
              </button>
            </div>
            {failed && <p role="alert" className="m-0 text-xs text-warning">{copy[failed]}</p>}
          </form>
        )}
        {sent && <span role="status" className="text-xs text-muted-foreground">{chat.reported}</span>}
      </div>
    </li>
  );
}

const TOKEN_CLASS = {
  plain: '',
  keyword: 'text-[#c678dd]',
  string: 'text-[#98c379]',
  comment: 'text-[#7f848e] italic',
  number: 'text-[#d19a66]',
};

function CodeBlock({ code, language }: { code: string; language: string | null }) {
  const copy = COMMUNITY_COPY[useLearningStore((state) => state.language)];
  const [copied, setCopied] = useState(false);
  return (
    <div className="overflow-hidden rounded-xl bg-[#1e2127] text-[#abb2bf]">
      <div className="flex items-center justify-between px-3 py-1 text-xs text-[#7f848e]">
        <span>{language ?? 'code'}</span>
        <button
          type="button"
          className="inline-flex items-center gap-1 hover:text-white"
          onClick={() => {
            void navigator.clipboard?.writeText(code).then(() => setCopied(true));
          }}
        >
          <Copy size={12} />
          {copied ? copy.copied : copy.copy}
        </button>
      </div>
      <pre className="m-0 max-h-96 overflow-auto px-3 pb-3 font-mono text-[13px] leading-5">
        <code>
          {highlightCode(code).map((token, index) => (
            <span key={index} className={TOKEN_CLASS[token.type]}>
              {token.text}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}
