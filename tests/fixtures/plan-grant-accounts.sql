-- Minimal Supabase Auth addition to the historical billing test fixture.
alter table auth.users add column email text, add column email_confirmed_at timestamptz,
  add column created_at timestamptz not null default now(), add column is_anonymous boolean default false,
  add column raw_app_meta_data jsonb not null default '{}';
create or replace function auth.role() returns text language sql as $$
  select current_setting('request.jwt.claim.role', true)
$$;
insert into auth.users(id,email_confirmed_at,raw_app_meta_data) values
  ('00000000-0000-4000-8000-000000000001',now(),'{"app_owner":true}'),
  ('00000000-0000-4000-8000-000000000002',now(),'{}'),
  ('00000000-0000-4000-8000-000000000003',now(),'{}');
