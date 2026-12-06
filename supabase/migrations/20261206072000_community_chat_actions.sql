begin;

alter table public.react_mentor_chat_messages
  add column reply_to uuid references public.react_mentor_chat_messages(id) on delete set null,
  add column edited_at timestamptz;
create index devatlas_chat_reply_parent on public.react_mentor_chat_messages(reply_to)
  where reply_to is not null;

create table public.devatlas_chat_reports (
  message_id uuid not null,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  author_id uuid not null,
  reason text not null check (reason in ('spam', 'abuse', 'other')),
  created_at timestamptz not null default now(),
  primary key (message_id, reporter_id)
);
create index devatlas_chat_reports_rate
  on public.devatlas_chat_reports(reporter_id, created_at desc);
alter table public.devatlas_chat_reports enable row level security;
revoke all on public.devatlas_chat_reports from public, anon, authenticated;
grant select on public.devatlas_chat_reports to service_role;

create function public.devatlas_publish_chat_reply_once(
  author_uid uuid, request_uid uuid, post_kind text, post_body text,
  post_code_language text, post_attachment_path text, reply_to_id uuid
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  message_id uuid;
begin
  if author_uid is null or request_uid is null or reply_to_id is null then
    raise exception 'Invalid reply' using errcode = '22023';
  end if;
  -- Use the same lock and request key as ordinary publishing, including retries.
  perform pg_advisory_xact_lock(hashtextextended(
    'devatlas-chat-request:' || author_uid::text || ':' || request_uid::text, 0
  ));
  select id into message_id from public.react_mentor_chat_messages
    where author_id = author_uid and client_request_id = request_uid;
  if found then return message_id; end if;

  perform 1 from public.react_mentor_chat_messages where id = reply_to_id for key share;
  if not found then raise exception 'Message unavailable' using errcode = 'P0002'; end if;

  message_id := public.devatlas_publish_chat_once(
    author_uid, request_uid, post_kind, post_body, post_code_language, post_attachment_path
  );
  update public.react_mentor_chat_messages set reply_to = reply_to_id where id = message_id;
  return message_id;
end;
$$;
revoke all on function public.devatlas_publish_chat_reply_once(uuid, uuid, text, text, text, text, uuid)
  from public, anon, authenticated;
grant execute on function public.devatlas_publish_chat_reply_once(uuid, uuid, text, text, text, text, uuid)
  to service_role;

create function public.devatlas_edit_chat_own(author_uid uuid, message_id uuid, new_body text)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare
  target public.react_mentor_chat_messages%rowtype;
  clean text := btrim(coalesce(new_body, ''));
  edited timestamptz;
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

  select * into target from public.react_mentor_chat_messages
    where id = message_id and author_id = author_uid for update;
  if not found then raise exception 'Message unavailable' using errcode = 'P0002'; end if;
  if target.kind not in ('text', 'code')
    or char_length(clean) not between 1 and (case target.kind when 'text' then 2000 else 8000 end)
  then
    raise exception 'Invalid message' using errcode = '22023';
  end if;
  if target.body = clean then return target.edited_at; end if;
  update public.react_mentor_chat_messages set body = clean, edited_at = clock_timestamp()
    where id = message_id returning edited_at into edited;
  return edited;
end;
$$;
revoke all on function public.devatlas_edit_chat_own(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.devatlas_edit_chat_own(uuid, uuid, text) to service_role;

create function public.devatlas_report_chat(p_message_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  reporter uuid := auth.uid();
  target_author uuid;
begin
  if not public.react_mentor_community_member() then
    raise exception 'Membership required' using errcode = '42501';
  end if;
  if p_message_id is null or p_reason is null or p_reason not in ('spam', 'abuse', 'other') then
    raise exception 'Invalid report' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('devatlas-chat-report:' || reporter::text, 0));
  if exists (select 1 from public.devatlas_chat_reports
    where message_id = p_message_id and reporter_id = reporter) then return; end if;
  select author_id into target_author from public.react_mentor_chat_messages
    where id = p_message_id for key share;
  if not found then raise exception 'Message unavailable' using errcode = 'P0002'; end if;
  if target_author = reporter then raise exception 'Invalid report' using errcode = '22023'; end if;
  if (select count(*) from public.devatlas_chat_reports where reporter_id = reporter
    and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many reports' using errcode = 'PT429';
  end if;

  -- Keep the report metadata available after normal message deletion.
  insert into public.devatlas_chat_reports(message_id, reporter_id, author_id, reason)
    values (p_message_id, reporter, target_author, p_reason);
end;
$$;
revoke all on function public.devatlas_report_chat(uuid, text) from public, anon;
grant execute on function public.devatlas_report_chat(uuid, text) to authenticated;

commit;