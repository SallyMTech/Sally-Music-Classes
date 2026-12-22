-- Sally Music Classes: central registration system (Supabase Postgres)
-- Security model: RLS on every table. Anon may ONLY (a) read slot availability
-- via get_slot_availability() (no PII) and (b) create a pending hold via
-- create_registration(). All student/payment/progress data is admin-only
-- (profiles.role='admin'), except a signed-in student may read own progress.
create extension if not exists pgcrypto;

create table if not exists public.profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check(role in ('admin','student')),
  created_at timestamptz not null default now());

create table if not exists public.slots(
  id int primary key, weekday int not null default 5 check(weekday=5),
  starts_at time not null, ends_at time not null, check(ends_at>starts_at));
insert into public.slots(id,starts_at,ends_at) values
 (1,'11:45','12:30'),(2,'12:30','13:15'),(3,'13:15','14:00'),
 (4,'14:00','14:45'),(5,'14:45','15:30')
on conflict(id) do update set starts_at=excluded.starts_at,ends_at=excluded.ends_at;

create table if not exists public.students(
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  full_name text not null check(char_length(trim(full_name)) between 2 and 120),
  phone text not null check(phone ~ '^\+?[0-9][0-9 -]{7,17}$'),
  email text check(email is null or email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  notes text check(notes is null or char_length(notes)<=1000),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table if not exists public.registrations(
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete restrict,
  slot_id int not null references public.slots(id),
  start_month date not null check(extract(day from start_month)=1),
  status text not null default 'pending_hold'
    check(status in ('pending_hold','confirmed','cancelled','expired')),
  monthly_price_ils int not null default 450 check(monthly_price_ils=450),
  hold_expires_at timestamptz not null default now()+interval '60 minutes',
  confirmed_at timestamptz, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());

-- THE double-booking guard: at most one held/active assignment per slot, ever,
-- enforced by the database itself (race-safe under concurrent requests).
create table if not exists public.slot_assignments(
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null unique references public.registrations(id) on delete cascade,
  slot_id int not null references public.slots(id),
  status text not null check(status in ('held','active','released')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create unique index if not exists one_live_assignment_per_slot
  on public.slot_assignments(slot_id) where status in ('held','active');

create table if not exists public.payments(
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id) on delete restrict,
  period_month date not null check(extract(day from period_month)=1),
  amount_ils int not null default 450 check(amount_ils>0),
  method text not null default 'bit' check(method='bit'),
  status text not null default 'due' check(status in ('due','received','waived','refunded')),
  received_at timestamptz, marked_by uuid references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(registration_id,period_month));

create table if not exists public.progress_entries(
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  lesson_date date not null default current_date,
  focus text check(focus is null or char_length(focus)<=200),
  notes text not null check(char_length(trim(notes)) between 1 and 4000),
  practice_goal text check(practice_goal is null or char_length(practice_goal)<=1000),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table if not exists public.waitlist(
  id uuid primary key default gen_random_uuid(),
  full_name text not null check(char_length(trim(full_name)) between 2 and 120),
  phone text not null check(phone ~ '^\+?[0-9][0-9 -]{7,17}$'),
  email text check(email is null or email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  preferred_start_month date check(preferred_start_month is null or extract(day from preferred_start_month)=1),
  status text not null default 'waiting' check(status in ('waiting','offered','joined','removed')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists waitlist_order_idx on public.waitlist(created_at) where status='waiting';

create table if not exists public.audit_log(
  id bigint generated always as identity primary key,
  actor uuid, action text not null, entity text not null, entity_id text,
  detail jsonb not null default '{}'::jsonb, created_at timestamptz not null default now());

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role='admin') $$;

create or replace function public.expire_stale_holds() returns void
language plpgsql security definer set search_path=public as $$
begin
 update public.slot_assignments a set status='released',updated_at=now()
  from public.registrations r where a.registration_id=r.id
   and a.status='held' and r.status='pending_hold' and r.hold_expires_at<=now();
 update public.registrations set status='expired',updated_at=now()
  where status='pending_hold' and hold_expires_at<=now();
end $$;

-- Public availability: ONLY the earliest two bookable slots (contiguous filling
-- from 11:45, no gaps). Students never see the full Friday table or any PII.
-- Rule: first_gap = earliest unoccupied slot; bookable = unoccupied slots
-- with id <= first_gap+1. If the 2nd visible slot is taken while the 1st is
-- free, no third slot opens -- only the gap remains bookable.
create or replace function public.get_slot_availability()
returns table(slot_id int,starts_at time,ends_at time,available boolean,waitlist_open boolean)
language plpgsql security definer set search_path=public as $$
declare v_first_gap int;
begin
 perform public.expire_stale_holds();
 select min(s.id) into v_first_gap from public.slots s
  where not exists(select 1 from public.slot_assignments a
                   where a.slot_id=s.id and a.status in ('held','active'));
 if v_first_gap is null then
   return query select null::int,null::time,null::time,false,true; return;
 end if;
 return query select s.id,s.starts_at,s.ends_at,true,false
  from public.slots s
  where s.id<=v_first_gap+1
    and not exists(select 1 from public.slot_assignments a
                   where a.slot_id=s.id and a.status in ('held','active'))
  order by s.id;
end $$;

-- Public registration: creates student + pending hold atomically.
-- The slot row lock + unique partial index make double booking impossible:
-- the loser of a race gets 'slot_unavailable' and NO payment step is shown.
create or replace function public.create_registration(
  p_full_name text,p_phone text,p_email text,p_slot_id int,p_start_month date)
returns table(registration_id uuid,status text,hold_expires_at timestamptz)
language plpgsql security definer set search_path=public as $$
declare v_student uuid; v_reg uuid; v_exp timestamptz:=now()+interval '60 minutes';
begin
 if char_length(trim(coalesce(p_full_name,'')))<2 then raise exception 'invalid_name'; end if;
 if coalesce(p_phone,'') !~ '^\+?[0-9][0-9 -]{7,17}$' then raise exception 'invalid_phone'; end if;
 if p_email is not null and p_email<>'' and p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
   then raise exception 'invalid_email'; end if;
 if extract(day from p_start_month)<>1 or p_start_month < date_trunc('month',current_date)::date
   then raise exception 'invalid_start_month'; end if;
 perform public.expire_stale_holds();
 perform 1 from public.slots where id=p_slot_id for update;
 if not found then raise exception 'invalid_slot'; end if;
 if exists(select 1 from public.slot_assignments
           where slot_id=p_slot_id and status in ('held','active'))
   then raise exception 'slot_unavailable'; end if;
 -- Contiguous-filling enforcement in DB (not just UI): reject any slot beyond
 -- first_gap+1, so concurrent/direct API calls cannot create gaps or bypass.
 declare v_first_gap int;
 begin
   select min(s.id) into v_first_gap from public.slots s
    where not exists(select 1 from public.slot_assignments a
                     where a.slot_id=s.id and a.status in ('held','active'));
   if v_first_gap is null then raise exception 'waitlist_only'; end if;
   if p_slot_id>v_first_gap+1 then raise exception 'slot_not_open_yet'; end if;
 end;
 insert into public.students(full_name,phone,email)
   values(trim(p_full_name),trim(p_phone),nullif(trim(coalesce(p_email,'')),''))
   returning id into v_student;
 insert into public.registrations(student_id,slot_id,start_month,hold_expires_at)
   values(v_student,p_slot_id,p_start_month,v_exp) returning id into v_reg;
 begin
   insert into public.slot_assignments(registration_id,slot_id,status)
     values(v_reg,p_slot_id,'held');
 exception when unique_violation then raise exception 'slot_unavailable'; end;
 insert into public.audit_log(action,entity,entity_id)
   values('registration_hold_created','registration',v_reg::text);
 return query select v_reg,'pending_hold'::text,v_exp;
end $$;

-- Waitlist: only when all five slots are held/active. No Bit payment is
-- requested for waitlist entries. Ordered by created_at for Sally.
create or replace function public.join_waitlist(
  p_full_name text,p_phone text,p_email text,p_start_month date)
returns table(waitlist_id uuid,"position" bigint)
language plpgsql security definer set search_path=public as $$
declare v_id uuid;
begin
 if char_length(trim(coalesce(p_full_name,'')))<2 then raise exception 'invalid_name'; end if;
 if coalesce(p_phone,'') !~ '^\+?[0-9][0-9 -]{7,17}$' then raise exception 'invalid_phone'; end if;
 perform public.expire_stale_holds();
 if exists(select 1 from public.slots s where not exists(
     select 1 from public.slot_assignments a
      where a.slot_id=s.id and a.status in ('held','active')))
   then raise exception 'slots_still_available'; end if;
 insert into public.waitlist(full_name,phone,email,preferred_start_month)
  values(trim(p_full_name),trim(p_phone),nullif(trim(coalesce(p_email,'')),''),p_start_month)
  returning id into v_id;
 insert into public.audit_log(action,entity,entity_id)
  values('waitlist_joined','waitlist',v_id::text);
 return query select v_id,(select count(*) from public.waitlist
   where status='waiting' and created_at<=(select created_at from public.waitlist where id=v_id));
end $$;

create or replace function public.admin_confirm_registration(p_registration_id uuid)
returns void language plpgsql security definer set search_path=public as $$
declare v_start date;
begin
 if not public.is_admin() then raise exception 'forbidden'; end if;
 perform public.expire_stale_holds();
 update public.registrations set status='confirmed',confirmed_at=now(),updated_at=now()
  where id=p_registration_id and status='pending_hold' returning start_month into v_start;
 if not found then raise exception 'invalid_transition'; end if;
 update public.slot_assignments set status='active',updated_at=now()
  where registration_id=p_registration_id and status='held';
 insert into public.payments(registration_id,period_month)
  values(p_registration_id,v_start) on conflict do nothing;
 insert into public.audit_log(actor,action,entity,entity_id)
  values(auth.uid(),'registration_confirmed','registration',p_registration_id::text);
end $$;

create or replace function public.admin_cancel_registration(p_registration_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
 if not public.is_admin() then raise exception 'forbidden'; end if;
 update public.registrations set status='cancelled',updated_at=now()
  where id=p_registration_id and status in ('pending_hold','confirmed');
 if not found then raise exception 'invalid_transition'; end if;
 update public.slot_assignments set status='released',updated_at=now()
  where registration_id=p_registration_id and status in ('held','active');
 insert into public.audit_log(actor,action,entity,entity_id)
  values(auth.uid(),'registration_cancelled','registration',p_registration_id::text);
end $$;

create or replace function public.admin_mark_payment_received(p_payment_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
 if not public.is_admin() then raise exception 'forbidden'; end if;
 update public.payments set status='received',received_at=now(),
   marked_by=auth.uid(),updated_at=now()
  where id=p_payment_id and status='due';
 if not found then raise exception 'invalid_transition'; end if;
 insert into public.audit_log(actor,action,entity,entity_id)
  values(auth.uid(),'payment_received','payment',p_payment_id::text);
end $$;

-- Row Level Security -------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.slots enable row level security;
alter table public.students enable row level security;
alter table public.registrations enable row level security;
alter table public.slot_assignments enable row level security;
alter table public.payments enable row level security;
alter table public.progress_entries enable row level security;
alter table public.waitlist enable row level security;
alter table public.audit_log enable row level security;

create policy admin_all_profiles on public.profiles for all
  using(public.is_admin()) with check(public.is_admin());
create policy own_profile_read on public.profiles for select using(id=auth.uid());
create policy public_read_slots on public.slots for select using(true);
create policy admin_all_students on public.students for all
  using(public.is_admin()) with check(public.is_admin());
create policy admin_all_registrations on public.registrations for all
  using(public.is_admin()) with check(public.is_admin());
create policy admin_all_assignments on public.slot_assignments for all
  using(public.is_admin()) with check(public.is_admin());
create policy admin_all_payments on public.payments for all
  using(public.is_admin()) with check(public.is_admin());
create policy admin_all_progress on public.progress_entries for all
  using(public.is_admin()) with check(public.is_admin());
create policy student_own_progress_read on public.progress_entries for select
  using(exists(select 1 from public.students s
               where s.id=student_id and s.auth_user_id=auth.uid()));
create policy admin_all_waitlist on public.waitlist for all
  using(public.is_admin()) with check(public.is_admin());
create policy admin_read_audit on public.audit_log for select using(public.is_admin());

revoke all on all tables in schema public from anon,authenticated;
grant select on public.slots to anon,authenticated;
grant select,insert,update,delete on public.profiles,public.students,
  public.registrations,public.slot_assignments,public.payments,
  public.progress_entries,public.waitlist to authenticated; -- still gated by RLS above
grant select on public.audit_log to authenticated;
revoke all on function public.expire_stale_holds() from public,anon,authenticated;
grant execute on function public.get_slot_availability() to anon,authenticated;
grant execute on function public.create_registration(text,text,text,int,date) to anon,authenticated;
grant execute on function public.join_waitlist(text,text,text,date) to anon,authenticated;
grant execute on function public.admin_confirm_registration(uuid) to authenticated;
grant execute on function public.admin_cancel_registration(uuid) to authenticated;
grant execute on function public.admin_mark_payment_received(uuid) to authenticated;
grant execute on function public.is_admin() to anon,authenticated;
