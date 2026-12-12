import 'server-only';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { activeBan, isPrivilegedUser } from './roles';

const unauthorized = { ok: false, status: 401, error: 'authentication_required' } as const;
const unavailable = { ok: false, status: 503, error: 'unavailable' } as const;

export type SessionFailure =
  | typeof unauthorized
  | typeof unavailable
  | { ok: false; status: 403; error: 'account_banned' | 'admin_required' | 'mfa_required' };

type Session = { ok: true; user: User; client: SupabaseClient };

/** The server verifies both the identity and the assurance required for this operation. */
export async function authenticatedSession(
  request: Request,
  scope: 'member' | 'admin' = 'member',
): Promise<Session | SessionFailure> {
  const header = request.headers.get('authorization');
  if (!header || !/^Bearer \S+$/.test(header)) return unauthorized;
  const token = header.slice(7);
  try {
    const client = getSupabaseServerClient(header);
    if (!client) return unavailable;
    const { data, error } = await client.auth.getUser(token);
    if (error) {
      return error.status && ![400, 401, 403, 404].includes(error.status)
        ? unavailable
        : unauthorized;
    }
    const user = data.user;
    if (!user) return unauthorized;
    // A banned account is refused even while its last access token is still valid.
    if (activeBan(user)) return { ok: false, status: 403, error: 'account_banned' };
    if (scope === 'admin') {
      if (!isPrivilegedUser(user))
        return { ok: false, status: 403, error: 'admin_required' };
      const level = await client.auth.mfa.getAuthenticatorAssuranceLevel(token);
      if (level.error || level.data?.currentLevel !== 'aal2')
        return { ok: false, status: 403, error: 'mfa_required' };
    } else {
      // Check verified server-side token through the RLS helper, including MFA.
      const allowed = await client.rpc('react_mentor_session_allowed');
      if (allowed.error) return unavailable;
      if (allowed.data !== true) return unauthorized;
    }
    return { ok: true, user, client };
  } catch {
    return unavailable;
  }
}

export async function authenticatedUser(request: Request) {
  const session = await authenticatedSession(request);
  return session.ok ? session.user : null;
}
