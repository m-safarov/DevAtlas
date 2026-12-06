begin;

-- A passed lesson is counted once regardless of retakes or concurrent submissions.
-- Invoker security preserves the assessment ledger's per-learner and MFA policies.
create view public.react_mentor_checkpoint_credits
  with (security_invoker = true) as
  select distinct user_id, course_id, lesson_id
    from public.react_mentor_assessment_attempts
    where mastered;

revoke all on public.react_mentor_checkpoint_credits from public, anon, authenticated;
grant select on public.react_mentor_checkpoint_credits to authenticated, service_role;

commit;
