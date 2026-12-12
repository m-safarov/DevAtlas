'use client';
import { useCallback, useEffect, useRef } from 'react';
import { useAccount } from '@/components/account/account-provider';
import type { AdminUserView } from '@/lib/account/admin-users';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSessionWithTimeout } from '@/lib/supabase/session';

export type AdminUser = AdminUserView;
export type Membership = NonNullable<AdminUser['membership']>;
export type Tier = Membership['tier'];
type AdminSummary = {
  totalUsers: number;
  activePro: number;
  activeUltra: number;
  freeOrExpired: number;
  bannedCount: number;
  moderatedCount: number;
};
export type Filter = 'all' | 'paid' | 'free' | 'expired' | 'admins' | 'banned' | 'strikes';
export type Listing = {
  page: number;
  perPage: number;
  total: number;
  filter: Filter;
  q: string;
  truncated: boolean;
  viewer: { id: string; isOwner: boolean };
  summary?: AdminSummary;
  users: AdminUser[];
};
export type AuditEntry = {
  id: string;
  actorEmail: string | null;
  action: string;
  targetId: string | null;
  targetEmail: string | null;
  details: Record<string, unknown>;
  createdAt: string;
};

/** Everything a row can ask the panel to do. */
export type PlanMode = 'grant' | 'extend' | 'shorten';
export type Intent =
  | { kind: 'details'; user: AdminUser }
  | { kind: 'plan'; user: AdminUser; mode: PlanMode }
  | { kind: 'grant'; user: AdminUser; tier: Tier; days: number }
  | { kind: 'extend'; user: AdminUser; days: number }
  | { kind: 'shorten'; user: AdminUser; days: number }
  | { kind: 'revoke'; user: AdminUser }
  | { kind: 'reset_moderation'; user: AdminUser }
  | { kind: 'ban'; user: AdminUser }
  | { kind: 'unban'; user: AdminUser }
  | { kind: 'role'; user: AdminUser; grant: boolean }
  | { kind: 'notify'; user: AdminUser }
  | { kind: 'delete'; user: AdminUser };

export const TIER_NAME: Record<Tier, string> = { pro: 'Pro', expert: 'Ultra' };

export function rolePlan(user: AdminUser) {
  if (user.isOwner) return 'Ultra (Соҳиб)';
  return user.isAdmin ? 'Ultra (Админ)' : null;
}

export function managedPayment(membership: Membership | null) {
  return membership?.source === 'payment' && membership.paymentManaged !== false;
}

/** A provider renewal must never become the starting date for a manual grant. */
export function manualGrant(user: AdminUser) {
  return user.grant ?? null;
}

export function planActions(user: AdminUser, viewerIsOwner: boolean) {
  const grant = manualGrant(user);
  const staffPayment = rolePlan(user) && !grant && managedPayment(user.paid);
  return {
    grant: !staffPayment && (!user.isOwner || viewerIsOwner),
    extend: Boolean(grant),
    revoke: Boolean(grant?.active) && !user.isOwner,
  };
}

export function hasModeration({ moderation: mod }: AdminUser) {
  return Boolean(
    mod &&
    (mod.offTopicStrikes > 0 ||
      mod.offTopicBlocked ||
      mod.profanityStrikes > 0 ||
      mod.profanityBlocked),
  );
}

export const PAYMENT_WARNING =
  'Обунаи пардохтшударо провайдер идора мекунад. Барои қатъи пардохтҳои такрории Dodo Payments муштарӣ аз «Идоракунии обуна» истифода мебарад.';
export function revokeMessage(email: string, membership: Membership | null) {
  const base = `Дастрасии дастии ${email} бекор шавад? Обунаи пардохтшуда ва мукофоти даъват боқӣ мемонанд.`;
  return managedPayment(membership) ? PAYMENT_WARNING : base;
}
export const PAYMENT_EXTEND_NOTE =
  'Муҳлати обунаи пардохтшударо провайдер нав мекунад. Онро дар панел дастӣ дароз кардан мумкин нест.';

export const ERRORS: Record<string, string> = {
  authentication_required: 'Аввал ба аккаунт ворид шавед.',
  admin_required: 'Ин саҳифа танҳо барои админ аст.',
  account_banned: 'Ин аккаунт блок шудааст.',
  mfa_required: 'Барои админ 2FA лозим аст. Дар Settings онро фаъол кунед ва бо код ворид шавед.',
  user_not_found: 'Корбар ёфт нашуд. Шояд аллакай нест карда шудааст.',
  no_membership: 'Ин корбар подписка надорад.',
  membership_expired: 'Мӯҳлати подписка аллакай гузаштааст. Подпискаи нав диҳед.',
  membership_changed: 'Обуна тағйир ёфт. Рӯйхатро нав кунед ва маълумотро боз санҷед.',
  stale_grant: 'Дастрасӣ тағйир ёфт. Муҳлати навро санҷед.',
  request_conflict: 'Ин дархост аллакай истифода шудааст. Маълумотро нав кунед.',
  revision_conflict: 'Маводро каси дигар таҳрир кард. Нусхаи охиринро бор кунед.',
  source_changed: 'Маводи аслӣ тағйир ёфт. Нусхаи охиринро бор кунед.',
  invalid_fields: 'Майдонҳоро санҷед. Матни холӣ ё аз ҳад дароз қабул намешавад.',
  content_not_enabled: 'Таҳрири курсҳо дар ин муҳит ҳоло фаъол нест.',
  not_found: 'Мавод ёфт нашуд.',
  account_changed: 'Ҳисоб иваз шуд. Панелро аз танзимот боз кушоед.',
  payment_managed: PAYMENT_WARNING,
  owner_protected: 'Соҳиби сайтро тағйир додан мумкин нест.',
  owner_required: 'Ин амал танҳо барои соҳиби сайт дастрас аст.',
  admin_protected: 'Админро блок ё нест кардан мумкин нест. Аввал нақши админро гиред.',
  cannot_target_self: 'Ин амалро бо аккаунти худ кардан мумкин нест.',
  email_not_confirmed: 'Email-и ин корбар тасдиқ нашудааст.',
  target_banned: 'Корбари блокшударо админ кардан мумкин нест.',
  email_mismatch: 'Email мувофиқ нест. Корбар нест нашуд.',
  invalid_request: 'Маълумот нодуруст аст.',
  unavailable: 'Сервис ҳоло ҷавоб намедиҳад. Баъдтар кӯшиш кунед.',
};

export function errorText(cause: unknown) {
  return ERRORS[cause instanceof Error ? cause.message : ''] ?? ERRORS.unavailable;
}

type AdminMutation = { method: 'POST' | 'DELETE'; body: unknown; requestId?: string };

function adminPath(path: string, prefix: string) {
  if (!path.startsWith(prefix) || path.includes('\\')) throw new Error('invalid_request');
  const target = new URL(path, 'https://devatlas.invalid');
  if (target.origin !== 'https://devatlas.invalid' || !target.pathname.startsWith(prefix))
    throw new Error('invalid_request');
}

async function adminToken(expectedUserId: string | null, signal?: AbortSignal) {
  signal?.throwIfAborted();
  if (!expectedUserId) throw new Error('account_changed');
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('authentication_required');
  const { data, error } = await getSessionWithTimeout(client, signal);
  signal?.throwIfAborted();
  if (error || !data.session?.access_token?.trim()) throw new Error('authentication_required');
  if (expectedUserId !== data.session.user.id) throw new Error('account_changed');
  return data.session.access_token;
}

export async function adminCall<T>(
  path: string,
  expectedUserId: string | null,
  init?: AdminMutation,
  signal?: AbortSignal,
): Promise<T> {
  adminPath(path, '/api/admin/');
  const token = await adminToken(expectedUserId, signal);
  signal?.throwIfAborted();
  const timeout = AbortSignal.timeout(15_000);
  const response = await fetch(path, {
    method: init?.method ?? 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.requestId ? { 'Idempotency-Key': init.requestId } : {}),
    },
    ...(init ? { body: JSON.stringify(init.body) } : {}),
    cache: 'no-store',
    redirect: 'error',
    signal: signal ? AbortSignal.any([timeout, signal]) : timeout,
  });
  const payload = await response.json().catch(() => ({}));
  signal?.throwIfAborted();
  if (!response.ok)
    throw new Error(typeof payload.error === 'string' ? payload.error : 'unavailable');
  return payload as T;
}

/** Bind all reads and changes to the account that opened the console. */
export function useAdminCall() {
  const { user, loading, needsMfa, recovery, restoreFailed } = useAccount();
  const id = loading || needsMfa || recovery || restoreFailed ? null : (user?.id ?? null);
  const active = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    active.current = controller;
    return () => controller.abort();
  }, [id]);
  return useCallback(
    <T>(path: string, init?: AdminMutation, signal?: AbortSignal) => {
      const lifetime = active.current?.signal;
      if (!lifetime) return Promise.reject(new Error('account_changed'));
      return adminCall<T>(path, id, init, signal ? AbortSignal.any([lifetime, signal]) : lifetime);
    },
    [id],
  );
}

export async function openAdminPage(
  path: '/admin' | `/admin/courses/${string}`,
  expectedUserId: string,
  signal: AbortSignal,
) {
  if (path !== '/admin') adminPath(path, '/admin/courses/');
  await adminCall('/api/admin/page-session', expectedUserId, { method: 'POST', body: {} }, signal);
  await adminToken(expectedUserId, signal);
  signal.throwIfAborted();
  window.location.assign(path);
}

export function day(value: string | null) {
  return value ? new Date(value).toLocaleDateString('ru-RU') : '—';
}

export function dateTime(value: string) {
  return new Date(value).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** A ban longer than 50 years is shown as permanent. */
export function banLabel(until: string) {
  const years = (new Date(until).getTime() - Date.now()) / (365 * 86_400_000);
  return years > 50 ? 'Блок (доимӣ)' : `Блок то ${day(until)}`;
}
