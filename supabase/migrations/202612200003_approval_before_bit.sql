-- Sally Music Classes: approval BEFORE Bit payment (2026-12-20)
-- Sally confirmed ChatGPT's Issue #2 idea: student registers + agrees to the
-- annual terms -> slot held as pending_approval -> SALLY APPROVES in admin ->
-- only then is Bit shown/enabled -> Sally confirms Bit receipt -> confirmed.
-- Run after 202612200001 and 202612200002.
--
-- Hold-expiry policy (decision documented for Sally/ChatGPT review):
--   pending_approval:        48 hours for Sally to approve/reject.
--   approved_pending_payment: 24 hours after approval to pay via Bit.
--   Expiry in either stage releases the slot (contiguous visibility then
--   re-opens the earliest gap first). No Bit step exists before approval:
--   enforced in UI, js/logic.mjs canShowBit(), and here in the DB
--   (get_registration_status returns bit_allowed=false until approved, and
--   mark_payment_submitted raises 'not_approved' before approval).
--
-- Student status access: create_registration returns a one-time-shown random
-- status token; only its SHA-256 hash is stored. The status RPC requires
-- registration_id + token and returns NO name/phone/email (no PII leak).

create extension if not exists pgcrypto;

alter table public.registrations
  add column if not exists approved_at timestamptz,
  add column if not exists approved_by uuid references auth.users(id),
  add column if not exists rejected_at timestamptz,
  add column if not exists payment_expires_at timestamptz,
  add column if not exists payment_submitted_at timestamptz,
  add column if not exists status_token_hash text;

-- Widen the status check to the approval flow (drop whatever check exists
-- on status, then add the new one). Legacy pending_hold rows become
-- pending_approval with a fresh 48h approval window.
do $$
declare c record;
begin
  for c in select conname from pg_constraint
    where conrelid='public.registrations'::regclass and contype='c'
      and pg_get_constraintdef(oid) like '%status%'
  loop
    execute format('alter table public.registrations drop constraint %I', c.conname);
  end loop;
end $$;
update public.registrations
   set status='pending_approval', hold_expires_at=now()+interval '48 hours',
       updated_at=now()
 where status='pending_hold';
alter table public.registrations
  alter column status set default 'pending_approval',
  alter column hold_expires_at set default now()+interval '48 hours',
  add constraint registrations_status_check check(status in
    ('pending_approval','approved_pending_payment','confirmed',
     'rejected','cancelled','expired'));

-- Expiry, race-safe: both stages expire and release the slot assignment.
-- Called at the top of availability/registration/admin RPCs (lazy expiry),
-- so a freed gap immediately becomes the earliest bookable slot again.
create or replace function public.expire_stale_holds() returns void
language plpgsql security definer set search_path=public as $$
begin
 update public.slot_assignments a set status='released',updated_at=now()
  from public.registrations r where a.registration_id=r.id
   and a.status='held'
   and ((r.status='pending_approval' and r.hold_expires_at<=now())
     or (r.status='approved_pending_payment'
         and coalesce(r.payment_expires_at,r.hold_expires_at)<=now()));
 insert into public.audit_log(action,entity,entity_id,detail)
  select 'registration_expired','registration',r.id::text,
         jsonb_build_object('from_status',r.status)
    from public.registrations r
   where (r.status='pending_approval' and r.hold_expires_at<=now())
      or (r.status='approved_pending_payment'
          and coalesce(r.payment_expires_at,r.hold_expires_at)<=now());
 update public.registrations set status='expired',updated_at=now()
  where (status='pending_approval' and hold_expires_at<=now())
     or (status='approved_pending_payment'
         and coalesce(payment_expires_at,hold_expires_at)<=now());
end $$;
revoke all on function public.expire_stale_holds() from public,anon,authenticated;

-- Registration now creates a pending_approval hold (48h) and returns the
-- status token ONCE. Terms agreement still enforced first; earliest-two
-- contiguous filling + double-booking guards unchanged.
drop function if exists public.create_registration(text,text,text,int,date,boolean,text);
create or replace function public.create_registration(
  p_full_name text,p_phone text,p_email text,p_slot_id int,p_start_month date,
  p_terms_agreed boolean,p_terms_version text)
returns table(registration_id uuid,status text,hold_expires_at timestamptz,
              terms_agreed_at timestamptz,terms_version text,
              registration_term text,status_token text,bit_allowed boolean)
language plpgsql security definer set search_path=public as $$
declare v_student uuid; v_reg uuid;
        v_exp timestamptz:=now()+interval '48 hours';
        v_agreed timestamptz:=now();
        v_token text:=encode(gen_random_bytes(32),'hex');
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
 insert into public.registrations(student_id,slot_id,start_month,status,
   hold_expires_at,registration_term,terms_agreed_at,terms_version,
   terms_sha256,status_token_hash)
   values(v_student,p_slot_id,p_start_month,'pending_approval',v_exp,'annual',
     v_agreed,p_terms_version,
     '02b2f3530402720db20284a38c3b8fbfa639f0d2a5a6348e478b2be6b09edd35',
     encode(digest(v_token,'sha256'),'hex'))
   returning id into v_reg;
 begin
   insert into public.slot_assignments(registration_id,slot_id,status)
     values(v_reg,p_slot_id,'held');
 exception when unique_violation then raise exception 'slot_unavailable'; end;
 insert into public.audit_log(action,entity,entity_id,detail)
   values('registration_pending_approval','registration',v_reg::text,
     jsonb_build_object('terms_version',p_terms_version,
       'terms_agreed_at',v_agreed,'registration_term','annual',
       'approval_deadline',v_exp));
 -- bit_allowed is ALWAYS false here: Sally must approve first.
 return query select v_reg,'pending_approval'::text,v_exp,v_agreed,
   p_terms_version,'annual'::text,v_token,false;
end $$;
grant execute on function
  public.create_registration(text,text,text,int,date,boolean,text)
  to anon,authenticated;

-- Student status lookup by id + token. No PII. bit_allowed only when
-- approved and inside the 24h payment window (or already confirmed).
create or replace function public.get_registration_status(
  p_registration_id uuid,p_status_token text)
returns table(registration_id uuid,status text,slot_id int,
  starts_at time,ends_at time,start_month date,monthly_price_ils int,
  hold_expires_at timestamptz,payment_expires_at timestamptz,
  approved_at timestamptz,payment_submitted_at timestamptz,bit_allowed boolean)
language plpgsql security definer set search_path=public as $$
begin
 perform public.expire_stale_holds();
 return query
  select r.id,r.status,r.slot_id,s.starts_at,s.ends_at,r.start_month,
         r.monthly_price_ils,r.hold_expires_at,r.payment_expires_at,
         r.approved_at,r.payment_submitted_at,
         (r.status='confirmed'
          or (r.status='approved_pending_payment'
              and r.payment_expires_at>now()))
    from public.registrations r join public.slots s on s.id=r.slot_id
   where r.id=p_registration_id
     and r.status_token_hash is not null
     and r.status_token_hash=encode(digest(coalesce(p_status_token,''),'sha256'),'hex');
 if not found then raise exception 'registration_not_found'; end if;
end $$;
grant execute on function public.get_registration_status(uuid,text)
  to anon,authenticated;

-- Student taps "I paid via Bit" AFTER approval. Impossible before approval.
create or replace function public.mark_payment_submitted(
  p_registration_id uuid,p_status_token text)
returns table(status text,payment_submitted_at timestamptz)
language plpgsql security definer set search_path=public as $$
declare v_status text; v_at timestamptz:=now();
begin
 perform public.expire_stale_holds();
 select r.status into v_status from public.registrations r
  where r.id=p_registration_id and r.status_token_hash is not null
    and r.status_token_hash=encode(digest(coalesce(p_status_token,''),'sha256'),'hex')
  for update;
 if not found then raise exception 'registration_not_found'; end if;
 if v_status<>'approved_pending_payment' then raise exception 'not_approved'; end if;
 update public.registrations
    set payment_submitted_at=coalesce(payment_submitted_at,v_at),updated_at=now()
  where id=p_registration_id
  returning registrations.status,registrations.payment_submitted_at
  into v_status,v_at;
 insert into public.audit_log(action,entity,entity_id)
  values('payment_submitted','registration',p_registration_id::text);
 return query select v_status,v_at;
end $$;
grant execute on function public.mark_payment_submitted(uuid,text)
  to anon,authenticated;

-- Admin: approve -> 24h payment window opens; Bit becomes allowed.
create or replace function public.admin_approve_registration(p_registration_id uuid)
returns table(status text,payment_expires_at timestamptz)
language plpgsql security definer set search_path=public as $$
declare v_exp timestamptz:=now()+interval '24 hours';
begin
 if not public.is_admin() then raise exception 'forbidden'; end if;
 perform public.expire_stale_holds();
 update public.registrations
    set status='approved_pending_payment',approved_at=now(),
        approved_by=auth.uid(),payment_expires_at=v_exp,updated_at=now()
  where id=p_registration_id and status='pending_approval';
 if not found then raise exception 'invalid_transition'; end if;
 insert into public.audit_log(actor,action,entity,entity_id,detail)
  values(auth.uid(),'registration_approved','registration',
         p_registration_id::text,jsonb_build_object('payment_deadline',v_exp));
 return query select 'approved_pending_payment'::text,v_exp;
end $$;
grant execute on function public.admin_approve_registration(uuid) to authenticated;

-- Admin: reject -> slot released immediately, no Bit ever shown.
create or replace function public.admin_reject_registration(p_registration_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
 if not public.is_admin() then raise exception 'forbidden'; end if;
 perform public.expire_stale_holds();
 update public.registrations
    set status='rejected',rejected_at=now(),updated_at=now()
  where id=p_registration_id and status='pending_approval';
 if not found then raise exception 'invalid_transition'; end if;
 update public.slot_assignments set status='released',updated_at=now()
  where registration_id=p_registration_id and status='held';
 insert into public.audit_log(actor,action,entity,entity_id)
  values(auth.uid(),'registration_rejected','registration',p_registration_id::text);
end $$;
grant execute on function public.admin_reject_registration(uuid) to authenticated;

-- Admin: confirm Bit receipt. Only from approved_pending_payment (so a
-- registration can never be confirmed/paid without Sally's approval first).
-- First payment record: period_month = chosen start month, ₪450, received.
create or replace function public.admin_confirm_registration(p_registration_id uuid)
returns void language plpgsql security definer set search_path=public as $$
declare v_start date;
begin
 if not public.is_admin() then raise exception 'forbidden'; end if;
 perform public.expire_stale_holds();
 update public.registrations
    set status='confirmed',confirmed_at=now(),updated_at=now()
  where id=p_registration_id and status='approved_pending_payment'
  returning start_month into v_start;
 if not found then raise exception 'invalid_transition'; end if;
 update public.slot_assignments set status='active',updated_at=now()
  where registration_id=p_registration_id and status='held';
 insert into public.payments(registration_id,period_month,amount_ils,method,
   status,received_at,marked_by)
  values(p_registration_id,v_start,450,'bit','received',now(),auth.uid())
  on conflict(registration_id,period_month) do update
    set status='received',received_at=now(),marked_by=auth.uid(),updated_at=now();
 insert into public.audit_log(actor,action,entity,entity_id)
  values(auth.uid(),'registration_confirmed_bit_received','registration',
         p_registration_id::text);
end $$;
grant execute on function public.admin_confirm_registration(uuid) to authenticated;

-- Admin cancel covers every live stage and releases the slot.
create or replace function public.admin_cancel_registration(p_registration_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
 if not public.is_admin() then raise exception 'forbidden'; end if;
 update public.registrations set status='cancelled',updated_at=now()
  where id=p_registration_id
    and status in ('pending_approval','approved_pending_payment','confirmed');
 if not found then raise exception 'invalid_transition'; end if;
 update public.slot_assignments set status='released',updated_at=now()
  where registration_id=p_registration_id and status in ('held','active');
 insert into public.audit_log(actor,action,entity,entity_id)
  values(auth.uid(),'registration_cancelled','registration',p_registration_id::text);
end $$;
grant execute on function public.admin_cancel_registration(uuid) to authenticated;
