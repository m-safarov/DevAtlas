begin;

alter table public.react_mentor_memberships
  drop constraint react_mentor_memberships_provider_check;
alter table public.react_mentor_memberships
  add constraint react_mentor_memberships_provider_check
  check (provider is null or provider in ('dodo', 'smartpay'));

create table public.devatlas_smartpay_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tier text not null check (tier in ('pro', 'expert')),
  environment text not null check (environment in ('sandbox', 'production')),
  amount_diram integer not null check (amount_diram between 200 and 999999999),
  invoice_uuid uuid unique,
  payment_url text check (char_length(payment_url) <= 2048),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  requires_review boolean not null default false
);
create index devatlas_smartpay_open_orders_idx
  on public.devatlas_smartpay_orders(user_id, environment, created_at desc)
  where paid_at is null;
alter table public.devatlas_smartpay_orders enable row level security;
revoke all on public.devatlas_smartpay_orders from public, anon, authenticated;
grant select, update (invoice_uuid, payment_url) on public.devatlas_smartpay_orders to service_role;

create table public.devatlas_dodo_checkout_reservations (
  user_id uuid primary key references auth.users(id) on delete cascade,
  expires_at timestamptz not null
);
alter table public.devatlas_dodo_checkout_reservations enable row level security;
revoke all on public.devatlas_dodo_checkout_reservations from public, anon, authenticated;

create function public.devatlas_reserve_dodo_checkout(p_user_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('billing:' || p_user_id::text, 0));
  if exists (
    select 1 from public.react_mentor_memberships where user_id = p_user_id
      and provider = 'smartpay' and source = 'payment' and expires_at > now()
  ) then
    return 'local_payment_active';
  end if;
  if exists (
    select 1 from public.devatlas_smartpay_orders where user_id = p_user_id
      and paid_at is null and created_at > now() - interval '20 minutes'
  ) then
    return 'local_checkout_pending';
  end if;
  insert into public.devatlas_dodo_checkout_reservations (user_id, expires_at)
    values (p_user_id, now() + interval '20 minutes')
    on conflict (user_id) do update set expires_at = excluded.expires_at;
  return 'reserved';
end;
$$;

revoke all on function public.devatlas_reserve_dodo_checkout(uuid) from public, anon, authenticated;
grant execute on function public.devatlas_reserve_dodo_checkout(uuid) to service_role;

create function public.devatlas_start_smartpay_order(
  p_user_id uuid, p_tier text, p_amount_diram integer, p_environment text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  membership public.react_mentor_memberships%rowtype;
  checkout_order public.devatlas_smartpay_orders%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended('billing:' || p_user_id::text, 0));
  select * into membership from public.react_mentor_memberships where user_id = p_user_id;

  if membership.expires_at > now() and (membership.tier = p_tier or membership.tier = 'expert') then
    return jsonb_build_object('error', 'already_subscribed');
  end if;
  if membership.source = 'payment' and (
    membership.expires_at > now() or (
      membership.provider = 'dodo' and membership.provider_status in ('active', 'on_hold', 'past_due', 'paused')
    )
  ) then
    return jsonb_build_object('error', 'local_payment_active');
  end if;

  if exists (
    select 1 from public.devatlas_dodo_checkout_reservations
      where user_id = p_user_id and expires_at > now()
  ) then
    return jsonb_build_object('error', 'local_checkout_pending');
  end if;

  select * into checkout_order
    from public.devatlas_smartpay_orders
    where user_id = p_user_id and environment = p_environment and paid_at is null
      and created_at > now() - interval '20 minutes'
    order by created_at desc
    limit 1;
  if found then
    if checkout_order.tier <> p_tier or checkout_order.amount_diram <> p_amount_diram then
      return jsonb_build_object('error', 'local_checkout_pending');
    end if;
    return to_jsonb(checkout_order);
  end if;

  insert into public.devatlas_smartpay_orders (user_id, tier, amount_diram, environment)
    values (p_user_id, p_tier, p_amount_diram, p_environment)
    returning * into checkout_order;
  return to_jsonb(checkout_order);
end;
$$;

create function public.devatlas_complete_smartpay_order(
  p_order_id uuid, p_invoice_uuid uuid, p_amount_diram integer, p_environment text
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  checkout_order public.devatlas_smartpay_orders%rowtype;
  membership public.react_mentor_memberships%rowtype;
begin
  select * into checkout_order from public.devatlas_smartpay_orders where id = p_order_id;
  if not found then
    return 'invalid_order';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('billing:' || checkout_order.user_id::text, 0));
  select * into checkout_order from public.devatlas_smartpay_orders where id = p_order_id for update;
  if not found or checkout_order.environment is distinct from p_environment
    or checkout_order.amount_diram is distinct from p_amount_diram then
    return 'invalid_order';
  end if;
  if checkout_order.invoice_uuid is null then
    return 'awaiting_invoice';
  end if;
  if checkout_order.invoice_uuid is distinct from p_invoice_uuid then
    return 'invalid_order';
  end if;
  if checkout_order.paid_at is not null then
    return 'duplicate';
  end if;

  select * into membership from public.react_mentor_memberships
    where user_id = checkout_order.user_id for update;
  if (
    membership.expires_at > now() and (
      membership.source = 'payment' or (membership.tier = 'expert' and checkout_order.tier = 'pro')
    )
  ) or (
    membership.source = 'payment' and membership.provider = 'dodo'
    and membership.provider_status in ('active', 'on_hold', 'past_due', 'paused')
  ) then
    update public.devatlas_smartpay_orders set paid_at = now(), requires_review = true where id = p_order_id;
    return 'requires_review';
  end if;

  -- The shared provider reference keeps the existing Dodo conflict guard effective.
  -- SmartPay invoices never get a subscription portal or renewal.
  insert into public.react_mentor_memberships (
    user_id, tier, expires_at, updated_at, source, granted_by, granted_at,
    provider, provider_customer_id, provider_subscription_id, provider_status,
    cancel_at_period_end, provider_event_at
  ) values (
    checkout_order.user_id, checkout_order.tier, now() + interval '30 days', now(),
    'payment', null, now(), 'smartpay', null, checkout_order.invoice_uuid::text, 'paid', false, now()
  )
  on conflict (user_id) do update set
    tier = excluded.tier, expires_at = excluded.expires_at, updated_at = excluded.updated_at,
    source = excluded.source, granted_by = null, granted_at = excluded.granted_at,
    provider = excluded.provider, provider_customer_id = null,
    provider_subscription_id = excluded.provider_subscription_id,
    provider_status = excluded.provider_status, cancel_at_period_end = false,
    provider_event_at = excluded.provider_event_at;

  update public.devatlas_smartpay_orders set paid_at = now() where id = p_order_id;
  return 'paid';
end;
$$;

revoke all on function public.devatlas_start_smartpay_order(uuid, text, integer, text)
  from public, anon, authenticated;
grant execute on function public.devatlas_start_smartpay_order(uuid, text, integer, text) to service_role;
revoke all on function public.devatlas_complete_smartpay_order(uuid, uuid, integer, text)
  from public, anon, authenticated;
grant execute on function public.devatlas_complete_smartpay_order(uuid, uuid, integer, text) to service_role;

commit;
