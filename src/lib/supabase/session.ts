import type { SupabaseClient } from '@supabase/supabase-js';
import { loadSupabaseBrowserClient } from './lazy-client';

const SESSION_TIMEOUT_MS = 12_000;

/**
 * Reads the saved session, but stops waiting after 12 seconds so the page
 * never hangs when the auth service does not answer.
 */
export async function getSessionWithTimeout(client: SupabaseClient, signal?: AbortSignal) {
  signal?.throwIfAborted();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let abort: (() => void) | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Session timeout')), SESSION_TIMEOUT_MS);
    if (signal) {
      abort = () => reject(signal.reason);
      signal.addEventListener('abort', abort, { once: true });
    }
  });
  try {
    return await Promise.race([client.auth.getSession(), timeout]);
  } finally {
    clearTimeout(timer);
    if (abort) signal?.removeEventListener('abort', abort);
  }
}

/** Send a draft only as the learner who composed it. Guest requests never inherit a new login. */
export async function accountHeaders(
  expectedUserId: string | null,
  signal?: AbortSignal,
): Promise<Record<string, string>> {
  signal?.throwIfAborted();
  const client = await loadSupabaseBrowserClient();
  const result = client ? await getSessionWithTimeout(client, signal) : null;
  signal?.throwIfAborted();
  if (result?.error) throw new Error('Session unavailable');
  const session = result?.data.session;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (!session && expectedUserId === null) return headers;
  if (!expectedUserId || session?.user?.id !== expectedUserId || !session.access_token?.trim()) {
    throw new Error('Account changed');
  }
  headers.Authorization = 'Bearer ' + session.access_token;
  return headers;
}
