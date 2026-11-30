-- Anonymous submissions go through the server. Raw score rows include account IDs.
revoke all on public.devatlas_arena_scores from public, anon, authenticated;
drop policy if exists "arena_scores_public_read" on public.devatlas_arena_scores;
alter table public.devatlas_arena_scores add column if not exists round_id uuid;
create unique index if not exists devatlas_arena_round_once on public.devatlas_arena_scores(round_id);
grant select, insert on public.devatlas_arena_scores to service_role;

create table public.devatlas_submission_limits (
  action text not null,
  bucket integer not null check (bucket between -1 and 4095),
  minute timestamptz not null,
  hits integer not null,
  primary key (action, bucket)
);
alter table public.devatlas_submission_limits enable row level security;
revoke all on public.devatlas_submission_limits from public, anon, authenticated;
grant select, insert, update on public.devatlas_submission_limits to service_role;

create function public.devatlas_allow_submission(p_action text, p_bucket int, p_client_limit int, p_global_limit int)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  this_minute timestamptz := date_trunc('minute', statement_timestamp());
  current_bucket int;
  cap int;
begin
  if p_action not in ('program', 'arena', 'referral', 'runner') or p_action is null
    or (p_bucket is not null and p_bucket not between 0 and 4095)
    or p_client_limit is null or p_global_limit is null
    or p_client_limit < 1 or p_global_limit < p_client_limit then
    return false;
  end if;
  -- A fixed number of slots bounds storage and avoids retaining visitor addresses.
  foreach current_bucket in array array[p_bucket, -1] loop
    continue when current_bucket is null;
    cap := case when current_bucket = -1 then p_global_limit else p_client_limit end;
    insert into public.devatlas_submission_limits as limits (action, bucket, minute, hits)
      values (p_action, current_bucket, this_minute, 1)
      on conflict (action, bucket) do update set
        minute = excluded.minute,
        hits = case when limits.minute < excluded.minute then 1 else limits.hits + 1 end
      where limits.minute < excluded.minute or (limits.minute = excluded.minute and limits.hits < cap);
    if not found then return false; end if;
  end loop;
  return true;
end;
$$;
revoke all on function public.devatlas_allow_submission(text, int, int, int) from public, anon, authenticated;
grant execute on function public.devatlas_allow_submission(text, int, int, int) to service_role;
