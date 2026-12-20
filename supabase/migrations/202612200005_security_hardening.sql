-- 005: security hardening from ChatGPT audit (Issue #2, 2026-12-20).
-- (1) Full slot timetable must not be readable via direct API: availability
--     is exposed only through get_slot_availability() (earliest-two rule).
-- (2) Student own-progress read must work under RLS without exposing other
--     students: narrowly scoped SECURITY DEFINER helper + own-row policy.
-- (3) Explicitly revoke PUBLIC execute on every security-definer RPC, then
--     grant only the intended roles. No schema-wide revokes.

drop policy if exists public_read_slots on public.slots;
revoke all on public.slots from anon, authenticated;

create or replace function public.current_student_id()
returns uuid
language sql stable security definer set search_path = public
as $$
  select id from public.students where auth_user_id = auth.uid() limit 1
$$;

drop policy if exists student_own_progress_read on public.progress_entries;
create policy student_own_progress_read on public.progress_entries
  for select using (student_id = public.current_student_id());

create policy student_own_row_read on public.students
  for select using (auth_user_id = auth.uid());

-- RPC execute hardening: revoke PUBLIC, grant intended roles only.
revoke all on function public.is_admin() from public;
revoke all on function public.current_student_id() from public;
revoke all on function public.expire_stale_holds() from public, anon, authenticated;
revoke all on function public.get_slot_availability() from public;
revoke all on function public.create_registration(text,text,text,int,date,boolean,text) from public;
revoke all on function public.join_waitlist(text,text,text,date,boolean,text) from public;
revoke all on function public.get_registration_status(uuid,text) from public;
revoke all on function public.mark_payment_submitted(uuid,text) from public;
revoke all on function public.admin_approve_registration(uuid) from public, anon;
revoke all on function public.admin_reject_registration(uuid) from public, anon;
revoke all on function public.admin_confirm_registration(uuid) from public, anon;
revoke all on function public.admin_cancel_registration(uuid) from public, anon;
revoke all on function public.admin_mark_payment_received(uuid) from public, anon;
revoke all on function public.award_game_answer(text,text,text,boolean) from public, anon;

grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.current_student_id() to authenticated;
grant execute on function public.get_slot_availability() to anon, authenticated;
grant execute on function public.create_registration(text,text,text,int,date,boolean,text)
  to anon, authenticated;
grant execute on function public.join_waitlist(text,text,text,date,boolean,text)
  to anon, authenticated;
grant execute on function public.get_registration_status(uuid,text) to anon, authenticated;
grant execute on function public.mark_payment_submitted(uuid,text) to anon, authenticated;
grant execute on function public.admin_approve_registration(uuid) to authenticated;
grant execute on function public.admin_reject_registration(uuid) to authenticated;
grant execute on function public.admin_confirm_registration(uuid) to authenticated;
grant execute on function public.admin_cancel_registration(uuid) to authenticated;
grant execute on function public.admin_mark_payment_received(uuid) to authenticated;
grant execute on function public.award_game_answer(text,text,text,boolean) to authenticated;

-- Duplicate-submission guard: one live registration per student per start month.
create unique index if not exists one_live_registration_per_student_month
  on public.registrations (student_id, start_month)
  where status in ('pending_approval','approved_pending_payment','confirmed');
