begin;

-- Only identifiers are needed to reject duplicate dispatches. Chat and audio are never stored here.
create table public.devatlas_ai_turns (
  user_id uuid not null references auth.users(id) on delete cascade,
  turn_id uuid not null,
  channel text not null check (channel in ('chat', 'voice', 'speech')),
  created_at timestamptz not null default clock_timestamp(),
  primary key (user_id, turn_id, channel)
);
create index devatlas_ai_turns_expiry on public.devatlas_ai_turns(created_at);
alter table public.devatlas_ai_turns enable row level security;
revoke all on public.devatlas_ai_turns from public, anon, authenticated;

create function public.devatlas_reserve_ai_turn(
  learner_id uuid, turn_id uuid, turn_channel text, reservation_microusd bigint,
  global_limit_microusd bigint, user_limit_microusd bigint, user_request_limit integer
) returns void language plpgsql security definer set search_path = '' as $$
declare
  today date := timezone('UTC', clock_timestamp())::date;
  total bigint;
  personal public.react_mentor_ai_user_budget%rowtype;
  verified_owner boolean;
  paired_speech boolean;
begin
  if auth.role() is distinct from 'service_role' then raise insufficient_privilege; end if;
  if learner_id is null or turn_id is null or turn_channel is null
     or turn_channel not in ('chat', 'voice', 'speech')
     or coalesce(reservation_microusd, 0) <= 0
     or coalesce(global_limit_microusd, 0) not between 1 and 1000000000000
     or coalesce(user_limit_microusd, 0) not between 1 and 1000000000000
     or coalesce(user_request_limit, 0) not between 1 and 10000 then
    raise exception 'Invalid AI budget' using errcode = '22023';
  end if;

  -- Same transaction lock as the original RPC, including during rolling upgrades.
  perform pg_advisory_xact_lock(746201, 2601);
  select coalesce(u.raw_app_meta_data->'app_owner' = 'true'::jsonb, false)
    into verified_owner from auth.users u
    where u.id = learner_id and u.email_confirmed_at is not null;
  if not found then verified_owner := false; end if;

  delete from public.devatlas_ai_turns where created_at < clock_timestamp() - interval '1 day';
  insert into public.devatlas_ai_turns(user_id, turn_id, channel)
    values (learner_id, turn_id, turn_channel) on conflict do nothing;
  if not found then raise exception 'AI turn already dispatched' using errcode = 'PT429'; end if;

  -- Speaking one received answer incurs its own cost but is part of the same user request.
  paired_speech := turn_channel = 'speech' and exists (
    select from public.devatlas_ai_turns t
    where t.user_id = learner_id and t.turn_id = $2 and t.channel = 'voice'
      and t.created_at > clock_timestamp() - interval '90 seconds'
      and t.created_at >= (today::timestamp at time zone 'UTC')
  );
  insert into public.react_mentor_ai_daily_budget(day) values(today) on conflict do nothing;
  insert into public.react_mentor_ai_user_budget(day, user_id)
    values(today, learner_id) on conflict do nothing;
  select reserved_microusd into total from public.react_mentor_ai_daily_budget where day = today;
  select * into personal from public.react_mentor_ai_user_budget
    where day = today and user_id = learner_id;

  if reservation_microusd > global_limit_microusd - total
     or (not verified_owner and (
       reservation_microusd > user_limit_microusd - personal.reserved_microusd
       or (not paired_speech and (
         personal.requests >= user_request_limit
         or personal.last_requested_at > clock_timestamp() - interval '3 seconds'
       ))
     )) then
    raise exception 'AI budget or rate limit reached' using errcode = 'PT429';
  end if;
  update public.react_mentor_ai_daily_budget
    set reserved_microusd = reserved_microusd + reservation_microusd where day = today;
  update public.react_mentor_ai_user_budget
    set reserved_microusd = reserved_microusd + reservation_microusd,
        requests = requests + case when paired_speech then 0 else 1 end,
        last_requested_at = case when paired_speech then last_requested_at else clock_timestamp() end
    where day = today and user_id = learner_id;
end $$;
revoke all on function public.devatlas_reserve_ai_turn(uuid,uuid,text,bigint,bigint,bigint,integer)
  from public, anon, authenticated;
grant execute on function public.devatlas_reserve_ai_turn(uuid,uuid,text,bigint,bigint,bigint,integer)
  to service_role;
commit;
