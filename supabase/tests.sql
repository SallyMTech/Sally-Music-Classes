-- Run in Supabase SQL editor AFTER migration. Wrapped in a transaction that
-- rolls back, so no test students remain. Each check raises on failure.
begin;
do $$
declare a record; b record; v int;
begin
 -- initial: only slots 1,2 visible
 select count(*) into v from public.get_slot_availability() where available;
 if v<>2 then raise exception 'FAIL initial pair: %',v; end if;
 -- direct RPC attempt to book slot 4 (not open) must be rejected by DB
 begin
   perform * from public.create_registration('Test A','0501234567',null,4,
     (date_trunc('month',current_date)+interval '1 month')::date);
   raise exception 'FAIL slot 4 was bookable';
 exception when others then
   if sqlerrm not like '%slot_not_open_yet%' then raise; end if; end;
 -- take second visible slot first
 select * into a from public.create_registration('Test B','0501234568',null,2,
   (date_trunc('month',current_date)+interval '1 month')::date);
 -- now only slot 1 visible (no third opens)
 select count(*) into v from public.get_slot_availability() where available and slot_id=1;
 if v<>1 then raise exception 'FAIL gap-only visibility'; end if;
 select count(*) into v from public.get_slot_availability() where available;
 if v<>1 then raise exception 'FAIL third slot opened: %',v; end if;
 -- double-book slot 2 must fail
 begin
   perform * from public.create_registration('Test C','0501234569',null,2,
     (date_trunc('month',current_date)+interval '1 month')::date);
   raise exception 'FAIL double booking allowed';
 exception when others then
   if sqlerrm not like '%slot_unavailable%' then raise; end if; end;
 -- fill remaining slots contiguously 1,3,4,5
 perform * from public.create_registration('Test D','0501234570',null,1,(date_trunc('month',current_date)+interval '1 month')::date);
 perform * from public.create_registration('Test E','0501234571',null,3,(date_trunc('month',current_date)+interval '1 month')::date);
 perform * from public.create_registration('Test F','0501234572',null,4,(date_trunc('month',current_date)+interval '1 month')::date);
 perform * from public.create_registration('Test G','0501234573',null,5,(date_trunc('month',current_date)+interval '1 month')::date);
 -- all full: waitlist open, join succeeds, no payment row created
 select count(*) into v from public.get_slot_availability() where waitlist_open;
 if v<>1 then raise exception 'FAIL waitlist not open'; end if;
 select * into b from public.join_waitlist('Test W','0501234574',null,
   (date_trunc('month',current_date)+interval '1 month')::date);
 if b.position<1 then raise exception 'FAIL waitlist position'; end if;
 raise notice 'ALL SQL CHECKS PASSED';
end $$;
rollback;
