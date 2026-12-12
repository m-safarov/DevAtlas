import 'server-only';
import { isSecretSupabaseKey } from './credentials';

export function supabaseAdminKey() {
  const key = process.env.SUPABASE_SECRET_KEY?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return key && isSecretSupabaseKey(key) ? key : null;
}

/** Preserve in-flight signatures when a deployment adds a new key alongside its legacy key. */
export function supabaseSigningKey() {
  const legacy = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return legacy && isSecretSupabaseKey(legacy) ? legacy : supabaseAdminKey();
}
