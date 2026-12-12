begin;
create table public.devatlas_content_records (
  course_id text not null, record_id text not null, revision integer not null default 0,
  published jsonb, primary key(course_id,record_id)
);
create table public.devatlas_content_revisions (
  course_id text not null, record_id text not null, revision integer not null,
  operation text not null check(operation in ('save','publish','restore')),
  snapshot jsonb not null, actor_id uuid not null,
  created_at timestamptz not null default now(),
  primary key(course_id,record_id,revision),
  foreign key(course_id,record_id) references public.devatlas_content_records
);
alter table public.devatlas_content_records enable row level security;
alter table public.devatlas_content_revisions enable row level security;
revoke all on public.devatlas_content_records,public.devatlas_content_revisions from public,anon,authenticated,service_role;
grant select on public.devatlas_content_records,public.devatlas_content_revisions to service_role;

create function public.devatlas_revise_content(p_course text,p_record text,p_expected int,p_actor uuid,
  p_action text,p_snapshot jsonb,p_restore int default null)
returns integer language plpgsql security definer set search_path='' as $$
declare v_version integer; v_snapshot jsonb;
begin
  if not exists(select 1 from auth.users where id=p_actor and email_confirmed_at is not null
    and raw_app_meta_data->'app_owner'='true'::jsonb and not coalesce(is_anonymous,false)
    and (banned_until is null or banned_until<=now()) for share) then
    raise exception 'owner_required' using errcode='42501';
  end if;
  if p_action is null or p_action not in ('save','publish','restore') or
    p_course !~ '^[a-z0-9][a-z0-9_-]{0,119}$' or
    p_record !~ '^(course|(lesson|practice|quiz)/[a-zA-Z0-9_-]{1,160})$' then
    raise exception 'invalid_request' using errcode='22023';
  end if;
  if (p_action='restore' and (p_restore is null or p_restore<0 or p_restore>p_expected))
      or (p_action<>'restore' and p_restore is not null) then
    raise exception 'invalid_restore' using errcode='22023';
  end if;
  insert into public.devatlas_content_records(course_id,record_id) values(p_course,p_record)
    on conflict do nothing;
  select revision into v_version from public.devatlas_content_records
    where course_id=p_course and record_id=p_record for update;
  if v_version is distinct from p_expected then raise exception 'revision_conflict' using errcode='40001'; end if;
  if p_action='restore' and p_restore>0 then
    select snapshot into strict v_snapshot from public.devatlas_content_revisions
      where course_id=p_course and record_id=p_record and revision=p_restore;
    if v_snapshot->>'base' is distinct from p_snapshot->>'base' then
      raise exception 'source_changed' using errcode='40001';
    end if;
  elsif p_action='restore' then
    -- Revision zero always restores the bundled source, never caller-provided text.
    v_snapshot:=jsonb_build_object('base',p_snapshot->'base','fields','{}'::jsonb);
  else v_snapshot:=p_snapshot; end if;
  if jsonb_typeof(v_snapshot->'fields') is distinct from 'object' or
    coalesce(v_snapshot->>'base','') !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid_snapshot' using errcode='22023';
  end if;
  if exists(select 1 from jsonb_each(v_snapshot->'fields') as f(name,value)
    where length(f.name)>200 or jsonb_typeof(f.value)<>'string' or
      length(f.value #>> '{}')>32000 or (f.value #>> '{}') !~ '[^[:space:]]') then
    raise exception 'invalid_snapshot' using errcode='22023';
  end if;
  v_version:=v_version+1;
  insert into public.devatlas_content_revisions(course_id,record_id,revision,operation,snapshot,actor_id)
    values(p_course,p_record,v_version,p_action,v_snapshot,p_actor);
  update public.devatlas_content_records set revision=v_version,
    published=case when p_action='save' then published else v_snapshot end
    where course_id=p_course and record_id=p_record;
  return v_version;
end;
$$;
revoke all on function public.devatlas_revise_content(text,text,int,uuid,text,jsonb,int) from public,anon,authenticated;
grant execute on function public.devatlas_revise_content(text,text,int,uuid,text,jsonb,int) to service_role;
commit;
