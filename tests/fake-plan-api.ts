import type { PGlite } from '@electric-sql/pglite';
import { vi } from 'vitest';
import type { fakeAdmin } from './fake-supabase-admin';

type Row = Record<string, unknown>;
export const REVISION = '55555555-5555-4555-8555-555555555555';

/** Keep Auth transport in memory, but exercise the same PostgreSQL RPC and view as production. */
export async function attachPlanApi(
  db: PGlite,
  fake: ReturnType<typeof fakeAdmin>,
  seed: { grant?: Row; payment?: Row } = {},
) {
  await db.exec('reset role; truncate auth.users cascade; truncate public.react_mentor_admin_audit');
  for (const user of fake.accounts.values()) {
    await db.query(
      `insert into auth.users(id,email,email_confirmed_at,raw_app_meta_data,is_anonymous,banned_until)
       values ($1,$2,$3,$4,$5,$6)`,
      [user.id, user.email, user.email_confirmed_at, user.app_metadata, user.is_anonymous ?? false, user.banned_until],
    );
  }
  if (seed.grant) {
    const grant = seed.grant;
    await db.query(
      `insert into public.react_mentor_plan_grants(user_id,tier,expires_at,granted_by,granted_at,revision)
       values ($1,$2,$3,$4,$5,$6)`,
      [grant.user_id, grant.tier, grant.expires_at, grant.granted_by, grant.granted_at, REVISION],
    );
  }
  if (seed.payment) {
    await db.query(
      `insert into public.react_mentor_memberships
       select * from jsonb_populate_record(null::public.react_mentor_memberships,$1)`,
      [{ updated_at: new Date().toISOString(), cancel_at_period_end: false, ...seed.payment }],
    );
  }

  const snapshot = async () => {
    for (const table of [
      'react_mentor_plan_grants',
      'react_mentor_memberships',
      'react_mentor_effective_memberships',
      'react_mentor_admin_audit',
      'react_mentor_plan_events',
    ]) {
      const result = await db.query<{ row: Row }>(`select to_jsonb(r) as row from public.${table} r`);
      fake.data[table] = result.rows.map(({ row }) => row);
    }
  };
  await snapshot();

  const rpc = vi.fn(async (name: string, args: Row) => {
    if (name !== 'devatlas_change_plan_grant') throw new Error('Unexpected RPC ' + name);
    const result = await db.query<{ status: string }>(
      'select public.devatlas_change_plan_grant($1,$2,$3,$4,$5,$6,$7) as status',
      [args.p_id, args.p_actor, args.p_user, args.p_action, args.p_tier, args.p_days, args.p_expected_revision],
    );
    await snapshot();
    return { data: result.rows[0].status, error: null };
  });
  Object.assign(fake.client, { rpc });
  return { ...fake, rpc };
}
