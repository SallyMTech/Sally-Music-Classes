-- QA 2026-12-23: derive minor status from studentBirthDate server-side.
-- Run after 001-014 in Supabase SQL Editor. Client fix already live.

create or replace function public.validate_exact_agreement(
  p_terms_agreed boolean,p_terms_version text,p_typed_agreement text,
  p_signer_name text,p_signer_id text,p_signer_relationship text,
  p_student_is_minor boolean,p_agreement_checkbox boolean,
  p_agreement_fields jsonb,p_signature_date date,
  p_signature_png_base64 text,p_signature_strokes int)
returns bytea language plpgsql security definer set search_path=public as $$
declare v_png bytea; f jsonb:=coalesce(p_agreement_fields,'{}'::jsonb); v_minor boolean;
begin
 -- QA 2026-12-23: minor status derived from birth date, not only checkbox.
 begin v_minor:=coalesce(p_student_is_minor,false)
   or (f->>'studentBirthDate')::date > current_date - interval '18 years';
 exception when others then v_minor:=coalesce(p_student_is_minor,false); end;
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
    or (v_minor and p_signer_relationship='self')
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
 if v_minor and (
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
