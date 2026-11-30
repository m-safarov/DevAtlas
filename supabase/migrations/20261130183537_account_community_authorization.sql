-- Keep legacy workspace data behind verified sessions and require the application
-- moderation check before publishing to the community.
begin;

create or replace function public.react_mentor_session_allowed()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users
    where id = auth.uid() and (banned_until is null or banned_until <= now())
  ) and (
    coalesce(auth.jwt()->>'aal', '') = 'aal2'
    or not exists (
      select 1 from auth.mfa_factors where user_id = auth.uid() and status = 'verified'
    )
  );
$$;
revoke all on function public.react_mentor_session_allowed() from public, anon;
grant execute on function public.react_mentor_session_allowed() to authenticated;

create or replace function public.is_workspace_member(ws_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.react_mentor_session_allowed() and exists (
    select 1 from public.workspace_members where workspace_id = ws_id and user_id = auth.uid()
  );
$$;
revoke all on function public.is_workspace_member(uuid) from public, anon;
grant execute on function public.is_workspace_member(uuid) to authenticated;

-- Training todos still read membership. Workspace provisioning and the retired
-- pairing tables have no browser mutations in DevAtlas.
drop policy if exists "Workspaces access by members" on public.workspaces;
drop policy if exists "Workspace members access by members" on public.workspace_members;
drop policy if exists "Workspaces read by members" on public.workspaces;
drop policy if exists "Workspace members read by members" on public.workspace_members;
create policy "Workspaces read by members" on public.workspaces
  for select to authenticated using (public.is_workspace_member(id));
create policy "Workspace members read by members" on public.workspace_members
  for select to authenticated using (public.is_workspace_member(workspace_id));
drop policy if exists "Devices access by members" on public.devices;
drop policy if exists "Pair codes access by members" on public.pair_codes;
revoke all on public.workspaces, public.workspace_members, public.devices, public.pair_codes
  from public, anon, authenticated;
grant select on public.workspaces, public.workspace_members to authenticated;

-- A draft attachment is visible to its uploader. Other members see it only
-- once a permitted community post references it.
create index if not exists react_mentor_chat_attachment_path_idx
  on public.react_mentor_chat_messages(attachment_path) where attachment_path is not null;
drop policy if exists "community media read members" on storage.objects;
create policy "community media read members" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'community-media'
    and (select public.react_mentor_community_member())
    and (
      owner_id = (select auth.uid())::text
      or exists (
        select 1 from public.react_mentor_chat_messages where attachment_path = objects.name
      )
    )
  );

-- A published post must keep the file that was checked at publication. The API
-- deletes the post before the trusted storage client removes its file.
drop policy if exists "community media delete own" on storage.objects;
drop policy if exists "community media server updates" on storage.objects;
create policy "community media server updates" on storage.objects
  as restrictive for update to anon, authenticated
  using (bucket_id <> 'community-media')
  with check (bucket_id <> 'community-media');
drop policy if exists "community media server deletes" on storage.objects;
create policy "community media server deletes" on storage.objects
  as restrictive for delete to anon, authenticated
  using (bucket_id <> 'community-media');

-- Reserve each random upload name before issuing a signed URL. A ticket can be
-- published once within 24 hours; expired names cannot be signed or reused.
create table if not exists public.devatlas_media_drafts (
  path text primary key,
  author_id uuid not null,
  expires_at timestamptz not null default (now() + interval '24 hours'),
  retry_after timestamptz not null default '-infinity'
);
create index if not exists devatlas_media_drafts_by_author on public.devatlas_media_drafts(author_id);
create index if not exists devatlas_media_drafts_expiry on public.devatlas_media_drafts(expires_at);
alter table public.devatlas_media_drafts enable row level security;
revoke all on public.devatlas_media_drafts from public, anon, authenticated;
grant select, delete on public.devatlas_media_drafts to service_role;

-- Give existing unfinished drafts the same retry window as a new upload.
insert into public.devatlas_media_drafts(path, author_id)
select o.name, u.id from storage.objects o join auth.users u on u.id::text = o.owner_id
where o.bucket_id = 'community-media'
  and o.name ~ ('^' || u.id::text || '/[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm)$')
  and not exists (select 1 from public.react_mentor_chat_messages m where m.attachment_path = o.name)
on conflict do nothing;

create or replace function public.devatlas_reserve_media_draft(author_uid uuid, object_path text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if author_uid is null or object_path is null or object_path !~ ('^' || author_uid::text || '/[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm)$') then
    raise exception 'Invalid attachment' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('media-draft:' || author_uid::text, 0));
  if (select count(*) from public.devatlas_media_drafts where author_id = author_uid) >= 20 then
    raise exception 'Too many outstanding uploads' using errcode = 'PT429';
  end if;
  insert into public.devatlas_media_drafts(path, author_id) values (object_path, author_uid);
end;
$$;

create or replace function public.devatlas_claim_expired_media(author_uid uuid)
returns table(path text) language sql security definer set search_path = '' as $$
  with expired as (
    select d.path from public.devatlas_media_drafts d
    -- Let a two-hour Storage upload URL issued just before expiry run out.
    where d.expires_at <= now() - interval '3 hours' and d.retry_after <= now()
      and not exists (select 1 from public.react_mentor_chat_messages m where m.attachment_path = d.path)
    order by (d.author_id = author_uid) desc, d.expires_at, d.path
    limit 8 for update of d skip locked
  )
  update public.devatlas_media_drafts d set retry_after = now() + interval '5 minutes'
  from expired where expired.path = d.path returning d.path;
$$;

create or replace function public.devatlas_owns_media_draft(object_path text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.devatlas_media_drafts where path = object_path
    and author_id = auth.uid() and expires_at > now());
$$;
revoke all on function public.devatlas_reserve_media_draft(uuid,text), public.devatlas_claim_expired_media(uuid),
  public.devatlas_owns_media_draft(text) from public, anon, authenticated;
grant execute on function public.devatlas_reserve_media_draft(uuid,text), public.devatlas_claim_expired_media(uuid) to service_role;
grant execute on function public.devatlas_owns_media_draft(text) to authenticated;

drop policy if exists "community media upload own folder" on storage.objects;
create policy "community media upload own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'community-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm)$'
    and (select public.react_mentor_community_upload_allowed())
    and public.devatlas_owns_media_draft(name)
    and not exists (
      select 1 from public.react_mentor_chat_messages where attachment_path = objects.name
    )
  );

create or replace function public.react_mentor_community_upload_allowed()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.react_mentor_community_member()
    and public.react_mentor_community_not_muted(auth.uid())
    and (
      select count(*) from storage.objects
      where bucket_id = 'community-media' and owner_id = auth.uid()::text
        and created_at > now() - interval '1 hour'
    ) < 20;
$$;
revoke all on function public.react_mentor_community_upload_allowed() from public, anon;
grant execute on function public.react_mentor_community_upload_allowed() to authenticated;

-- Only the server can call this entry point after checking the session and text.
-- The database still owns the author, attachment and persistent moderation checks.
create or replace function public.react_mentor_publish_post(
  author_uid uuid,
  post_kind text,
  post_body text,
  post_code_language text default null,
  post_attachment_path text default null
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  display text;
  message_id uuid;
  object_mime text;
  object_size bigint;
  clean text := btrim(coalesce(post_body, ''));
begin
  if not exists (
    select 1 from auth.users where id = author_uid
      and (banned_until is null or banned_until <= now())
  ) then
    raise exception 'Membership required' using errcode = '42501';
  end if;
  if not public.react_mentor_community_not_muted(author_uid) then
    raise exception 'Moderation block active' using errcode = '42501';
  end if;
  if post_kind is null or post_kind not in ('text', 'code', 'image', 'video') then
    raise exception 'Invalid kind' using errcode = '22023';
  end if;
  if (post_kind = 'text' and char_length(clean) not between 1 and 2000)
    or (post_kind = 'code' and char_length(clean) not between 1 and 8000)
    or (post_kind in ('image', 'video') and char_length(clean) > 2000)
    or (post_code_language is not null
      and (post_kind <> 'code' or post_code_language !~ '^[a-z0-9+#-]{1,20}$'))
  then
    raise exception 'Invalid message' using errcode = '22023';
  end if;

  perform public.react_mentor_community_rate_check(author_uid);
  if post_kind in ('image', 'video') then
    if post_attachment_path is null
      or post_attachment_path !~ ('^' || author_uid::text || '/[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm)$')
    then
      raise exception 'Invalid attachment' using errcode = '22023';
    end if;
    -- Claiming and publishing serialize on the same draft. If a later check
    -- fails this deletion rolls back, so the learner can retry the post.
    delete from public.devatlas_media_drafts where path = post_attachment_path
      and author_id = author_uid and expires_at > clock_timestamp();
    if not found then raise exception 'Invalid attachment' using errcode = '22023'; end if;
    select o.metadata->>'mimetype',
           case when (o.metadata->>'size') ~ '^[0-9]{1,18}$' then (o.metadata->>'size')::bigint end
      into object_mime, object_size
      from storage.objects o
      where o.bucket_id = 'community-media' and o.name = post_attachment_path
        and o.owner_id = author_uid::text;
    if object_mime is null or object_size is null or object_size <= 0
      or (post_kind = 'image' and
        (object_mime not in ('image/jpeg', 'image/png', 'image/webp') or object_size > 5242880))
      or (post_kind = 'video' and
        (object_mime not in ('video/mp4', 'video/webm') or object_size > 26214400))
      or exists (
        select 1 from public.react_mentor_chat_messages where attachment_path = post_attachment_path
      )
    then
      raise exception 'Invalid attachment' using errcode = '22023';
    end if;
  elsif post_attachment_path is not null then
    raise exception 'Invalid attachment' using errcode = '22023';
  end if;

  select display_name into display from public.react_mentor_profiles where user_id = author_uid;
  if display is null then raise exception 'Profile required' using errcode = '42501'; end if;
  insert into public.react_mentor_chat_messages(
    author_id, author_name, body, kind, code_language, attachment_path, attachment_mime
  ) values (author_uid, display, clean, post_kind, post_code_language, post_attachment_path, object_mime)
  returning id into message_id;
  return message_id;
end;
$$;

revoke all on function public.react_mentor_send_message(text),
  public.react_mentor_send_post(text, text, text, text)
  from public, anon, authenticated;
revoke all on function public.react_mentor_publish_post(uuid, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.react_mentor_publish_post(uuid, text, text, text, text) to service_role;

commit;
