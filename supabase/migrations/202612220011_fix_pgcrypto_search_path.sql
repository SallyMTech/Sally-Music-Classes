-- Sally Music Classes: fix pgcrypto digest() resolution found in live
-- probing 2026-12-22 after migration 010 was applied.
-- get_registration_status then failed with 42883
-- function digest(text, unknown) does not exist: on Supabase, pgcrypto
-- is installed in the `extensions` schema, while our SECURITY DEFINER
-- functions pin search_path=public, so unqualified digest() cannot
-- resolve. The same latent failure affects every current function
-- using digest(): create_registration, join_waitlist,
-- mark_payment_submitted, request_ip_hash, get_registration_status.
-- Fix: add `extensions` to the pinned search_path of every function
-- in the public schema (idempotent; no body, grant, or policy change).
-- Run after 202612220010. Fresh installs: run in order 001..011.

do $$
declare
  fn record;
begin
  for fn in
    select p.oid::regprocedure as sig
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
  loop
    execute format('alter function %s set search_path = public, extensions', fn.sig);
  end loop;
end $$;
