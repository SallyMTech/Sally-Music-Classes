-- Sally Music Classes: agreement period correction (2026-12-20)
-- Sally: this agreement runs January 2027 to end of June 2027 ONLY.
-- Start options are Jan-Jun 2027 and recalculate monthly: a January
-- start is 6 months x 450 = 2,700 ILS and about 22 lessons
-- (proportional to 37 lessons / 10 months, rounded); later starts
-- count only the remaining months through June 2027. December 2026
-- and September 2026 are NOT valid start months for this agreement.
-- Run after 001-006. Signature/approval/earliest-two rules unchanged.

alter table public.agreement_signatures
  add constraint agreement_signatures_jan_jun_2027
  check(start_month between date '2027-01-01' and date '2027-06-01'
        and months_count between 1 and 6
        and total_tuition_ils=months_count*450) not valid;
alter table public.registrations
  add constraint registrations_start_jan_jun_2027
  check(start_month between date '2027-01-01' and date '2027-06-01') not valid;
alter table public.waitlist
  add constraint waitlist_start_jan_jun_2027
  check(preferred_start_month is null or
        preferred_start_month between date '2027-01-01' and date '2027-06-01') not valid;

create or replace function public.create_registration(
  p_full_name text,p_phone text,p_email text,p_slot_id int,p_start_month date,
  p_terms_agreed boolean,p_terms_version text,
  p_typed_agreement text,p_signer_name text,p_signer_id text,
  p_signer_relationship text,p_student_is_minor boolean,
  p_signature_date date,p_signature_png_base64 text,p_signature_strokes int)
returns table(registration_id uuid,status text,hold_expires_at timestamptz,
              terms_agreed_at timestamptz,terms_version text,
              registration_term text,status_token text,bit_allowed boolean)
language plpgsql security definer set search_path=public as $$
declare v_student uuid; v_reg uuid; v_png bytea; v_months int; v_lessons int;
        v_exp timestamptz:=now()+interval '48 hours';
        v_agreed timestamptz:=now();
        v_token text:=encode(gen_random_bytes(32),'hex');
begin
 v_png:=public.validate_signed_agreement(p_terms_agreed,p_terms_version,
   p_typed_agreement,p_signer_name,p_signer_id,p_signer_relationship,
   p_student_is_minor,p_signature_date,p_signature_png_base64,
   p_signature_strokes);
 v_months:=least(6,greatest(0,(2027-extract(year from p_start_month)::int)*12
   +(6-extract(month from p_start_month)::int)+1));
 if v_months=0 then raise exception 'invalid_start_month'; end if;
 v_lessons:=round(37.0*v_months/10)::int;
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
     'f154dce663d07b306b96be830450ed11ce0603217fed838acdb0708c9e6675f6',
     encode(digest(v_token,'sha256'),'hex'))
   returning id into v_reg;
 begin
   insert into public.slot_assignments(registration_id,slot_id,status)
     values(v_reg,p_slot_id,'held');
 exception when unique_violation then raise exception 'slot_unavailable'; end;
 insert into public.agreement_signatures(registration_id,signer_name,
   signer_id_number,signer_relationship,student_is_minor,typed_agreement,
   signature_date,signature_png,signature_sha256,signature_strokes,
   terms_version,terms_sha256,signed_at,ip_hash,start_month,months_count,total_tuition_ils,lessons_entitlement)
  values(v_reg,trim(p_signer_name),trim(p_signer_id),p_signer_relationship,
   coalesce(p_student_is_minor,false),trim(p_typed_agreement),p_signature_date,
   v_png,encode(digest(v_png,'sha256'),'hex'),p_signature_strokes,
   p_terms_version,
   'f154dce663d07b306b96be830450ed11ce0603217fed838acdb0708c9e6675f6',
   v_agreed,public.request_ip_hash(),p_start_month,v_months,v_months*450,v_lessons);
 insert into public.audit_log(action,entity,entity_id,detail)
   values('registration_pending_approval','registration',v_reg::text,
     jsonb_build_object('terms_version',p_terms_version,
       'terms_agreed_at',v_agreed,'registration_term','annual',
       'signed_agreement',true,'approval_deadline',v_exp));
 return query select v_reg,'pending_approval'::text,v_exp,v_agreed,
   p_terms_version,'annual'::text,v_token,false;
end $$;
grant execute on function public.create_registration(
  text,text,text,int,date,boolean,text,text,text,text,text,boolean,date,text,int)
  to anon,authenticated;

create or replace function public.join_waitlist(
  p_full_name text,p_phone text,p_email text,p_start_month date,
  p_terms_agreed boolean,p_terms_version text,
  p_typed_agreement text,p_signer_name text,p_signer_id text,
  p_signer_relationship text,p_student_is_minor boolean,
  p_signature_date date,p_signature_png_base64 text,p_signature_strokes int)
returns table(waitlist_id uuid,"position" bigint,terms_agreed_at timestamptz)
language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_agreed timestamptz:=now(); v_png bytea; v_months int; v_lessons int;
begin
 v_png:=public.validate_signed_agreement(p_terms_agreed,p_terms_version,
   p_typed_agreement,p_signer_name,p_signer_id,p_signer_relationship,
   p_student_is_minor,p_signature_date,p_signature_png_base64,
   p_signature_strokes);
 v_months:=least(6,greatest(0,(2027-extract(year from p_start_month)::int)*12
   +(6-extract(month from p_start_month)::int)+1));
 if v_months=0 then raise exception 'invalid_start_month'; end if;
 v_lessons:=round(37.0*v_months/10)::int;
 if char_length(trim(coalesce(p_full_name,'')))<2 then raise exception 'invalid_name'; end if;
 if coalesce(p_phone,'') !~ '^\+?[0-9][0-9 -]{7,17}$' then raise exception 'invalid_phone'; end if;
 if extract(day from p_start_month)<>1
    or p_start_month < date '2027-01-01'
    or p_start_month > date '2027-06-01'
    or p_start_month < date_trunc('month',current_date)::date
   then raise exception 'invalid_start_month'; end if;
 perform public.expire_stale_holds();
 if exists(select 1 from public.slots s where not exists(
     select 1 from public.slot_assignments a
      where a.slot_id=s.id and a.status in ('held','active')))
   then raise exception 'slots_still_available'; end if;
 insert into public.waitlist(full_name,phone,email,preferred_start_month,
   terms_agreed_at,terms_version,terms_sha256)
  values(trim(p_full_name),trim(p_phone),nullif(trim(coalesce(p_email,'')),''),p_start_month,
    v_agreed,p_terms_version,
    'f154dce663d07b306b96be830450ed11ce0603217fed838acdb0708c9e6675f6')
  returning id into v_id;
 insert into public.agreement_signatures(waitlist_id,signer_name,
   signer_id_number,signer_relationship,student_is_minor,typed_agreement,
   signature_date,signature_png,signature_sha256,signature_strokes,
   terms_version,terms_sha256,signed_at,ip_hash,start_month,months_count,total_tuition_ils,lessons_entitlement)
  values(v_id,trim(p_signer_name),trim(p_signer_id),p_signer_relationship,
   coalesce(p_student_is_minor,false),trim(p_typed_agreement),p_signature_date,
   v_png,encode(digest(v_png,'sha256'),'hex'),p_signature_strokes,
   p_terms_version,
   'f154dce663d07b306b96be830450ed11ce0603217fed838acdb0708c9e6675f6',
   v_agreed,public.request_ip_hash(),p_start_month,v_months,v_months*450,v_lessons);
 insert into public.audit_log(action,entity,entity_id,detail)
  values('waitlist_joined','waitlist',v_id::text,
    jsonb_build_object('terms_version',p_terms_version,
      'terms_agreed_at',v_agreed,'signed_agreement',true));
 return query select v_id,(select count(*) from public.waitlist
   where status='waiting' and created_at<=(select created_at from public.waitlist where id=v_id)),
   v_agreed;
end $$;
grant execute on function public.join_waitlist(
  text,text,text,date,boolean,text,text,text,text,text,boolean,date,text,int)
  to anon,authenticated;

