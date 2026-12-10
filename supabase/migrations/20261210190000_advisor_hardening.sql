-- Supabase advisor findings, 10 Dec 2026 (security + performance).
-- Review before applying: run on DevAtlas Preview first, then production.

-- 1. Security: rls_auto_enable() is a SECURITY DEFINER event-trigger helper that the
--    Supabase dashboard created outside these migrations. anon and authenticated could
--    call it through /rest/v1/rpc/rls_auto_enable. Event triggers do not need these grants.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;

-- 2. Performance: evaluate auth.uid() once per query instead of once per row.
drop policy if exists "local_pay_own_read" on public.devatlas_local_payment_requests;
create policy "local_pay_own_read"
  on public.devatlas_local_payment_requests
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- 3. Performance: cover foreign keys so joins and ON DELETE checks do not scan whole tables.
create index if not exists chat_sessions_workspace_id_idx on public.chat_sessions (workspace_id);
create index if not exists devatlas_arena_scores_user_id_idx on public.devatlas_arena_scores (user_id);
create index if not exists devatlas_local_payment_requests_user_id_idx on public.devatlas_local_payment_requests (user_id);
create index if not exists devatlas_referral_attributions_inviter_id_idx on public.devatlas_referral_attributions (inviter_id);
create index if not exists devatlas_referral_identities_first_account_idx on public.devatlas_referral_identities (first_account);
create index if not exists devatlas_showcase_projects_author_id_idx on public.devatlas_showcase_projects (author_id);
create index if not exists interview_attempts_question_id_idx on public.interview_attempts (question_id);
create index if not exists interview_questions_topic_id_idx on public.interview_questions (topic_id);
create index if not exists practice_attempts_task_id_idx on public.practice_attempts (task_id);
create index if not exists question_attempts_question_id_idx on public.question_attempts (question_id);
create index if not exists react_mentor_ai_user_budget_user_id_idx on public.react_mentor_ai_user_budget (user_id);
create index if not exists react_mentor_memberships_granted_by_idx on public.react_mentor_memberships (granted_by);
create index if not exists react_mentor_notifications_created_by_idx on public.react_mentor_notifications (created_by);
create index if not exists revision_items_topic_id_idx on public.revision_items (topic_id);
create index if not exists study_events_device_id_idx on public.study_events (device_id);
create index if not exists study_events_source_id_idx on public.study_events (source_id);
create index if not exists study_sessions_device_id_idx on public.study_sessions (device_id);
