begin;

create table public.devatlas_referral_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique check (code ~ '^[a-f0-9]{32}$'),
  issued_at timestamptz not null default clock_timestamp()
);
create table public.devatlas_referral_identity_salt (
  only_row boolean primary key default true check (only_row),
  salt uuid not null default gen_random_uuid()
);
insert into public.devatlas_referral_identity_salt default values;
create table public.devatlas_referral_identities (
  digest bytea primary key,
  first_account uuid references auth.users(id) on delete set null
);
create table public.devatlas_referral_attributions (
  invitee_id uuid primary key references auth.users(id) on delete cascade,
  inviter_id uuid not null references auth.users(id) on delete cascade,
  attributed_at timestamptz not null default clock_timestamp(),
  check (invitee_id <> inviter_id)
);
-- Qualification is a historical award event, even after the invited account is deleted.
create table public.devatlas_referral_qualifications (
  identity_digest bytea primary key references public.devatlas_referral_identities(digest),
  invitee_id uuid unique references auth.users(id) on delete set null,
  inviter_id uuid not null references auth.users(id) on delete cascade,
  qualified_at timestamptz not null default clock_timestamp()
);
create index devatlas_referral_qualifications_inviter_idx
  on public.devatlas_referral_qualifications(inviter_id);
create table public.devatlas_referral_rewards (
  user_id uuid not null references auth.users(id) on delete cascade,
  threshold integer not null check (threshold in (7, 15)),
  tier text generated always as (case threshold when 7 then 'pro' else 'expert' end) stored,
  earned_at timestamptz not null,
  starts_at timestamptz not null,
  expires_at timestamptz not null check (expires_at > starts_at),
  primary key (user_id, threshold)
);

alter table public.devatlas_referral_codes enable row level security;
alter table public.devatlas_referral_identity_salt enable row level security;
alter table public.devatlas_referral_identities enable row level security;
alter table public.devatlas_referral_attributions enable row level security;
alter table public.devatlas_referral_qualifications enable row level security;
alter table public.devatlas_referral_rewards enable row level security;
revoke all on public.devatlas_referral_codes, public.devatlas_referral_identity_salt,
  public.devatlas_referral_identities, public.devatlas_referral_attributions,
  public.devatlas_referral_qualifications, public.devatlas_referral_rewards
  from public, anon, authenticated;
grant select on public.devatlas_referral_rewards to authenticated;
create policy own_referral_rewards on public.devatlas_referral_rewards for select to authenticated
  using (user_id = (select auth.uid()) and (select public.react_mentor_session_allowed()));

create function public.devatlas_referral_digest(account_email text) returns bytea
language sql stable security definer set search_path = '' as $$
  select sha256(convert_to(salt::text || ':' || lower(btrim(account_email)), 'UTF8'))
  from public.devatlas_referral_identity_salt;
$$;
revoke all on function public.devatlas_referral_digest(text) from public, anon, authenticated, service_role;

-- Existing verified identities are ineligible after account deletion and re-registration.
insert into public.devatlas_referral_identities(digest, first_account)
select public.devatlas_referral_digest(email), id
from auth.users
where email_confirmed_at is not null and email is not null
order by created_at, id
on conflict do nothing;

create function public.devatlas_record_referral_identity() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email_confirmed_at is not null and new.email is not null then
    insert into public.devatlas_referral_identities(digest, first_account)
    values (public.devatlas_referral_digest(new.email), new.id) on conflict do nothing;
  end if;
  return new;
end;
$$;
revoke all on function public.devatlas_record_referral_identity() from public, anon, authenticated, service_role;
create trigger devatlas_record_referral_identity
  after insert or update of email, email_confirmed_at on auth.users
  for each row execute function public.devatlas_record_referral_identity();

create function public.devatlas_reschedule_referral_rewards(account_id uuid, at_time timestamptz)
returns void language plpgsql security definer set search_path = '' as $$
declare
  paid public.react_mentor_memberships%rowtype;
  reward public.devatlas_referral_rewards%rowtype;
  start_time timestamptz;
  ultra_end timestamptz;
begin
  select * into paid from public.react_mentor_memberships
    where user_id = account_id and expires_at > at_time;
  for reward in
    select * from public.devatlas_referral_rewards
    where user_id = account_id and expires_at > at_time
    order by threshold desc for update
  loop
    start_time := at_time;
    if paid.tier = 'expert' or (reward.tier = 'pro' and paid.tier = 'pro') then
      start_time := greatest(start_time, paid.expires_at);
    end if;
    if reward.tier = 'pro' then
      start_time := greatest(start_time, ultra_end);
    end if;
    if start_time <> reward.starts_at and (start_time > at_time or reward.starts_at > at_time) then
      -- Preserve the unused duration, including a reward already in progress.
      update public.devatlas_referral_rewards
      set starts_at = start_time,
          expires_at = start_time + (reward.expires_at - greatest(reward.starts_at, at_time))
      where user_id = account_id and threshold = reward.threshold
      returning * into reward;
    end if;
    if reward.tier = 'expert' then ultra_end := reward.expires_at; end if;
  end loop;
end;
$$;
revoke all on function public.devatlas_reschedule_referral_rewards(uuid,timestamptz)
  from public, anon, authenticated, service_role;

create function public.devatlas_referral_membership_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
declare account_id uuid := coalesce(new.user_id, old.user_id);
begin
  perform pg_advisory_xact_lock(hashtextextended('billing:' || account_id::text, 0));
  perform public.devatlas_reschedule_referral_rewards(account_id, clock_timestamp());
  return null;
end;
$$;
revoke all on function public.devatlas_referral_membership_changed() from public, anon, authenticated, service_role;
create trigger devatlas_referral_membership_changed
  after insert or delete or update of tier, expires_at on public.react_mentor_memberships
  for each row execute function public.devatlas_referral_membership_changed();

create function public.devatlas_qualify_referral(learner_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  inviter uuid;
  qualified integer;
  at_time timestamptz;
begin
  select inviter_id into inviter from public.devatlas_referral_attributions
    where invitee_id = learner_id;
  if not found or not exists (
    select 1 from public.react_mentor_assessment_attempts
    where user_id = learner_id and course_id = 'html' and lesson_id = 'html-day-01' and mastered
  ) then return; end if;

  perform pg_advisory_xact_lock(hashtextextended('billing:' || inviter::text, 0));
  insert into public.devatlas_referral_qualifications(identity_digest, invitee_id, inviter_id)
    select v.digest, learner_id, inviter from public.devatlas_referral_identities v
    join auth.users u on u.id = v.first_account
    where u.id = learner_id and u.email_confirmed_at is not null
      and v.digest = public.devatlas_referral_digest(u.email)
    on conflict do nothing;
  if not found then return; end if;

  select count(*) into qualified from public.devatlas_referral_qualifications where inviter_id = inviter;
  if qualified = 1 and to_regprocedure('public.devatlas_enqueue_telegram_notification(uuid,text,text)') is not null then
    perform public.devatlas_enqueue_telegram_notification(inviter, 'referral_milestone', 'referral:1');
  end if;
  if qualified not in (7, 15) then return; end if;
  at_time := clock_timestamp();
  insert into public.devatlas_referral_rewards(user_id, threshold, earned_at, starts_at, expires_at)
  values (inviter, qualified, at_time, at_time,
    at_time + (case qualified when 7 then 7 else 10 end) * interval '24 hours')
  on conflict do nothing;
  if not found then return; end if;
  perform public.devatlas_reschedule_referral_rewards(inviter, at_time);
  if to_regprocedure('public.devatlas_enqueue_telegram_notification(uuid,text,text)') is not null then
    perform public.devatlas_enqueue_telegram_notification(inviter, 'referral_reward', 'referral:' || qualified::text);
  end if;
end;
$$;
revoke all on function public.devatlas_qualify_referral(uuid) from public, anon, authenticated, service_role;

create function public.devatlas_qualify_assessment_referral() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.course_id = 'html' and new.lesson_id = 'html-day-01' and new.mastered then
    perform public.devatlas_qualify_referral(new.user_id);
  end if;
  return new;
end;
$$;
revoke all on function public.devatlas_qualify_assessment_referral() from public, anon, authenticated, service_role;
create trigger devatlas_qualify_assessment_referral
  after insert on public.react_mentor_assessment_attempts
  for each row execute function public.devatlas_qualify_assessment_referral();

create function public.devatlas_claim_referral(learner_id uuid, link_code text, captured_at timestamptz)
returns text language plpgsql security definer set search_path = '' as $$
declare
  inviter uuid;
  account auth.users%rowtype;
begin
  if auth.role() is distinct from 'service_role' then raise exception 'Service required' using errcode = '42501'; end if;
  select * into account from auth.users where id = learner_id;
  if not found or account.email_confirmed_at is null or account.is_anonymous then return 'unverified'; end if;
  if captured_at is null or captured_at < clock_timestamp() - interval '14 days'
    or captured_at > account.created_at or captured_at > clock_timestamp()
    or not exists (select 1 from public.devatlas_referral_identities
      where digest = public.devatlas_referral_digest(account.email) and first_account = learner_id) then
    return 'ineligible';
  end if;
  select user_id into inviter from public.devatlas_referral_codes
    where code = link_code and issued_at <= captured_at for share;
  if not found then return 'invalid_code'; end if;
  if inviter = learner_id then return 'ineligible'; end if;
  insert into public.devatlas_referral_attributions(invitee_id, inviter_id)
    values (learner_id, inviter) on conflict do nothing;
  if not found then return 'already_attributed'; end if;
  perform public.devatlas_qualify_referral(learner_id);
  return 'attributed';
end;
$$;

create function public.devatlas_referral_status(account_id uuid, rotate boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  current_code text;
  rewards jsonb;
  qualified integer;
begin
  if auth.role() is distinct from 'service_role' then raise exception 'Service required' using errcode = '42501'; end if;
  if rotate then
    insert into public.devatlas_referral_codes(user_id,code)
    values (account_id, replace(gen_random_uuid()::text, '-', ''))
    on conflict (user_id) do update set code = excluded.code, issued_at = clock_timestamp();
  else
    insert into public.devatlas_referral_codes(user_id,code)
    values (account_id, replace(gen_random_uuid()::text, '-', ''))
    on conflict (user_id) do nothing;
  end if;
  select code into current_code from public.devatlas_referral_codes where user_id = account_id;
  select count(*) into qualified from public.devatlas_referral_qualifications where inviter_id = account_id;
  select coalesce(jsonb_agg(jsonb_build_object('threshold', threshold, 'tier', tier,
    'startsAt', starts_at, 'expiresAt', expires_at) order by threshold), '[]'::jsonb) into rewards
    from public.devatlas_referral_rewards where user_id = account_id;
  return jsonb_build_object('code', current_code, 'qualified', qualified, 'rewards', rewards);
end;
$$;
create function public.devatlas_referral_active(link_code text) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.role() = 'service_role' and exists (
    select 1 from public.devatlas_referral_codes where code = link_code
  );
$$;
revoke all on function public.devatlas_claim_referral(uuid,text,timestamptz),
  public.devatlas_referral_status(uuid,boolean), public.devatlas_referral_active(text)
  from public, anon, authenticated;
grant execute on function public.devatlas_claim_referral(uuid,text,timestamptz),
  public.devatlas_referral_status(uuid,boolean), public.devatlas_referral_active(text)
  to service_role;

commit;
