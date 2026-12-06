begin;

create table if not exists public.devatlas_telegram_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  telegram_user_id bigint not null unique check (telegram_user_id between 1 and 4503599627370495),
  linked_at timestamptz not null default now()
);

create table public.devatlas_telegram_link_challenges (
  user_id uuid primary key references auth.users(id) on delete cascade,
  challenge_hash text not null unique check (challenge_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  telegram_user_id bigint check (telegram_user_id between 1 and 4503599627370495),
  proof_hash text check (proof_hash ~ '^[0-9a-f]{64}$'),
  failed_attempts smallint not null default 0 check (failed_attempts between 0 and 5),
  check ((telegram_user_id is null) = (proof_hash is null))
);

alter table public.devatlas_telegram_accounts enable row level security;
alter table public.devatlas_telegram_link_challenges enable row level security;
revoke all on public.devatlas_telegram_accounts, public.devatlas_telegram_link_challenges
  from public, anon, authenticated, service_role;
grant select on public.devatlas_telegram_accounts, public.devatlas_telegram_link_challenges
  to service_role;

create function public.devatlas_begin_telegram_link(account_id uuid, link_hash text)
returns text language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(account_id::text, 20261206060000));
  if exists (select 1 from public.devatlas_telegram_accounts a where a.user_id = account_id) then
    return 'already_linked';
  end if;

  insert into public.devatlas_telegram_link_challenges as c (user_id, challenge_hash, expires_at)
  values (account_id, link_hash, now() + interval '10 minutes')
  on conflict (user_id) do update
    set challenge_hash = excluded.challenge_hash, expires_at = excluded.expires_at,
        telegram_user_id = null, proof_hash = null, failed_attempts = 0
    where c.expires_at <= now() + interval '9 minutes 55 seconds';
  if found then return 'waiting'; end if;
  return 'rate_limited';
end;
$$;

create function public.devatlas_claim_telegram_link(link_hash text, verified_id bigint, confirmation_hash text)
returns text language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.devatlas_telegram_accounts a where a.telegram_user_id = verified_id) then
    return 'already_linked';
  end if;

  update public.devatlas_telegram_link_challenges c
  set telegram_user_id = verified_id, proof_hash = confirmation_hash
  where c.challenge_hash = link_hash and c.expires_at > now() and c.telegram_user_id is null;
  if found then return 'awaiting_confirmation'; end if;
  return 'expired_or_used';
end;
$$;

create function public.devatlas_confirm_telegram_link(account_id uuid, confirmation_hash text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  challenge public.devatlas_telegram_link_challenges%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended(account_id::text, 20261206060000));
  select * into challenge from public.devatlas_telegram_link_challenges c
    where c.user_id = account_id for update;
  if not found or challenge.expires_at <= now() or challenge.failed_attempts >= 5 then
    return 'expired_or_used';
  end if;
  if challenge.proof_hash is null then return 'waiting'; end if;

  if challenge.proof_hash is distinct from confirmation_hash then
    update public.devatlas_telegram_link_challenges c
      set failed_attempts = c.failed_attempts + 1 where c.user_id = account_id;
    return 'invalid_code';
  end if;

  insert into public.devatlas_telegram_accounts (user_id, telegram_user_id)
    values (account_id, challenge.telegram_user_id) on conflict do nothing;
  delete from public.devatlas_telegram_link_challenges c where c.user_id = account_id;
  if exists (select 1 from public.devatlas_telegram_accounts a
    where a.user_id = account_id and a.telegram_user_id = challenge.telegram_user_id) then
    return 'connected';
  end if;
  return 'already_linked';
end;
$$;

create function public.devatlas_disconnect_telegram_link(account_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(account_id::text, 20261206060000));
  delete from public.devatlas_telegram_link_challenges c where c.user_id = account_id;
  delete from public.devatlas_telegram_accounts a where a.user_id = account_id;
end;
$$;

revoke all on function public.devatlas_begin_telegram_link(uuid, text),
  public.devatlas_claim_telegram_link(text, bigint, text),
  public.devatlas_confirm_telegram_link(uuid, text),
  public.devatlas_disconnect_telegram_link(uuid) from public, anon, authenticated;
grant execute on function public.devatlas_begin_telegram_link(uuid, text),
  public.devatlas_claim_telegram_link(text, bigint, text),
  public.devatlas_confirm_telegram_link(uuid, text),
  public.devatlas_disconnect_telegram_link(uuid) to service_role;

commit;
