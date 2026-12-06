// @vitest-environment node
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { expect, it } from 'vitest';

it('keeps private community profile data out of other accounts and Realtime', async () => {
  const db = new PGlite();
  const a = '251cd132-828e-48ae-84e5-68a445721628';
  const b = 'b81283aa-e0b7-42af-ac9a-9165df17e031';
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role bypassrls;
      create schema auth;
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('devatlas.test_uid', true), '')::uuid $$;
      create function public.react_mentor_session_allowed() returns boolean language sql stable as
        $$ select current_setting('devatlas.test_mfa', true) = 'on' $$;
      create table public.react_mentor_profiles (user_id uuid primary key);
      create publication supabase_realtime;
      insert into public.react_mentor_profiles values ('${a}'),('${b}');
    `);
    await db.exec(readFileSync('supabase/migrations/20261206071000_community_profiles.sql', 'utf8'));
    await db.exec(`set role service_role;
      insert into public.devatlas_community_profile_settings(user_id,bio,birth_date)
        values ('${a}','Private A','2000-02-29'),('${b}','Private B','1999-05-01')`);
    await expect(db.exec(`update public.devatlas_community_profile_settings
      set birth_date = current_date + 2 where user_id = '${a}'`)).rejects.toThrow('check constraint');
    await db.exec(`set role authenticated; set devatlas.test_uid = '${a}'; set devatlas.test_mfa = 'on'`);
    const all = 'select bio,birth_date::text from public.devatlas_community_profile_settings';
    expect((await db.query(all)).rows).toEqual([{ bio: 'Private A', birth_date: '2000-02-29' }]);
    await expect(db.exec("update public.devatlas_community_profile_settings set birth_date = null")).rejects.toThrow('permission denied');
    await db.exec("set devatlas.test_mfa = 'off'");
    expect((await db.query(all)).rows).toEqual([]);
    await db.exec('set role anon');
    await expect(db.query(all)).rejects.toThrow('permission denied');
    await db.exec('reset role');
    expect((await db.query("select tablename from pg_publication_tables where pubname = 'supabase_realtime'")).rows).toEqual([]);
  } finally {
    await db.close();
  }
}, 20000);
