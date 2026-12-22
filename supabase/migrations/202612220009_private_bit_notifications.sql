-- Sally Music Classes: instant approval request + private Bit button
-- (Sally, 2026-12-22: «بدي طريقة يصلني الطلب عشان اوافق انا دغري
-- ويطلعهن bit»; button labelled only "Bit" with an app-style icon).
--
-- Security model:
-- * The Bit receive-money URL is NEVER in public code / GitHub. Sally saves
--   it once in the authenticated admin page; it lives only in
--   private_payment_settings (RLS on, no direct anon/authenticated grants).
-- * get_registration_status returns bit_payment_url ONLY to the holder of
--   the private status token AND only while status='approved_pending_payment'
--   inside the 24h window. Pending/rejected/expired/confirmed: NULL.
-- * Approval is blocked (bit_not_configured) until Sally saved the URL, so
--   an approved student always sees the Bit button immediately.
-- * Every new registration (and "I paid" tap) enqueues a notification_outbox
--   row in the same transaction. A Supabase Database Webhook on that table
--   invokes the notify-registration Edge Function, which emails Sally at
--   once (see SETUP.md). Payload here carries no student PII; the function
--   reads name/phone with the service role only to address Sally's email.
-- Run after 202612210008.

create extension if not exists pgcrypto;

create table if not exists public.private_payment_settings(
  id boolean primary key default true check(id),
  bit_payment_url text,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
insert into public.private_payment_settings(id) values(true)
  on conflict(id) do nothing;
alter table public.private_payment_settings enable row level security;
revoke all on public.private_payment_settings from public,anon,authenticated;
-- No policies: reachable only through the security-definer RPCs below
-- (admin-checked writes; token+approval-checked read inside status RPC).

create table if not exists public.notification_outbox(
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id) on delete cascade,
  event_type text not null check(event_type in
    ('registration_requested','payment_submitted')),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending'
    check(status in ('pending','sent','failed')),
  attempts int not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  unique(registration_id,event_type)
);
alter table public.notification_outbox enable row level security;
revoke all on public.notification_outbox from public,anon,authenticated;
-- No policies: the Edge Function uses the service role (bypasses RLS);
-- nobody else can read or write the outbox.

create or replace function public.enqueue_registration_notification()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if tg_op='INSERT' and new.status='pending_approval' then
    insert into public.notification_outbox(registration_id,event_type,payload)
    values(new.id,'registration_requested',jsonb_build_object(
      'slot_id',new.slot_id,'start_month',new.start_month,
      'hold_expires_at',new.hold_expires_at))
    on conflict(registration_id,event_type) do nothing;
  elsif tg_op='UPDATE' and old.payment_submitted_at is null
        and new.payment_submitted_at is not null then
    insert into public.notification_outbox(registration_id,event_type,payload)
    values(new.id,'payment_submitted',jsonb_build_object(
      'slot_id',new.slot_id,'start_month',new.start_month,
      'payment_submitted_at',new.payment_submitted_at))
    on conflict(registration_id,event_type) do nothing;
  end if;
  return new;
end $$;
revoke all on function public.enqueue_registration_notification()
  from public,anon,authenticated;
drop trigger if exists registrations_notify_insert on public.registrations;
create trigger registrations_notify_insert
  after insert on public.registrations
  for each row execute function public.enqueue_registration_notification();
drop trigger if exists registrations_notify_payment on public.registrations;
create trigger registrations_notify_payment
  after update of payment_submitted_at on public.registrations
  for each row execute function public.enqueue_registration_notification();

-- Admin-only: save/replace the private Bit URL (never returned in full).
create or replace function public.admin_set_bit_payment_url(p_url text)
returns table(configured boolean,updated_at timestamptz)
language plpgsql security definer set search_path=public as $$
declare v_url text:=trim(coalesce(p_url,''));
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if v_url !~ '^https://(www\.)?bitpay\.co\.il/[^[:space:]]+$'
     or char_length(v_url)>500 then
    raise exception 'invalid_bit_url';
  end if;
  update public.private_payment_settings
     set bit_payment_url=v_url,updated_at=now(),updated_by=auth.uid()
   where id=true;
  insert into public.audit_log(actor,action,entity,entity_id)
    values(auth.uid(),'bit_payment_url_updated','private_payment_settings','singleton');
  return query select true,now();
end $$;
revoke all on function public.admin_set_bit_payment_url(text) from public,anon;
grant execute on function public.admin_set_bit_payment_url(text) to authenticated;

-- Admin-only: is a Bit URL configured? (boolean + timestamp, never the URL)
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

-- Approval now requires the private Bit URL to be configured first, so the
-- student's Bit button appears the moment Sally approves.
create or replace function public.admin_approve_registration(p_registration_id uuid)
returns table(status text,payment_expires_at timestamptz)
language plpgsql security definer set search_path=public as $$
declare v_exp timestamptz:=now()+interval '24 hours';
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if not exists(select 1 from public.private_payment_settings
                where id=true and bit_payment_url is not null) then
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

-- Status lookup: same token gate and no PII, plus bit_payment_url released
-- ONLY while approved and inside the payment window.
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

-- Realtime for Sally's admin page: new pending requests appear instantly
-- (RLS still applies; only the admin policy can read registrations).
do $$ begin
  alter publication supabase_realtime add table public.registrations;
exception when duplicate_object then null;
end $$;
