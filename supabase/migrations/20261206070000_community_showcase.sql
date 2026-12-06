create table if not exists public.devatlas_showcase_projects (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  author text not null check (char_length(author) between 1 and 80),
  title text not null check (char_length(title) between 1 and 80),
  summary text not null check (char_length(summary) between 1 and 240),
  stack text[] not null check (cardinality(stack) <= 5),
  url text check (url is null or (char_length(url) <= 240 and url ~* '^https://github[.]com/[a-z0-9][a-z0-9-]*/[a-z0-9_.-]+/?$')),
  created_at timestamptz not null default now()
);
create index if not exists devatlas_showcase_recent on public.devatlas_showcase_projects(created_at desc, id desc);
alter table public.devatlas_showcase_projects enable row level security;
revoke all on public.devatlas_showcase_projects from public, anon, authenticated;
grant select on public.devatlas_showcase_projects to authenticated;
grant select, insert on public.devatlas_showcase_projects to service_role;
create policy "Verified learners read showcase"
  on public.devatlas_showcase_projects for select to authenticated
  using (public.react_mentor_session_allowed());

create or replace function public.devatlas_allow_submission(p_action text, p_bucket int, p_client_limit int, p_global_limit int)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  this_minute timestamptz := date_trunc('minute', statement_timestamp());
  current_bucket int;
  cap int;
begin
  if p_action not in ('program', 'arena', 'referral', 'runner', 'showcase') or p_action is null
    or (p_bucket is not null and p_bucket not between 0 and 4095)
    or p_client_limit is null or p_global_limit is null
    or p_client_limit < 1 or p_global_limit < p_client_limit then
    return false;
  end if;
  -- A fixed number of slots bounds storage and avoids retaining visitor addresses.
  foreach current_bucket in array array[p_bucket, -1] loop
    continue when current_bucket is null;
    cap := case when current_bucket = -1 then p_global_limit else p_client_limit end;
    insert into public.devatlas_submission_limits as limits (action, bucket, minute, hits)
      values (p_action, current_bucket, this_minute, 1)
      on conflict (action, bucket) do update set
        minute = excluded.minute,
        hits = case when limits.minute < excluded.minute then 1 else limits.hits + 1 end
      where limits.minute < excluded.minute or (limits.minute = excluded.minute and limits.hits < cap);
    if not found then return false; end if;
  end loop;
  return true;
end;
$$;
revoke all on function public.devatlas_allow_submission(text, int, int, int) from public, anon, authenticated;
grant execute on function public.devatlas_allow_submission(text, int, int, int) to service_role;

create index if not exists devatlas_chat_recent
  on public.react_mentor_chat_messages(created_at desc, id desc);

-- The shared chat already has verified-member SELECT policies. Publish no account,
-- presence, profile, progress, or other private member tables.
do $$
begin
  if exists (select from pg_publication where pubname = 'supabase_realtime' and not puballtables)
    and not exists (
      select from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public'
        and tablename = 'react_mentor_chat_messages'
    ) then
    alter publication supabase_realtime add table public.react_mentor_chat_messages;
  end if;
end;
$$;

alter table public.react_mentor_chat_messages add column if not exists client_request_id uuid;
create unique index if not exists devatlas_chat_client_request
  on public.react_mentor_chat_messages(author_id, client_request_id) where client_request_id is not null;

create function public.devatlas_publish_chat_once(
  author_uid uuid, request_uid uuid, post_kind text, post_body text, post_code_language text, post_attachment_path text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  message_id uuid;
begin
  if request_uid is null then
    raise exception 'request ID required' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('devatlas-chat-request:' || author_uid::text || ':' || request_uid::text, 0));
  select id into message_id from public.react_mentor_chat_messages
    where author_id = author_uid and client_request_id = request_uid;
  if message_id is not null then return message_id; end if;
  message_id := public.react_mentor_publish_post(author_uid, post_kind, post_body, post_code_language, post_attachment_path);
  update public.react_mentor_chat_messages set client_request_id = request_uid where id = message_id;
  return message_id;
end;
$$;
revoke all on function public.devatlas_publish_chat_once(uuid, uuid, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.devatlas_publish_chat_once(uuid, uuid, text, text, text, text) to service_role;
