-- Sally Music Classes: fix PL/pgSQL ambiguity found in live E2E probing
-- 2026-12-22. get_registration_status failed for every caller with
-- 42702 column reference "bit_payment_url" is ambiguous (output column
-- vs private_payment_settings column), so the student's private status
-- page -- and therefore the approved Bit button -- could never load.
-- admin_bit_payment_status had the same latent ambiguity on updated_at.
-- Fix: qualify every column reference with a table alias.
-- Run after 202612220009. No data or policy changes; the Bit URL is
-- still released only to the token holder while approved + in window.

create or replace function public.admin_bit_payment_status()
returns table(configured boolean,updated_at timestamptz)
language plpgsql security definer set search_path=public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query select pps.bit_payment_url is not null,pps.updated_at
    from public.private_payment_settings pps where pps.id=true;
end $$;
revoke all on function public.admin_bit_payment_status() from public,anon;
grant execute on function public.admin_bit_payment_status() to authenticated;

drop function if exists public.get_registration_status(uuid,text);
create function public.get_registration_status(
  p_registration_id uuid,p_status_token text)
returns table(registration_id uuid,status text,slot_id int,
  starts_at time,ends_at time,start_month date,monthly_price_ils int,
  hold_expires_at timestamptz,payment_expires_at timestamptz,
  approved_at timestamptz,payment_submitted_at timestamptz,
  bit_allowed boolean,bit_payment_url text)
language plpgsql security definer set search_path=public as $$
begin
  perform public.expire_stale_holds();
  return query
   select r.id,r.status,r.slot_id,s.starts_at,s.ends_at,r.start_month,
          r.monthly_price_ils,r.hold_expires_at,r.payment_expires_at,
          r.approved_at,r.payment_submitted_at,
          (r.status='approved_pending_payment' and r.payment_expires_at>now()),
          case when r.status='approved_pending_payment'
                    and r.payment_expires_at>now()
               then (select pps.bit_payment_url
                       from public.private_payment_settings pps
                      where pps.id=true)
               else null end
     from public.registrations r join public.slots s on s.id=r.slot_id
    where r.id=p_registration_id
      and r.status_token_hash is not null
      and r.status_token_hash=encode(digest(coalesce(p_status_token,''),'sha256'),'hex');
  if not found then raise exception 'registration_not_found'; end if;
end $$;
revoke all on function public.get_registration_status(uuid,text) from public;
grant execute on function public.get_registration_status(uuid,text)
  to anon,authenticated;
