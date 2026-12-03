-- Learner-reported links, notes, and checklist items for the Helpdesk project.
begin;

create table public.devatlas_helpdesk_evidence (
  user_id uuid not null references auth.users (id) on delete cascade,
  chapter_id text not null check (chapter_id ~ '^[a-z0-9][a-z0-9_-]{0,79}$'),
  url text not null default '' check (char_length(url) <= 2048 and (url = '' or url like 'https://%')),
  notes text not null default '' check (char_length(notes) <= 1500),
  checks smallint[] not null default '{}' check (
    cardinality(checks) <= 32 and array_position(checks, null) is null
    and 0 <= all(checks) and 31 >= all(checks)
  ),
  updated_at timestamptz not null default now(),
  primary key (user_id, chapter_id)
);

alter table public.devatlas_helpdesk_evidence enable row level security;
revoke all on public.devatlas_helpdesk_evidence from public, anon, authenticated;
grant select on public.devatlas_helpdesk_evidence to authenticated;
grant select, insert, update on public.devatlas_helpdesk_evidence to service_role;

create policy "helpdesk evidence belongs to its learner"
  on public.devatlas_helpdesk_evidence for select to authenticated
  using (user_id = (select auth.uid()) and (select public.react_mentor_session_allowed()));

commit;
