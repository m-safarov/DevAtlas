-- Recheck roles at mutation time, even when the API previously checked Auth.
do $$
declare
  owner_id uuid := '00000000-0000-4000-8000-000000000001';
  helper uuid := '00000000-0000-4000-8000-000000000004';
  learner uuid := '00000000-0000-4000-8000-000000000005';
  revision uuid := gen_random_uuid();
  event_id uuid := '00000000-0000-4000-8000-000000000006';
begin
  insert into auth.users(id,email_confirmed_at,raw_app_meta_data) values
    (helper,now(),'{"app_role":"admin"}'), (learner,now(),'{"app_owner":"true"}');
  assert public.devatlas_change_plan_grant(revision,owner_id,owner_id,'grant','pro',20,null) = 'applied';
  assert (select old_tier='expert' and new_tier='expert' and expires_at is null
          from public.react_mentor_plan_events where id=revision), 'role must retain Ultra';
  assert public.devatlas_change_plan_grant(gen_random_uuid(),helper,owner_id,'grant','pro',1,revision) = 'owner_protected';
  assert public.devatlas_change_plan_grant(gen_random_uuid(),owner_id,owner_id,'shorten',null,1,revision) = 'owner_protected';
  assert public.devatlas_change_plan_grant(gen_random_uuid(),helper,owner_id,'revoke',null,null,revision) = 'owner_protected';
  assert public.devatlas_change_plan_grant(gen_random_uuid(),helper,owner_id,'extend',null,1,revision) = 'applied';
  assert public.devatlas_change_plan_grant(event_id,learner,learner,'grant','expert',7,null) = 'admin_required';
  update auth.users set banned_until = now() + interval '1 hour' where id=helper;
  assert public.devatlas_change_plan_grant(event_id,helper,learner,'grant','expert',7,null) = 'admin_required';
  update auth.users set banned_until = null, is_anonymous = true where id=helper;
  assert public.devatlas_change_plan_grant(event_id,helper,learner,'grant','expert',7,null) = 'admin_required';
  update auth.users set is_anonymous = false, email_confirmed_at = null where id=helper;
  assert public.devatlas_change_plan_grant(event_id,helper,learner,'grant','expert',7,null) = 'admin_required';
  update auth.users set email_confirmed_at = now(), raw_app_meta_data = '{}' where id=helper;
  assert public.devatlas_change_plan_grant(event_id,helper,learner,'grant','expert',7,null) = 'admin_required';
  assert public.devatlas_change_plan_grant(event_id,owner_id,learner,'grant','expert',7,null) = 'applied';
  assert public.devatlas_change_plan_grant(event_id,owner_id,learner,'grant','expert',7,revision) = 'request_conflict';
  assert (select count(*)=1 from public.react_mentor_plan_events where user_id=learner);
  assert not has_function_privilege('anon','public.devatlas_claim_plan_event(uuid)','EXECUTE');
  assert not has_table_privilege('anon','public.react_mentor_plan_events','SELECT');
  assert not has_table_privilege('authenticated','public.react_mentor_plan_grants','UPDATE');
  assert not has_table_privilege('authenticated','public.react_mentor_plan_events','UPDATE');
end $$;

-- A valid event ID is useless to a different user, banned session or incomplete MFA session.
set request.jwt.claim.sub = '00000000-0000-4000-8000-000000000004';
set role authenticated;
do $$ begin
  assert not exists (select from public.react_mentor_plan_events);
  assert not public.devatlas_claim_plan_event('00000000-0000-4000-8000-000000000006');
end $$;
reset role;
set request.jwt.claim.sub = '00000000-0000-4000-8000-000000000005';
update auth.users set banned_until = now() + interval '1 hour' where id=auth.uid();
set role authenticated;
do $$ begin
  assert not exists (select from public.react_mentor_plan_events);
  assert not exists (select from public.react_mentor_effective_memberships);
  assert not public.react_mentor_ultra_member();
  assert not public.devatlas_claim_plan_event('00000000-0000-4000-8000-000000000006');
end $$;
reset role;
update auth.users set banned_until = null where id=auth.uid();
insert into auth.mfa_factors(user_id,status) values (auth.uid(),'verified');
set role authenticated;
do $$ begin
  assert not exists (select from public.react_mentor_plan_events);
  assert not public.devatlas_claim_plan_event('00000000-0000-4000-8000-000000000006');
end $$;
set request.jwt.claims = '{"aal":"aal2"}';
do $$ begin
  assert (select count(*)=1 from public.react_mentor_plan_events where seen_at is null);
  assert public.devatlas_claim_plan_event('00000000-0000-4000-8000-000000000006');
  assert not public.devatlas_claim_plan_event('00000000-0000-4000-8000-000000000006');
  assert (select count(*)=1 from public.react_mentor_plan_events where seen_at is not null);
end $$;
reset role;
