// @vitest-environment node
import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { createBillingDb, installGrantPrerequisites } from './billing-db';

const sql = (path: string) => readFile(new URL(path, import.meta.url), 'utf8');
it.each([false, true])(
  'applies plan grants with existing accounts=%s',
  async (existing) => {
    const db = await createBillingDb();
    try {
      await installGrantPrerequisites(db);
      if (existing) await db.exec(await sql('./fixtures/plan-grant-existing.sql'));
      await db.exec(await sql('../supabase/migrations/20261212010000_plan_grants.sql'));
      if (existing) {
        await db.exec(await sql('./fixtures/plan-grant-scenarios.sql'));
        await db.exec(await sql('./fixtures/plan-grant-protections.sql'));
      } else
        expect(
          (await db.query('select * from public.react_mentor_effective_memberships')).rows,
        ).toEqual([]);
    } finally {
      await db.close();
    }
  },
  30000,
);

it('preserves the full unused reward after moving, extending and removing a grant', async () => {
  const db = await createBillingDb();
  const user = '00000000-0000-4000-8000-000000000003';
  const schedule = async () => (await db.query<{
    starts_after_grant: boolean;
    duration: number;
    starts_today: boolean;
  }>(`
    select r.starts_at = g.expires_at as starts_after_grant,
      round(extract(epoch from (r.expires_at - r.starts_at)))::int as duration,
      r.starts_at <= clock_timestamp() as starts_today
    from public.devatlas_referral_rewards r
    left join public.react_mentor_plan_grants g using (user_id)
    where r.user_id = $1 and threshold = 7
  `, [user])).rows[0];
  try {
    await installGrantPrerequisites(db);
    await db.exec(await sql('./fixtures/plan-grant-existing.sql'));
    await db.query(`
      insert into public.devatlas_referral_rewards(user_id, threshold, earned_at, starts_at, expires_at)
      select user_id, 7, now(), expires_at, expires_at + interval '7 days'
      from public.react_mentor_memberships where user_id = $1
    `, [user]);
    await db.exec(await sql('../supabase/migrations/20261212010000_plan_grants.sql'));
    const sevenDays = 7 * 86400;
    expect(await schedule()).toMatchObject({ starts_after_grant: true, duration: sevenDays });
    await db.query("update public.react_mentor_plan_grants set expires_at = expires_at + interval '2 days' where user_id = $1", [user]);
    expect(await schedule()).toMatchObject({ starts_after_grant: true, duration: sevenDays });
    await db.query('delete from public.react_mentor_plan_grants where user_id = $1', [user]);
    expect(await schedule()).toMatchObject({ starts_today: true, duration: sevenDays });
  } finally {
    await db.close();
  }
}, 30_000);

it('reports the effective tier when a referral outranks a grant or resumes after revocation', async () => {
  const db = await createBillingDb();
  const owner = '00000000-0000-4000-8000-000000000001';
  const user = '00000000-0000-4000-8000-000000000003';
  const change = async (tier: 'pro' | 'expert' | null, revision: string | null) => {
    const id = crypto.randomUUID();
    const result = await db.query<{ result: string }>(
      'select public.devatlas_change_plan_grant($1,$2,$3,$4,$5,$6,$7) as result',
      [id, owner, user, tier ? 'grant' : 'revoke', tier, tier ? 30 : null, revision],
    );
    expect(result.rows[0].result).toBe('applied');
    const event = await db.query<{ old_tier: string; new_tier: string; remaining: number }>(
      `select old_tier, new_tier, round(extract(epoch from (expires_at - clock_timestamp())))::int as remaining
       from public.react_mentor_plan_events where id = $1`,
      [id],
    );
    expect(event.rows[0]).toMatchObject({ old_tier: 'expert', new_tier: 'expert' });
    return { id, remaining: event.rows[0].remaining };
  };
  try {
    await installGrantPrerequisites(db);
    await db.exec(await sql('./fixtures/plan-grant-existing.sql'));
    await db.exec(await sql('../supabase/migrations/20261212010000_plan_grants.sql'));
    await db.query(
      `insert into public.devatlas_referral_rewards(user_id, threshold, earned_at, starts_at, expires_at)
       values ($1,15,now()-interval '2 days',now()-interval '2 days',now()+interval '5 days')`,
      [user],
    );
    const original = await db.query<{ revision: string }>(
      'select revision from public.react_mentor_plan_grants where user_id = $1',
      [user],
    );
    const pro = await change('pro', original.rows[0].revision);
    expect(pro.remaining).toBeCloseTo(5 * 86400, -1);
    const ultra = await change('expert', pro.id);
    expect(ultra.remaining).toBeCloseTo(30 * 86400, -1);
    const restored = await change(null, ultra.id);
    expect(restored.remaining).toBeCloseTo(5 * 86400, -1);
    await db.exec(`set role authenticated; set request.jwt.claim.sub = '${user}'`);
    const access = await db.query(
      'select public.react_mentor_paid_member() as paid, public.react_mentor_ultra_member() as ultra',
    );
    expect(access.rows).toEqual([{ paid: true, ultra: true }]);
  } finally {
    await db.close();
  }
}, 30_000);
