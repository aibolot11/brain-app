-- BrainUp online: players, games and ratings.
-- Paste the whole file into Supabase → SQL Editor → Run. Safe to run again.
-- Clients may only READ; every change goes through the "play" Edge Function,
-- which checks each move with the game engine before saving it.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nick text not null check (char_length(nick) between 2 and 16),
  chess int not null default 1200,
  checkers int not null default 1200,
  chess_games int not null default 0,
  checkers_games int not null default 0,
  wins int not null default 0,
  losses int not null default 0,
  draws int not null default 0,
  created_at timestamptz not null default now(),
  seen_at timestamptz not null default now()
);

create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('chess', 'checkers')),
  code text unique,
  is_public boolean not null default false,
  created_by uuid not null references public.profiles (id) on delete cascade,
  white uuid references public.profiles (id) on delete set null,
  black uuid references public.profiles (id) on delete set null,
  status text not null default 'waiting' check (status in ('waiting', 'active', 'finished', 'cancelled')),
  state jsonb not null,
  moves jsonb not null default '[]'::jsonb,
  ply int not null default 0,
  turn text not null default 'w' check (turn in ('w', 'b')),
  tc_min int,
  tc_inc int not null default 0,
  clock_w int,
  clock_b int,
  last_move_at timestamptz,
  result text check (result in ('w', 'b', 'draw')),
  reason text,
  rated boolean not null default true,
  white_before int,
  black_before int,
  white_delta int,
  black_delta int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists games_waiting on public.games (kind, status, is_public, created_at);
create index if not exists games_white on public.games (white, updated_at);
create index if not exists games_black on public.games (black, updated_at);

alter table public.profiles enable row level security;
alter table public.games enable row level security;

-- Everyone can see nicknames and ratings (leaderboard); players see their own games.
drop policy if exists "profiles are public" on public.profiles;
create policy "profiles are public" on public.profiles for select using (true);
drop policy if exists "players see their games" on public.games;
create policy "players see their games" on public.games for select to authenticated
  using ((select auth.uid()) in (white, black, created_by));

-- No insert/update/delete policies: with RLS on, clients cannot change anything directly.
revoke insert, update, delete on public.profiles, public.games from anon, authenticated;

-- Avatar ("icon.colour", see src/lib/avatars.ts)
alter table public.profiles add column if not exists avatar text not null default 'brain.5';

-- Cloud save of the app's progress; each player reads only their own (writes go through the server)
create table if not exists public.progress (
  id uuid primary key references auth.users (id) on delete cascade,
  data jsonb,
  updated_at timestamptz not null default now()
);
alter table public.progress enable row level security;
revoke all on public.progress from anon, authenticated;

-- Reports of rude nicknames (written only by the server)
create table if not exists public.reports (
  reporter uuid not null references public.profiles (id) on delete cascade,
  target uuid not null references public.profiles (id) on delete cascade,
  reason text,
  created_at timestamptz not null default now(),
  primary key (reporter, target)
);
alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;

-- Live updates of a game to both players
do $$ begin
  alter publication supabase_realtime add table public.games;
exception when duplicate_object then null; end $$;

-- Ends a game and updates both ratings (Elo) in one transaction. Only the server may call it.
create or replace function public.finish_game(gid uuid, res text, why text)
returns public.games
language plpgsql
security definer
set search_path = public
as $$
declare
  g public.games;
  pw public.profiles;
  pb public.profiles;
  sw numeric;
  ew numeric;
  kw int;
  kb int;
  dw int := 0;
  db int := 0;
  rw int;
  rb int;
  pair_games int;
begin
  select * into g from public.games where id = gid for update;
  if g.status <> 'active' then
    return g;
  end if;

  select * into pw from public.profiles where id = g.white for update;
  select * into pb from public.profiles where id = g.black for update;

  -- the same two players count for rating at most 3 times a day (against farming)
  select count(*) into pair_games from public.games
   where status = 'finished' and rated and kind = g.kind and updated_at > now() - interval '24 hours'
     and ((white = g.white and black = g.black) or (white = g.black and black = g.white));

  if g.white is not null and g.black is not null and g.white <> g.black and g.ply >= 2 and pair_games < 3 then
    rw := case when g.kind = 'chess' then pw.chess else pw.checkers end;
    rb := case when g.kind = 'chess' then pb.chess else pb.checkers end;
    kw := case when (case when g.kind = 'chess' then pw.chess_games else pw.checkers_games end) < 10 then 40 else 24 end;
    kb := case when (case when g.kind = 'chess' then pb.chess_games else pb.checkers_games end) < 10 then 40 else 24 end;
    sw := case res when 'w' then 1 when 'b' then 0 else 0.5 end;
    ew := 1 / (1 + power(10, (rb - rw) / 400.0));
    dw := round(kw * (sw - ew));
    db := round(kb * ((1 - sw) - (1 - ew)));
    if g.kind = 'chess' then
      update public.profiles set chess = greatest(100, chess + dw), chess_games = chess_games + 1 where id = g.white;
      update public.profiles set chess = greatest(100, chess + db), chess_games = chess_games + 1 where id = g.black;
    else
      update public.profiles set checkers = greatest(100, checkers + dw), checkers_games = checkers_games + 1 where id = g.white;
      update public.profiles set checkers = greatest(100, checkers + db), checkers_games = checkers_games + 1 where id = g.black;
    end if;
    update public.games set rated = true, white_before = rw, black_before = rb, white_delta = dw, black_delta = db where id = gid;
  else
    update public.games set rated = false where id = gid;
  end if;

  update public.profiles set
    wins = wins + (case when res = 'w' then 1 else 0 end),
    losses = losses + (case when res = 'b' then 1 else 0 end),
    draws = draws + (case when res = 'draw' then 1 else 0 end)
  where id = g.white;
  update public.profiles set
    wins = wins + (case when res = 'b' then 1 else 0 end),
    losses = losses + (case when res = 'w' then 1 else 0 end),
    draws = draws + (case when res = 'draw' then 1 else 0 end)
  where id = g.black;

  update public.games set status = 'finished', result = res, reason = why, updated_at = now()
   where id = gid returning * into g;
  return g;
end $$;

revoke execute on function public.finish_game(uuid, text, text) from public, anon, authenticated;
grant execute on function public.finish_game(uuid, text, text) to service_role;
