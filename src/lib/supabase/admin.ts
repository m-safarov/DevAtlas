import 'server-only';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { supabaseOrigin } from './credentials';
import { boundedSupabaseFetch } from './request';
import { supabaseAdminKey } from './secret';

const supabaseUrl = supabaseOrigin(process.env.NEXT_PUBLIC_SUPABASE_URL);
const serviceRoleKey = supabaseAdminKey();
export const isSupabaseAdminConfigured = Boolean(supabaseUrl && serviceRoleKey);

let adminClient: SupabaseClient | null = null;

export function getSupabaseAdminClient(): SupabaseClient | null {
  if (typeof window !== 'undefined') {
    throw new Error(
      'SECURITY VIOLATION: Supabase Admin Client must never be called in the browser!',
    );
  }
  if (!supabaseUrl || !serviceRoleKey) return null;
  if (!adminClient) {
    adminClient = createClient(supabaseUrl, serviceRoleKey, {
      global: { fetch: boundedSupabaseFetch },
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    });
  }
  return adminClient;
}
