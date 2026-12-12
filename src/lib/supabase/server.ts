import 'server-only';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getPublicSupabaseConfig } from './config';
import { boundedSupabaseFetch } from './request';

export function getSupabaseServerClient(authHeader?: string): SupabaseClient | null {
  if (typeof window !== 'undefined') {
    throw new Error('Supabase Server Client called in client context');
  }
  const config = getPublicSupabaseConfig();
  if (!config) return null;

  return createClient(config.url, config.key, {
    global: {
      fetch: boundedSupabaseFetch,
      headers: authHeader ? { Authorization: authHeader } : {},
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
