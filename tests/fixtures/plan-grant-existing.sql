insert into public.react_mentor_memberships(user_id,tier,expires_at,source,provider,provider_customer_id,provider_subscription_id,provider_status,cancel_at_period_end)
values ('00000000-0000-4000-8000-000000000002','expert',now()+interval '50 days','payment','dodo','fixture-customer','fixture-sub','active',true),
       ('00000000-0000-4000-8000-000000000003','pro',now()+interval '5 days','admin',null,null,null,null,false);
update public.react_mentor_memberships set updated_at = '2026-11-11T11:11:00Z' where source='admin';
