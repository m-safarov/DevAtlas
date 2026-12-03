// @vitest-environment node
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, expect, it } from 'vitest';

const learner = '11111111-1111-4111-8111-111111111111';
const other = '22222222-2222-4222-8222-222222222222';
let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql as
      $$ select nullif(current_setting('test.user_id',true),'')::uuid $$;
    create function public.react_mentor_session_allowed() returns boolean language sql as
      $$ select current_setting('test.authorized',true) = 'true' $$;
    grant usage on schema auth, public to anon, authenticated, service_role;
  `);
  const migration = new URL(
    '../supabase/migrations/20261201000000_helpdesk_project_evidence.sql',
    import.meta.url,
  );
  await db.exec(await readFile(migration, 'utf8'));
  await db.query('insert into auth.users values ($1), ($2)', [learner, other]);
}, 30_000);

afterAll(async () => {
  await db?.close();
});

it('upserts each learner’s evidence and exposes only the authenticated owner’s rows', async () => {
  await db.exec('set role service_role');
  const save = `
    insert into public.devatlas_helpdesk_evidence (user_id, chapter_id, notes, checks)
    values ($1, 'project-brief', $2, array[0]::smallint[])
    on conflict (user_id, chapter_id) do update set notes = excluded.notes
  `;
  await db.query(save, [learner, 'Draft one']);
  await db.query(save, [learner, 'Draft two']);
  await db.query(save, [other, 'Other account']);
  await expect(
    db.query(
      `
    insert into public.devatlas_helpdesk_evidence (user_id, chapter_id, url)
    values ($1, 'rejected', 'http://example.test')
  `,
      [learner],
    ),
  ).rejects.toThrow(/check constraint/);

  await db.exec(
    `reset role; set test.user_id = '${learner}'; set test.authorized = 'true'; set role authenticated`,
  );
  const read = 'select user_id, notes from public.devatlas_helpdesk_evidence';
  expect((await db.query(read)).rows).toEqual([{ user_id: learner, notes: 'Draft two' }]);
  await expect(db.query(save, [learner, 'Direct write'])).rejects.toThrow(/permission denied/);
  await expect(
    db.exec("update public.devatlas_helpdesk_evidence set notes = 'Direct write'"),
  ).rejects.toThrow(/permission denied/);

  await db.exec("reset role; set test.authorized = 'false'; set role authenticated");
  expect((await db.query(read)).rows).toEqual([]);
  await db.exec('reset role; set role anon');
  await expect(db.query(read)).rejects.toThrow(/permission denied/);
});
