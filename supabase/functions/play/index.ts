// BrainUp online games: the only way to create, join and play a game.
// Every move is checked here with the same engines the app uses, and clocks are kept by the server,
// so a modified app cannot make illegal moves, play out of turn, or stop its clock.
// Deploy: bundled into one file by scripts/build-function.js and pasted in the Supabase dashboard.
import { createClient } from 'npm:@supabase/supabase-js@2';
import * as chess from '../../../src/lib/chess/engine.ts';
import * as ck from '../../../src/lib/checkers/engine.ts';
import { DEFAULT_AVATAR, validAvatar } from '../../../src/lib/avatars.ts';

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

// Nicknames are seen by other players, so rude words and fake "official" names are refused.
// Both a Latin and a Cyrillic reading of the nick are checked (0→o, 3→e, @→a, х↔x, р↔p…),
// with repeated letters squeezed, so "fuuuck", "f u c k" and "хуй" written in Latin are caught.
const BAD = [
  'хуй', 'хуе', 'хуи', 'хуя', 'пизд', 'ебат', 'ебан', 'ебал', 'еблан', 'бляд', 'блят', 'сука', 'суки', 'мудак', 'мудил', 'пидор', 'пидар', 'гандон', 'шлюх', 'залуп', 'дроч',
  'fuck', 'fuk', 'shit', 'bitch', 'cunt', 'pussy', 'whore', 'slut', 'nigg', 'faggot', 'retard', 'porn', 'nazi', 'hitler', 'asshole',
  'puta', 'mierda', 'pendej', 'caralho', 'porra', 'scheis', 'fotze', 'putain', 'salope', 'connard', 'cazzo', 'stronz', 'orospu', 'siktir', 'kurwa', 'chuj', 'pierdol',
];
const RESERVED = ['admin', 'moder', 'support', 'brainup', 'official', 'админ', 'модер', 'поддержк'];
const LAT: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', к: 'k', м: 'm', н: 'h', в: 'b', т: 't', и: 'u', й: 'u', ё: 'e' };
const CYR: Record<string, string> = { '0': 'о', s: 'с', '3': 'е', '@': 'а', '6': 'б', a: 'а', e: 'е', o: 'о', p: 'р', c: 'с', y: 'у', x: 'х', k: 'к', m: 'м', h: 'н', b: 'в', t: 'т', u: 'и', i: 'и', ё: 'е', й: 'и' };
const squeeze = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}@$]/gu, '').replace(/(.)\1+/g, '$1');
const map = (s: string, m: Record<string, string>) => [...s].map((ch) => m[ch] ?? ch).join('');
export function rudeNick(nick: string): boolean {
  const s = squeeze(nick);
  const forms = [s, squeeze(map(s, LAT)), squeeze(map(s, CYR)), squeeze(map(s, { ...CYR, u: 'у' }))];
  const words = [...BAD, ...RESERVED].flatMap((w) => [squeeze(w), squeeze(map(w, LAT)), squeeze(map(w, CYR))]);
  return forms.some((f) => words.some((w) => f.includes(w)));
}

function cleanNick(raw: unknown): string {
  // English letters, digits, space, _ and - only: every player can read and type every nick
  const s = String(raw ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!/^[A-Za-z0-9_\- ]{2,16}$/.test(s)) fail(400, 'Ник: от 2 до 16 английских букв или цифр');
  if (rudeNick(s)) fail(400, 'Такой ник нельзя, выбери другой');
  return s;
}

// Simple flood guard (per server instance): at most 90 requests a minute per player,
// and at most 12 wrong invite codes a minute (so codes cannot be guessed).
const hits = new Map<string, number[]>();
function limit(key: string, max: number) {
  const t = now();
  const list = (hits.get(key) ?? []).filter((x) => t - x < 60_000);
  if (list.length >= max) fail(429, 'Слишком часто, подожди минуту');
  list.push(t);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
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

const MAX_OFFERS = 3;

/** Draw-offer fields kept from one state to the next: only the mover's own offer survives a move */
function carryOffer(prev: any, next: any, mover: Side) {
  return {
    ...next,
    offer: prev?.offer === mover ? mover : null,
    offers_w: Number(prev?.offers_w ?? 0),
    offers_b: Number(prev?.offers_b ?? 0),
  };
}

/** Writes a new state for the same position (no move): fails if a move happened meanwhile */
async function patchState(g: Game, state: any): Promise<Game> {
  const { data, error } = await db
    .from('games')
    .update({ state, updated_at: new Date().toISOString() })
    .eq('id', g.id)
    .eq('ply', g.ply)
    .eq('status', 'active')
    .select('*')
    .maybeSingle();
  if (error) fail(500, error.message);
  if (!data) fail(409, 'Позиция изменилась');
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
    const row: Record<string, unknown> = { id: uid, nick, seen_at: new Date().toISOString() };
    if (validAvatar(b.avatar)) row.avatar = b.avatar;
    const { data, error } = await db.from('profiles').upsert(row).select('*').single();
    if (error) fail(500, error.message);
    return { profile: data };
  },

  /** Changes the nick and/or the avatar */
  async profile(uid, b) {
    const patch: Record<string, unknown> = { seen_at: new Date().toISOString() };
    if (b.nick !== undefined) patch.nick = cleanNick(b.nick);
    if (b.avatar !== undefined) patch.avatar = validAvatar(b.avatar) ? b.avatar : DEFAULT_AVATAR;
    const { data, error } = await db.from('profiles').update(patch).eq('id', uid).select('*').single();
    if (error) fail(500, error.message);
    return { profile: data };
  },

  /** Turns the guest account into a real one: e-mail + password, to sign in on another phone */
  async register(uid, b) {
    limit('register:' + uid, 5);
    const email = String(b.email ?? '').trim().toLowerCase();
    const password = String(b.password ?? '');
    if (!/^[^\s@]{1,64}@[^\s@]{1,255}\.[a-z]{2,}$/.test(email) || email.length > 200) fail(400, 'Неверный email');
    if (password.length < 8 || password.length > 72) fail(400, 'Пароль: от 8 до 72 символов');
    const { data: u } = await db.auth.admin.getUserById(uid);
    if (u?.user?.email) fail(400, 'У аккаунта уже есть email');
    const { error } = await db.auth.admin.updateUserById(uid, { email, password, email_confirm: true });
    if (error) fail(400, /already|exists|registered/i.test(error.message) ? 'Этот email уже занят' : 'Не удалось создать аккаунт');
    return { ok: true, email };
  },

  /** Cloud save of the app's progress (only the owner can read it back) */
  async save_progress(uid, b) {
    limit('save:' + uid, 10);
    const text = JSON.stringify(b.data ?? null);
    if (text.length > 200_000) fail(400, 'Слишком большой прогресс');
    const { error } = await db.from('progress').upsert({ id: uid, data: b.data, updated_at: new Date().toISOString() });
    if (error) fail(500, error.message);
    return { ok: true };
  },

  async load_progress(uid) {
    const { data } = await db.from('progress').select('data, updated_at').eq('id', uid).maybeSingle();
    return { data: data?.data ?? null, updated_at: data?.updated_at ?? null };
  },

  /** A player's public card: profile and the last finished games */
  async player(_uid, b) {
    const id = String(b.id ?? '');
    if (!/^[0-9a-f-]{36}$/.test(id)) fail(400, 'Игрок не найден');
    const { data: p } = await db.from('profiles').select('*').eq('id', id).maybeSingle();
    if (!p) fail(404, 'Игрок не найден');
    const { data: games } = await db
      .from('games')
      .select('id, kind, white, black, result, reason, rated, white_delta, black_delta, updated_at')
      .eq('status', 'finished')
      .or(`white.eq.${id},black.eq.${id}`)
      .order('updated_at', { ascending: false })
      .limit(10);
    const ids = [...new Set((games ?? []).flatMap((g: any) => [g.white, g.black]).filter((x: string | null) => x && x !== id))];
    const { data: opps } = ids.length ? await db.from('profiles').select('id, nick, avatar').in('id', ids) : { data: [] };
    return { profile: p, games: games ?? [], opponents: opps ?? [] };
  },

  async create(uid, b) {
    const kind: Kind = b.kind === 'checkers' ? 'checkers' : 'chess';
    const tc = TIME_CONTROLS.includes(b.tc ?? null) ? (b.tc ?? null) : 5;
    return { game: await newGame(uid, kind, tc, false) };
  },

  async join(uid, b) {
    const code = String(b.code ?? '').replace(/\D/g, '');
    const { data } = await db.from('games').select('*').eq('code', code).eq('status', 'waiting').maybeSingle();
    if (!data) {
      limit('code:' + uid, 12);
      fail(404, 'Игра с таким кодом не найдена');
    }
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

    state = carryOffer(g.state, state, me!);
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

  /** Offer a draw (online). The offer lives in the game state until answered or the opponent moves. */
  async draw_offer(uid, b) {
    const g = await load(b.id);
    const me = colorOf(g, uid);
    if (!me || g.status !== 'active') fail(400, 'Игра уже закончилась');
    if (g.ply < 2) fail(400, 'Ничью можно предложить после первых ходов');
    if (g.state?.offer) fail(409, g.state.offer === me ? 'Ты уже предложил ничью' : 'Соперник уже предлагает ничью — ответь ему');
    const used = Number(g.state?.[`offers_${me}`] ?? 0);
    if (used >= MAX_OFFERS) fail(429, 'Больше предлагать ничью в этой партии нельзя');
    return { game: await patchState(g, { ...g.state, offer: me, [`offers_${me}`]: used + 1 }) };
  },

  /** Accept or decline the opponent's draw offer */
  async draw_answer(uid, b) {
    const g = await load(b.id);
    const me = colorOf(g, uid);
    if (!me || g.status !== 'active') fail(400, 'Игра уже закончилась');
    if (g.state?.offer !== other(me!)) fail(409, 'Предложение ничьей уже не действует');
    if (b.accept === true) return { game: await finish(g, 'draw', 'Ничья по соглашению') };
    return { game: await patchState(g, { ...g.state, offer: null }) };
  },

  async resign(uid, b) {
    const g = await load(b.id);
    const me = colorOf(g, uid);
    if (g.status === 'waiting' && g.created_by === uid) return handlers.cancel(uid, b);
    if (!me || g.status !== 'active') fail(400, 'Нельзя сдаться в этой игре');
    return { game: await finish(g, other(me!), 'Сдача') };
  },

  /** Deletes the player's online account: open games are cancelled or lost, then the user is removed */
  async delete_me(uid) {
    await db.from('games').update({ status: 'cancelled', code: null, updated_at: new Date().toISOString() }).eq('created_by', uid).eq('status', 'waiting');
    const { data } = await db.from('games').select('*').eq('status', 'active').or(`white.eq.${uid},black.eq.${uid}`);
    for (const g of (data ?? []) as Game[]) await finish(g, other(colorOf(g, uid)!), 'Сдача');
    const { error } = await db.auth.admin.deleteUser(uid);
    if (error) fail(500, error.message);
    return { ok: true };
  },

  /** Reports a rude nickname. After 3 different players report it, the nick is replaced. */
  async report(uid, b) {
    const target = String(b.target ?? '');
    if (!/^[0-9a-f-]{36}$/.test(target) || target === uid) fail(400, 'Нельзя пожаловаться');
    limit('report:' + uid, 10);
    await db.from('reports').upsert({ reporter: uid, target, reason: String(b.reason ?? 'nick').slice(0, 40) });
    const { count } = await db.from('reports').select('reporter', { count: 'exact', head: true }).eq('target', target);
    if ((count ?? 0) >= 3) {
      await db.from('profiles').update({ nick: 'Player' + target.slice(0, 4) }).eq('id', target);
      await db.from('reports').delete().eq('target', target);
    }
    return { ok: true };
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
    const h = Object.hasOwn(handlers, String(body.action)) ? handlers[String(body.action)] : null;
    if (!h) fail(400, 'Неизвестное действие');
    limit('req:' + auth.user!.id, 90);
    if (!['hello', 'delete_me', 'register', 'save_progress', 'load_progress'].includes(body.action)) {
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
