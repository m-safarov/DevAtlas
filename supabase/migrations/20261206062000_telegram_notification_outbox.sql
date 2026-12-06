begin;

alter table public.devatlas_telegram_accounts
  add column notifications_blocked_at timestamptz,
  add column notify_after timestamptz not null default '-infinity';

create table public.devatlas_telegram_preferences (
  user_id uuid not null references public.devatlas_telegram_accounts(user_id) on delete cascade,
  kind text not null check (kind in ('learning_reminder', 'referral_milestone', 'referral_reward', 'product_update')),
  enabled boolean not null default false,
  language text not null check (language in ('ru', 'tg', 'en', 'es')),
  primary key (user_id, kind)
);

create table public.devatlas_telegram_outbox (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  event_key text not null check (event_key ~ '^[a-zA-Z0-9:_-]{1,96}$'),
  recipient_linked_at timestamptz not null,
  state text not null default 'queued' check (state in ('queued', 'sending', 'delivered', 'failed', 'suppressed')),
  attempts smallint not null default 0 check (attempts between 0 and 5),
  available_at timestamptz not null default now(),
  last_claimed_at timestamptz,
  diagnostic text check (diagnostic in ('transient', 'blocked', 'permanent', 'consent_changed', 'lease_expired')),
  unique (user_id, kind, event_key)
);
create index devatlas_telegram_outbox_next on public.devatlas_telegram_outbox (available_at, id)
  where state in ('queued', 'sending');
create index devatlas_telegram_outbox_rate on public.devatlas_telegram_outbox (last_claimed_at)
  where last_claimed_at is not null;

alter table public.devatlas_telegram_preferences enable row level security;
alter table public.devatlas_telegram_outbox enable row level security;
revoke all on public.devatlas_telegram_preferences, public.devatlas_telegram_outbox
  from public, anon, authenticated, service_role;
grant select on public.devatlas_telegram_preferences to service_role;

create function public.devatlas_set_telegram_preference(
  account_id uuid, link_time timestamptz, notification_kind text, enabled boolean, language text
)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(account_id::text, 20261206060000));
  if not exists (select 1 from public.devatlas_telegram_accounts a
    where a.user_id = account_id and a.linked_at = link_time) then
    return false;
  end if;
  insert into public.devatlas_telegram_preferences (user_id, kind, enabled, language)
    values (account_id, notification_kind, enabled, language)
    on conflict (user_id, kind) do update set enabled = excluded.enabled, language = excluded.language;
  return true;
end;
$$;


create function public.devatlas_enqueue_telegram_notification(account_id uuid, notification_kind text, event_key text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  insert into public.devatlas_telegram_outbox (user_id, kind, event_key, recipient_linked_at)
    select a.user_id, p.kind, devatlas_enqueue_telegram_notification.event_key, a.linked_at
    from public.devatlas_telegram_accounts a
    join public.devatlas_telegram_preferences p using (user_id)
    join auth.users u on u.id = a.user_id
    where a.user_id = account_id and p.kind = notification_kind and p.enabled
      and a.notifications_blocked_at is null and (u.banned_until is null or u.banned_until <= now())
    on conflict on constraint devatlas_telegram_outbox_user_id_kind_event_key_key do nothing;
  return found;
end;
$$;

create function public.devatlas_claim_telegram_notifications()
returns table(job_id bigint, job_attempt smallint)
language plpgsql security definer set search_path = '' as $$
declare
  candidate record;
  room integer;
begin
  perform pg_advisory_xact_lock(20261206062000);
  with expired as (
    select o.id from public.devatlas_telegram_outbox o
    where o.state in ('queued', 'sending') and o.available_at <= now()
    and (o.attempts = 5 or not exists (
      select 1 from public.devatlas_telegram_accounts a
      join public.devatlas_telegram_preferences p using (user_id)
      join auth.users u on u.id = a.user_id
      where a.user_id = o.user_id and a.linked_at = o.recipient_linked_at
        and a.notifications_blocked_at is null and p.kind = o.kind and p.enabled
        and (u.banned_until is null or u.banned_until <= now())
    ))
    order by o.available_at, o.id limit 100
    for update of o skip locked
  )
  update public.devatlas_telegram_outbox o
    set state = case when o.attempts = 5 then 'failed' else 'suppressed' end,
        diagnostic = case when o.attempts = 5 then 'lease_expired' else 'consent_changed' end
    from expired where o.id = expired.id;

  select greatest(0, 20 - count(*)) into room from public.devatlas_telegram_outbox
    where last_claimed_at >= date_trunc('minute', now());
  for candidate in
    select candidate_jobs.id, candidate_jobs.user_id
    from (
      select distinct on (o.user_id) o.id, o.user_id, o.available_at
      from public.devatlas_telegram_outbox o
      join public.devatlas_telegram_accounts a
        on a.user_id = o.user_id and a.linked_at = o.recipient_linked_at
      join public.devatlas_telegram_preferences p on p.user_id = o.user_id and p.kind = o.kind
      join auth.users u on u.id = o.user_id
      where o.state in ('queued', 'sending') and o.available_at <= now() and o.attempts < 5
        and a.notifications_blocked_at is null and a.notify_after <= now() and p.enabled
        and (u.banned_until is null or u.banned_until <= now())
      order by o.user_id, o.available_at, o.id
    ) candidate_jobs
    order by candidate_jobs.available_at, candidate_jobs.id limit least(room, 5)
  loop
    update public.devatlas_telegram_outbox o
      set state = 'sending', attempts = o.attempts + 1,
          available_at = now() + interval '2 minutes', last_claimed_at = now()
      where o.id = candidate.id and o.state in ('queued', 'sending') and o.available_at <= now()
      returning o.id, o.attempts into job_id, job_attempt;
    if found then
      update public.devatlas_telegram_accounts a
        set notify_after = now() + interval '1 minute' where a.user_id = candidate.user_id;
      return next;
    end if;
  end loop;
end;
$$;

create function public.devatlas_prepare_telegram_notification(job_id bigint, job_attempt smallint)
returns table(chat_id bigint, language text, kind text)
language sql stable security definer set search_path = '' as $$
  select a.telegram_user_id, p.language, o.kind
  from public.devatlas_telegram_outbox o
  join public.devatlas_telegram_accounts a
    on a.user_id = o.user_id and a.linked_at = o.recipient_linked_at
  join public.devatlas_telegram_preferences p on p.user_id = o.user_id and p.kind = o.kind
  join auth.users u on u.id = o.user_id
  where o.id = job_id and o.attempts = job_attempt and o.state = 'sending' and o.available_at > now()
    and a.notifications_blocked_at is null and p.enabled
    and (u.banned_until is null or u.banned_until <= now());
$$;

create function public.devatlas_finish_telegram_notification(
  job_id bigint, job_attempt smallint, outcome text, retry_seconds integer default 0
)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  recipient record;
begin
  if outcome not in ('delivered', 'transient', 'blocked', 'permanent', 'consent_changed') or outcome is null then
    raise exception 'Invalid delivery outcome' using errcode = '22023';
  end if;

  update public.devatlas_telegram_outbox o
  set state = case
        when outcome = 'delivered' then 'delivered'
        when outcome in ('blocked', 'consent_changed') then 'suppressed'
        when outcome = 'transient' and o.attempts < 5 then 'queued'
        else 'failed' end,
      available_at = now() + make_interval(
        secs => greatest(60 * (2 ^ (o.attempts - 1)), least(retry_seconds, 86400))::integer
      ),
      diagnostic = nullif(outcome, 'delivered')
  where o.id = job_id and o.attempts = job_attempt and o.state = 'sending'
  returning o.user_id, o.recipient_linked_at into recipient;

  if not found then return false; end if;
  if outcome = 'blocked' then
    update public.devatlas_telegram_accounts a
      set notifications_blocked_at = now()
      where a.user_id = recipient.user_id and a.linked_at = recipient.recipient_linked_at;
  end if;
  return true;
end;
$$;

revoke all on function public.devatlas_set_telegram_preference(uuid, timestamptz, text, boolean, text),
  public.devatlas_enqueue_telegram_notification(uuid, text, text),
  public.devatlas_claim_telegram_notifications(),
  public.devatlas_prepare_telegram_notification(bigint, smallint),
  public.devatlas_finish_telegram_notification(bigint, smallint, text, integer)
  from public, anon, authenticated;
grant execute on function public.devatlas_set_telegram_preference(uuid, timestamptz, text, boolean, text),
  public.devatlas_enqueue_telegram_notification(uuid, text, text),
  public.devatlas_claim_telegram_notifications(),
  public.devatlas_prepare_telegram_notification(bigint, smallint),
  public.devatlas_finish_telegram_notification(bigint, smallint, text, integer)
  to service_role;

commit;
