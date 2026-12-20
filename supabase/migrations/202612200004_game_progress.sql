-- Sally Music World Phase 1: server-side student game progress (2026-12-20)
-- Guest play is local-only (browser) and labeled as such. This migration is
-- the AUTHENTICATED phase design: progress + coin ledger in Postgres with
-- RLS (own rows only, admin read), idempotent awards (one payout per
-- idempotency key, ever), server-fixed award amounts (client amount is
-- never trusted). Virtual coins only: no real money/purchases/gambling/
-- loot boxes/chat/public child profiles. No PII in game tables.
-- Run after 001-003. Award amounts mirror js/games-logic.mjs DIFFICULTIES.

create table if not exists public.game_progress(
  user_id uuid primary key references auth.users(id) on delete cascade,
  xp int not null default 0 check(xp>=0),
  coins int not null default 0 check(coins>=0),
  correct_count int not null default 0 check(correct_count>=0),
  answered_count int not null default 0 check(answered_count>=0),
  avatar jsonb not null default '{"color":"burgundy","accessory":"none"}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());

-- Append-only ledger: the unique (user_id,idempotency_key) is the
-- double-award guard. Repeat submissions return the original award.
create table if not exists public.game_coin_ledger(
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  idempotency_key text not null check(char_length(idempotency_key) between 8 and 128),
  game text not null check(game in ('note_detective','scale_explorer')),
  difficulty text not null check(difficulty in ('beginner','medium','advanced')),
  correct boolean not null,
  coins_awarded int not null check(coins_awarded>=0),
  xp_awarded int not null check(xp_awarded>=0),
  created_at timestamptz not null default now(),
  unique(user_id,idempotency_key));

create table if not exists public.game_badges(
  user_id uuid not null references auth.users(id) on delete cascade,
  badge_id text not null check(badge_id in
    ('first_steps','note_star','scale_explorer','coin_collector','level_3')),
  earned_at timestamptz not null default now(),
  primary key(user_id,badge_id));

alter table public.game_progress enable row level security;
alter table public.game_coin_ledger enable row level security;
alter table public.game_badges enable row level security;

create policy own_game_progress on public.game_progress for select
  using(user_id=auth.uid() or public.is_admin());
create policy own_game_ledger on public.game_coin_ledger for select
  using(user_id=auth.uid() or public.is_admin());
create policy own_game_badges on public.game_badges for select
  using(user_id=auth.uid() or public.is_admin());
-- No direct insert/update policies: writes only via the RPC below.

revoke all on public.game_progress,public.game_coin_ledger,public.game_badges
  from anon,authenticated;
grant select on public.game_progress,public.game_coin_ledger,public.game_badges
  to authenticated; -- still gated by RLS above

-- Award one answered question. Server decides amounts; a repeated
-- idempotency_key (double-tap, retry, replayed request) pays nothing twice.
create or replace function public.award_game_answer(
  p_idempotency_key text,p_game text,p_difficulty text,p_correct boolean)
returns table(coins_awarded int,xp_awarded int,total_coins int,total_xp int,
              duplicate boolean)
language plpgsql security definer set search_path=public as $$
declare v_user uuid:=auth.uid(); v_coins int; v_xp int; v_inserted int;
begin
 if v_user is null then raise exception 'forbidden'; end if;
 if p_game not in ('note_detective','scale_explorer')
   then raise exception 'invalid_game'; end if;
 select case p_difficulty when 'beginner' then 5 when 'medium' then 10
        when 'advanced' then 20 end,
        case p_difficulty when 'beginner' then 10 when 'medium' then 20
        when 'advanced' then 40 end
   into v_coins,v_xp;
 if v_coins is null then raise exception 'invalid_difficulty'; end if;
 if not coalesce(p_correct,false) then v_coins:=0; v_xp:=0; end if;
 insert into public.game_progress(user_id) values(v_user)
  on conflict(user_id) do nothing;
 insert into public.game_coin_ledger(user_id,idempotency_key,game,difficulty,
   correct,coins_awarded,xp_awarded)
  values(v_user,p_idempotency_key,p_game,p_difficulty,
         coalesce(p_correct,false),v_coins,v_xp)
  on conflict(user_id,idempotency_key) do nothing;
 get diagnostics v_inserted=row_count;
 if v_inserted=1 then
  update public.game_progress
     set coins=coins+v_coins,xp=xp+v_xp,
         answered_count=answered_count+1,
         correct_count=correct_count+(case when p_correct then 1 else 0 end),
         updated_at=now()
   where user_id=v_user;
 else
  -- duplicate: report the ORIGINAL award, totals unchanged
  select l.coins_awarded,l.xp_awarded into v_coins,v_xp
    from public.game_coin_ledger l
   where l.user_id=v_user and l.idempotency_key=p_idempotency_key;
 end if;
 return query select v_coins,v_xp,p.coins,p.xp,(v_inserted=0)
   from public.game_progress p where p.user_id=v_user;
end $$;
grant execute on function public.award_game_answer(text,text,text,boolean)
  to authenticated;
