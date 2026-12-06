// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, expect, it } from 'vitest';

const inviter = randomUUID();
const otherInviter = randomUUID();
let db: PGlite;

async function actor(role: 'service_role' | 'authenticated' | 'anon', id = inviter) {
  await db.exec(`reset role; set request.jwt.claim.role='${role}'; set request.jwt.claim.sub='${id}'; set role ${role}`);
}

const clock = async () =>
  (await db.query<{ now: string }>('select clock_timestamp()::text as now')).rows[0].now;
const invites = async (id = inviter, rotate = false) =>
  (await db.query<{ value: { code: string; qualified: number; rewards: unknown[] } }>(
    'select public.devatlas_referral_status($1,$2) as value', [id, rotate],
  )).rows[0].value;
const claim = async (id: string, code: string, captured: string) =>
  (await db.query<{ result: string }>(
    'select public.devatlas_claim_referral($1,$2,$3) as result', [id, code, captured],
  )).rows[0].result;
const assessment = (id: string, correct = 8, criticalCorrect = 2, practice = true) =>
  db.query(`select public.react_mentor_record_assessment(
    $1,$2,'html','html-day-01',1,$3,8,$4,2,$5,$6)`,
  [id, randomUUID(), 'a'.repeat(64), correct, criticalCorrect, practice]);

async function account(email: string, confirmed = true) {
  const id = randomUUID();
  await db.query(
    'insert into auth.users(id,email,email_confirmed_at) values($1,$2,case when $3 then clock_timestamp() end)',
    [id, email, confirmed],
  );
  return id;
}

async function qualifiedLearners(count: number, code: string) {
  const ids: string[] = [];
  for (let i = 0; i < count; i++) {
    const captured = await clock();
    const id = await account(`${randomUUID()}@example.invalid`);
    expect(await claim(id, code, captured)).toBe('attributed');
    ids.push(id);
  }
  return ids;
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(
      id uuid primary key, email text, email_confirmed_at timestamptz,
      created_at timestamptz not null default clock_timestamp(), is_anonymous boolean default false
    );
    create function auth.uid() returns uuid language sql as $$
      select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create function auth.role() returns text language sql as $$
      select current_setting('request.jwt.claim.role',true) $$;
    create function public.react_mentor_session_allowed() returns boolean language sql as $$ select true $$;
    grant usage on schema auth,public to anon,authenticated,service_role;
    grant execute on all functions in schema auth to anon,authenticated,service_role;
    grant select,insert,update,delete on auth.users to service_role;
    create table public.react_mentor_memberships(
      user_id uuid primary key references auth.users(id), tier text, expires_at timestamptz
    );
    grant all on public.react_mentor_memberships to service_role;
    create table public.fixture_reward_events(user_id uuid, event_key text, kind text, unique(user_id,kind));
    create function public.devatlas_enqueue_telegram_notification(uuid,text,text) returns boolean
    language plpgsql as $$begin
      insert into public.fixture_reward_events values($1,$3,$2 || ':' || $3);
      return true;
    end$$;
    insert into auth.users(id,email,email_confirmed_at)
    values('${inviter}','inviter@example.invalid',now()),('${otherInviter}','other@example.invalid',now());
  `);
  for (const version of ['20261026000000_assessment_evidence.sql', '20261206063000_referral_rewards.sql'])
    await db.exec(await readFile(new URL('../supabase/migrations/' + version, import.meta.url), 'utf8'));
  await actor('service_role');
}, 30_000);

afterAll(async () => db?.close());

it('uses the first verified attribution and rejects clicks, revoked links, existing accounts and re-registration', async () => {
  const first = await invites(otherInviter);
  const capture = await clock();
  expect(await claim(inviter, first.code, capture)).toBe('ineligible');
  expect((await invites(otherInviter)).qualified).toBe(0);
  const unconfirmed = await account('recheck@example.invalid', false);
  expect(await claim(unconfirmed, first.code, capture)).toBe('unverified');
  await db.query('update auth.users set email_confirmed_at=clock_timestamp() where id=$1', [unconfirmed]);
  expect(await claim(unconfirmed, first.code, capture)).toBe('attributed');
  expect(await claim(unconfirmed, first.code, capture)).toBe('already_attributed');
  await assessment(unconfirmed, 8, 2, false);
  expect((await invites(otherInviter)).qualified).toBe(0);
  await assessment(unconfirmed);
  expect((await invites(otherInviter)).qualified).toBe(1);
  const rotated = await invites(otherInviter, true);
  expect(rotated.code).not.toBe(first.code);
  const nextCapture = await clock();
  const another = await account('another@example.invalid');
  expect(await claim(another, first.code, nextCapture)).toBe('invalid_code');
  expect(await claim(another, rotated.code, nextCapture)).toBe('attributed');
  await db.query('delete from auth.users where id=$1', [unconfirmed]);
  const repeated = await account(' Recheck@example.invalid ');
  expect(await claim(repeated, rotated.code, nextCapture)).toBe('ineligible');
  expect((await invites(otherInviter)).qualified).toBe(1);
});

it('grants one reward at 7 and 15 and preserves paid subscription and unused Pro days', async () => {
  const { code } = await invites();
  const ids = await qualifiedLearners(16, code);
  for (const id of ids.slice(0, 6)) await assessment(id);
  expect(await invites()).toMatchObject({ qualified: 6, rewards: [] });
  await Promise.all([assessment(ids[6]), assessment(ids[6])]);
  expect(await invites()).toMatchObject({ qualified: 7, rewards: [{ threshold: 7, tier: 'pro' }] });
  await db.exec('reset role');
  const past = await db.query(`update public.devatlas_referral_rewards set
    starts_at=clock_timestamp()-interval '2 days', expires_at=clock_timestamp()+interval '5 days'
    where user_id=$1 and threshold=7`, [inviter]);
  expect(past.affectedRows).toBe(1);
  await actor('service_role');
  await db.query(`insert into public.react_mentor_memberships values($1,'pro',clock_timestamp()+interval '20 days')`, [inviter]);
  for (const id of ids.slice(7, 14)) await assessment(id);
  expect(await invites()).toMatchObject({ qualified: 14, rewards: [{ threshold: 7 }] });
  await Promise.all([assessment(ids[14]), assessment(ids[15]), assessment(ids[14])]);
  const result = await invites();
  expect(result).toMatchObject({ qualified: 16, rewards: [{ threshold: 7 }, { threshold: 15 }] });
  await db.exec('reset role');
  const rows = (await db.query(`select r.threshold,
      r.starts_at > clock_timestamp() as queued,
      round(extract(epoch from r.expires_at-r.starts_at)/86400) as days,
      (select count(*) from public.fixture_reward_events where user_id=$1) as events
    from public.devatlas_referral_rewards r where r.user_id=$1 order by threshold`, [inviter])).rows;
  expect(rows).toMatchObject([
    { threshold: 7, queued: true, days: '5', events: 3 },
    { threshold: 15, queued: false, days: '10', events: 3 },
  ]);
  expect((await db.query(`select tier,expires_at>clock_timestamp()+interval '19 days' as intact
    from public.react_mentor_memberships where user_id=$1`, [inviter])).rows).toEqual([{ tier: 'pro', intact: true }]);
  await actor('service_role');
  await db.query(`update public.react_mentor_memberships set tier='expert',
    expires_at=clock_timestamp()+interval '40 days' where user_id=$1`, [inviter]);
  await db.exec('reset role');
  const queued = (await db.query('select threshold, starts_at>clock_timestamp() as queued from public.devatlas_referral_rewards where user_id=$1 order by threshold', [inviter])).rows;
  expect(queued).toEqual([{ threshold: 7, queued: true }, { threshold: 15, queued: true }]);
});

it('keeps qualification and reward records inaccessible to other learners', async () => {
  await actor('authenticated', otherInviter);
  expect((await db.query('select user_id from public.devatlas_referral_rewards')).rows).toEqual([]);
  await expect(invites()).rejects.toThrow(/permission denied/);
  await expect(db.query('select * from public.devatlas_referral_qualifications')).rejects.toThrow(/permission denied/);
  await expect(db.query('update public.devatlas_referral_rewards set expires_at=now()')).rejects.toThrow(/permission denied/);
  await actor('anon');
  await expect(db.query('select * from public.devatlas_referral_rewards')).rejects.toThrow(/permission denied/);
});
