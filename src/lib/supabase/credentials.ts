/** Allow local Supabase development over loopback. Remote installations require TLS. */
export function supabaseOrigin(value: string | undefined): string | null {
  const text = value?.trim();
  if (!text || !/^https?:\/\/[^\s\\?#]+$/i.test(text)) return null;
  try {
    const url = new URL(text);
    if (url.username || url.password || url.pathname !== '/') return null;
    if (url.protocol === 'http:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

/** Classify configured keys only. A decoded JWT is never proof of a user's identity. */
function matchesKey(value: string, role: 'anon' | 'service_role') {
  const key = value.trim();
  if (key.length <= 10 || key.length > 4096 || !/^[\w.-]+$/.test(key)) return false;
  if (key.startsWith('sb_')) {
    return role === 'anon' ? /^sb_publishable_[\w-]+$/.test(key) : /^sb_secret_[\w-]+$/.test(key);
  }
  // Legacy API gateways can also use opaque keys without a JWT payload.
  if (!key.includes('.')) {
    return role === 'anon'
      ? !/^(service[-_]role|secret|sk[-_]|AIza|gh[pousr]_)/i.test(key)
      : !/^(anon|public)[-_]/i.test(key);
  }
  const parts = key.split('.');
  if (parts.length !== 3 || parts.some((part) => !part)) return false;
  try {
    const payload = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(payload)?.role === role;
  } catch {
    return false;
  }
}

export const isPublicSupabaseKey = (value: string) => matchesKey(value, 'anon');
export const isSecretSupabaseKey = (value: string) => matchesKey(value, 'service_role');
