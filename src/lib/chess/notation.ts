// Move notation (SAN, e.g. "Nf3", "exd5", "O-O", "e8=Q+"), replay of a move list, and material count.
import { colorOf, fromFEN, inCheck, legalMoves, makeMove, Move, Piece, Position, squareName } from './engine';

/** Short algebraic notation of a legal move in position p */
export function san(p: Position, m: Move): string {
  const piece = p.b[m.from];
  const kind = piece.toUpperCase();
  let s: string;
  if (m.castle) s = m.castle === 'K' ? 'O-O' : 'O-O-O';
  else if (kind === 'P') {
    s = m.capture ? `${squareName(m.from)[0]}x${squareName(m.to)}` : squareName(m.to);
    if (m.promo) s += `=${m.promo.toUpperCase()}`;
  } else {
    // disambiguation when two same pieces can reach the square
    const rivals = legalMoves(p).filter((x) => x.to === m.to && x.from !== m.from && p.b[x.from] === piece);
    let dis = '';
    if (rivals.length) {
      const f = squareName(m.from);
      const sameFile = rivals.some((x) => squareName(x.from)[0] === f[0]);
      const sameRank = rivals.some((x) => squareName(x.from)[1] === f[1]);
      dis = !sameFile ? f[0] : !sameRank ? f[1] : f;
    }
    s = kind + dis + (m.capture ? 'x' : '') + squareName(m.to);
  }
  const n = makeMove(p, m);
  if (inCheck(n)) s += legalMoves(n).length ? '+' : '#';
  return s;
}

export type Replay = { positions: Position[]; sans: string[]; moves: Move[] };

/** Positions after each move of a game played from the start (online games store only from/to/promo) */
export function replay(list: { from: number; to: number; promo?: string | null }[], start?: Position): Replay {
  let p = start ?? fromFEN();
  const out: Replay = { positions: [p], sans: [], moves: [] };
  for (const x of list) {
    const m = legalMoves(p).find((y) => y.from === x.from && y.to === x.to && (y.promo ?? null) === (x.promo ?? null));
    if (!m) break;
    out.sans.push(san(p, m));
    out.moves.push(m);
    p = makeMove(p, m);
    out.positions.push(p);
  }
  return out;
}

const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const FULL: Record<string, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 };

/**
 * Pieces each side has taken (lower-case kinds, most valuable first) and the material balance
 * (+ means white is ahead). Promotions are counted fairly: a missing pawn that became a queen is not "taken".
 */
export function material(b: Piece[]) {
  const count = (c: 'w' | 'b') => {
    const n: Record<string, number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };
    b.forEach((x) => x && colorOf(x) === c && x.toLowerCase() !== 'k' && n[x.toLowerCase()]++);
    return n;
  };
  const lost = (c: 'w' | 'b') => {
    const n = count(c);
    // extra pieces beyond the start set came from promotions: they used up pawns
    let promoted = 0;
    for (const k of ['n', 'b', 'r', 'q']) promoted += Math.max(0, n[k] - FULL[k]);
    const out: string[] = [];
    for (const k of ['q', 'r', 'b', 'n', 'p']) {
      const missing = k === 'p' ? FULL.p - n.p - promoted : Math.max(0, FULL[k] - n[k]);
      for (let i = 0; i < missing; i++) out.push(k);
    }
    return out;
  };
  const score = (c: 'w' | 'b') => Object.entries(count(c)).reduce((a, [k, v]) => a + VALUE[k] * v, 0);
  return { byWhite: lost('b'), byBlack: lost('w'), diff: score('w') - score('b') };
}
