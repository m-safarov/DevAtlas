create table if not exists public.devatlas_community_profile_settings (
  user_id uuid primary key references public.react_mentor_profiles(user_id) on delete cascade,
  bio text not null default '' check (char_length(bio) <= 280),
  show_bio boolean not null default false,
  show_avatar boolean not null default false,
  birth_date date check (birth_date <= current_date)
);
alter table public.devatlas_community_profile_settings enable row level security;
revoke all on public.devatlas_community_profile_settings from public, anon, authenticated;
grant select on public.devatlas_community_profile_settings to authenticated;
grant select, insert, update on public.devatlas_community_profile_settings to service_role;
create policy "Learners can read their own community profile settings"
  on public.devatlas_community_profile_settings for select to authenticated
  using (user_id = (select auth.uid()) and (select public.react_mentor_session_allowed()));
-- Keep this table outside Realtime. Only the server assembles the opted-in public projection.
