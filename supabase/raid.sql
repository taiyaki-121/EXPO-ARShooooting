-- Stage event raid (大ボス戦). Run in Supabase → SQL Editor AFTER staff-key.sql.
-- Safe to run again: tables are created only if missing, functions are replaced.
--
-- raid_state   : one row, read by every phone and the /stage screen (realtime)
-- raid_actions : one row per player per turn (the move they picked + its damage)
-- Staff-only changes go through security-definer functions guarded by check_staff_key.

create table if not exists public.raid_state (
  id int primary key default 1 check (id = 1),
  boss_id text not null default '',
  hp int not null default 0,
  max_hp int not null default 0,
  turn int not null default 0,
  status text not null default 'idle' check (status in ('idle', 'choosing', 'paused', 'won')),
  deadline timestamptz,
  turn_seconds int not null default 20,
  team_charge boolean not null default false, -- majority picked 集中 last turn: this turn ×2
  finisher boolean not null default false,    -- boss is low: this turn is the 必殺技 turn
  last_result jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.raid_state (id) values (1) on conflict (id) do nothing;

create table if not exists public.raid_actions (
  boss_id text not null,
  turn int not null,
  player_id text not null,
  nickname text not null check (char_length(nickname) between 1 and 20),
  move_id text not null,
  move_kind text not null check (move_kind in ('attack', 'heal', 'guard', 'charge', 'finisher')),
  damage int not null check (damage between 0 and 1000),
  created_at timestamptz not null default now(),
  primary key (boss_id, turn, player_id)
);

alter table public.raid_state enable row level security;
alter table public.raid_actions enable row level security;

drop policy if exists "raid_state readable" on public.raid_state;
create policy "raid_state readable" on public.raid_state for select using (true);

drop policy if exists "raid_actions readable" on public.raid_actions;
create policy "raid_actions readable" on public.raid_actions for select using (true);

-- Players may only add a move for the turn that is open right now (2 s grace for lag)
drop policy if exists "raid_actions insert current turn" on public.raid_actions;
create policy "raid_actions insert current turn" on public.raid_actions for insert
with check (
  exists (
    select 1 from public.raid_state s
    where s.id = 1
      and s.status = 'choosing'
      and s.boss_id = raid_actions.boss_id
      and s.turn = raid_actions.turn
      and now() <= s.deadline + interval '2 seconds'
  )
);

grant select on public.raid_state to anon, authenticated;
grant select, insert on public.raid_actions to anon, authenticated;

-- Phones follow raid_state live
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'raid_state'
  ) then
    alter publication supabase_realtime add table public.raid_state;
  end if;
end $$;

-- Start (or restart) a raid boss. Clears that boss's old moves.
create or replace function public.raid_start(staff_key text, new_boss_id text, new_max_hp int, seconds int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.check_staff_key(staff_key) then
    raise exception 'invalid staff key' using errcode = '28000';
  end if;
  if new_max_hp < 1 or seconds < 5 then
    raise exception 'invalid raid settings';
  end if;
  delete from public.raid_actions where boss_id = new_boss_id;
  update public.raid_state set
    boss_id = new_boss_id, hp = new_max_hp, max_hp = new_max_hp, turn = 1,
    status = 'choosing', turn_seconds = seconds,
    deadline = now() + make_interval(secs => seconds),
    team_charge = false, finisher = false, last_result = '{}'::jsonb, updated_at = now()
  where id = 1;
end $$;

-- Pause / resume / back to idle. Resuming gives a fresh full turn.
create or replace function public.raid_set_status(staff_key text, new_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.check_staff_key(staff_key) then
    raise exception 'invalid staff key' using errcode = '28000';
  end if;
  if new_status not in ('idle', 'choosing', 'paused') then
    raise exception 'invalid status: %', new_status;
  end if;
  update public.raid_state set
    status = new_status,
    deadline = case when new_status = 'choosing' then now() + make_interval(secs => turn_seconds) else deadline end,
    updated_at = now()
  where id = 1;
end $$;

-- Close the current turn: sum everyone's damage, apply the team votes, open the next turn.
-- Idempotent: does nothing unless expected_turn is still open and its deadline has passed,
-- so several /stage tabs (or a double click) can't resolve a turn twice.
create or replace function public.raid_resolve(staff_key text, expected_turn int)
returns void language plpgsql security definer set search_path = public as $$
declare
  s public.raid_state;
  n int;
  raw_total int;
  total int;
  guard_votes int;
  charge_votes int;
  team_guard boolean;
  next_charge boolean;
  crit boolean := random() < 0.2;
  new_hp int;
  top jsonb;
begin
  if not public.check_staff_key(staff_key) then
    raise exception 'invalid staff key' using errcode = '28000';
  end if;
  select * into s from public.raid_state where id = 1 for update;
  if s.status <> 'choosing' or s.turn <> expected_turn or now() < s.deadline then
    return;
  end if;

  select count(*), coalesce(sum(damage), 0),
         count(*) filter (where move_kind = 'guard'),
         count(*) filter (where move_kind = 'charge')
    into n, raw_total, guard_votes, charge_votes
  from public.raid_actions where boss_id = s.boss_id and turn = s.turn;

  total := raw_total * (case when s.team_charge then 2 else 1 end);
  team_guard := n > 0 and guard_votes * 2 >= n;
  next_charge := n > 0 and charge_votes * 2 >= n;
  new_hp := greatest(0, s.hp - total);

  select coalesce(jsonb_agg(jsonb_build_object('nickname', nickname, 'damage', damage)), '[]'::jsonb)
    into top
  from (
    select nickname, damage from public.raid_actions
    where boss_id = s.boss_id and turn = s.turn and damage > 0
    order by damage desc limit 3
  ) t;

  update public.raid_state set
    hp = new_hp,
    turn = s.turn + 1,
    status = case when new_hp = 0 then 'won' else 'choosing' end,
    deadline = now() + make_interval(secs => s.turn_seconds),
    team_charge = next_charge,
    finisher = new_hp > 0 and new_hp <= ceil(s.max_hp * 0.15),
    last_result = jsonb_build_object(
      'turn', s.turn, 'players', n, 'damage', total, 'doubled', s.team_charge,
      'guard', team_guard, 'charge', next_charge, 'crit', crit, 'top', top
    ),
    updated_at = now()
  where id = 1;
end $$;

revoke all on function public.raid_start(text, text, int, int) from public;
revoke all on function public.raid_set_status(text, text) from public;
revoke all on function public.raid_resolve(text, int) from public;
grant execute on function public.raid_start(text, text, int, int) to anon, authenticated;
grant execute on function public.raid_set_status(text, text) to anon, authenticated;
grant execute on function public.raid_resolve(text, int) to anon, authenticated;
notify pgrst, 'reload schema';
