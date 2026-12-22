-- Sally Music Classes: fix ambiguous "status" in registration RPCs
-- Live probe 2026-12-22 (exact site payload, slot 1, after migration 012):
--   42702 column reference "status" is ambiguous
-- create_registration RETURNS TABLE(status text,...) and its slot check
-- used unqualified `status` against slot_assignments -> PL/pgSQL cannot
-- tell output variable from table column, so every submit failed with the
-- generic student error. (012's jan_jun_2027 term check was real but was
-- masked behind this earlier failure; term value is jan_jun_2027 with
-- underscores everywhere -- no jan-jun mismatch in code/DB.)
-- Same latent ambiguity: admin_approve_registration RETURNS TABLE(status..)
-- with unqualified status in UPDATE ... WHERE, and mark_payment_submitted
-- RETURNS TABLE(status,payment_submitted_at) referencing
-- payment_submitted_at unqualified in UPDATE SET. All qualified below.
-- search_path keeps public,extensions (migration 011 pgcrypto).
-- Idempotent create-or-replace; run after 202612220012.

create or replace function public.create_registration(
  p_full_name text,p_phone text,p_email text,p_slot_id int,p_start_month date,
  p_terms_agreed boolean,p_terms_version text,
  p_typed_agreement text,p_signer_name text,p_signer_id text,
  p_signer_relationship text,p_student_is_minor boolean,
  p_agreement_checkbox boolean,p_agreement_fields jsonb,p_signature_date date,p_signature_png_base64 text,p_signature_strokes int)
returns table(registration_id uuid,status text,hold_expires_at timestamptz,
              terms_agreed_at timestamptz,terms_version text,
              registration_term text,status_token text,bit_allowed boolean)
language plpgsql security definer set search_path=public,extensions as $$
declare v_student uuid; v_reg uuid; v_png bytea; v_months int; v_lessons int;
        v_exp timestamptz:=now()+interval '48 hours';
        v_agreed timestamptz:=now();
        v_token text:=encode(gen_random_bytes(32),'hex');
begin
 v_png:=public.validate_exact_agreement(p_terms_agreed,p_terms_version,
   p_typed_agreement,p_signer_name,p_signer_id,p_signer_relationship,
   p_student_is_minor,p_agreement_checkbox,p_agreement_fields,
   p_signature_date,p_signature_png_base64,p_signature_strokes);
 v_months:=least(6,greatest(0,(2027-extract(year from p_start_month)::int)*12
   +(6-extract(month from p_start_month)::int)+1));
 if v_months=0 then raise exception 'invalid_start_month'; end if;
 v_lessons:=public.lessons_for_start_month(p_start_month);
 if char_length(trim(coalesce(p_full_name,'')))<2 then raise exception 'invalid_name'; end if;
 if coalesce(p_phone,'') !~ '^\+?[0-9][0-9 -]{7,17}$' then raise exception 'invalid_phone'; end if;
 if p_email is not null and p_email<>'' and p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
   then raise exception 'invalid_email'; end if;
 if extract(day from p_start_month)<>1
    or p_start_month < date '2027-01-01'
    or p_start_month > date '2027-06-01'
    or p_start_month < date_trunc('month',current_date)::date
   then raise exception 'invalid_start_month'; end if;
 perform public.expire_stale_holds();
 perform 1 from public.slots where id=p_slot_id for update;
 if not found then raise exception 'invalid_slot'; end if;
 if exists(select 1 from public.slot_assignments
           where slot_assignments.slot_id=p_slot_id and slot_assignments.status in ('held','active'))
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
   values(v_student,p_slot_id,p_start_month,'pending_approval',v_exp,'jan_jun_2027',
     v_agreed,p_terms_version,
     '16e2b8d40f395fadbc88ba5ad017d82ac888430ebedea8eebbe2341f2849fa18',
     encode(digest(v_token,'sha256'),'hex'))
   returning id into v_reg;
 begin
   insert into public.slot_assignments(registration_id,slot_id,status)
     values(v_reg,p_slot_id,'held');
 exception when unique_violation then raise exception 'slot_unavailable'; end;
 insert into public.agreement_signatures(registration_id,signer_name,
   signer_id_number,signer_relationship,student_is_minor,typed_agreement,
   signature_date,signature_png,signature_sha256,signature_strokes,
   terms_version,terms_sha256,signed_at,ip_hash,start_month,months_count,total_tuition_ils,lessons_entitlement,agreement_fields,agreement_checkbox)
  values(v_reg,trim(p_signer_name),trim(p_signer_id),p_signer_relationship,
   coalesce(p_student_is_minor,false),trim(p_typed_agreement),p_signature_date,
   v_png,encode(digest(v_png,'sha256'),'hex'),p_signature_strokes,
   p_terms_version,
   '16e2b8d40f395fadbc88ba5ad017d82ac888430ebedea8eebbe2341f2849fa18',
   v_agreed,public.request_ip_hash(),p_start_month,v_months,v_months*450,v_lessons,coalesce(p_agreement_fields,'{}'::jsonb),p_agreement_checkbox);
 insert into public.audit_log(action,entity,entity_id,detail)
   values('registration_pending_approval','registration',v_reg::text,
     jsonb_build_object('terms_version',p_terms_version,
       'terms_agreed_at',v_agreed,'registration_term','jan_jun_2027',
       'signed_agreement',true,'approval_deadline',v_exp));
 return query select v_reg,'pending_approval'::text,v_exp,v_agreed,
   p_terms_version,'jan_jun_2027'::text,v_token,false;
end $$;
grant execute on function public.create_registration(
  text,text,text,int,date,boolean,text,text,text,text,text,boolean,boolean,jsonb,date,text,int)
  to anon,authenticated;

create or replace function public.admin_approve_registration(p_registration_id uuid)
returns table(status text,payment_expires_at timestamptz)
language plpgsql security definer set search_path=public,extensions as $$
declare v_exp timestamptz:=now()+interval '24 hours';
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if not exists(select 1 from public.private_payment_settings pps
                where pps.id=true and pps.bit_payment_url is not null) then
    raise exception 'bit_not_configured';
  end if;
  perform public.expire_stale_holds();
  update public.registrations r
     set status='approved_pending_payment',approved_at=now(),
         approved_by=auth.uid(),payment_expires_at=v_exp,updated_at=now()
   where r.id=p_registration_id and r.status='pending_approval';
  if not found then raise exception 'invalid_transition'; end if;
  insert into public.audit_log(actor,action,entity,entity_id,detail)
    values(auth.uid(),'registration_approved','registration',
           p_registration_id::text,jsonb_build_object('payment_deadline',v_exp));
  return query select 'approved_pending_payment'::text,v_exp;
end $$;
revoke all on function public.admin_approve_registration(uuid) from public,anon;
grant execute on function public.admin_approve_registration(uuid) to authenticated;

create or replace function public.mark_payment_submitted(
  p_registration_id uuid,p_status_token text)
returns table(status text,payment_submitted_at timestamptz)
language plpgsql security definer set search_path=public,extensions as $$
declare v_status text; v_at timestamptz:=now();
begin
 perform public.expire_stale_holds();
 select r.status into v_status from public.registrations r
  where r.id=p_registration_id and r.status_token_hash is not null
    and r.status_token_hash=encode(digest(coalesce(p_status_token,''),'sha256'),'hex')
  for update;
 if not found then raise exception 'registration_not_found'; end if;
 if v_status<>'approved_pending_payment' then raise exception 'not_approved'; end if;
 update public.registrations r
    set payment_submitted_at=coalesce(r.payment_submitted_at,v_at),updated_at=now()
  where r.id=p_registration_id
  returning r.status,r.payment_submitted_at
  into v_status,v_at;
 insert into public.audit_log(action,entity,entity_id)
  values('payment_submitted','registration',p_registration_id::text);
 return query select v_status,v_at;
end $$;
grant execute on function public.mark_payment_submitted(uuid,text)
  to anon,authenticated;
