// BrainUp online games: the only way to create, join and play a game.
// Every move is checked here with the same engines the app uses, and clocks are kept by the server,
// so a modified app cannot make illegal moves, play out of turn, or stop its clock.
// Deploy: bundled into one file by scripts/build-function.js and pasted in the Supabase dashboard.
import { createClient } from 'npm:@supabase/supabase-js@2';
import * as chess from '../../../src/lib/chess/engine.ts';
import * as ck from '../../../src/lib/checkers/engine.ts';

type Kind = 'chess' | 'checkers';
type Side = 'w' | 'b';
type Game = {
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
  updated_at: string;
  created_at: string;
};

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const TIME_CONTROLS = [null, 1, 3, 5, 10];
const FIRST_MOVE_MS = 60_000; // a game is dropped if a side does not make its first move in time
const IDLE_MS = 5 * 60_000; // games without clocks: a side that does not move for 5 minutes loses

function serviceKey(): string {
  const k = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (k) return k;
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (keys) {
    const o = JSON.parse(keys);
    return o.default ?? Object.values(o)[0];
  }
  throw new Error('no service key');
}
const db = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey(), { auth: { persistSession: false, autoRefreshToken: false } });

class Fail extends Error {
  constructor(public status: number, msg: string) {
    super(msg);
  }
}
const fail = (status: number, msg: string): never => {
  throw new Fail(status, msg);
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const other = (s: Side): Side => (s === 'w' ? 'b' : 'w');
const colorOf = (g: Game, uid: string): Side | null => (g.white === uid ? 'w' : g.black === uid ? 'b' : null);
const now = () => Date.now();

function cleanNick(raw: unknown): string {
  const s = String(raw ?? '')
    .replace(/[^\p{L}\p{N}_\- ]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
  if (s.length < 2) fail(400, 'Ник: от 2 до 16 букв или цифр');
  return s;
}

function startState(kind: Kind) {
  if (kind === 'chess') {
    const p = chess.fromFEN();
    return { fen: chess.toFEN(p), keys: [chess.positionKey(p)] };
  }
  return ck.startPos();
}

async function load(id: unknown): Promise<Game> {
  const { data, error } = await db.from('games').select('*').eq('id', String(id)).maybeSingle();
  if (error) fail(500, error.message);
  if (!data) fail(404, 'Игра не найдена');
  return data as Game;
}

async function finish(g: Game, result: Side | 'draw', reason: string): Promise<Game> {
  const { data, error } = await db.rpc('finish_game', { gid: g.id, res: result, why: reason });
  if (error) fail(500, error.message);
  return data as Game;
}

/** On time-out the side with time left wins, unless it has nothing to mate with */
function timeoutResult(g: Game, loser: Side): Side | 'draw' {
  const winner = other(loser);
  if (g.kind === 'chess') {
    const p = chess.fromFEN(g.state.fen);
    const can = p.b.some((x) => x && chess.colorOf(x) === winner && x.toLowerCase() !== 'k');
    return can ? winner : 'draw';
  }
  return winner;
}

/** Time the side to move has left right now (ms), or null without clocks / before the clock starts */
function timeLeft(g: Game): number | null {
  if (g.tc_min == null || !g.last_move_at) return null;
  const c = g.turn === 'w' ? g.clock_w! : g.clock_b!;
  return c - (now() - Date.parse(g.last_move_at));
}

async function newGame(uid: string, kind: Kind, tc: number | null, isPublic: boolean): Promise<Game> {
  // one open game per player: drop earlier waiting ones
  await db.from('games').update({ status: 'cancelled', code: null, updated_at: new Date().toISOString() }).eq('created_by', uid).eq('status', 'waiting');
  const youWhite = Math.random() < 0.5;
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const { data, error } = await db
      .from('games')
      .insert({
        kind,
        code,
        is_public: isPublic,
        created_by: uid,
        white: youWhite ? uid : null,
        black: youWhite ? null : uid,
        state: startState(kind),
        tc_min: tc,
        tc_inc: tc === 3 ? 2 : 0,
        clock_w: tc ? tc * 60_000 : null,
        clock_b: tc ? tc * 60_000 : null,
      })
      .select('*')
      .single();
    if (!error) return data as Game;
    if (!String(error.message).includes('duplicate')) fail(500, error.message);
  }
  return fail(500, 'Не удалось создать игру');
}

async function join(uid: string, g: Game): Promise<Game | null> {
  if (g.status !== 'waiting') return null;
  if (g.created_by === uid) fail(400, 'Это твоя игра — отправь код другу');
  const patch: Record<string, unknown> = { status: 'active', updated_at: new Date().toISOString(), code: null };
  if (!g.white) patch.white = uid;
  else patch.black = uid;
  const { data } = await db.from('games').update(patch).eq('id', g.id).eq('status', 'waiting').select('*').maybeSingle();
  return (data as Game) ?? null;
}

const handlers: Record<string, (uid: string, b: any) => Promise<unknown>> = {
  async hello(uid, b) {
    const nick = cleanNick(b.nick);
    const { data, error } = await db.from('profiles').upsert({ id: uid, nick, seen_at: new Date().toISOString() }).select('*').single();
    if (error) fail(500, error.message);
    return { profile: data };
  },

  async create(uid, b) {
    const kind: Kind = b.kind === 'checkers' ? 'checkers' : 'chess';
    const tc = TIME_CONTROLS.includes(b.tc ?? null) ? (b.tc ?? null) : 5;
    return { game: await newGame(uid, kind, tc, false) };
  },

  async join(uid, b) {
    const code = String(b.code ?? '').replace(/\D/g, '');
    const { data } = await db.from('games').select('*').eq('code', code).eq('status', 'waiting').maybeSingle();
    if (!data) fail(404, 'Игра с таким кодом не найдена');
    const g = await join(uid, data as Game);
    if (!g) fail(409, 'Кто-то уже присоединился к этой игре');
    return { game: g };
  },

  async quick(uid, b) {
    const kind: Kind = b.kind === 'checkers' ? 'checkers' : 'chess';
    const tc = TIME_CONTROLS.includes(b.tc ?? null) ? (b.tc ?? null) : 5;
    let q = db
      .from('games')
      .select('*')
      .eq('kind', kind)
      .eq('status', 'waiting')
      .eq('is_public', true)
      .neq('created_by', uid)
      .gt('created_at', new Date(now() - 3 * 60_000).toISOString())
      .order('created_at', { ascending: true })
      .limit(5);
    q = tc == null ? q.is('tc_min', null) : q.eq('tc_min', tc);
    const { data } = await q;
    for (const g of (data ?? []) as Game[]) {
      const joined = await join(uid, g);
      if (joined) return { game: joined };
    }
    return { game: await newGame(uid, kind, tc, true) };
  },

  async cancel(uid, b) {
    const g = await load(b.id);
    if (g.created_by !== uid || g.status !== 'waiting') fail(400, 'Эту игру нельзя отменить');
    await db.from('games').update({ status: 'cancelled', code: null, updated_at: new Date().toISOString() }).eq('id', g.id).eq('status', 'waiting');
    return { ok: true };
  },

  async move(uid, b) {
    let g = await load(b.id);
    const me = colorOf(g, uid);
    if (!me) fail(403, 'Ты не играешь в этой игре');
    if (g.status !== 'active') fail(409, 'Игра уже закончилась');
    if (g.turn !== me) fail(409, 'Сейчас ход соперника');
    if (b.ply !== g.ply) fail(409, 'Позиция изменилась');

    // clocks
    const left = timeLeft(g);
    if (left !== null && left <= 0) return { game: await finish(g, timeoutResult(g, me!), 'Время вышло') };
    let clocks: { clock_w?: number; clock_b?: number } = {};
    if (left !== null) clocks = { [me === 'w' ? 'clock_w' : 'clock_b']: left + g.tc_inc * 1000 };

    let state: any;
    let over: { result: Side | 'draw'; reason: string } | null = null;
    let record: unknown;
    if (g.kind === 'chess') {
      const p = chess.fromFEN(g.state.fen);
      const m = chess.legalMoves(p).find((x) => x.from === b.move?.from && x.to === b.move?.to && (x.promo ?? null) === (b.move?.promo ?? null));
      if (!m) fail(400, 'Такой ход невозможен');
      const n = chess.makeMove(p, m!);
      const keys = [...g.state.keys, chess.positionKey(n)];
      const s = chess.status(n, keys);
      state = { fen: chess.toFEN(n), keys: keys.slice(-120) };
      if (s.over) over = { result: s.result, reason: s.reason };
      record = { from: m!.from, to: m!.to, promo: m!.promo ?? null, capture: !!m!.capture };
    } else {
      const p = g.state as ck.CPos;
      const path: number[] = Array.isArray(b.move?.path) ? b.move.path : [];
      const m = ck.legalMoves(p).find((x) => x.path.length === path.length && x.path.every((v, i) => v === path[i]));
      if (!m) fail(400, 'Такой ход невозможен');
      const n = ck.makeMove(p, m!);
      const s = ck.status(n);
      state = n;
      if (s.over) over = { result: s.result, reason: s.reason };
      record = { path: m!.path, captured: m!.captured.length };
    }

    const { data, error } = await db
      .from('games')
      .update({
        state,
        moves: [...g.moves, record],
        ply: g.ply + 1,
        turn: other(me!),
        last_move_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        ...clocks,
      })
      .eq('id', g.id)
      .eq('ply', g.ply)
      .eq('status', 'active')
      .select('*')
      .maybeSingle();
    if (error) fail(500, error.message);
    if (!data) fail(409, 'Позиция изменилась');
    g = data as Game;
    if (over) g = await finish(g, over.result, over.reason);
    return { game: g };
  },

  async resign(uid, b) {
    const g = await load(b.id);
    const me = colorOf(g, uid);
    if (g.status === 'waiting' && g.created_by === uid) return handlers.cancel(uid, b);
    if (!me || g.status !== 'active') fail(400, 'Нельзя сдаться в этой игре');
    return { game: await finish(g, other(me!), 'Сдача') };
  },

  /** Ends the game when the opponent ran out of time or went away */
  async claim(uid, b) {
    const g = await load(b.id);
    const me = colorOf(g, uid);
    if (!me || g.status !== 'active') return { game: g };
    if (g.turn === me) return { game: g };
    const since = now() - Date.parse(g.last_move_at ?? g.updated_at);
    if (g.ply < 2 && since > FIRST_MOVE_MS) return { game: await finish(g, me, 'Соперник не сделал первый ход') };
    const left = timeLeft(g);
    if (left !== null && left <= 0) return { game: await finish(g, timeoutResult(g, g.turn), 'Время вышло') };
    if (g.tc_min == null && since > IDLE_MS) return { game: await finish(g, me, 'Соперник покинул игру') };
    return { game: g };
  },
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    const { data: auth } = await db.auth.getUser(token);
    if (!auth?.user) fail(401, 'Нужно войти');
    const body = await req.json().catch(() => ({}));
    const h = handlers[String(body.action)];
    if (!h) fail(400, 'Неизвестное действие');
    if (body.action !== 'hello') {
      const { data: prof } = await db.from('profiles').select('id').eq('id', auth.user!.id).maybeSingle();
      if (!prof) fail(400, 'Сначала выбери ник');
    }
    return json(await h(auth.user!.id, body));
  } catch (e) {
    if (e instanceof Fail) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: 'Ошибка сервера' }, 500);
  }
});
