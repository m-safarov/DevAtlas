// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const LINK_A = 'a'.repeat(64);
const LINK_B = 'b'.repeat(64);
const PROOF_A = 'c'.repeat(64);
const PROOF_B = 'd'.repeat(64);
let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    insert into auth.users values ('${A}'), ('${B}');
  `);
  await db.exec(
    await readFile('supabase/migrations/20261206060000_telegram_link_challenges.sql', 'utf8'),
  );
}, 30000);

beforeEach(async () => {
  await db.exec(
    'reset role; truncate devatlas_telegram_accounts, devatlas_telegram_link_challenges; set role service_role;',
  );
});

afterAll(async () => {
  await db?.close();
});

async function begin(userId: string, linkHash: string) {
  return (
    await db.query<{ state: string }>('select devatlas_begin_telegram_link($1, $2) as state', [
      userId,
      linkHash,
    ])
  ).rows[0].state;
}

async function claim(linkHash: string, telegramId: number, proofHash: string) {
  return (
    await db.query<{ state: string }>('select devatlas_claim_telegram_link($1, $2, $3) as state', [
      linkHash,
      telegramId,
      proofHash,
    ])
  ).rows[0].state;
}

async function confirm(userId: string, proofHash: string) {
  return (
    await db.query<{ state: string }>('select devatlas_confirm_telegram_link($1, $2) as state', [
      userId,
      proofHash,
    ])
  ).rows[0].state;
}

it('requires a claimed challenge and a matching proof from the owning account', async () => {
  expect(await begin(A, LINK_A)).toBe('waiting');
  expect(await begin(A, LINK_B)).toBe('rate_limited');
  expect(await confirm(A, PROOF_A)).toBe('waiting');
  expect(await claim(LINK_A, 10001, PROOF_A)).toBe('awaiting_confirmation');
  expect(await claim(LINK_A, 10002, PROOF_B)).toBe('expired_or_used');
  expect(await confirm(B, PROOF_A)).toBe('expired_or_used');
  expect(await confirm(A, PROOF_B)).toBe('invalid_code');
  expect(await confirm(A, PROOF_A)).toBe('connected');
  expect(await confirm(A, PROOF_A)).toBe('expired_or_used');
  const result = await db.query('select user_id, telegram_user_id from devatlas_telegram_accounts');
  expect(result.rows).toEqual([{ user_id: A, telegram_user_id: 10001 }]);
});

it('allows only one account to confirm and disconnect revokes the link', async () => {
  await begin(A, LINK_A);
  await begin(B, LINK_B);
  await claim(LINK_A, 10001, PROOF_A);
  await claim(LINK_B, 10001, PROOF_B);

  const results = await Promise.all([confirm(A, PROOF_A), confirm(B, PROOF_B)]);
  expect(results.sort()).toEqual(['already_linked', 'connected']);
  const result = await db.query<{ user_id: string }>(
    'select user_id from devatlas_telegram_accounts',
  );
  expect(result.rows).toHaveLength(1);
  const owner = result.rows[0].user_id;
  const other = owner === A ? B : A;
  expect(await begin(owner, LINK_A)).toBe('already_linked');
  await db.query('select devatlas_disconnect_telegram_link($1)', [other]);
  expect(await begin(owner, LINK_A)).toBe('already_linked');
  await db.query('select devatlas_disconnect_telegram_link($1)', [owner]);
  expect(await begin(other, LINK_B)).toBe('waiting');
  expect(await claim(LINK_B, 10001, PROOF_B)).toBe('awaiting_confirmation');
  expect(await confirm(other, PROOF_B)).toBe('connected');
});

it('expires and replaces challenges without restoring an old one', async () => {
  await begin(A, LINK_A);
  await db.exec(
    "reset role; update devatlas_telegram_link_challenges set expires_at = now() - interval '1 minute'; set role service_role;",
  );
  expect(await claim(LINK_A, 10001, PROOF_A)).toBe('expired_or_used');
  expect(await begin(A, LINK_B)).toBe('waiting');
  expect(await claim(LINK_A, 10001, PROOF_A)).toBe('expired_or_used');
  await claim(LINK_B, 10001, PROOF_B);
  for (let attempt = 0; attempt < 5; attempt += 1)
    expect(await confirm(A, PROOF_A)).toBe('invalid_code');
  expect(await confirm(A, PROOF_B)).toBe('expired_or_used');
});

it.each(['anon', 'authenticated'])('restricts %s to the account API', async (role) => {
  await begin(A, LINK_A);
  await db.exec('set role ' + role);
  await expect(
    db.query('select challenge_hash from devatlas_telegram_link_challenges'),
  ).rejects.toThrow('permission denied');
  await expect(db.query('select telegram_user_id from devatlas_telegram_accounts')).rejects.toThrow(
    'permission denied',
  );
  await expect(confirm(A, PROOF_A)).rejects.toThrow('permission denied');
});
