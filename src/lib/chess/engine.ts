// Small, dependency-free chess engine: legal move generation, game status, and an alpha-beta bot.
// Board: 64 squares, index = row * 8 + col, row 0 = rank 8 (black's back rank).
// Pieces: 'P N B R Q K' white, 'p n b r q k' black, '' empty.

export type Color = 'w' | 'b';
export type Piece = string;
export type Move = { from: number; to: number; promo?: string; capture?: boolean; ep?: boolean; castle?: 'K' | 'Q' };
export type Position = {
  b: Piece[];
  turn: Color;
  castle: string; // subset of 'KQkq'
  ep: number; // en-passant target square or -1
  half: number; // half-move clock (50-move rule)
};

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const colorOf = (p: Piece): Color | null => (!p ? null : p === p.toUpperCase() ? 'w' : 'b');
const opp = (c: Color): Color => (c === 'w' ? 'b' : 'w');
const rc = (i: number) => [i >> 3, i & 7];
const on = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;

export function fromFEN(fen: string = START): Position {
  const [rows, turn, castle, ep, half] = fen.split(' ');
  const b: Piece[] = [];
  for (const ch of rows.replace(/\//g, '')) {
    if (/\d/.test(ch)) for (let i = 0; i < +ch; i++) b.push('');
    else b.push(ch);
  }
  const epSq = ep && ep !== '-' ? (8 - +ep[1]) * 8 + (ep.charCodeAt(0) - 97) : -1;
  return { b, turn: turn as Color, castle: castle === '-' ? '' : castle, ep: epSq, half: +half || 0 };
}

export function toFEN(p: Position): string {
  let s = '';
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
    if (r < 7) s += '/';
  }
  const ep = p.ep < 0 ? '-' : String.fromCharCode(97 + (p.ep & 7)) + (8 - (p.ep >> 3));
  return `${s} ${p.turn} ${p.castle || '-'} ${ep} ${p.half} 1`;
}

export const squareName = (i: number) => String.fromCharCode(97 + (i & 7)) + (8 - (i >> 3));

const KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KG = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export function isAttacked(b: Piece[], sq: number, by: Color): boolean {
  const [r, c] = rc(sq);
  const up = by === 'w' ? 1 : -1; // attacking pawns sit one row "behind" from their view
  for (const dc of [-1, 1]) {
    const rr = r + up, cc = c + dc;
    if (on(rr, cc) && b[rr * 8 + cc] === (by === 'w' ? 'P' : 'p')) return true;
  }
  for (const [dr, dc] of KN) {
    const rr = r + dr, cc = c + dc;
    if (on(rr, cc) && b[rr * 8 + cc] === (by === 'w' ? 'N' : 'n')) return true;
  }
  for (const [dr, dc] of KG) {
    const rr = r + dr, cc = c + dc;
    if (on(rr, cc) && b[rr * 8 + cc] === (by === 'w' ? 'K' : 'k')) return true;
  }
  const slide = (dirs: number[][], kinds: string) => {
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
  return slide(DIAG, 'bq') || slide(ORTH, 'rq');
}

const kingSq = (b: Piece[], c: Color) => b.indexOf(c === 'w' ? 'K' : 'k');
export const inCheck = (p: Position, c: Color = p.turn) => isAttacked(p.b, kingSq(p.b, c), opp(c));

function pseudo(p: Position): Move[] {
  const { b, turn } = p;
  const out: Move[] = [];
  for (let i = 0; i < 64; i++) {
    const x = b[i];
    if (!x || colorOf(x) !== turn) continue;
    const [r, c] = rc(i);
    const t = x.toLowerCase();
    const add = (to: number) => {
      const target = b[to];
      if (target && colorOf(target) === turn) return false;
      out.push({ from: i, to, capture: !!target });
      return !target;
    };
    if (t === 'p') {
      const dir = turn === 'w' ? -1 : 1;
      const startRow = turn === 'w' ? 6 : 1;
      const lastRow = turn === 'w' ? 0 : 7;
      const push = (to: number, capture: boolean, ep = false) => {
        if (to >> 3 === lastRow) for (const pr of 'qrbn') out.push({ from: i, to, capture, promo: turn === 'w' ? pr.toUpperCase() : pr });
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
    } else if (t === 'n' || t === 'k') {
      for (const [dr, dc] of t === 'n' ? KN : KG) if (on(r + dr, c + dc)) add((r + dr) * 8 + c + dc);
      if (t === 'k') {
        const row = turn === 'w' ? 7 : 0;
        const them = opp(turn);
        if (i === row * 8 + 4 && !isAttacked(b, i, them)) {
          const [kS, qS] = turn === 'w' ? ['K', 'Q'] : ['k', 'q'];
          if (p.castle.includes(kS) && !b[i + 1] && !b[i + 2] && b[i + 3]?.toLowerCase() === 'r' && !isAttacked(b, i + 1, them) && !isAttacked(b, i + 2, them))
            out.push({ from: i, to: i + 2, castle: 'K' });
          if (p.castle.includes(qS) && !b[i - 1] && !b[i - 2] && !b[i - 3] && b[i - 4]?.toLowerCase() === 'r' && !isAttacked(b, i - 1, them) && !isAttacked(b, i - 2, them))
            out.push({ from: i, to: i - 2, castle: 'Q' });
        }
      }
    } else {
      const dirs = t === 'b' ? DIAG : t === 'r' ? ORTH : [...DIAG, ...ORTH];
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

export function makeMove(p: Position, m: Move): Position {
  const b = p.b.slice();
  const x = b[m.from];
  const t = x.toLowerCase();
  b[m.to] = m.promo ?? x;
  b[m.from] = '';
  if (m.ep) b[m.to + (p.turn === 'w' ? 8 : -8)] = '';
  if (m.castle === 'K') {
    b[m.to - 1] = b[m.to + 1];
    b[m.to + 1] = '';
  } else if (m.castle === 'Q') {
    b[m.to + 1] = b[m.to - 2];
    b[m.to - 2] = '';
  }
  let castle = p.castle;
  const strip = (s: string) => (castle = castle.replace(s, ''));
  if (x === 'K') strip('K'), strip('Q');
  if (x === 'k') strip('k'), strip('q');
  for (const sq of [m.from, m.to]) {
    if (sq === 63) strip('K');
    if (sq === 56) strip('Q');
    if (sq === 7) strip('k');
    if (sq === 0) strip('q');
  }
  const ep = t === 'p' && Math.abs(m.to - m.from) === 16 ? (m.to + m.from) / 2 : -1;
  return { b, turn: opp(p.turn), castle, ep, half: t === 'p' || m.capture ? 0 : p.half + 1 };
}

export function legalMoves(p: Position): Move[] {
  return pseudo(p).filter((m) => {
    const n = makeMove(p, m);
    return !isAttacked(n.b, kingSq(n.b, p.turn), n.turn);
  });
}

export type Status = { over: false; check: boolean } | { over: true; result: 'w' | 'b' | 'draw'; reason: string };

function insufficient(b: Piece[]) {
  const pieces = b.filter((x) => x && x.toLowerCase() !== 'k');
  if (pieces.length === 0) return true;
  return pieces.length === 1 && 'nb'.includes(pieces[0].toLowerCase());
}

export const positionKey = (p: Position) => toFEN(p).split(' ').slice(0, 4).join(' ');

export function status(p: Position, history: string[] = []): Status {
  const moves = legalMoves(p);
  const check = inCheck(p);
  if (!moves.length) return check ? { over: true, result: opp(p.turn), reason: 'Мат' } : { over: true, result: 'draw', reason: 'Пат' };
  if (insufficient(p.b)) return { over: true, result: 'draw', reason: 'Недостаточно фигур' };
  if (p.half >= 100) return { over: true, result: 'draw', reason: 'Правило 50 ходов' };
  const key = positionKey(p);
  if (history.filter((k) => k === key).length >= 3) return { over: true, result: 'draw', reason: 'Троекратное повторение' };
  return { over: false, check };
}

// ---------- bot ----------
const VAL: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
// piece-square tables from white's view (row 0 = rank 8)
const PST: Record<string, number[]> = {
  p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
};

function evaluate(b: Piece[]): number {
  let s = 0;
  for (let i = 0; i < 64; i++) {
    const x = b[i];
    if (!x) continue;
    const t = x.toLowerCase();
    if (x === t) s -= VAL[t] + PST[t][(7 - (i >> 3)) * 8 + (i & 7)];
    else s += VAL[t] + PST[t][i];
  }
  return s; // + good for white
}

const order = (b: Piece[], ms: Move[]) =>
  ms.sort((a, c) => (c.capture ? VAL[b[c.to]?.toLowerCase() || 'p'] * 10 - VAL[b[c.from].toLowerCase()] : 0) + (c.promo ? 800 : 0) - ((a.capture ? VAL[b[a.to]?.toLowerCase() || 'p'] * 10 - VAL[b[a.from].toLowerCase()] : 0) + (a.promo ? 800 : 0)));

function quiesce(p: Position, alpha: number, beta: number, depth: number): number {
  const stand = (p.turn === 'w' ? 1 : -1) * evaluate(p.b);
  if (depth === 0) return stand;
  if (stand >= beta) return beta;
  if (stand > alpha) alpha = stand;
  const caps = order(p.b, legalMoves(p).filter((m) => m.capture));
  for (const m of caps) {
    const sc = -quiesce(makeMove(p, m), -beta, -alpha, depth - 1);
    if (sc >= beta) return beta;
    if (sc > alpha) alpha = sc;
  }
  return alpha;
}

function negamax(p: Position, depth: number, alpha: number, beta: number, ply: number): number {
  const moves = legalMoves(p);
  if (!moves.length) return inCheck(p) ? -100000 + ply : 0;
  if (p.half >= 100) return 0;
  if (depth === 0) return quiesce(p, alpha, beta, 3);
  let best = -Infinity;
  for (const m of order(p.b, moves)) {
    const sc = -negamax(makeMove(p, m), depth - 1, -beta, -alpha, ply + 1);
    if (sc > best) best = sc;
    if (sc > alpha) alpha = sc;
    if (alpha >= beta) break;
  }
  return best;
}

/** level 1..3. Lower levels play weaker on purpose (random slips). */
export function botMove(p: Position, level: 1 | 2 | 3): Move | null {
  const moves = legalMoves(p);
  if (!moves.length) return null;
  const depth = level === 1 ? 1 : level === 2 ? 2 : 3;
  const slip = level === 1 ? 0.35 : level === 2 ? 0.1 : 0;
  if (Math.random() < slip) return moves[Math.floor(Math.random() * moves.length)];
  let best: Move[] = [];
  let bestScore = -Infinity;
  for (const m of order(p.b, moves)) {
    const sc = -negamax(makeMove(p, m), depth - 1, -Infinity, -bestScore + 1, 1);
    if (sc > bestScore) {
      bestScore = sc;
      best = [m];
    } else if (sc === bestScore) best.push(m);
  }
  return best[Math.floor(Math.random() * best.length)];
}

/** Moves that give immediate mate (for puzzles). */
export const matingMoves = (p: Position) =>
  legalMoves(p).filter((m) => {
    const n = makeMove(p, m);
    return inCheck(n) && legalMoves(n).length === 0;
  });
