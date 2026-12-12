import type { SupabaseClient } from '@supabase/supabase-js';
import { LEGACY_MEMBERSHIP_COLUMNS, MEMBERSHIP_COLUMNS, MEMBERSHIPS, type MembershipRow } from '@/lib/account/admin-users';
import { MEMBERSHIPS as LEGACY_MEMBERSHIPS } from '@/lib/billing/billing-server';
import { missingMembershipView } from '@/lib/billing/entitlements';

/** Bound each PostgREST URL and never classify a failed lookup as a free membership. */
export async function membershipsFor(admin: SupabaseClient, ids: string[]) {
  const rows = new Map<string, MembershipRow>();
  let legacy = false;
  for (let offset = 0; offset < ids.length; offset += 100) {
    const chunk = ids.slice(offset, offset + 100);
    const current = legacy
      ? null
      : await admin.from(MEMBERSHIPS).select(MEMBERSHIP_COLUMNS).in('user_id', chunk);
    if (current && missingMembershipView(current.error)) legacy = true;
    const found = legacy
      ? await admin.from(LEGACY_MEMBERSHIPS).select(LEGACY_MEMBERSHIP_COLUMNS).in('user_id', chunk)
      : current;
    if (!found || found.error) throw new Error('unavailable');
    for (const row of found.data as unknown as MembershipRow[]) rows.set(row.user_id, row);
  }
  return rows;
}
