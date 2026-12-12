import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getPublicSupabaseConfig } from './config';

let browserClient: SupabaseClient | null = null;

export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!browserClient) {
    const config = getPublicSupabaseConfig();
    if (!config) return null;
    browserClient = createClient(config.url, config.key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        flowType: 'pkce',
        detectSessionInUrl: true,
      },
    });
  }
  return browserClient;
}
