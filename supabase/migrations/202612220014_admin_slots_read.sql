-- 014: admin dashboard "permission denied for table slots" (live, 2026-12-22).
-- Migration 005 revoked ALL access to public.slots from anon+authenticated
-- and dropped the public-read policy, so the full Friday timetable is only
-- exposed via get_slot_availability() (earliest-two rule). But admin.html
-- (js/admin.js load()) embeds slots(starts_at,ends_at) in its registrations
-- query, so Sally's logged-in admin dashboard failed to load any rows.
-- Fix: authenticated may SELECT slots, gated by an admin-only RLS policy.
-- Anon stays fully revoked; a signed-in non-admin sees zero rows (RLS),
-- so the timetable is still not readable by students/public. Idempotent.

alter table public.slots enable row level security;

drop policy if exists public_read_slots on public.slots;
drop policy if exists admin_read_slots on public.slots;
create policy admin_read_slots on public.slots
  for select to authenticated
  using (public.is_admin());

revoke all on public.slots from public, anon;
grant select on public.slots to authenticated;
