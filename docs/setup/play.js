// @ts-nocheck
// BrainUp "play" Edge Function: bundled by scripts/build-function.js from supabase/functions/play/index.ts

// supabase/functions/play/index.ts
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// src/lib/chess/engine.ts
var START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
var colorOf = (p) => !p ? null : p === p.toUpperCase() ? "w" : "b";
var opp = (c) => c === "w" ? "b" : "w";
var rc = (i) => [i >> 3, i & 7];
var on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
function fromFEN(fen = START) {
  const [rows, turn, castle, ep, half] = fen.split(" ");
  const b = [];
  for (const ch of rows.replace(/\//g, "")) {
    if (/\d/.test(ch)) for (let i = 0; i < +ch; i++) b.push("");
    else b.push(ch);
  }
  const epSq = ep && ep !== "-" ? (8 - +ep[1]) * 8 + (ep.charCodeAt(0) - 97) : -1;
  return { b, turn, castle: castle === "-" ? "" : castle, ep: epSq, half: +half || 0 };
}
function toFEN(p) {
  let s = "";
  for (let r = 0; r < 8; r++) {
    let e = 0;
    for (let c = 0; c < 8; c++) {
      const x = p.b[r * 8 + c];
      if (!x) e++;
      else {
        if (e) s += e;
        e = 0;
        s += x;
      }
    }
    if (e) s += e;
    if (r < 7) s += "/";
  }
  const ep = p.ep < 0 ? "-" : String.fromCharCode(97 + (p.ep & 7)) + (8 - (p.ep >> 3));
  return `${s} ${p.turn} ${p.castle || "-"} ${ep} ${p.half} 1`;
}
var KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
var KG = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
var DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
var ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];
function isAttacked(b, sq, by) {
  const [r, c] = rc(sq);
  const up = by === "w" ? 1 : -1;
  for (const dc of [-1, 1]) {
    const rr = r + up, cc = c + dc;
    if (on(rr, cc) && b[rr * 8 + cc] === (by === "w" ? "P" : "p")) return true;
  }
  for (const [dr, dc] of KN) {
    const rr = r + dr, cc = c + dc;
    if (on(rr, cc) && b[rr * 8 + cc] === (by === "w" ? "N" : "n")) return true;
  }
  for (const [dr, dc] of KG) {
    const rr = r + dr, cc = c + dc;
    if (on(rr, cc) && b[rr * 8 + cc] === (by === "w" ? "K" : "k")) return true;
  }
  const slide = (dirs, kinds) => {
    for (const [dr, dc] of dirs) {
      let rr = r + dr, cc = c + dc;
      while (on(rr, cc)) {
        const x = b[rr * 8 + cc];
        if (x) {
          if (colorOf(x) === by && kinds.includes(x.toLowerCase())) return true;
          break;
        }
        rr += dr;
        cc += dc;
      }
    }
    return false;
  };
  return slide(DIAG, "bq") || slide(ORTH, "rq");
}
var kingSq = (b, c) => b.indexOf(c === "w" ? "K" : "k");
var inCheck = (p, c = p.turn) => isAttacked(p.b, kingSq(p.b, c), opp(c));
function pseudo(p) {
  const { b, turn } = p;
  const out = [];
  for (let i = 0; i < 64; i++) {
    const x = b[i];
    if (!x || colorOf(x) !== turn) continue;
    const [r, c] = rc(i);
    const t = x.toLowerCase();
    const add = (to) => {
      const target = b[to];
      if (target && colorOf(target) === turn) return false;
      out.push({ from: i, to, capture: !!target });
      return !target;
    };
    if (t === "p") {
      const dir = turn === "w" ? -1 : 1;
      const startRow = turn === "w" ? 6 : 1;
      const lastRow = turn === "w" ? 0 : 7;
      const push = (to, capture, ep = false) => {
        if (to >> 3 === lastRow) for (const pr of "qrbn") out.push({ from: i, to, capture, promo: turn === "w" ? pr.toUpperCase() : pr });
        else out.push({ from: i, to, capture, ep });
      };
      const one = (r + dir) * 8 + c;
      if (on(r + dir, c) && !b[one]) {
        push(one, false);
        const two = (r + 2 * dir) * 8 + c;
        if (r === startRow && !b[two]) out.push({ from: i, to: two });
      }
      for (const dc of [-1, 1]) {
        if (!on(r + dir, c + dc)) continue;
        const to = (r + dir) * 8 + c + dc;
        if (b[to] && colorOf(b[to]) !== turn) push(to, true);
        else if (to === p.ep) push(to, true, true);
      }
    } else if (t === "n" || t === "k") {
      for (const [dr, dc] of t === "n" ? KN : KG) if (on(r + dr, c + dc)) add((r + dr) * 8 + c + dc);
      if (t === "k") {
        const row = turn === "w" ? 7 : 0;
        const them = opp(turn);
        if (i === row * 8 + 4 && !isAttacked(b, i, them)) {
          const [kS, qS] = turn === "w" ? ["K", "Q"] : ["k", "q"];
          if (p.castle.includes(kS) && !b[i + 1] && !b[i + 2] && b[i + 3]?.toLowerCase() === "r" && !isAttacked(b, i + 1, them) && !isAttacked(b, i + 2, them))
            out.push({ from: i, to: i + 2, castle: "K" });
          if (p.castle.includes(qS) && !b[i - 1] && !b[i - 2] && !b[i - 3] && b[i - 4]?.toLowerCase() === "r" && !isAttacked(b, i - 1, them) && !isAttacked(b, i - 2, them))
            out.push({ from: i, to: i - 2, castle: "Q" });
        }
      }
    } else {
      const dirs = t === "b" ? DIAG : t === "r" ? ORTH : [...DIAG, ...ORTH];
      for (const [dr, dc] of dirs) {
        let rr = r + dr, cc = c + dc;
        while (on(rr, cc) && add(rr * 8 + cc)) {
          rr += dr;
          cc += dc;
        }
      }
    }
  }
  return out;
}
function makeMove(p, m) {
  const b = p.b.slice();
  const x = b[m.from];
  const t = x.toLowerCase();
  b[m.to] = m.promo ?? x;
  b[m.from] = "";
  if (m.ep) b[m.to + (p.turn === "w" ? 8 : -8)] = "";
  if (m.castle === "K") {
    b[m.to - 1] = b[m.to + 1];
    b[m.to + 1] = "";
  } else if (m.castle === "Q") {
    b[m.to + 1] = b[m.to - 2];
    b[m.to - 2] = "";
  }
  let castle = p.castle;
  const strip = (s) => castle = castle.replace(s, "");
  if (x === "K") strip("K"), strip("Q");
  if (x === "k") strip("k"), strip("q");
  for (const sq of [m.from, m.to]) {
    if (sq === 63) strip("K");
    if (sq === 56) strip("Q");
    if (sq === 7) strip("k");
    if (sq === 0) strip("q");
  }
  const ep = t === "p" && Math.abs(m.to - m.from) === 16 ? (m.to + m.from) / 2 : -1;
  return { b, turn: opp(p.turn), castle, ep, half: t === "p" || m.capture ? 0 : p.half + 1 };
}
function legalMoves(p) {
  return pseudo(p).filter((m) => {
    const n = makeMove(p, m);
    return !isAttacked(n.b, kingSq(n.b, p.turn), n.turn);
  });
}
function insufficient(b) {
  const pieces = b.filter((x) => x && x.toLowerCase() !== "k");
  if (pieces.length === 0) return true;
  return pieces.length === 1 && "nb".includes(pieces[0].toLowerCase());
}
var positionKey = (p) => toFEN(p).split(" ").slice(0, 4).join(" ");
function status(p, history = []) {
  const moves = legalMoves(p);
  const check = inCheck(p);
  if (!moves.length) return check ? { over: true, result: opp(p.turn), reason: "\u041C\u0430\u0442" } : { over: true, result: "draw", reason: "\u041F\u0430\u0442" };
  if (insufficient(p.b)) return { over: true, result: "draw", reason: "\u041D\u0435\u0434\u043E\u0441\u0442\u0430\u0442\u043E\u0447\u043D\u043E \u0444\u0438\u0433\u0443\u0440" };
  if (p.half >= 100) return { over: true, result: "draw", reason: "\u041F\u0440\u0430\u0432\u0438\u043B\u043E 50 \u0445\u043E\u0434\u043E\u0432" };
  const key = positionKey(p);
  if (history.filter((k) => k === key).length >= 3) return { over: true, result: "draw", reason: "\u0422\u0440\u043E\u0435\u043A\u0440\u0430\u0442\u043D\u043E\u0435 \u043F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u0438\u0435" };
  return { over: false, check };
}

// src/lib/checkers/engine.ts
var DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
var on2 = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
var sideOf = (x) => !x ? null : x.toLowerCase() === "w" ? "w" : "b";
var isKing = (x) => x === "W" || x === "B";
var dark = (i) => ((i >> 3) + (i & 7)) % 2 === 1;
function startPos() {
  const b = Array(64).fill("");
  for (let i = 0; i < 64; i++) {
    if (!dark(i)) continue;
    const r = i >> 3;
    if (r < 3) b[i] = "b";
    else if (r > 4) b[i] = "w";
  }
  return { b, turn: "w", quiet: 0 };
}
function captures(b, from, piece, taken, path, out) {
  const side = sideOf(piece);
  const r = from >> 3, c = from & 7;
  const lastRow = side === "w" ? 0 : 7;
  let any = false;
  for (const [dr, dc] of DIRS) {
    if (isKing(piece)) {
      let rr = r + dr, cc = c + dc;
      while (on2(rr, cc) && !b[rr * 8 + cc]) rr += dr, cc += dc;
      if (!on2(rr, cc)) continue;
      const mid = rr * 8 + cc;
      if (sideOf(b[mid]) === side || taken.includes(mid)) continue;
      const lands = [];
      let lr = rr + dr, lc = cc + dc;
      while (on2(lr, lc) && !b[lr * 8 + lc]) {
        lands.push(lr * 8 + lc);
        lr += dr;
        lc += dc;
      }
      if (!lands.length) continue;
      const cont = lands.map((l) => {
        const sub = [];
        const nb = b.slice();
        nb[from] = "";
        nb[l] = piece;
        captures(nb, l, piece, [...taken, mid], [...path, l], sub);
        return sub;
      });
      const canCont = cont.some((s) => s.length);
      lands.forEach((l, k) => {
        if (cont[k].length) out.push(...cont[k]);
        else if (!canCont) out.push({ path: [...path, l], captured: [...taken, mid] });
      });
      any = true;
    } else {
      const mr = r + dr, mc = c + dc, lr = r + 2 * dr, lc = c + 2 * dc;
      if (!on2(lr, lc)) continue;
      const mid = mr * 8 + mc, land = lr * 8 + lc;
      if (!b[mid] || sideOf(b[mid]) === side || taken.includes(mid) || b[land]) continue;
      const promoted = lr === lastRow ? piece.toUpperCase() : piece;
      const nb = b.slice();
      nb[from] = "";
      nb[land] = promoted;
      const sub = [];
      captures(nb, land, promoted, [...taken, mid], [...path, land], sub);
      if (sub.length) out.push(...sub);
      else out.push({ path: [...path, land], captured: [...taken, mid] });
      any = true;
    }
  }
  return any;
}
function legalMoves2(p) {
  const caps = [];
  const quiet = [];
  for (let i = 0; i < 64; i++) {
    const x = p.b[i];
    if (sideOf(x) !== p.turn) continue;
    captures(p.b, i, x, [], [i], caps);
    if (caps.length) continue;
    const r = i >> 3, c = i & 7;
    for (const [dr, dc] of DIRS) {
      if (isKing(x)) {
        let rr = r + dr, cc = c + dc;
        while (on2(rr, cc) && !p.b[rr * 8 + cc]) {
          quiet.push({ path: [i, rr * 8 + cc], captured: [] });
          rr += dr;
          cc += dc;
        }
      } else {
        const fwd = p.turn === "w" ? -1 : 1;
        if (dr !== fwd || !on2(r + dr, c + dc) || p.b[(r + dr) * 8 + c + dc]) continue;
        quiet.push({ path: [i, (r + dr) * 8 + c + dc], captured: [] });
      }
    }
  }
  return caps.length ? caps : quiet;
}
function makeMove2(p, m) {
  const b = p.b.slice();
  const from = m.path[0], to = m.path[m.path.length - 1];
  let piece = b[from];
  b[from] = "";
  for (const c of m.captured) b[c] = "";
  const lastRow = p.turn === "w" ? 0 : 7;
  if (m.path.some((s) => s >> 3 === lastRow)) piece = piece.toUpperCase();
  b[to] = piece;
  const quiet = m.captured.length || !isKing(p.b[from]) ? 0 : p.quiet + 1;
  return { b, turn: p.turn === "w" ? "b" : "w", quiet };
}
function status2(p) {
  if (!legalMoves2(p).length)
    return { over: true, result: p.turn === "w" ? "b" : "w", reason: p.b.some((x) => sideOf(x) === p.turn) ? "\u041D\u0435\u0442 \u0445\u043E\u0434\u043E\u0432" : "\u0412\u0441\u0435 \u0448\u0430\u0448\u043A\u0438 \u0432\u0437\u044F\u0442\u044B" };
  if (p.quiet >= 30) return { over: true, result: "draw", reason: "15 \u0445\u043E\u0434\u043E\u0432 \u0434\u0430\u043C\u043A\u0430\u043C\u0438 \u0431\u0435\u0437 \u0432\u0437\u044F\u0442\u0438\u0439" };
  return { over: false };
}

// src/lib/avatars.ts
var AVATAR_ICONS = [
  "brain",
  "ghost",
  "cactus",
  "mushroom",
  "fish",
  "rocket",
  "crown",
  "star",
  "fire",
  "moon",
  "sun",
  "cherry",
  "donut",
  "apple",
  "ball",
  "gem",
  "key",
  "bell",
  "tree",
  "heart"
];
var DEFAULT_AVATAR = "brain.5";
var validAvatar = (a) => typeof a === "string" && /^[a-z]{2,12}\.[0-7]$/.test(a) && AVATAR_ICONS.includes(a.split(".")[0]);

// supabase/functions/play/index.ts
var CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};
var TIME_CONTROLS = [null, 1, 3, 5, 10];
var FIRST_MOVE_MS = 6e4;
var IDLE_MS = 5 * 6e4;
function serviceKey() {
  const k = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (k) return k;
  const keys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (keys) {
    const o = JSON.parse(keys);
    return o.default ?? Object.values(o)[0];
  }
  throw new Error("no service key");
}
var db = createClient(Deno.env.get("SUPABASE_URL"), serviceKey(), { auth: { persistSession: false, autoRefreshToken: false } });
var Fail = class extends Error {
  constructor(status3, msg) {
    super(msg);
    this.status = status3;
  }
  status;
};
var fail = (status3, msg) => {
  throw new Fail(status3, msg);
};
var json = (body, status3 = 200) => new Response(JSON.stringify(body), { status: status3, headers: { ...CORS, "Content-Type": "application/json" } });
var other = (s) => s === "w" ? "b" : "w";
var colorOf2 = (g, uid) => g.white === uid ? "w" : g.black === uid ? "b" : null;
var now = () => Date.now();
var BAD = [
  "\u0445\u0443\u0439",
  "\u0445\u0443\u0435",
  "\u0445\u0443\u0438",
  "\u0445\u0443\u044F",
  "\u043F\u0438\u0437\u0434",
  "\u0435\u0431\u0430\u0442",
  "\u0435\u0431\u0430\u043D",
  "\u0435\u0431\u0430\u043B",
  "\u0435\u0431\u043B\u0430\u043D",
  "\u0431\u043B\u044F\u0434",
  "\u0431\u043B\u044F\u0442",
  "\u0441\u0443\u043A\u0430",
  "\u0441\u0443\u043A\u0438",
  "\u043C\u0443\u0434\u0430\u043A",
  "\u043C\u0443\u0434\u0438\u043B",
  "\u043F\u0438\u0434\u043E\u0440",
  "\u043F\u0438\u0434\u0430\u0440",
  "\u0433\u0430\u043D\u0434\u043E\u043D",
  "\u0448\u043B\u044E\u0445",
  "\u0437\u0430\u043B\u0443\u043F",
  "\u0434\u0440\u043E\u0447",
  "fuck",
  "fuk",
  "shit",
  "bitch",
  "cunt",
  "pussy",
  "whore",
  "slut",
  "nigg",
  "faggot",
  "retard",
  "porn",
  "nazi",
  "hitler",
  "asshole",
  "puta",
  "mierda",
  "pendej",
  "caralho",
  "porra",
  "scheis",
  "fotze",
  "putain",
  "salope",
  "connard",
  "cazzo",
  "stronz",
  "orospu",
  "siktir",
  "kurwa",
  "chuj",
  "pierdol"
];
var RESERVED = ["admin", "moder", "support", "brainup", "official", "\u0430\u0434\u043C\u0438\u043D", "\u043C\u043E\u0434\u0435\u0440", "\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u043A"];
var LAT = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s", \u0430: "a", \u0435: "e", \u043E: "o", \u0440: "p", \u0441: "c", \u0443: "y", \u0445: "x", \u043A: "k", \u043C: "m", \u043D: "h", \u0432: "b", \u0442: "t", \u0438: "u", \u0439: "u", \u0451: "e" };
var CYR = { "0": "\u043E", s: "\u0441", "3": "\u0435", "@": "\u0430", "6": "\u0431", a: "\u0430", e: "\u0435", o: "\u043E", p: "\u0440", c: "\u0441", y: "\u0443", x: "\u0445", k: "\u043A", m: "\u043C", h: "\u043D", b: "\u0432", t: "\u0442", u: "\u0438", i: "\u0438", \u0451: "\u0435", \u0439: "\u0438" };
var squeeze = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}@$]/gu, "").replace(/(.)\1+/g, "$1");
var map = (s, m) => [...s].map((ch) => m[ch] ?? ch).join("");
function rudeNick(nick) {
  const s = squeeze(nick);
  const forms = [s, squeeze(map(s, LAT)), squeeze(map(s, CYR)), squeeze(map(s, { ...CYR, u: "\u0443" }))];
  const words = [...BAD, ...RESERVED].flatMap((w) => [squeeze(w), squeeze(map(w, LAT)), squeeze(map(w, CYR))]);
  return forms.some((f) => words.some((w) => f.includes(w)));
}
function cleanNick(raw) {
  const s = String(raw ?? "").replace(/\s+/g, " ").trim();
  if (!/^[A-Za-z0-9_\- ]{2,16}$/.test(s)) fail(400, "\u041D\u0438\u043A: \u043E\u0442 2 \u0434\u043E 16 \u0430\u043D\u0433\u043B\u0438\u0439\u0441\u043A\u0438\u0445 \u0431\u0443\u043A\u0432 \u0438\u043B\u0438 \u0446\u0438\u0444\u0440");
  if (rudeNick(s)) fail(400, "\u0422\u0430\u043A\u043E\u0439 \u043D\u0438\u043A \u043D\u0435\u043B\u044C\u0437\u044F, \u0432\u044B\u0431\u0435\u0440\u0438 \u0434\u0440\u0443\u0433\u043E\u0439");
  return s;
}
var hits = /* @__PURE__ */ new Map();
function limit(key, max) {
  const t = now();
  const list = (hits.get(key) ?? []).filter((x) => t - x < 6e4);
  if (list.length >= max) fail(429, "\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u0447\u0430\u0441\u0442\u043E, \u043F\u043E\u0434\u043E\u0436\u0434\u0438 \u043C\u0438\u043D\u0443\u0442\u0443");
  list.push(t);
  hits.set(key, list);
  if (hits.size > 5e3) hits.clear();
}
function startState(kind) {
  if (kind === "chess") {
    const p = fromFEN();
    return { fen: toFEN(p), keys: [positionKey(p)] };
  }
  return startPos();
}
async function load(id) {
  const { data, error } = await db.from("games").select("*").eq("id", String(id)).maybeSingle();
  if (error) fail(500, error.message);
  if (!data) fail(404, "\u0418\u0433\u0440\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430");
  return data;
}
var MAX_OFFERS = 3;
function carryOffer(prev, next, mover) {
  return {
    ...next,
    offer: prev?.offer === mover ? mover : null,
    offers_w: Number(prev?.offers_w ?? 0),
    offers_b: Number(prev?.offers_b ?? 0)
  };
}
async function patchState(g, state) {
  const { data, error } = await db.from("games").update({ state, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", g.id).eq("ply", g.ply).eq("status", "active").select("*").maybeSingle();
  if (error) fail(500, error.message);
  if (!data) fail(409, "\u041F\u043E\u0437\u0438\u0446\u0438\u044F \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0430\u0441\u044C");
  return data;
}
async function finish(g, result, reason) {
  const { data, error } = await db.rpc("finish_game", { gid: g.id, res: result, why: reason });
  if (error) fail(500, error.message);
  return data;
}
function timeoutResult(g, loser) {
  const winner = other(loser);
  if (g.kind === "chess") {
    const p = fromFEN(g.state.fen);
    const can = p.b.some((x) => x && colorOf(x) === winner && x.toLowerCase() !== "k");
    return can ? winner : "draw";
  }
  return winner;
}
function timeLeft(g) {
  if (g.tc_min == null || !g.last_move_at) return null;
  const c = g.turn === "w" ? g.clock_w : g.clock_b;
  return c - (now() - Date.parse(g.last_move_at));
}
async function newGame(uid, kind, tc, isPublic) {
  await db.from("games").update({ status: "cancelled", code: null, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("created_by", uid).eq("status", "waiting");
  const youWhite = Math.random() < 0.5;
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = String(Math.floor(1e5 + Math.random() * 9e5));
    const { data, error } = await db.from("games").insert({
      kind,
      code,
      is_public: isPublic,
      created_by: uid,
      white: youWhite ? uid : null,
      black: youWhite ? null : uid,
      state: startState(kind),
      tc_min: tc,
      tc_inc: tc === 3 ? 2 : 0,
      clock_w: tc ? tc * 6e4 : null,
      clock_b: tc ? tc * 6e4 : null
    }).select("*").single();
    if (!error) return data;
    if (!String(error.message).includes("duplicate")) fail(500, error.message);
  }
  return fail(500, "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043E\u0437\u0434\u0430\u0442\u044C \u0438\u0433\u0440\u0443");
}
async function join(uid, g) {
  if (g.status !== "waiting") return null;
  if (g.created_by === uid) fail(400, "\u042D\u0442\u043E \u0442\u0432\u043E\u044F \u0438\u0433\u0440\u0430 \u2014 \u043E\u0442\u043F\u0440\u0430\u0432\u044C \u043A\u043E\u0434 \u0434\u0440\u0443\u0433\u0443");
  const patch = { status: "active", updated_at: (/* @__PURE__ */ new Date()).toISOString(), code: null };
  if (!g.white) patch.white = uid;
  else patch.black = uid;
  const { data } = await db.from("games").update(patch).eq("id", g.id).eq("status", "waiting").select("*").maybeSingle();
  return data ?? null;
}
var handlers = {
  async hello(uid, b) {
    const nick = cleanNick(b.nick);
    const row = { id: uid, nick, seen_at: (/* @__PURE__ */ new Date()).toISOString() };
    if (validAvatar(b.avatar)) row.avatar = b.avatar;
    const { data, error } = await db.from("profiles").upsert(row).select("*").single();
    if (error) fail(500, error.message);
    return { profile: data };
  },
  /** Changes the nick and/or the avatar */
  async profile(uid, b) {
    const patch = { seen_at: (/* @__PURE__ */ new Date()).toISOString() };
    if (b.nick !== void 0) patch.nick = cleanNick(b.nick);
    if (b.avatar !== void 0) patch.avatar = validAvatar(b.avatar) ? b.avatar : DEFAULT_AVATAR;
    const { data, error } = await db.from("profiles").update(patch).eq("id", uid).select("*").single();
    if (error) fail(500, error.message);
    return { profile: data };
  },
  /** Turns the guest account into a real one: e-mail + password, to sign in on another phone */
  async register(uid, b) {
    limit("register:" + uid, 5);
    const email = String(b.email ?? "").trim().toLowerCase();
    const password = String(b.password ?? "");
    if (!/^[^\s@]{1,64}@[^\s@]{1,255}\.[a-z]{2,}$/.test(email) || email.length > 200) fail(400, "\u041D\u0435\u0432\u0435\u0440\u043D\u044B\u0439 email");
    if (password.length < 8 || password.length > 72) fail(400, "\u041F\u0430\u0440\u043E\u043B\u044C: \u043E\u0442 8 \u0434\u043E 72 \u0441\u0438\u043C\u0432\u043E\u043B\u043E\u0432");
    const { data: u } = await db.auth.admin.getUserById(uid);
    if (u?.user?.email) fail(400, "\u0423 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430 \u0443\u0436\u0435 \u0435\u0441\u0442\u044C email");
    const { error } = await db.auth.admin.updateUserById(uid, { email, password, email_confirm: true });
    if (error) fail(400, /already|exists|registered/i.test(error.message) ? "\u042D\u0442\u043E\u0442 email \u0443\u0436\u0435 \u0437\u0430\u043D\u044F\u0442" : "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043E\u0437\u0434\u0430\u0442\u044C \u0430\u043A\u043A\u0430\u0443\u043D\u0442");
    return { ok: true, email };
  },
  /** Cloud save of the app's progress (only the owner can read it back) */
  async save_progress(uid, b) {
    limit("save:" + uid, 10);
    const text = JSON.stringify(b.data ?? null);
    if (text.length > 2e5) fail(400, "\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u0431\u043E\u043B\u044C\u0448\u043E\u0439 \u043F\u0440\u043E\u0433\u0440\u0435\u0441\u0441");
    const { error } = await db.from("progress").upsert({ id: uid, data: b.data, updated_at: (/* @__PURE__ */ new Date()).toISOString() });
    if (error) fail(500, error.message);
    return { ok: true };
  },
  async load_progress(uid) {
    const { data } = await db.from("progress").select("data, updated_at").eq("id", uid).maybeSingle();
    return { data: data?.data ?? null, updated_at: data?.updated_at ?? null };
  },
  /** A player's public card: profile and the last finished games */
  async player(_uid, b) {
    const id = String(b.id ?? "");
    if (!/^[0-9a-f-]{36}$/.test(id)) fail(400, "\u0418\u0433\u0440\u043E\u043A \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
    const { data: p } = await db.from("profiles").select("*").eq("id", id).maybeSingle();
    if (!p) fail(404, "\u0418\u0433\u0440\u043E\u043A \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
    const { data: games } = await db.from("games").select("id, kind, white, black, result, reason, rated, white_delta, black_delta, updated_at").eq("status", "finished").or(`white.eq.${id},black.eq.${id}`).order("updated_at", { ascending: false }).limit(10);
    const ids = [...new Set((games ?? []).flatMap((g) => [g.white, g.black]).filter((x) => x && x !== id))];
    const { data: opps } = ids.length ? await db.from("profiles").select("id, nick, avatar").in("id", ids) : { data: [] };
    return { profile: p, games: games ?? [], opponents: opps ?? [] };
  },
  async create(uid, b) {
    const kind = b.kind === "checkers" ? "checkers" : "chess";
    const tc = TIME_CONTROLS.includes(b.tc ?? null) ? b.tc ?? null : 5;
    return { game: await newGame(uid, kind, tc, false) };
  },
  async join(uid, b) {
    const code = String(b.code ?? "").replace(/\D/g, "");
    const { data } = await db.from("games").select("*").eq("code", code).eq("status", "waiting").maybeSingle();
    if (!data) {
      limit("code:" + uid, 12);
      fail(404, "\u0418\u0433\u0440\u0430 \u0441 \u0442\u0430\u043A\u0438\u043C \u043A\u043E\u0434\u043E\u043C \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430");
    }
    const g = await join(uid, data);
    if (!g) fail(409, "\u041A\u0442\u043E-\u0442\u043E \u0443\u0436\u0435 \u043F\u0440\u0438\u0441\u043E\u0435\u0434\u0438\u043D\u0438\u043B\u0441\u044F \u043A \u044D\u0442\u043E\u0439 \u0438\u0433\u0440\u0435");
    return { game: g };
  },
  async quick(uid, b) {
    const kind = b.kind === "checkers" ? "checkers" : "chess";
    const tc = TIME_CONTROLS.includes(b.tc ?? null) ? b.tc ?? null : 5;
    let q = db.from("games").select("*").eq("kind", kind).eq("status", "waiting").eq("is_public", true).neq("created_by", uid).gt("created_at", new Date(now() - 3 * 6e4).toISOString()).order("created_at", { ascending: true }).limit(5);
    q = tc == null ? q.is("tc_min", null) : q.eq("tc_min", tc);
    const { data } = await q;
    for (const g of data ?? []) {
      const joined = await join(uid, g);
      if (joined) return { game: joined };
    }
    return { game: await newGame(uid, kind, tc, true) };
  },
  async cancel(uid, b) {
    const g = await load(b.id);
    if (g.created_by !== uid || g.status !== "waiting") fail(400, "\u042D\u0442\u0443 \u0438\u0433\u0440\u0443 \u043D\u0435\u043B\u044C\u0437\u044F \u043E\u0442\u043C\u0435\u043D\u0438\u0442\u044C");
    await db.from("games").update({ status: "cancelled", code: null, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", g.id).eq("status", "waiting");
    return { ok: true };
  },
  async move(uid, b) {
    let g = await load(b.id);
    const me = colorOf2(g, uid);
    if (!me) fail(403, "\u0422\u044B \u043D\u0435 \u0438\u0433\u0440\u0430\u0435\u0448\u044C \u0432 \u044D\u0442\u043E\u0439 \u0438\u0433\u0440\u0435");
    if (g.status !== "active") fail(409, "\u0418\u0433\u0440\u0430 \u0443\u0436\u0435 \u0437\u0430\u043A\u043E\u043D\u0447\u0438\u043B\u0430\u0441\u044C");
    if (g.turn !== me) fail(409, "\u0421\u0435\u0439\u0447\u0430\u0441 \u0445\u043E\u0434 \u0441\u043E\u043F\u0435\u0440\u043D\u0438\u043A\u0430");
    if (b.ply !== g.ply) fail(409, "\u041F\u043E\u0437\u0438\u0446\u0438\u044F \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0430\u0441\u044C");
    const left = timeLeft(g);
    if (left !== null && left <= 0) return { game: await finish(g, timeoutResult(g, me), "\u0412\u0440\u0435\u043C\u044F \u0432\u044B\u0448\u043B\u043E") };
    let clocks = {};
    if (left !== null) clocks = { [me === "w" ? "clock_w" : "clock_b"]: left + g.tc_inc * 1e3 };
    let state;
    let over = null;
    let record;
    if (g.kind === "chess") {
      const p = fromFEN(g.state.fen);
      const m = legalMoves(p).find((x) => x.from === b.move?.from && x.to === b.move?.to && (x.promo ?? null) === (b.move?.promo ?? null));
      if (!m) fail(400, "\u0422\u0430\u043A\u043E\u0439 \u0445\u043E\u0434 \u043D\u0435\u0432\u043E\u0437\u043C\u043E\u0436\u0435\u043D");
      const n = makeMove(p, m);
      const keys = [...g.state.keys, positionKey(n)];
      const s = status(n, keys);
      state = { fen: toFEN(n), keys: keys.slice(-120) };
      if (s.over) over = { result: s.result, reason: s.reason };
      record = { from: m.from, to: m.to, promo: m.promo ?? null, capture: !!m.capture };
    } else {
      const p = g.state;
      const path = Array.isArray(b.move?.path) ? b.move.path : [];
      const m = legalMoves2(p).find((x) => x.path.length === path.length && x.path.every((v, i) => v === path[i]));
      if (!m) fail(400, "\u0422\u0430\u043A\u043E\u0439 \u0445\u043E\u0434 \u043D\u0435\u0432\u043E\u0437\u043C\u043E\u0436\u0435\u043D");
      const n = makeMove2(p, m);
      const s = status2(n);
      state = n;
      if (s.over) over = { result: s.result, reason: s.reason };
      record = { path: m.path, captured: m.captured.length };
    }
    state = carryOffer(g.state, state, me);
    const { data, error } = await db.from("games").update({
      state,
      moves: [...g.moves, record],
      ply: g.ply + 1,
      turn: other(me),
      last_move_at: (/* @__PURE__ */ new Date()).toISOString(),
      updated_at: (/* @__PURE__ */ new Date()).toISOString(),
      ...clocks
    }).eq("id", g.id).eq("ply", g.ply).eq("status", "active").select("*").maybeSingle();
    if (error) fail(500, error.message);
    if (!data) fail(409, "\u041F\u043E\u0437\u0438\u0446\u0438\u044F \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0430\u0441\u044C");
    g = data;
    if (over) g = await finish(g, over.result, over.reason);
    return { game: g };
  },
  /** Offer a draw (online). The offer lives in the game state until answered or the opponent moves. */
  async draw_offer(uid, b) {
    const g = await load(b.id);
    const me = colorOf2(g, uid);
    if (!me || g.status !== "active") fail(400, "\u0418\u0433\u0440\u0430 \u0443\u0436\u0435 \u0437\u0430\u043A\u043E\u043D\u0447\u0438\u043B\u0430\u0441\u044C");
    if (g.ply < 2) fail(400, "\u041D\u0438\u0447\u044C\u044E \u043C\u043E\u0436\u043D\u043E \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0438\u0442\u044C \u043F\u043E\u0441\u043B\u0435 \u043F\u0435\u0440\u0432\u044B\u0445 \u0445\u043E\u0434\u043E\u0432");
    if (g.state?.offer) fail(409, g.state.offer === me ? "\u0422\u044B \u0443\u0436\u0435 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0438\u043B \u043D\u0438\u0447\u044C\u044E" : "\u0421\u043E\u043F\u0435\u0440\u043D\u0438\u043A \u0443\u0436\u0435 \u043F\u0440\u0435\u0434\u043B\u0430\u0433\u0430\u0435\u0442 \u043D\u0438\u0447\u044C\u044E \u2014 \u043E\u0442\u0432\u0435\u0442\u044C \u0435\u043C\u0443");
    const used = Number(g.state?.[`offers_${me}`] ?? 0);
    if (used >= MAX_OFFERS) fail(429, "\u0411\u043E\u043B\u044C\u0448\u0435 \u043F\u0440\u0435\u0434\u043B\u0430\u0433\u0430\u0442\u044C \u043D\u0438\u0447\u044C\u044E \u0432 \u044D\u0442\u043E\u0439 \u043F\u0430\u0440\u0442\u0438\u0438 \u043D\u0435\u043B\u044C\u0437\u044F");
    return { game: await patchState(g, { ...g.state, offer: me, [`offers_${me}`]: used + 1 }) };
  },
  /** Accept or decline the opponent's draw offer */
  async draw_answer(uid, b) {
    const g = await load(b.id);
    const me = colorOf2(g, uid);
    if (!me || g.status !== "active") fail(400, "\u0418\u0433\u0440\u0430 \u0443\u0436\u0435 \u0437\u0430\u043A\u043E\u043D\u0447\u0438\u043B\u0430\u0441\u044C");
    if (g.state?.offer !== other(me)) fail(409, "\u041F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u043D\u0438\u0447\u044C\u0435\u0439 \u0443\u0436\u0435 \u043D\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u0435\u0442");
    if (b.accept === true) return { game: await finish(g, "draw", "\u041D\u0438\u0447\u044C\u044F \u043F\u043E \u0441\u043E\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u044E") };
    return { game: await patchState(g, { ...g.state, offer: null }) };
  },
  async resign(uid, b) {
    const g = await load(b.id);
    const me = colorOf2(g, uid);
    if (g.status === "waiting" && g.created_by === uid) return handlers.cancel(uid, b);
    if (!me || g.status !== "active") fail(400, "\u041D\u0435\u043B\u044C\u0437\u044F \u0441\u0434\u0430\u0442\u044C\u0441\u044F \u0432 \u044D\u0442\u043E\u0439 \u0438\u0433\u0440\u0435");
    return { game: await finish(g, other(me), "\u0421\u0434\u0430\u0447\u0430") };
  },
  /** Deletes the player's online account: open games are cancelled or lost, then the user is removed */
  async delete_me(uid) {
    await db.from("games").update({ status: "cancelled", code: null, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("created_by", uid).eq("status", "waiting");
    const { data } = await db.from("games").select("*").eq("status", "active").or(`white.eq.${uid},black.eq.${uid}`);
    for (const g of data ?? []) await finish(g, other(colorOf2(g, uid)), "\u0421\u0434\u0430\u0447\u0430");
    const { error } = await db.auth.admin.deleteUser(uid);
    if (error) fail(500, error.message);
    return { ok: true };
  },
  /** Reports a rude nickname. After 3 different players report it, the nick is replaced. */
  async report(uid, b) {
    const target = String(b.target ?? "");
    if (!/^[0-9a-f-]{36}$/.test(target) || target === uid) fail(400, "\u041D\u0435\u043B\u044C\u0437\u044F \u043F\u043E\u0436\u0430\u043B\u043E\u0432\u0430\u0442\u044C\u0441\u044F");
    limit("report:" + uid, 10);
    await db.from("reports").upsert({ reporter: uid, target, reason: String(b.reason ?? "nick").slice(0, 40) });
    const { count } = await db.from("reports").select("reporter", { count: "exact", head: true }).eq("target", target);
    if ((count ?? 0) >= 3) {
      await db.from("profiles").update({ nick: "Player" + target.slice(0, 4) }).eq("id", target);
      await db.from("reports").delete().eq("target", target);
    }
    return { ok: true };
  },
  /** Ends the game when the opponent ran out of time or went away */
  async claim(uid, b) {
    const g = await load(b.id);
    const me = colorOf2(g, uid);
    if (!me || g.status !== "active") return { game: g };
    if (g.turn === me) return { game: g };
    const since = now() - Date.parse(g.last_move_at ?? g.updated_at);
    if (g.ply < 2 && since > FIRST_MOVE_MS) return { game: await finish(g, me, "\u0421\u043E\u043F\u0435\u0440\u043D\u0438\u043A \u043D\u0435 \u0441\u0434\u0435\u043B\u0430\u043B \u043F\u0435\u0440\u0432\u044B\u0439 \u0445\u043E\u0434") };
    const left = timeLeft(g);
    if (left !== null && left <= 0) return { game: await finish(g, timeoutResult(g, g.turn), "\u0412\u0440\u0435\u043C\u044F \u0432\u044B\u0448\u043B\u043E") };
    if (g.tc_min == null && since > IDLE_MS) return { game: await finish(g, me, "\u0421\u043E\u043F\u0435\u0440\u043D\u0438\u043A \u043F\u043E\u043A\u0438\u043D\u0443\u043B \u0438\u0433\u0440\u0443") };
    return { game: g };
  }
};
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: auth } = await db.auth.getUser(token);
    if (!auth?.user) fail(401, "\u041D\u0443\u0436\u043D\u043E \u0432\u043E\u0439\u0442\u0438");
    const body = await req.json().catch(() => ({}));
    const h = Object.hasOwn(handlers, String(body.action)) ? handlers[String(body.action)] : null;
    if (!h) fail(400, "\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u043E\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435");
    limit("req:" + auth.user.id, 90);
    if (!["hello", "delete_me", "register", "save_progress", "load_progress"].includes(body.action)) {
      const { data: prof } = await db.from("profiles").select("id").eq("id", auth.user.id).maybeSingle();
      if (!prof) fail(400, "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u0432\u044B\u0431\u0435\u0440\u0438 \u043D\u0438\u043A");
    }
    return json(await h(auth.user.id, body));
  } catch (e) {
    if (e instanceof Fail) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: "\u041E\u0448\u0438\u0431\u043A\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0430" }, 500);
  }
});
export {
  rudeNick
};
