-- Sally Music Classes: fix live registration submit generic error
-- (found 2026-12-22 during E2E test registration).
-- Root cause: migration 002 added registrations.registration_term with
-- check(registration_term='annual'). Migration 008 changed
-- create_registration to insert 'jan_jun_2027' (exact Jan-Jun 2027
-- agreement) but never widened that check, so EVERY registration insert
-- failed with 23514 check_violation, shown to students as a generic error.
-- Probe evidence: valid payload with invalid slot correctly returned
-- invalid_slot (validation passes); failure is at the registrations insert.
-- Fix: drop any check constraint on registration_term and re-add one
-- allowing both historical 'annual' and current 'jan_jun_2027'; default
-- becomes 'jan_jun_2027'. Idempotent. Run after 202612220011.
-- Fresh installs: run in order 001..012 (008 source also fixed).

do $$
declare c record;
begin
  for c in select conname from pg_constraint
    where conrelid='public.registrations'::regclass and contype='c'
      and pg_get_constraintdef(oid) like '%registration_term%'
  loop
    execute format('alter table public.registrations drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.registrations
  alter column registration_term set default 'jan_jun_2027',
  add constraint registrations_registration_term_check
    check(registration_term in ('annual','jan_jun_2027'));
