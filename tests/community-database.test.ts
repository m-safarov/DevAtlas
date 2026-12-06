// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

// Real PostgreSQL (PGlite) run of the community migration. storage.* is a small model of
// Supabase Storage (buckets, objects, foldername); live Supabase is a separate check.
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const WORKSPACE = '33333333-3333-4333-8333-333333333333';
let db: PGlite;
async function actor(id = A, allowed = true) {
  await admin();
  if (!allowed) {
    await db.query(
      `insert into auth.mfa_factors(user_id, status)
       select $1, 'verified'
       where not exists (select 1 from auth.mfa_factors where user_id = $1 and status = 'verified')`,
      [id],
    );
  }
  const aal = allowed ? 'aal2' : 'aal1';
  await db.exec(
    `reset role; set request.jwt.claim.sub='${id}'; set request.jwt.claims='{"aal":"${aal}"}'; set role authenticated;`,
  );
}
async function admin() {
  await db.exec('reset role');
}
async function publish(id: string, kind: string, body: string, language: string | null = null, path: string | null = null) {
  await db.exec('reset role; set role service_role');
  try {
    return await db.query<{ id: string }>(
      'select public.react_mentor_publish_post($1, $2, $3, $4, $5) as id',
      [id, kind, body, language, path],
    );
  } finally {
    await admin();
  }
}
async function object(name: string, mime: string, size: number | null, owner = A) {
  await admin();
  await db.query('insert into public.devatlas_media_drafts(path,author_id) values($1,$2) on conflict do nothing', [name,owner]);
  const metadata =
    size === null
      ? JSON.stringify({ mimetype: mime })
      : JSON.stringify({ mimetype: mime, size });
  await db.query(
    `insert into storage.objects(bucket_id,name,owner_id,metadata) values('community-media',$1,$2,$3::jsonb)`,
    [name, owner, metadata],
  );
}
const file = (ext: string, owner = A) => `${owner}/${crypto.randomUUID()}.${ext}`;
const insertObject =
  "insert into storage.objects(bucket_id,name,owner_id,metadata) values('community-media',$1,$2,'{}')";

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
  create table public.devatlas_arena_scores(id int);
  create schema auth;
  create table auth.users(id uuid primary key, banned_until timestamptz, raw_app_meta_data jsonb);
  create function auth.role() returns text language sql as $$ select current_setting('request.jwt.claim.role',true) $$;
  create function public.uuid_generate_v4() returns uuid language sql as $$ select gen_random_uuid() $$;
  create table auth.mfa_factors(user_id uuid, status text);
  create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  create function auth.jwt() returns jsonb language sql as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
  create function public.react_mentor_session_allowed() returns boolean language sql as $$ select false $$;
  create table public.react_mentor_profiles(user_id uuid primary key references auth.users(id) on delete cascade, display_name text);
  create schema storage;
  create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
  create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,owner_id text,metadata jsonb,created_at timestamptz default now());
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql as $$ select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
  grant usage on schema auth,public,storage to anon,authenticated,service_role;
  grant select,insert,update,delete on storage.objects to authenticated;
  grant select,insert,update,delete on storage.objects to service_role;
  grant execute on all functions in schema auth,storage to anon,authenticated,service_role;`);
  for (const name of [
    '20261001000000_init_schema.sql',
    '20261022010000_memberships_chat.sql',
    '20261115000000_chat_ultra_only.sql',
    '20261116000000_admin_tools.sql',
    '20261117000000_billing_dodo.sql',
    '20261118000000_community_all_members.sql',
    '20261119000000_backend_hardening.sql',
    '20261122000000_tutor_strikes.sql',
    '20261122010000_moderation_and_admin.sql',
    '20261130183537_account_community_authorization.sql',
    // Idempotent: running it again must succeed.
    '20261130183537_account_community_authorization.sql',
    '20261130183536_public_submissions.sql',
    '20261206070000_community_showcase.sql',
    '20261206072000_community_chat_actions.sql',
  ]) {
    const sql = await readFile(new URL('../supabase/migrations/' + name, import.meta.url), 'utf8');
    await db.exec(sql.replace('create extension if not exists "uuid-ossp";', ''));
  }
  await db.exec('grant select, insert, update, delete on public.training_todos to authenticated');
}, 30000);
beforeEach(async () => {
  await admin();
  await db.exec(`truncate auth.users cascade; truncate auth.mfa_factors; truncate storage.objects;
  truncate public.devatlas_media_drafts;
  truncate public.workspaces cascade;
  insert into auth.users(id) values('${A}'),('${B}');
  insert into public.react_mentor_profiles values('${A}','Learner A'),('${B}','Learner B');
  insert into public.workspaces(id) values('${WORKSPACE}');
  insert into public.workspace_members(workspace_id, user_id, role) values('${WORKSPACE}', '${A}', 'member');`);
});
afterAll(async () => {
  await db?.close();
});

describe('community chat for every signed-in member', () => {
  it('creates a private bucket with type and size limits', async () => {
    const { rows } = await db.query(
      "select public,file_size_limit,allowed_mime_types from storage.buckets where id='community-media'",
    );
    expect(rows[0]).toEqual({
      public: false,
      file_size_limit: 26214400,
      allowed_mime_types: ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'],
    });
  });

  it('lets a member without a paid plan read and write; a blocked session cannot', async () => {
    await publish(A, 'text', 'Hello');
    await actor(A);
    expect((await db.query('select * from public.react_mentor_chat_messages')).rows).toHaveLength(
      1,
    );
    await actor(B, false);
    expect((await db.query('select * from public.react_mentor_chat_messages')).rows).toHaveLength(
      0,
    );
  });

  it('stores text as text, derives the author and keeps the rate limit', async () => {
    await publish(A, 'text', 'A plain-text example: a < b');
    await actor(A);
    expect(
      (await db.query('select author_id,body,kind from public.react_mentor_chat_messages')).rows,
    ).toEqual([{ author_id: A, body: 'A plain-text example: a < b', kind: 'text' }]);
    await expect(publish(A, 'code', 'const answer = 1;', 'js')).rejects.toThrow(/too many/i);
    await actor(A);
    await expect(db.query('delete from public.react_mentor_chat_messages')).rejects.toThrow(
      /permission denied/i,
    );
  });

  it('stores code blocks with a validated language', async () => {
    await expect(publish(A, 'code', 'const a = 1;', 'not a language')).rejects.toThrow(
      /invalid message/i,
    );
    await publish(A, 'code', 'const a = 1;', 'js');
    await actor(A);
    expect(
      (await db.query('select kind,code_language from public.react_mentor_chat_messages')).rows,
    ).toEqual([{ kind: 'code', code_language: 'js' }]);
  });

  it('accepts only own uploaded media of an allowed type and size', async () => {
    const big = file('png');
    await object(big, 'image/png', 5 * 1024 * 1024 + 1);
    const other = file('png', B);
    await object(other, 'image/png', 100, B);
    const good = file('mp4');
    await object(good, 'video/mp4', 1000);
    for (const path of [big, other, file('png')])
      await expect(publish(A, 'image', '', null, path)).rejects.toThrow(/invalid attachment/i);
    await publish(A, 'video', 'Demo', null, good);
    await actor(A);
    expect(
      (await db.query('select kind,attachment_mime from public.react_mentor_chat_messages')).rows,
    ).toEqual([{ kind: 'video', attachment_mime: 'video/mp4' }]);
  });

  it('allows only the server to publish moderated text and media', async () => {
    const functions = [
      'public.react_mentor_send_message(text)',
      'public.react_mentor_send_post(text,text,text,text)',
      'public.react_mentor_publish_post(uuid,text,text,text,text)',
    ];
    for (const name of functions) {
      const { rows } = await db.query(
        "select has_function_privilege('authenticated', $1, 'EXECUTE') as allowed",
        [name],
      );
      expect(rows).toEqual([{ allowed: false }]);
    }
    await db.query(
      "insert into public.react_mentor_tutor_strikes(user_id, profanity_blocked_until) values($1, now()+interval '1 day')",
      [A],
    );
    await expect(publish(A, 'text', 'Hello')).rejects.toThrow(/moderation block active/i);
    await actor(A);
    await expect(db.query(insertObject, [file('png'), A])).rejects.toThrow(/row-level security/i);
  });

  it('only opens draft attachments to other permitted members after publishing', async () => {
    const media = file('png');
    await object(media, 'image/png', 128);
    async function visibleTo(id: string) {
      await actor(id);
      return (await db.query('select name from storage.objects where name = $1', [media])).rows;
    }
    expect(await visibleTo(A)).toEqual([{ name: media }]);
    expect(await visibleTo(B)).toEqual([]);
    const published = await publish(A, 'image', 'Photo', null, media);
    expect(await visibleTo(B)).toEqual([{ name: media }]);
    await actor(A);
    await db.query('select public.react_mentor_delete_message($1)', [published.rows[0].id]);
    expect(await visibleTo(B)).toEqual([]);
  });

  it('keeps workspace read access for members with eligible sessions and provisioning server-only', async () => {
    async function workspaceAccess() {
      return (await db.query('select workspace_id from public.workspace_members')).rows;
    }
    await actor(A);
    expect(await workspaceAccess()).toEqual([{ workspace_id: WORKSPACE }]);
    expect((await db.query(
      "select has_table_privilege('authenticated','public.workspace_members','UPDATE') as member_updates, has_table_privilege('authenticated','public.workspaces','DELETE') as workspace_deletes, has_table_privilege('authenticated','public.devices','SELECT') as devices, has_table_privilege('authenticated','public.pair_codes','SELECT') as pair_codes",
    )).rows).toEqual([{ member_updates: false, workspace_deletes: false, devices: false, pair_codes: false }]);
    await actor(B);
    expect(await workspaceAccess()).toEqual([]);
    await actor(A, false);
    expect(await workspaceAccess()).toEqual([]);
    await admin();
    await db.query('delete from auth.users where id = $1', [A]);
    await actor(A);
    expect(await workspaceAccess()).toEqual([]);
  });

  it('lets authors delete only their own messages', async () => {
    const media = file('webp');
    await object(media, 'image/webp', 100);
    const { rows } = await publish(A, 'image', '', null, media);
    await actor(B);
    await expect(
      db.query('select public.react_mentor_delete_message($1)', [rows[0].id]),
    ).rejects.toThrow(/not found/i);
    await actor(A);
    const removed = await db.query<{ path: string }>(
      'select public.react_mentor_delete_message($1) as path',
      [rows[0].id],
    );
    expect(removed.rows[0].path).toBe(media);
    expect((await db.query('select * from public.react_mentor_chat_messages')).rows).toHaveLength(
      0,
    );
  });

  it('lets members upload only into their own folder', async () => {
    const draft = file('png');
    await db.query('select public.devatlas_reserve_media_draft($1,$2)', [A,draft]);
    await actor(A);
    await db.query(insertObject, [draft, A]);
    await expect(db.query(insertObject, [file('png'), A])).rejects.toThrow(/row-level security/i);
    await expect(db.query(insertObject, [file('png', B), A])).rejects.toThrow(
      /row-level security/i,
    );
    await expect(db.query(insertObject, [`${A}/evil.html`, A])).rejects.toThrow(
      /row-level security/i,
    );
    await actor(A, false);
    await expect(db.query(insertObject, [file('png'), A])).rejects.toThrow(/row-level security/i);
  });

  it('caps outstanding drafts across requests and reserves cleanup for the service', async () => {
    const reserve = () => db.query('select public.devatlas_reserve_media_draft($1,$2)', [A,file('png')]);
    await actor(A);
    await expect(reserve()).rejects.toThrow(/permission denied/i);
    await expect(db.query('select * from public.devatlas_claim_expired_media($1)', [A])).rejects.toThrow(/permission denied/i);
    await db.exec('reset role; set role service_role');
    for (let i = 0; i < 20; i++) await reserve();
    await expect(reserve()).rejects.toThrow(/too many outstanding/i);
  });

  it('retries cleanup only for expired unpublished drafts, preserving current and published files', async () => {
    const expired = file('png'), fresh = file('png'), posted = file('png');
    for (const path of [expired,fresh,posted]) await object(path,'image/png',128);
    await publish(A,'image','Published',null,posted);
    await db.query("update public.devatlas_media_drafts set expires_at = now() - interval '1 minute' where path = $1", [expired]);
    const claim = () => db.query<{path:string}>('select * from public.devatlas_claim_expired_media($1)',[A]);
    expect((await claim()).rows).toEqual([]);
    await db.query("update public.devatlas_media_drafts set expires_at = now() - interval '4 hours' where path = $1", [expired]);
    expect((await claim()).rows).toEqual([{path:expired}]);
    expect((await claim()).rows).toEqual([]);
    await db.query("update public.devatlas_media_drafts set retry_after = now() - interval '1 minute' where path = $1", [expired]);
    expect((await claim()).rows).toEqual([{path:expired}]);
    await db.exec("update public.react_mentor_chat_messages set created_at = now() - interval '1 hour'");
    await expect(publish(A,'image','',null,expired)).rejects.toThrow(/invalid attachment/i);
    await publish(A,'image','Fresh',null,fresh);
    expect((await claim()).rows).toEqual([]);
  });

  it('rejects attachments with missing (NULL), zero, negative or non-numeric object_size', async () => {
    const nullImage = file('png');
    await object(nullImage, 'image/png', null);
    const nullVideo = file('mp4');
    await object(nullVideo, 'video/mp4', null);
    const zeroImage = file('png');
    await object(zeroImage, 'image/png', 0);
    const negativeImage = file('png');
    await object(negativeImage, 'image/png', -10);
    const malformedSize = file('png');
    await admin();
    await db.query(
      `insert into storage.objects(bucket_id,name,owner_id,metadata) values('community-media',$1,$2,$3::jsonb)`,
      [malformedSize, A, JSON.stringify({ mimetype: 'image/png', size: 'not-a-number' })],
    );

    for (const [kind, path] of [
      ['image', nullImage],
      ['video', nullVideo],
      ['image', zeroImage],
      ['image', negativeImage],
      ['image', malformedSize],
    ] as const) {
      await expect(publish(A, kind, '', null, path)).rejects.toThrow(/invalid attachment/i);
    }
  });

  it('keeps a published attachment immutable until the author deletes its post', async () => {
    const media = file('png');
    await object(media, 'image/png', 512, A);
    const { rows } = await publish(A, 'image', 'Photo', null, media);

    await actor(A);
    expect((await db.query(
      'update storage.objects set metadata = metadata where name = $1 returning name', [media],
    )).rows).toEqual([]);
    expect((await db.query(
      'delete from storage.objects where name = $1 returning name', [media],
    )).rows).toEqual([]);

    // An older post with a missing file cannot have its object replaced by its author.
    await admin();
    await db.query('delete from storage.objects where name = $1', [media]);
    await actor(A);
    await expect(db.query(insertObject, [media, A])).rejects.toThrow(/row-level security/i);

    // The normal deletion clears the post before the trusted storage cleanup.
    await object(media, 'image/png', 512, A);
    await actor(A);
    const deleted = await db.query<{ path: string }>(
      'select public.react_mentor_delete_message($1) as path', [rows[0].id],
    );
    await db.exec('reset role; set role service_role');
    expect((await db.query(
      'delete from storage.objects where name = $1 returning name', [deleted.rows[0].path],
    )).rows).toEqual([{ name: media }]);
  });
});


describe('Community message actions', () => {
  it('stores an idempotent reply and preserves the existing delete operation', async () => {
    const target = (await publish(A, 'text', 'Original thread')).rows[0].id;
    const request = crypto.randomUUID();
    const call = 'select public.devatlas_publish_chat_reply_once($1,$2,$3,$4,null,null,$5) as id';
    await actor(B);
    await expect(db.query(call, [B, request, 'text', 'Response', target])).rejects.toThrow(/permission denied/i);
    await db.exec('reset role; set role service_role');
    const args = [B, request, 'text', 'Response', target];
    const first = await db.query<{ id: string }>(call, args);
    const retry = await db.query(call, args);
    expect(retry.rows).toEqual(first.rows);
    await expect(db.query(call, [B, crypto.randomUUID(), 'text', 'Missing', crypto.randomUUID()]))
      .rejects.toThrow(/message unavailable/i);
    await actor(A);
    const { rows } = await db.query('select body, reply_to from public.react_mentor_chat_messages order by created_at');
    expect(rows).toEqual([{ body: 'Original thread', reply_to: null }, { body: 'Response', reply_to: target }]);
    await db.query('select public.react_mentor_delete_message($1)', [target]);
    expect((await db.query('select body, reply_to from public.react_mentor_chat_messages')).rows)
      .toEqual([{ body: 'Response', reply_to: null }]);
    await db.exec('reset role; set role service_role');
    expect((await db.query(call, args)).rows).toEqual(first.rows);
  });

  it('allows edits only through the moderated server procedure and only for the author', async () => {
    const id = (await publish(A, 'text', 'Original')).rows[0].id;
    const edit = 'select public.devatlas_edit_chat_own($1,$2,$3) as edited';
    await actor(A);
    await expect(db.query(edit, [A, id, 'Direct browser attempt'])).rejects.toThrow(/permission denied/i);
    await expect(db.query("update public.react_mentor_chat_messages set body = 'Direct'")).rejects.toThrow(/permission denied/i);
    await db.exec('reset role; set role service_role');
    await expect(db.query(edit, [B, id, 'Other account edit'])).rejects.toThrow(/message unavailable/i);
    await expect(db.query(edit, [A, id, 'x'.repeat(2001)])).rejects.toThrow(/invalid message/i);
    const saved = await db.query<{ edited: Date }>(edit, [A, id, '  Edited body  ']);
    expect(saved.rows[0].edited).toBeInstanceOf(Date);
    expect((await db.query(edit, [A, id, 'Edited body'])).rows).toEqual(saved.rows);
    await actor(B);
    expect((await db.query('select body, edited_at from public.react_mentor_chat_messages where id=$1', [id])).rows)
      .toEqual([{ body: 'Edited body', edited_at: saved.rows[0].edited }]);
  });

  it('rejects self-reports, enforces MFA and retains private deduplicated reports after delete', async () => {
    const id = (await publish(A, 'text', 'Report fixture')).rows[0].id;
    const report = 'select public.devatlas_report_chat($1,$2)';
    await actor(A);
    await expect(db.query(report, [id, 'spam'])).rejects.toThrow(/invalid report/i);
    await actor(B, false);
    await expect(db.query(report, [id, 'spam'])).rejects.toThrow(/membership required/i);
    await actor(B);
    await expect(db.query(report, [id, 'unknown'])).rejects.toThrow(/invalid report/i);
    await db.query(report, [id, 'spam']);
    await db.query(report, [id, 'other']);
    await expect(db.query('select * from public.devatlas_chat_reports')).rejects.toThrow(/permission denied/i);
    await actor(A);
    await db.query('select public.react_mentor_delete_message($1)', [id]);
    await db.exec('reset role; set role service_role');
    expect((await db.query('select message_id,author_id,reporter_id,reason from public.devatlas_chat_reports')).rows)
      .toEqual([{ message_id: id, author_id: A, reporter_id: B, reason: 'spam' }]);
  });

  it('limits distinct reports and permits retrying an accepted report', async () => {
    const result = await db.query<{ id: string }>(
      "insert into public.react_mentor_chat_messages(author_id,author_name,body) select $1,'Learner A','Fixture' from generate_series(1,6) returning id",
      [A],
    );
    await actor(B);
    for (const { id } of result.rows.slice(0, 5)) {
      await db.query("select public.devatlas_report_chat($1,'spam')", [id]);
    }
    await expect(db.query("select public.devatlas_report_chat($1,'spam')", [result.rows[5].id]))
      .rejects.toThrow(/too many reports/i);
    await db.query("select public.devatlas_report_chat($1,'spam')", [result.rows[0].id]);
  });
});
