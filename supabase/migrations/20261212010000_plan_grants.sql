begin;

create table public.react_mentor_plan_grants (
  user_id uuid primary key references auth.users(id) on delete cascade,
  tier text not null check (tier in ('pro','expert')),
  expires_at timestamptz not null,
  granted_by uuid references auth.users(id) on delete set null,
  granted_at timestamptz,
  updated_at timestamptz not null default now(),
  revision uuid not null default gen_random_uuid()
);
alter table public.react_mentor_plan_grants enable row level security;
revoke all on public.react_mentor_plan_grants from public, anon, authenticated, service_role;
grant select on public.react_mentor_plan_grants to authenticated, service_role;
create policy own_grant on public.react_mentor_plan_grants for select to authenticated
  using (user_id = (select auth.uid()) and (select public.react_mentor_session_allowed()));

-- Keep access from a grant and from a payment independent. An Expert reward
-- waits for Expert access only. A Pro reward waits for both tiers and for
-- any outstanding Expert reward. Count only the unused part of a running reward.
create or replace function public.devatlas_reschedule_referral_rewards(account_id uuid, at_time timestamptz)
returns void language plpgsql security definer set search_path = '' as $$
declare
  reward public.devatlas_referral_rewards%rowtype;
  pro_until timestamptz;
  expert_until timestamptz;
  next_start timestamptz;
begin
  select max(expires_at), max(expires_at) filter (where tier = 'expert')
    into pro_until, expert_until
    from (
      select tier, expires_at from public.react_mentor_memberships where user_id = account_id
      union all
      select tier, expires_at from public.react_mentor_plan_grants where user_id = account_id
    ) as access
    where expires_at > at_time and tier in ('pro', 'expert');

  for reward in
    select * from public.devatlas_referral_rewards
    where user_id = account_id and expires_at > at_time
    order by threshold desc for update
  loop
    next_start := greatest(at_time, case when reward.tier = 'expert' then expert_until else pro_until end);
    if next_start <> reward.starts_at and (next_start > at_time or reward.starts_at > at_time) then
      update public.devatlas_referral_rewards
      set starts_at = next_start,
          expires_at = next_start + (reward.expires_at - greatest(reward.starts_at, at_time))
      where user_id = account_id and threshold = reward.threshold
      returning * into reward;
    end if;
    if reward.tier = 'expert' then
      pro_until := greatest(pro_until, reward.expires_at);
    end if;
  end loop;
end;
$$;
revoke all on function public.devatlas_reschedule_referral_rewards(uuid,timestamptz)
  from public, anon, authenticated, service_role;

create trigger devatlas_referral_grant_changed
  after insert or delete or update of tier, expires_at on public.react_mentor_plan_grants
  for each row execute function public.devatlas_referral_membership_changed();

-- Move legacy manual rows atomically. Keep access visible to both referral
-- triggers throughout the transfer. Payment rows remain under webhook ownership.
lock table public.react_mentor_memberships in share row exclusive mode;
insert into public.react_mentor_plan_grants(user_id, tier, expires_at, granted_by, granted_at, updated_at)
select user_id, tier, expires_at, granted_by, granted_at, updated_at
from public.react_mentor_memberships where source = 'admin';

delete from public.react_mentor_memberships m
using public.react_mentor_plan_grants g
where m.source = 'admin' and m.user_id = g.user_id
  and m.tier = g.tier and m.expires_at = g.expires_at;

create view public.react_mentor_effective_memberships with (security_invoker = true) as
select coalesce(p.user_id,g.user_id) user_id, best.tier, best.expires_at, best.source,
  case when best.source = 'admin' then g.granted_by end granted_by,
  case when best.source = 'admin' then g.granted_at else p.granted_at end granted_at,
  p.provider, p.provider_customer_id, p.provider_status, coalesce(p.cancel_at_period_end, false) as cancel_at_period_end,
  p.tier paid_tier, p.expires_at paid_expires_at, p.granted_at paid_granted_at,
  g.tier grant_tier, g.expires_at grant_expires_at, g.granted_by grant_actor,
  g.granted_at grant_created_at, g.revision grant_revision, p.provider_subscription_id
from public.react_mentor_memberships p full join public.react_mentor_plan_grants g using (user_id)
cross join lateral (
  select tier, expires_at, source from (values
    (p.tier, p.expires_at, 'payment'), (g.tier, g.expires_at, 'admin')
  ) candidates(tier,expires_at,source)
  where tier is not null
  order by (expires_at > now()) desc, (tier = 'expert') desc, expires_at desc, (source = 'payment') desc
  limit 1
) best;
revoke all on public.react_mentor_effective_memberships from public, anon, authenticated, service_role;
grant select on public.react_mentor_effective_memberships to authenticated, service_role;

-- The admin view keeps payment and grant provenance. Events and access checks also
-- account for staff privileges and earned rewards, including a just-resumed reward.
create function public.devatlas_active_plan(account_id uuid, at_time timestamptz)
returns table(tier text, expires_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  select access.tier, access.expires_at from (
    select 'expert'::text as tier, null::timestamptz as expires_at
    from auth.users
    where id = account_id and email_confirmed_at is not null and is_anonymous is not true
      and (raw_app_meta_data->'app_owner' = 'true'::jsonb or raw_app_meta_data->>'app_role' = 'admin')
    union all
    select m.tier, m.expires_at from public.react_mentor_effective_memberships m
    where m.user_id = account_id and m.expires_at > at_time
    union all
    select r.tier, r.expires_at from public.devatlas_referral_rewards r
    where r.user_id = account_id and r.starts_at <= at_time and r.expires_at > at_time
  ) as access
  order by (access.tier = 'expert') desc, access.expires_at desc nulls first
  limit 1;
$$;
revoke all on function public.devatlas_active_plan(uuid,timestamptz)
  from public, anon, authenticated, service_role;

create or replace function public.react_mentor_paid_member()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.react_mentor_session_allowed() and exists (
    select from public.devatlas_active_plan(auth.uid(), statement_timestamp())
  );
$$;
create or replace function public.react_mentor_ultra_member()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.react_mentor_session_allowed() and exists (
    select from public.devatlas_active_plan(auth.uid(), statement_timestamp()) where tier = 'expert'
  );
$$;

create table public.react_mentor_plan_events (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null,
  old_tier text not null,
  new_tier text not null,
  expires_at timestamptz,
  created_at timestamptz not null default clock_timestamp(),
  seen_at timestamptz
);
create index react_mentor_plan_events_recipient on public.react_mentor_plan_events(user_id, created_at desc);
alter table public.react_mentor_plan_events enable row level security;
revoke all on public.react_mentor_plan_events from public, anon, authenticated, service_role;
grant select on public.react_mentor_plan_events to authenticated, service_role;
create policy own_plan_event on public.react_mentor_plan_events for select to authenticated
  using (user_id = (select auth.uid()) and (select public.react_mentor_session_allowed()));
do $$ begin
  if exists (select from pg_publication where pubname = 'supabase_realtime' and not puballtables) then
    alter publication supabase_realtime add table public.react_mentor_plan_events;
  end if;
end $$;

-- Only the tab winning this atomic update presents the event. Other tabs still refresh access.
create function public.devatlas_claim_plan_event(p_id uuid) returns boolean
language sql security definer set search_path = '' as $$
  with claimed as (
    update public.react_mentor_plan_events set seen_at = now()
    where id = p_id and user_id = auth.uid() and public.react_mentor_session_allowed() and seen_at is null
    returning id
  ) select exists(select from claimed);
$$;
revoke all on function public.devatlas_claim_plan_event(uuid) from public, anon;
grant execute on function public.devatlas_claim_plan_event(uuid) to authenticated;

create function public.devatlas_change_plan_grant(
  p_id uuid, p_actor uuid, p_user uuid, p_action text, p_tier text, p_days integer,
  p_expected_revision uuid
) returns text language plpgsql security definer set search_path = '' as $$
declare
  prev public.react_mentor_plan_grants%rowtype;
  actor auth.users%rowtype;
  recipient auth.users%rowtype;
  audit_row public.react_mentor_admin_audit%rowtype;
  request_data jsonb := jsonb_build_object(
    'action',p_action,'tier',p_tier,'days',p_days,'expectedRevision',p_expected_revision);
  tier_after text;
  tier_before text;
  grant_tier text;
  grant_end timestamptz;
  effective_end timestamptz;
begin
  if p_id is null or p_actor is null or p_user is null
    or p_action is null or p_action not in ('grant','extend','shorten','revoke')
    or (p_action <> 'revoke' and (p_days is null or p_days not between 1 and 3660))
    or (p_action = 'revoke' and p_days is not null)
    or (p_action <> 'grant' and p_tier is not null)
    or (p_action = 'grant' and (p_tier is null or p_tier not in ('pro','expert'))) then
    return 'invalid_request';
  end if;
  -- A repeated key targeting another recipient must also resolve as a conflict.
  perform pg_advisory_xact_lock(hashtextextended('plan-request:' || p_id::text, 0));
  -- Shares the payment webhook's lock to serialize effective-tier comparisons.
  perform pg_advisory_xact_lock(hashtextextended('billing:' || p_user::text, 0));
  select * into actor from auth.users where id = p_actor for share;
  if actor.id is null or actor.email_confirmed_at is null or actor.is_anonymous is true
    or actor.banned_until > now() or
     not (coalesce(actor.raw_app_meta_data->'app_owner' = 'true'::jsonb,false)
       or coalesce(actor.raw_app_meta_data->>'app_role' = 'admin',false)) then
    return 'admin_required';
  end if;
  select * into recipient from auth.users where id = p_user for share;
  if not found then return 'user_not_found'; end if;
  if recipient.raw_app_meta_data->'app_owner' = 'true'::jsonb and
    (p_action in ('shorten','revoke') or (p_action = 'grant' and
     actor.raw_app_meta_data->'app_owner' is distinct from 'true'::jsonb)) then return 'owner_protected'; end if;
  select * into audit_row from public.react_mentor_admin_audit where id = p_id;
  if found then
    if audit_row.actor_id = p_actor and audit_row.target_id = p_user and audit_row.details->'request' = request_data then
      return 'applied';
    end if;
    return 'request_conflict';
  end if;
  select * into prev from public.react_mentor_plan_grants where user_id = p_user;
  if prev.revision is distinct from p_expected_revision then return 'stale_grant'; end if;
  if p_action <> 'grant' and prev.user_id is null then return 'no_membership'; end if;
  if p_action = 'shorten' and prev.expires_at <= now() then return 'membership_expired'; end if;
  select tier into tier_before from public.devatlas_active_plan(p_user,clock_timestamp());
  if p_action = 'revoke' then
    grant_tier := prev.tier;
    grant_end := prev.expires_at;
    delete from public.react_mentor_plan_grants where user_id = p_user;
  elsif p_action = 'grant' then
    grant_tier := p_tier;
    grant_end := now() + p_days * interval '24 hours';
    insert into public.react_mentor_plan_grants(user_id,tier,expires_at,granted_by,granted_at,revision)
      values (p_user,p_tier,grant_end,p_actor,now(),p_id)
      on conflict (user_id) do update set tier=excluded.tier, expires_at=excluded.expires_at,
        granted_by=excluded.granted_by, granted_at=excluded.granted_at, revision=excluded.revision, updated_at=now();
  else
    grant_tier := prev.tier;
    grant_end := case when p_action = 'extend' then greatest(now(),prev.expires_at) + p_days * interval '24 hours'
      else greatest(now(),prev.expires_at - p_days * interval '24 hours') end;
    update public.react_mentor_plan_grants set expires_at = grant_end, revision = p_id, updated_at = now() where user_id = p_user;
  end if;
  select tier, expires_at into tier_after, effective_end from public.devatlas_active_plan(p_user,clock_timestamp());
  insert into public.react_mentor_admin_audit(id,actor_id,actor_email,action,target_id,target_email,details)
    values (p_id,p_actor,actor.email,'membership_' || case when p_action='shorten' then 'extend' else p_action end,
      p_user,recipient.email,jsonb_build_object('tier',grant_tier,'expiresAt',grant_end,'days',
        case when p_action='shorten' then -p_days else p_days end,'request',request_data));
  insert into public.react_mentor_plan_events(id,user_id,action,old_tier,new_tier,expires_at)
    values (p_id,p_user,p_action,coalesce(tier_before,'starter'),coalesce(tier_after,'starter'),effective_end);
  return 'applied';
end $$;
revoke all on function public.devatlas_change_plan_grant(uuid,uuid,uuid,text,text,integer,uuid) from public, anon, authenticated;
grant execute on function public.devatlas_change_plan_grant(uuid,uuid,uuid,text,text,integer,uuid) to service_role;

-- A manual award also satisfies a purchase. Hold the same lock through optional SmartPay reservation.
create function public.devatlas_start_smartpay_plan_order(
  p_user_id uuid, p_tier text, p_amount_diram integer, p_environment text
) returns jsonb language plpgsql security invoker set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('billing:' || p_user_id::text, 0));
  if exists (select 1 from public.react_mentor_plan_grants where user_id = p_user_id
    and expires_at > now() and (tier = p_tier or tier = 'expert')) then
    return jsonb_build_object('error','already_subscribed');
  end if;
  return public.devatlas_start_smartpay_order(p_user_id,p_tier,p_amount_diram,p_environment);
end $$;
revoke all on function public.devatlas_start_smartpay_plan_order(uuid,text,integer,text) from public, anon, authenticated;
grant execute on function public.devatlas_start_smartpay_plan_order(uuid,text,integer,text) to service_role;
commit;
