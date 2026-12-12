import { isPublicSupabaseKey, supabaseOrigin } from './credentials';

// Kept apart from client.ts so a page can check the settings without loading supabase-js.
export function getPublicSupabaseConfig() {
  const url = supabaseOrigin(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return url && key && isPublicSupabaseKey(key) ? { url, key } : null;
}

export const isSupabaseConfigured = getPublicSupabaseConfig() !== null;
