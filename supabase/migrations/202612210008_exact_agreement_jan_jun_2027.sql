-- Sally Music Classes: EXACT agreement Jan-Jun 2027 (2026-12-21)
-- Sally supplied the full 17-section Hebrew text verbatim; it is the ONLY
-- agreement (js/agreement-text.mjs), view-only in site, no download.
-- version: sally-music-agreement-2027-01-06-v2-public-redacted
-- sha256(AGREEMENT_TEXT): 16e2b8d40f395fadbc88ba5ad017d82ac888430ebedea8eebbe2341f2849fa18
-- 20 Friday lessons Jan-Jun 2027 after holidays 01/01,08/01,12/03,02/04,
-- 09/04,30/04; one makeup lesson (section 7). Run after 001-007.

alter table public.agreement_signatures
  add column if not exists agreement_fields jsonb not null default '{}'::jsonb,
  add column if not exists agreement_checkbox boolean not null default false;

-- Exact-version validation + sections 14-16 fields. Raises
-- terms_not_agreed / signature_required; old RPC signatures dropped below.
create or replace function public.validate_exact_agreement(
  p_terms_agreed boolean,p_terms_version text,p_typed_agreement text,
  p_signer_name text,p_signer_id text,p_signer_relationship text,
  p_student_is_minor boolean,p_agreement_checkbox boolean,
  p_agreement_fields jsonb,p_signature_date date,
  p_signature_png_base64 text,p_signature_strokes int)
returns bytea language plpgsql security definer set search_path=public as $$
declare v_png bytea; f jsonb:=coalesce(p_agreement_fields,'{}'::jsonb);
begin
 if p_terms_agreed is distinct from true
    or p_terms_version is distinct from 'sally-music-agreement-2027-01-06-v2-public-redacted'
   then raise exception 'terms_not_agreed'; end if;
 if trim(coalesce(p_typed_agreement,'')) not in
    ('אני מאשר/ת','אני מאשר','אני מאשרת','أنا موافق','أنا موافقة','انا موافق','انا موافقة')
   then raise exception 'signature_required'; end if;
 if p_agreement_checkbox is distinct from true
    or char_length(trim(coalesce(p_signer_name,'')))<2
    or coalesce(p_signer_id,'') !~ '^[0-9]{5,9}$'
    or p_signer_relationship not in ('self','parent','guardian')
    or (coalesce(p_student_is_minor,false) and p_signer_relationship='self')
    or p_signature_date is null or p_signature_date>current_date
    or p_signature_date<current_date-interval '31 days'
   then raise exception 'signature_required'; end if;
 if char_length(trim(coalesce(f->>'studentFirstName','')))<1
    or char_length(trim(coalesce(f->>'studentLastName','')))<1
    or coalesce(f->>'studentBirthDate','') !~ '^\d{4}-\d{2}-\d{2}$'
    or coalesce(f->>'studentId','') !~ '^[0-9]{5,9}$'
    or char_length(trim(coalesce(f->>'studentSchool','')))<1
    or char_length(trim(coalesce(f->>'studentClass','')))<1
    or coalesce(f->>'priorPianoYears','') !~ '^\d{1,2}$'
   then raise exception 'signature_required'; end if;
 begin
   if (f->>'studentBirthDate')::date>current_date then raise exception 'signature_required'; end if;
 exception when others then raise exception 'signature_required'; end;
 if coalesce(p_student_is_minor,false) and (
    (char_length(trim(coalesce(f->>'fatherName','')))<1
     and char_length(trim(coalesce(f->>'motherName','')))<1)
    or char_length(trim(coalesce(f->>'parentAddress','')))<3
    or coalesce(f->>'parentPhone','') !~ '^\+?[0-9][0-9 -]{7,17}$')
   then raise exception 'signature_required'; end if;
 if coalesce(p_signature_strokes,0)<1
    or coalesce(p_signature_png_base64,'') !~ '^[A-Za-z0-9+/=[:space:]]+$'
   then raise exception 'signature_required'; end if;
 begin v_png:=decode(regexp_replace(p_signature_png_base64,'\s','','g'),'base64');
 exception when others then raise exception 'signature_required'; end;
 if octet_length(v_png)<300 or octet_length(v_png)>600000
    or substring(v_png from 1 for 4)<>'\x89504e47'::bytea
   then raise exception 'signature_required'; end if;
 return v_png;
end $$;
revoke all on function public.validate_exact_agreement(boolean,text,text,text,text,text,boolean,boolean,jsonb,date,text,int) from public,anon,authenticated;

create or replace function public.lessons_for_start_month(p_start date)
returns int language sql immutable as $$
 select count(*)::int from generate_series(p_start,date '2027-06-30',interval '1 day') d
 where extract(isodow from d)=5
   and d::date not in (date '2027-01-01',date '2027-01-08',date '2027-03-12',
                       date '2027-04-02',date '2027-04-09',date '2027-04-30') $$;

drop function if exists public.create_registration(text,text,text,int,date,boolean,text,text,text,text,text,boolean,date,text,int);
drop function if exists public.join_waitlist(text,text,text,date,boolean,text,text,text,text,text,boolean,date,text,int);

create or replace function public.create_registration(
  p_full_name text,p_phone text,p_email text,p_slot_id int,p_start_month date,
  p_terms_agreed boolean,p_terms_version text,
  p_typed_agreement text,p_signer_name text,p_signer_id text,
  p_signer_relationship text,p_student_is_minor boolean,
  p_agreement_checkbox boolean,p_agreement_fields jsonb,p_signature_date date,p_signature_png_base64 text,p_signature_strokes int)
returns table(registration_id uuid,status text,hold_expires_at timestamptz,
              terms_agreed_at timestamptz,terms_version text,
              registration_term text,status_token text,bit_allowed boolean)
language plpgsql security definer set search_path=public as $$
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

create or replace function public.join_waitlist(
  p_full_name text,p_phone text,p_email text,p_start_month date,
  p_terms_agreed boolean,p_terms_version text,
  p_typed_agreement text,p_signer_name text,p_signer_id text,
  p_signer_relationship text,p_student_is_minor boolean,
  p_agreement_checkbox boolean,p_agreement_fields jsonb,p_signature_date date,p_signature_png_base64 text,p_signature_strokes int)
returns table(waitlist_id uuid,"position" bigint,terms_agreed_at timestamptz)
language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_agreed timestamptz:=now(); v_png bytea; v_months int; v_lessons int;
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
    '16e2b8d40f395fadbc88ba5ad017d82ac888430ebedea8eebbe2341f2849fa18')
  returning id into v_id;
 insert into public.agreement_signatures(waitlist_id,signer_name,
   signer_id_number,signer_relationship,student_is_minor,typed_agreement,
   signature_date,signature_png,signature_sha256,signature_strokes,
   terms_version,terms_sha256,signed_at,ip_hash,start_month,months_count,total_tuition_ils,lessons_entitlement,agreement_fields,agreement_checkbox)
  values(v_id,trim(p_signer_name),trim(p_signer_id),p_signer_relationship,
   coalesce(p_student_is_minor,false),trim(p_typed_agreement),p_signature_date,
   v_png,encode(digest(v_png,'sha256'),'hex'),p_signature_strokes,
   p_terms_version,
   '16e2b8d40f395fadbc88ba5ad017d82ac888430ebedea8eebbe2341f2849fa18',
   v_agreed,public.request_ip_hash(),p_start_month,v_months,v_months*450,v_lessons,coalesce(p_agreement_fields,'{}'::jsonb),p_agreement_checkbox);
 insert into public.audit_log(action,entity,entity_id,detail)
  values('waitlist_joined','waitlist',v_id::text,
    jsonb_build_object('terms_version',p_terms_version,
      'terms_agreed_at',v_agreed,'signed_agreement',true));
 return query select v_id,(select count(*) from public.waitlist
   where status='waiting' and created_at<=(select created_at from public.waitlist where id=v_id)),
   v_agreed;
end $$;
grant execute on function public.join_waitlist(
  text,text,text,date,boolean,text,text,text,text,text,boolean,boolean,jsonb,date,text,int)
  to anon,authenticated;


drop function if exists public.admin_get_agreement_signature(uuid,uuid);
create function public.admin_get_agreement_signature(
  p_registration_id uuid default null,p_waitlist_id uuid default null)
returns table(signer_name text,signer_id_number text,signer_relationship text,
  student_is_minor boolean,typed_agreement text,signature_date date,
  signed_at timestamptz,terms_version text,terms_sha256 text,
  signature_sha256 text,signature_png_base64 text,start_month date,
  months_count int,total_tuition_ils int,lessons_entitlement int,
  agreement_fields jsonb,agreement_checkbox boolean)
language plpgsql security definer set search_path=public as $$
begin
 if not public.is_admin() then raise exception 'not_admin'; end if;
 return query select a.signer_name,a.signer_id_number,a.signer_relationship,
   a.student_is_minor,a.typed_agreement,a.signature_date,a.signed_at,
   a.terms_version,a.terms_sha256,a.signature_sha256,
   encode(a.signature_png,'base64'),a.start_month,a.months_count,
   a.total_tuition_ils,a.lessons_entitlement,a.agreement_fields,a.agreement_checkbox
  from public.agreement_signatures a
 where (p_registration_id is not null and a.registration_id=p_registration_id)
    or (p_waitlist_id is not null and a.waitlist_id=p_waitlist_id)
 order by a.signed_at desc limit 1;
end $$;
grant execute on function public.admin_get_agreement_signature(uuid,uuid) to authenticated;
