-- An owner without an admin role, learner A with paid Ultra, a separate learner B.
do $$
declare
  owner_id uuid := '00000000-0000-4000-8000-000000000001';
  a uuid := '00000000-0000-4000-8000-000000000002';
  b uuid := '00000000-0000-4000-8000-000000000003';
  request_a uuid := gen_random_uuid();
  request_b uuid := gen_random_uuid();
  prior_revision uuid;
  provider_before jsonb;
begin
  select to_jsonb(p) into provider_before from public.react_mentor_memberships p where user_id=a;
  assert provider_before->>'provider_subscription_id'='fixture-sub';
  select revision into prior_revision from public.react_mentor_plan_grants where user_id=b;
  assert prior_revision is not null, 'historical manual plan was lost';
  assert (select updated_at = '2026-11-11T11:11:00Z' from public.react_mentor_plan_grants where user_id=b);
  assert public.devatlas_change_plan_grant(request_a,owner_id,a,'grant','pro',30,null)='applied';
  assert public.devatlas_change_plan_grant(request_a,owner_id,a,'grant','pro',30,null)='applied';
  assert public.devatlas_change_plan_grant(request_a,owner_id,a,'grant','expert',30,null)='request_conflict';
  assert public.devatlas_change_plan_grant(gen_random_uuid(),owner_id,a,'grant','expert',30,null)='stale_grant';
  assert (select tier='expert' and source='payment' and grant_tier='pro' from public.react_mentor_effective_memberships where user_id=a);
  assert (select count(*)=1 from public.react_mentor_plan_events where user_id=a);
  assert (select old_tier='expert' and new_tier='expert' from public.react_mentor_plan_events where user_id=a);
  assert (select count(*)=1 from public.react_mentor_admin_audit where target_id=a);
  assert (select to_jsonb(p)=provider_before from public.react_mentor_memberships p where user_id=a);
  assert public.devatlas_change_plan_grant(request_b,owner_id,b,'grant','expert',30,prior_revision)='applied';
  assert (select new_tier='expert' and old_tier='pro' from public.react_mentor_plan_events where user_id=b);
  -- A cancellation webhook during a grant changes only the paid source.
  assert public.react_mentor_apply_payment_event('fixture-cancel','subscription.cancelled',now(),a,false,
    null,now()-interval '1 second','fixture-customer','fixture-sub','cancelled',true)='applied';
  assert (select tier='pro' and source='admin' from public.react_mentor_effective_memberships where user_id=a);
  assert public.react_mentor_apply_payment_event('fixture-cancel','subscription.cancelled',now(),a,false,
    null,now()-interval '1 second','fixture-customer','fixture-sub','cancelled',true)='duplicate';
  assert public.devatlas_change_plan_grant(gen_random_uuid(),owner_id,a,'revoke',null,null,request_a)='applied';
  assert not exists(select from public.react_mentor_effective_memberships where user_id=a and expires_at>now());
  -- A fresh provider term survives the expiry of a stronger manual grant.
  assert public.react_mentor_apply_payment_event('fixture-renew','subscription.renewed',now(),a,true,
    'pro',now()+interval '90 days','fixture-customer','fixture-sub','active',false)='applied';
  assert public.devatlas_change_plan_grant(gen_random_uuid(),owner_id,a,'grant','expert',3,null)='applied';
  update public.react_mentor_plan_grants set expires_at=now()-interval '1 second' where user_id=a;
  assert (select tier='pro' and source='payment' from public.react_mentor_effective_memberships where user_id=a);
  assert public.devatlas_change_plan_grant(gen_random_uuid(),b,a,'grant','expert',30,null)='admin_required';
end $$;
set role authenticated;
set request.jwt.claim.sub='00000000-0000-4000-8000-000000000003';
do $$ declare event_id uuid; begin
  assert (select count(*)=1 from public.react_mentor_plan_events);
  assert (select count(*)=1 from public.react_mentor_effective_memberships);
  select id into event_id from public.react_mentor_plan_events;
  assert public.devatlas_claim_plan_event(event_id);
  assert not public.devatlas_claim_plan_event(event_id);
  assert public.react_mentor_ultra_member();
  assert not has_function_privilege(current_user,'public.devatlas_change_plan_grant(uuid,uuid,uuid,text,text,integer,uuid)','EXECUTE');
end $$;
reset role;
-- Prove rollback when the recipient event cannot be committed after updating the grant and audit.
alter table public.react_mentor_plan_events add constraint test_fail_event check (action <> 'extend') not valid;
do $$ declare prev public.react_mentor_plan_grants; attempt uuid := gen_random_uuid(); begin
  select * into prev from public.react_mentor_plan_grants where user_id='00000000-0000-4000-8000-000000000003';
  begin
    perform public.devatlas_change_plan_grant(attempt,'00000000-0000-4000-8000-000000000001',
      prev.user_id,'extend',null,5,prev.revision);
    raise exception 'expected event insert to fail';
  exception when check_violation then null;
  end;
  assert not exists(select from public.react_mentor_admin_audit where id=attempt);
  assert (select revision=prev.revision and expires_at=prev.expires_at from public.react_mentor_plan_grants where user_id=prev.user_id);
end $$;
alter table public.react_mentor_plan_events drop constraint test_fail_event;
