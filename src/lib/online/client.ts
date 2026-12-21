// Supabase connection for online play. The publishable key is meant to ship inside the app:
// it only allows what the database's row-level security and the "play" server function allow.
import '../polyfills';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, FunctionsHttpError, RealtimeChannel } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://iybkvjhcucjnmezaklig.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_NO-KRj-MppJ18jqL-6K3dg_dsExXi3I';

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});

export type Kind = 'chess' | 'checkers';
export type Side = 'w' | 'b';

export type Profile = {
  id: string;
  nick: string;
  avatar?: string;
  chess: number;
  checkers: number;
  chess_games: number;
  checkers_games: number;
  wins: number;
  losses: number;
  draws: number;
};

export type OnlineGame = {
  id: string;
  kind: Kind;
  code: string | null;
  is_public: boolean;
  created_by: string;
  white: string | null;
  black: string | null;
  status: 'waiting' | 'active' | 'finished' | 'cancelled';
  state: any;
  moves: any[];
  ply: number;
  turn: Side;
  tc_min: number | null;
  tc_inc: number;
  clock_w: number | null;
  clock_b: number | null;
  last_move_at: string | null;
  result: Side | 'draw' | null;
  reason: string | null;
  rated: boolean;
  white_before: number | null;
  black_before: number | null;
  white_delta: number | null;
  black_delta: number | null;
  updated_at: string;
};

/** Signs in as a guest the first time (no e-mail needed) and returns the user id */
export async function ensureUser(): Promise<string> {
  const { data } = await sb.auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: d, error } = await sb.auth.signInAnonymously();
  if (error || !d.user) throw new Error(error?.message?.includes('disabled') ? 'Онлайн ещё не включён на сервере' : 'Нет связи с сервером');
  return d.user.id;
}

export async function getProfile(id: string): Promise<Profile | null> {
  const { data } = await sb.from('profiles').select('*').eq('id', id).maybeSingle();
  return (data as Profile) ?? null;
}

export async function getProfiles(ids: (string | null)[]): Promise<Record<string, Profile>> {
  const list = ids.filter(Boolean) as string[];
  if (!list.length) return {};
  const { data } = await sb.from('profiles').select('*').in('id', list);
  return Object.fromEntries(((data ?? []) as Profile[]).map((p) => [p.id, p]));
}

export async function leaderboard(kind: Kind, limit = 20): Promise<Profile[]> {
  const { data } = await sb
    .from('profiles')
    .select('*')
    .gt(kind === 'chess' ? 'chess_games' : 'checkers_games', 0)
    .order(kind, { ascending: false })
    .limit(limit);
  return (data ?? []) as Profile[];
}

/** Calls the "play" server function; throws an Error with a Russian message on failure */
export async function api<T = { game: OnlineGame }>(action: string, body: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await sb.functions.invoke('play', { body: { action, ...body } });
  if (error) {
    let msg = 'Нет связи с сервером';
    if (error instanceof FunctionsHttpError) {
      try {
        msg = (await error.context.json()).error ?? msg;
      } catch {}
    }
    throw new Error(msg);
  }
  return data as T;
}

/** Live updates of one game (realtime, with a slow poll as a safety net). Returns a stop function. */
export function watchGame(id: string, onChange: (g: OnlineGame) => void): () => void {
  let stopped = false;
  const channel: RealtimeChannel = sb
    .channel(`game-${id}`)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'games', filter: `id=eq.${id}` }, (p) => {
      if (!stopped) onChange(p.new as OnlineGame);
    })
    .subscribe();
  const poll = setInterval(async () => {
    const { data } = await sb.from('games').select('*').eq('id', id).maybeSingle();
    if (data && !stopped) onChange(data as OnlineGame);
  }, 3000);
  return () => {
    stopped = true;
    clearInterval(poll);
    sb.removeChannel(channel);
  };
}

/** Time left for a side right now (ms), or null when the game has no clock */
export function clockNow(g: OnlineGame, side: Side, serverOffset = 0): number | null {
  if (g.tc_min == null) return null;
  const base = (side === 'w' ? g.clock_w : g.clock_b) ?? g.tc_min * 60_000;
  if (g.status !== 'active' || !g.last_move_at || g.turn !== side) return base;
  return Math.max(0, base - (Date.now() + serverOffset - Date.parse(g.last_move_at)));
}

/** Web address of the app; ?join=CODE opens the game straight away (see MemoryApp) */
export const APP_LINK = 'https://aibolot11.github.io/brain-app/';
import { currentLang } from '../i18n';
/** Privacy policy page (Russian for ru/uk, English otherwise) */
export const privacyLink = () => `${APP_LINK}privacy/?lang=${['ru', 'uk'].includes(currentLang()) ? 'ru' : 'en'}`;
export const inviteLink = (code: string) => `${APP_LINK}?join=${code}`;

/** Reports a player's nickname as rude (3 reports from different players replace it) */
export const reportPlayer = (target: string) => api<{ ok: boolean }>('report', { target, reason: 'nick' });

/** Deletes the online account (nick, rating, games) and signs out of it */
export async function deleteOnlineAccount(): Promise<void> {
  const { data } = await sb.auth.getSession();
  if (!data.session) return;
  await api<{ ok: boolean }>('delete_me');
  await sb.auth.signOut().catch(() => {});
}

export type PlayerGame = { id: string; kind: Kind; white: string | null; black: string | null; result: Side | 'draw' | null; reason: string | null; rated: boolean; white_delta: number | null; black_delta: number | null; updated_at: string };
export type PlayerCard = { profile: Profile; games: PlayerGame[]; opponents: Pick<Profile, 'id' | 'nick' | 'avatar'>[] };
export const playerCard = (id: string) => api<PlayerCard>('player', { id });
