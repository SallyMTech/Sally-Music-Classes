-- Sally Music Classes: annual-registration terms agreement (2026-12-20)
-- Sally's instruction: her terms/registration PDF is on the website and a
-- student MUST agree to it in order to register; registration is ANNUAL.
-- Run after 202612200001_registration_system.sql. Idempotent: safe to run
-- after either the original 001 or the updated 001 (which already includes
-- these columns/RPC signatures).
--
-- Terms document: assets/Sally_Music_Classes.pdf
--   version: sally-music-terms-2023-2024-v1
--   sha256:  02b2f3530402720db20284a38c3b8fbfa639f0d2a5a6348e478b2be6b09edd35
-- NOTE: the PDF text names school year 2023-2024; published as Sally
-- instructed, flagged in COLLABORATION.md open questions for update.

alter table public.registrations
  add column if not exists registration_term text not null default 'annual'
    check(registration_term='annual'),
  add column if not exists terms_agreed_at timestamptz,
  add column if not exists terms_version text,
  add column if not exists terms_sha256 text;
alter table public.waitlist
  add column if not exists terms_agreed_at timestamptz,
  add column if not exists terms_version text,
  add column if not exists terms_sha256 text;

-- Drop the pre-terms RPC signatures so agreement cannot be bypassed by
-- calling the old function shape.
drop function if exists public.create_registration(text,text,text,int,date);
drop function if exists public.join_waitlist(text,text,text,date);

-- Public registration: terms agreement is enforced HERE, in the DB, before
-- any hold is created -- so no hold and no Bit step without agreement.
-- Earliest-two contiguous filling + double-booking guards unchanged.
create or replace function public.create_registration(
  p_full_name text,p_phone text,p_email text,p_slot_id int,p_start_month date,
  p_terms_agreed boolean,p_terms_version text)
returns table(registration_id uuid,status text,hold_expires_at timestamptz,
              terms_agreed_at timestamptz,terms_version text,registration_term text)
language plpgsql security definer set search_path=public as $$
declare v_student uuid; v_reg uuid; v_exp timestamptz:=now()+interval '60 minutes';
        v_agreed timestamptz:=now();
begin
 if p_terms_agreed is distinct from true
    or p_terms_version is distinct from 'sally-music-terms-2023-2024-v1'
   then raise exception 'terms_not_agreed'; end if;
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
 insert into public.registrations(student_id,slot_id,start_month,hold_expires_at,
   registration_term,terms_agreed_at,terms_version,terms_sha256)
   values(v_student,p_slot_id,p_start_month,v_exp,'annual',v_agreed,
     p_terms_version,
     '02b2f3530402720db20284a38c3b8fbfa639f0d2a5a6348e478b2be6b09edd35')
   returning id into v_reg;
 begin
   insert into public.slot_assignments(registration_id,slot_id,status)
     values(v_reg,p_slot_id,'held');
 exception when unique_violation then raise exception 'slot_unavailable'; end;
 insert into public.audit_log(action,entity,entity_id,detail)
   values('registration_hold_created','registration',v_reg::text,
     jsonb_build_object('terms_version',p_terms_version,
                        'terms_agreed_at',v_agreed,'registration_term','annual'));
 return query select v_reg,'pending_hold'::text,v_exp,v_agreed,p_terms_version,'annual'::text;
end $$;

-- Waitlist: agreement is required here too (documented choice): the waitlist
-- is the entry point to the same annual registration, so Sally can offer a
-- freed slot to someone who has already accepted the terms. Still no Bit
-- payment is requested for waitlist entries.
create or replace function public.join_waitlist(
  p_full_name text,p_phone text,p_email text,p_start_month date,
  p_terms_agreed boolean,p_terms_version text)
returns table(waitlist_id uuid,"position" bigint,terms_agreed_at timestamptz)
language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_agreed timestamptz:=now();
begin
 if p_terms_agreed is distinct from true
    or p_terms_version is distinct from 'sally-music-terms-2023-2024-v1'
   then raise exception 'terms_not_agreed'; end if;
 if char_length(trim(coalesce(p_full_name,'')))<2 then raise exception 'invalid_name'; end if;
 if coalesce(p_phone,'') !~ '^\+?[0-9][0-9 -]{7,17}$' then raise exception 'invalid_phone'; end if;
 perform public.expire_stale_holds();
 if exists(select 1 from public.slots s where not exists(
     select 1 from public.slot_assignments a
      where a.slot_id=s.id and a.status in ('held','active')))
   then raise exception 'slots_still_available'; end if;
 insert into public.waitlist(full_name,phone,email,preferred_start_month,
   terms_agreed_at,terms_version,terms_sha256)
  values(trim(p_full_name),trim(p_phone),nullif(trim(coalesce(p_email,'')),''),p_start_month,
    v_agreed,p_terms_version,
    '02b2f3530402720db20284a38c3b8fbfa639f0d2a5a6348e478b2be6b09edd35')
  returning id into v_id;
 insert into public.audit_log(action,entity,entity_id,detail)
  values('waitlist_joined','waitlist',v_id::text,
    jsonb_build_object('terms_version',p_terms_version,'terms_agreed_at',v_agreed));
 return query select v_id,(select count(*) from public.waitlist
   where status='waiting' and created_at<=(select created_at from public.waitlist where id=v_id)),
   v_agreed;
end $$;

grant execute on function public.create_registration(text,text,text,int,date,boolean,text)
  to anon,authenticated;
grant execute on function public.join_waitlist(text,text,text,date,boolean,text)
  to anon,authenticated;
