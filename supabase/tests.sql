-- Run in Supabase SQL editor AFTER migration. Wrapped in a transaction that
-- rolls back, so no test students remain. Each check raises on failure.
begin;
do $$
declare a record; b record; v int;
begin
 -- terms agreement is mandatory: no agreement -> terms_not_agreed, no hold
 begin
   perform * from public.create_registration('Test T','0501234560',null,1,
     (date_trunc('month',current_date)+interval '1 month')::date,false,
     'sally-music-terms-2023-2024-v1');
   raise exception 'FAIL registration without terms agreement allowed';
 exception when others then
   if sqlerrm not like '%terms_not_agreed%' then raise; end if; end;
 begin
   perform * from public.create_registration('Test T','0501234560',null,1,
     (date_trunc('month',current_date)+interval '1 month')::date,true,'wrong-version');
   raise exception 'FAIL registration with wrong terms version allowed';
 exception when others then
   if sqlerrm not like '%terms_not_agreed%' then raise; end if; end;
 -- initial: only slots 1,2 visible
 select count(*) into v from public.get_slot_availability() where available;
 if v<>2 then raise exception 'FAIL initial pair: %',v; end if;
 -- direct RPC attempt to book slot 4 (not open) must be rejected by DB
 begin
   perform * from public.create_registration('Test A','0501234567',null,4,
     (date_trunc('month',current_date)+interval '1 month')::date,true,'sally-music-terms-2023-2024-v1');
   raise exception 'FAIL slot 4 was bookable';
 exception when others then
   if sqlerrm not like '%slot_not_open_yet%' then raise; end if; end;
 -- take second visible slot first
 select * into a from public.create_registration('Test B','0501234568',null,2,
   (date_trunc('month',current_date)+interval '1 month')::date,true,'sally-music-terms-2023-2024-v1');
 -- now only slot 1 visible (no third opens)
 select count(*) into v from public.get_slot_availability() where available and slot_id=1;
 if v<>1 then raise exception 'FAIL gap-only visibility'; end if;
 select count(*) into v from public.get_slot_availability() where available;
 if v<>1 then raise exception 'FAIL third slot opened: %',v; end if;
 -- double-book slot 2 must fail
 begin
   perform * from public.create_registration('Test C','0501234569',null,2,
     (date_trunc('month',current_date)+interval '1 month')::date,true,'sally-music-terms-2023-2024-v1');
   raise exception 'FAIL double booking allowed';
 exception when others then
   if sqlerrm not like '%slot_unavailable%' then raise; end if; end;
 -- fill remaining slots contiguously 1,3,4,5
 perform * from public.create_registration('Test D','0501234570',null,1,(date_trunc('month',current_date)+interval '1 month')::date,true,'sally-music-terms-2023-2024-v1');
 perform * from public.create_registration('Test E','0501234571',null,3,(date_trunc('month',current_date)+interval '1 month')::date,true,'sally-music-terms-2023-2024-v1');
 perform * from public.create_registration('Test F','0501234572',null,4,(date_trunc('month',current_date)+interval '1 month')::date,true,'sally-music-terms-2023-2024-v1');
 perform * from public.create_registration('Test G','0501234573',null,5,(date_trunc('month',current_date)+interval '1 month')::date,true,'sally-music-terms-2023-2024-v1');
 -- all full: waitlist open, join succeeds, no payment row created
 select count(*) into v from public.get_slot_availability() where waitlist_open;
 if v<>1 then raise exception 'FAIL waitlist not open'; end if;
 select * into b from public.join_waitlist('Test W','0501234574',null,
   (date_trunc('month',current_date)+interval '1 month')::date,true,'sally-music-terms-2023-2024-v1');
 if b.position<1 then raise exception 'FAIL waitlist position'; end if;
 if b.terms_agreed_at is null then raise exception 'FAIL waitlist terms not stored'; end if;
 -- agreement + annual term stored on registrations
 select count(*) into v from public.registrations
  where terms_agreed_at is not null
    and terms_version='sally-music-terms-2023-2024-v1'
    and terms_sha256='02b2f3530402720db20284a38c3b8fbfa639f0d2a5a6348e478b2be6b09edd35'
    and registration_term='annual';
 if v<5 then raise exception 'FAIL terms/annual not stored: %',v; end if;
 raise notice 'ALL SQL CHECKS PASSED';
end $$;
rollback;
