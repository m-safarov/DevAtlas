import type { SupabaseClient } from '@supabase/supabase-js';
import type { AdminModeration } from '@/lib/account/admin-users';

type StrikeRow = {
  user_id: string;
  strikes?: number | null;
  blocked_until?: string | null;
  profanity_strikes?: number | null;
  profanity_blocked_until?: string | null;
};

function toAdminModeration(row: StrikeRow | undefined, now = Date.now()): AdminModeration | null {
  if (!row) return null;
  const otEnd = row.blocked_until ? Date.parse(row.blocked_until) : NaN;
  const otBlocked = Number.isFinite(otEnd) && otEnd > now;
  const otStrikes = otBlocked
    ? 3
    : row.blocked_until
      ? 0
      : Math.max(0, Math.min(3, Number(row.strikes ?? 0)));

  const prEnd = row.profanity_blocked_until ? Date.parse(row.profanity_blocked_until) : NaN;
  const prBlocked = Number.isFinite(prEnd) && prEnd > now;
  const prStrikes = prBlocked
    ? 5
    : row.profanity_blocked_until
      ? 0
      : Math.max(0, Math.min(5, Number(row.profanity_strikes ?? 0)));

  if (otStrikes === 0 && !otBlocked && prStrikes === 0 && !prBlocked) return null;
  return {
    offTopicStrikes: otStrikes,
    offTopicBlocked: otBlocked,
    offTopicBlockedUntil: otBlocked ? row.blocked_until! : null,
    profanityStrikes: prStrikes,
    profanityBlocked: prBlocked,
    profanityBlockedUntil: prBlocked ? row.profanity_blocked_until! : null,
  };
}

export async function moderationsFor(admin: SupabaseClient, ids: string[]) {
  const map = new Map<string, AdminModeration>();
  let legacy = false;
  try {
    // Keep each PostgREST URL bounded even when a search scans thousands of accounts.
    for (let offset = 0; offset < ids.length; offset += 100) {
      const chunk = ids.slice(offset, offset + 100);
      const full = legacy
        ? null
        : await admin
            .from('react_mentor_tutor_strikes')
            .select('user_id,strikes,blocked_until,profanity_strikes,profanity_blocked_until')
            .in('user_id', chunk);
      if (full?.error && ['42703', 'PGRST204'].includes(full.error.code)) legacy = true;
      const result = legacy
        ? await admin
            .from('react_mentor_tutor_strikes')
            .select('user_id,strikes,blocked_until')
            .in('user_id', chunk)
        : full;
      if (!result || result.error) return map;
      for (const row of result.data) {
        const mod = toAdminModeration(row);
        if (mod) map.set(row.user_id, mod);
      }
    }
  } catch {
    // Non-fatal: users table still renders if moderation table is absent in legacy test fixtures.
  }
  return map;
}
