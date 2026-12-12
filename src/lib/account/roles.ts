import type { User } from '@supabase/supabase-js';

type Account = Pick<User, 'app_metadata' | 'is_anonymous' | 'email_confirmed_at'> | null | undefined;

/** The owner flag is set only with SQL in the Supabase dashboard, never by the panel. */
export function isOwnerUser(user: Account) {
  return user?.app_metadata?.app_owner === true;
}

export function isAdminUser(user: Account) {
  return isOwnerUser(user) || user?.app_metadata?.app_role === 'admin';
}

/** True for server-verified owner or admin accounts (metadata cannot be forged by clients). */
export function isPrivilegedUser(user: Account) {
  // Browser calls only control navigation. APIs must pass a fresh auth.getUser() result.
  return Boolean(user?.email_confirmed_at) && !user?.is_anonymous && isAdminUser(user);
}

export function activeBan(user: Pick<User, 'banned_until'>, now = Date.now()) {
  const until = user.banned_until ? Date.parse(user.banned_until) : NaN;
  return Number.isFinite(until) && until > now ? new Date(until).toISOString() : null;
}
