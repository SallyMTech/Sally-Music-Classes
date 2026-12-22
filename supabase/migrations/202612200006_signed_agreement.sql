-- Sally Music Classes: SIGNED agreement 2026-2027 (2026-12-20)
-- Sally's instruction: the new agreement is VIEW-ONLY in the site (no
-- download); the student/parent must open/read it, type אני מאשר/ת /
-- أنا موافق, give signer name/ID/date (parent/guardian under 18) and DRAW
-- a signature; the signature is recorded; otherwise registration is
-- impossible. Run after 001-005.
--
-- Agreement document: assets/Sally_Music_Classes.pdf (2026-2027, 5 pages,
-- 37 lessons, ₪450/month x 10 months Sep-Jun, ₪4,500 total, no reg. fee)
--   version: sally-music-agreement-2026-2027-v1
--   sha256:  f154dce663d07b306b96be830450ed11ce0603217fed838acdb0708c9e6675f6
-- Signature PNG is stored as bytea in agreement_signatures, RLS admin-only
-- (no anon/authenticated policies; rows are written only by the security
-- definer registration RPCs and read only via the admin RPC below).
-- IP is minimal: only a SHA-256 hash of the forwarded IP is kept.
-- Proportional renewal: start month through Jun 2027, server-computed
-- months/total (₪450/mo; Dec-Jun = 7 x 450 = ₪3,150) and proportional
-- lessons (37/10 per month, rounded), recorded on the signature row.

create extension if not exists pgcrypto;

create table if not exists public.agreement_signatures(
  id uuid primary key default gen_random_uuid(),
  registration_id uuid unique references public.registrations(id) on delete cascade,
  waitlist_id uuid unique references public.waitlist(id) on delete cascade,
  signer_name text not null,
  signer_id_number text not null,
  signer_relationship text not null check(signer_relationship in ('self','parent','guardian')),
  student_is_minor boolean not null default false,
  typed_agreement text not null,
  signature_date date not null,
  signature_png bytea not null,
  signature_sha256 text not null,
  signature_strokes int not null check(signature_strokes>=1),
  terms_version text not null,
  terms_sha256 text not null,
  signed_at timestamptz not null default now(),
  ip_hash text,
  start_month date not null,
  months_count int not null check(months_count between 1 and 10),
  total_tuition_ils int not null check(total_tuition_ils=months_count*450),
  lessons_entitlement int not null,
  check((registration_id is not null) <> (waitlist_id is not null)),
  check(not student_is_minor or signer_relationship in ('parent','guardian')));
alter table public.agreement_signatures enable row level security;
drop policy if exists admin_all_agreement_signatures on public.agreement_signatures;
create policy admin_all_agreement_signatures on public.agreement_signatures
  for all using(public.is_admin()) with check(public.is_admin());
revoke all on table public.agreement_signatures from anon;
grant select,insert,update,delete on table public.agreement_signatures to authenticated;

-- Shared validation: raises signature_required / terms_not_agreed.
create or replace function public.validate_signed_agreement(
  p_terms_agreed boolean,p_terms_version text,p_typed_agreement text,
  p_signer_name text,p_signer_id text,p_signer_relationship text,
  p_student_is_minor boolean,p_signature_date date,
  p_signature_png_base64 text,p_signature_strokes int)
returns bytea language plpgsql security definer set search_path=public as $$
declare v_png bytea;
begin
 if p_terms_agreed is distinct from true
    or p_terms_version is distinct from 'sally-music-agreement-2026-2027-v1'
   then raise exception 'terms_not_agreed'; end if;
 if trim(coalesce(p_typed_agreement,'')) not in
    ('אני מאשר/ת','אני מאשר','אני מאשרת','أنا موافق','أنا موافقة','انا موافق','انا موافقة')
   then raise exception 'signature_required'; end if;
 if char_length(trim(coalesce(p_signer_name,'')))<2
    or coalesce(p_signer_id,'') !~ '^[0-9]{5,9}$'
    or p_signer_relationship not in ('self','parent','guardian')
    or (coalesce(p_student_is_minor,false) and p_signer_relationship='self')
    or p_signature_date is null
    or p_signature_date>current_date
    or p_signature_date<current_date-interval '31 days'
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
revoke all on function public.validate_signed_agreement(boolean,text,text,text,text,text,boolean,date,text,int)
  from public,anon,authenticated;

create or replace function public.request_ip_hash() returns text
language plpgsql security definer set search_path=public as $$
declare v_headers text; v_ip text;
begin
 begin v_headers:=current_setting('request.headers',true);
 exception when others then return null; end;
 if v_headers is null or v_headers='' then return null; end if;
 v_ip:=split_part(coalesce((v_headers::jsonb->>'x-forwarded-for'),''),',',1);
 if trim(v_ip)='' then return null; end if;
 return encode(digest(trim(v_ip),'sha256'),'hex');
exception when others then return null;
end $$;
revoke all on function public.request_ip_hash() from public,anon,authenticated;

-- Drop pre-signature signatures so signing cannot be bypassed.
drop function if exists public.create_registration(text,text,text,int,date,boolean,text);
drop function if exists public.join_waitlist(text,text,text,date,boolean,text);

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
 v_months:=least(10,greatest(0,(2027-extract(year from p_start_month)::int)*12
   +(6-extract(month from p_start_month)::int)+1));
 if v_months=0 then raise exception 'invalid_start_month'; end if;
 v_lessons:=round(37.0*v_months/10)::int;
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
 v_months:=least(10,greatest(0,(2027-extract(year from p_start_month)::int)*12
   +(6-extract(month from p_start_month)::int)+1));
 if v_months=0 then raise exception 'invalid_start_month'; end if;
 v_lessons:=round(37.0*v_months/10)::int;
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

-- Admin only: view the signed agreement record + signature image.
create or replace function public.admin_get_agreement_signature(
  p_registration_id uuid default null,p_waitlist_id uuid default null)
returns table(signer_name text,signer_id_number text,signer_relationship text,
  student_is_minor boolean,typed_agreement text,signature_date date,
  signed_at timestamptz,terms_version text,terms_sha256 text,
  signature_sha256 text,signature_png_base64 text,start_month date,
  months_count int,total_tuition_ils int,lessons_entitlement int)
language plpgsql security definer set search_path=public as $$
begin
 if not public.is_admin() then raise exception 'forbidden'; end if;
 return query select a.signer_name,a.signer_id_number,a.signer_relationship,
   a.student_is_minor,a.typed_agreement,a.signature_date,a.signed_at,
   a.terms_version,a.terms_sha256,a.signature_sha256,
   encode(a.signature_png,'base64'),a.start_month,a.months_count,
   a.total_tuition_ils,a.lessons_entitlement
  from public.agreement_signatures a
  where (p_registration_id is not null and a.registration_id=p_registration_id)
     or (p_waitlist_id is not null and a.waitlist_id=p_waitlist_id);
end $$;
grant execute on function public.admin_get_agreement_signature(uuid,uuid)
  to authenticated;
