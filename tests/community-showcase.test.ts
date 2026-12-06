// @vitest-environment node
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { validBirthDate } from '@/lib/community/profile';
import { githubRepositoryUrl } from '@/lib/community/showcase';

describe('community showcase', () => {
  it('keeps age limits optional and rejects impossible or future dates', () => {
    const now = new Date('2026-12-06T00:00:00Z');
    expect(validBirthDate('1960-01-01', now)).toBe(true);
    expect(validBirthDate('1960-01-01', now, 60)).toBe(false);
    expect(validBirthDate('1966-12-07', now, 59)).toBe(true);
    expect(validBirthDate('1966-12-06', now, 59)).toBe(false);
    expect(validBirthDate('2000-02-29', now)).toBe(true);
    for (const date of ['2001-02-29', '2026-04-31', '2026-12-07', '2026-2-01', '0000-01-01']) {
      expect(validBirthDate(date, now)).toBe(false);
    }
  });
  it('accepts only HTTPS GitHub repository links', () => {
    expect(githubRepositoryUrl('https://github.com/devatlas/example-repo')).toBe('https://github.com/devatlas/example-repo');
    for (const value of ['https://example.test/owner/repo', 'https://github.com.evil.test/owner/repo',
      'https://github.com/owner/repo/issues', 'https://github.com/owner/..', 'http://github.com/owner/repo',
      'javascript:alert(1)', 'https://github.com@evil.test/owner/repo', 'https://github.com/owner/repo?foo=bar']) {
      expect(githubRepositoryUrl(value)).toBeNull();
    }
  });

  it('separates login-only reads, trusted publishing and submission limits', async () => {
    const db = new PGlite();
    try {
      await db.exec(`
        create role anon;
        create role authenticated;
        create role service_role bypassrls;
        create schema auth;
        create table auth.users(id uuid primary key);
        create table public.devatlas_arena_scores (id int);
        create table public.react_mentor_chat_messages (
          id uuid primary key default gen_random_uuid(), created_at timestamptz default now(), author_id uuid not null
        );
        create function public.react_mentor_publish_post(uuid, text, text, text, text) returns uuid
          language sql as $$ insert into public.react_mentor_chat_messages(author_id) values ($1) returning id $$;
        create publication supabase_realtime;
        create function public.react_mentor_session_allowed() returns boolean
        language sql stable as $$ select current_setting('devatlas.test_verified', true) = 'true' $$;
        insert into auth.users values ('693e3845-9707-4084-be49-b55b58fe5e9c');
      `);
      for (const migration of ['20261130183536_public_submissions', '20261206070000_community_showcase']) {
        await db.exec(readFileSync('supabase/migrations/' + migration + '.sql', 'utf8'));
      }
      const columns = "(author_id, author, title, summary, stack)";
      const project = "('693e3845-9707-4084-be49-b55b58fe5e9c','Learner','App','Example',array['JS'])";
      await db.exec("set role service_role");
      const rate = await db.query("select public.devatlas_allow_submission('showcase', 0, 3, 60) result");
      expect(rate.rows).toEqual([{ result: true }]);
      await db.exec("insert into public.devatlas_showcase_projects " + columns + " values " + project);
      const call = "select public.devatlas_publish_chat_once('693e3845-9707-4084-be49-b55b58fe5e9c','09db0d36-cfb3-4b10-ad58-566a8b21573d','text','Hello',null,null) id";
      const first = await db.query(call);
      expect(await db.query(call)).toEqual(first);
      await db.exec("reset role");
      expect((await db.query("select count(*)::int as count from public.react_mentor_chat_messages")).rows).toEqual([{ count: 1 }]);
      await db.exec("set role anon");
      await expect(db.query("select title from public.devatlas_showcase_projects")).rejects.toThrow('permission denied');
      await db.exec("set role authenticated");
      expect((await db.query("select title from public.devatlas_showcase_projects")).rows).toEqual([]);
      await db.exec("set devatlas.test_verified = 'true'");
      expect((await db.query("select title from public.devatlas_showcase_projects")).rows).toEqual([{ title: 'App' }]);
      await expect(db.exec("insert into public.devatlas_showcase_projects " + columns + " values " + project)).rejects.toThrow('permission denied');
    } finally {
      await db.close();
    }
  }, 20000);
});
