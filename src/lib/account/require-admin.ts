import type { User } from '@supabase/supabase-js';
import { authenticatedSession, type SessionFailure } from './require-user';

export type AdminCheck = { ok: true; user: User } | SessionFailure;

/**
 * Server-side admin check. The role is read from the auth server (`getUser`), not from
 * the token payload, so removing `app_role` takes effect at once. The token must also be
 * at the aal2 level, which means the TOTP code was entered for this session.
 */
export async function requireAdmin(request: Request): Promise<AdminCheck> {
  // A banned account is refused even while its last access token is still valid.
  const session = await authenticatedSession(request, 'admin');
  return session.ok ? { ok: true, user: session.user } : session;
}
