import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Loads supabase-js only when it is first needed, so pages that every visitor opens
 * do not download it before they are shown. Later calls reuse the same client.
 */
export async function loadSupabaseBrowserClient(): Promise<SupabaseClient | null> {
  const { getSupabaseBrowserClient } = await import('./client');
  return getSupabaseBrowserClient();
}

/** Same check as supabase-js `isAuthRetryableFetchError`, without importing the library. */
export function isRetryableAuthError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    '__isAuthError' in error &&
    (error as { name?: unknown }).name === 'AuthRetryableFetchError'
  );
}
