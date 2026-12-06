// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const linkedAt = '2026-12-01T00:00:00Z';
type Job = { job_id: number; job_attempt: number };
let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, banned_until timestamptz);
    insert into auth.users(id) values ('${A}'), ('${B}');
  `);
  for (const filename of [
    '20261206060000_telegram_link_challenges.sql',
    '20261206062000_telegram_notification_outbox.sql',
  ]) {
    await db.exec(await readFile('supabase/migrations/' + filename, 'utf8'));
  }
}, 30000);

beforeEach(async () => {
  await db.exec(`
    reset role;
    truncate devatlas_telegram_accounts, devatlas_telegram_preferences, devatlas_telegram_outbox;
    insert into devatlas_telegram_accounts(user_id, telegram_user_id, linked_at)
      values ('${A}', 10001, '${linkedAt}'), ('${B}', 10002, '${linkedAt}');
    set role service_role;
  `);
});

afterAll(async () => {
  await db?.close();
});

async function preference(
  account: string,
  enabled = true,
  kind = 'referral_reward',
  time = linkedAt,
) {
  return (
    await db.query<{ saved: boolean }>(
      'select devatlas_set_telegram_preference($1, $2, $3, $4, $5) as saved',
      [account, time, kind, enabled, 'tg'],
    )
  ).rows[0].saved;
}
async function enqueue(account: string, eventKey: string, kind = 'referral_reward') {
  return (
    await db.query<{ queued: boolean }>(
      'select devatlas_enqueue_telegram_notification($1, $2, $3) as queued',
      [account, kind, eventKey],
    )
  ).rows[0].queued;
}
async function claim() {
  return (await db.query<Job>('select * from devatlas_claim_telegram_notifications()')).rows;
}
async function prepare(job: Job) {
  return (
    await db.query('select * from devatlas_prepare_telegram_notification($1, $2)', [
      job.job_id,
      job.job_attempt,
    ])
  ).rows;
}
async function finish(job: Job, outcome: string, retry = 0) {
  return (
    await db.query<{ saved: boolean }>(
      'select devatlas_finish_telegram_notification($1, $2, $3, $4) as saved',
      [job.job_id, job.job_attempt, outcome, retry],
    )
  ).rows[0].saved;
}

it('opts in by category and deduplicates concurrent enqueue calls', async () => {
  expect(await enqueue(A, 'reward:pro')).toBe(false);
  expect(await preference(A)).toBe(true);
  expect(await enqueue(A, 'milestone:7', 'referral_milestone')).toBe(false);
  expect(await enqueue(B, 'reward:pro')).toBe(false);
  expect((await Promise.all([enqueue(A, 'reward:pro'), enqueue(A, 'reward:pro')])).sort()).toEqual([
    false,
    true,
  ]);
  const jobs = await claim();
  expect(jobs).toHaveLength(1);
  expect(await prepare(jobs[0])).toEqual([
    { chat_id: 10001, language: 'tg', kind: 'referral_reward' },
  ]);
  expect(await finish(jobs[0], 'delivered')).toBe(true);
  expect(await enqueue(A, 'reward:pro')).toBe(false);
});

it('rechecks consent and suppresses a job that was already leased', async () => {
  await preference(A);
  await enqueue(A, 'reward:pro');
  const [job] = await claim();
  await preference(A, false);
  expect(await prepare(job)).toEqual([]);
  expect(await finish(job, 'consent_changed')).toBe(true);
  expect(await claim()).toEqual([]);
});

it('holds retry backoff, reclaims an expired lease and rejects stale completion', async () => {
  await preference(A);
  await enqueue(A, 'reward:pro');
  const [first] = await claim();
  await finish(first, 'transient', 150);
  expect(await claim()).toEqual([]);

  await db.exec('reset role;');
  const queued = await db.query<{ wait: number }>(
    'select floor(extract(epoch from available_at - now()))::integer as wait from devatlas_telegram_outbox',
  );
  expect(queued.rows[0].wait).toBeGreaterThan(140);
  const expire = async () =>
    db.exec(`
    reset role;
    update devatlas_telegram_outbox set available_at = now() - interval '1 minute';
    update devatlas_telegram_accounts set notify_after = now() - interval '1 minute';
    set role service_role;
  `);
  await expire();
  const [second] = await claim();
  expect(second.job_attempt).toBe(2);
  await expire();
  const [third] = await claim();
  expect(third.job_attempt).toBe(3);
  expect(await finish(second, 'delivered')).toBe(false);
  expect(await finish(third, 'delivered')).toBe(true);
});

it('suppresses blocked users and applies a per-recipient delivery cooldown', async () => {
  await preference(A);
  await preference(B);
  await enqueue(A, 'reward:pro');
  await enqueue(A, 'reward:ultra');
  await enqueue(B, 'reward:pro');
  const claimed = await claim();
  expect(claimed).toHaveLength(2);
  expect(await claim()).toEqual([]);
  const [first] = claimed;
  expect(await prepare(first)).toMatchObject([{ chat_id: 10001 }]);
  expect(await finish(first, 'blocked')).toBe(true);
  expect(await enqueue(A, 'reward:new')).toBe(false);
  expect(await claim()).toEqual([]);
});

it('does not carry consent to a later reconnection or deliver an old event to a new recipient', async () => {
  await preference(A);
  await enqueue(A, 'reward:pro');
  const [job] = await claim();
  await db.query('select devatlas_disconnect_telegram_link($1)', [A]);
  await db.exec(`
    reset role;
    insert into devatlas_telegram_accounts(user_id, telegram_user_id, linked_at) values ('${A}', 10003, now());
    set role service_role;
  `);
  expect(await preference(A)).toBe(false);
  expect(await prepare(job)).toEqual([]);
  expect(await enqueue(A, 'reward:ultra')).toBe(false);
});

it.each(['anon', 'authenticated'])(
  'denies %s direct access to jobs and preferences',
  async (role) => {
    await db.exec('set role ' + role);
    await expect(claim()).rejects.toThrow('permission denied');
    await expect(db.query('select * from devatlas_telegram_preferences')).rejects.toThrow(
      'permission denied',
    );
    await expect(db.query('select * from devatlas_telegram_outbox')).rejects.toThrow(
      'permission denied',
    );
  },
);
