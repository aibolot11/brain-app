// Russian draughts: 8×8, men move forward diagonally and capture in all 4 directions,
// capturing is mandatory, flying kings, a man that reaches the last row mid-capture continues as a king.
// Board: 64 squares (row 0 at top). 'w'/'W' white man/king (moves up), 'b'/'B' black (moves down).

export type Side = 'w' | 'b';
export type CMove = { path: number[]; captured: number[] };
export type CPos = { b: string[]; turn: Side; quiet: number }; // quiet: kings-only moves without capture

const DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const on = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;
export const sideOf = (x: string): Side | null => (!x ? null : x.toLowerCase() === 'w' ? 'w' : 'b');
const isKing = (x: string) => x === 'W' || x === 'B';
export const dark = (i: number) => ((i >> 3) + (i & 7)) % 2 === 1;

export function startPos(): CPos {
  const b = Array<string>(64).fill('');
  for (let i = 0; i < 64; i++) {
    if (!dark(i)) continue;
    const r = i >> 3;
    if (r < 3) b[i] = 'b';
    else if (r > 4) b[i] = 'w';
  }
  return { b, turn: 'w', quiet: 0 };
}

function captures(b: string[], from: number, piece: string, taken: number[], path: number[], out: CMove[]) {
  const side = sideOf(piece)!;
  const r = from >> 3, c = from & 7;
  const lastRow = side === 'w' ? 0 : 7;
  let any = false;
  for (const [dr, dc] of DIRS) {
    if (isKing(piece)) {
      let rr = r + dr, cc = c + dc;
      while (on(rr, cc) && !b[rr * 8 + cc]) (rr += dr), (cc += dc);
      if (!on(rr, cc)) continue;
      const mid = rr * 8 + cc;
      if (sideOf(b[mid]) === side || taken.includes(mid)) continue;
      // landing squares beyond
      const lands: number[] = [];
      let lr = rr + dr, lc = cc + dc;
      while (on(lr, lc) && !b[lr * 8 + lc]) {
        lands.push(lr * 8 + lc);
        lr += dr;
        lc += dc;
      }
      if (!lands.length) continue;
      // must prefer landings that allow continuing
      const cont: CMove[][] = lands.map((l) => {
        const sub: CMove[] = [];
        const nb = b.slice();
        nb[from] = '';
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
      if (!on(lr, lc)) continue;
      const mid = mr * 8 + mc, land = lr * 8 + lc;
      if (!b[mid] || sideOf(b[mid]) === side || taken.includes(mid) || b[land]) continue;
      const promoted = lr === lastRow ? piece.toUpperCase() : piece;
      const nb = b.slice();
      nb[from] = '';
      nb[land] = promoted;
      const sub: CMove[] = [];
      captures(nb, land, promoted, [...taken, mid], [...path, land], sub);
      if (sub.length) out.push(...sub);
      else out.push({ path: [...path, land], captured: [...taken, mid] });
      any = true;
    }
  }
  return any;
}

export function legalMoves(p: CPos): CMove[] {
  const caps: CMove[] = [];
  const quiet: CMove[] = [];
  for (let i = 0; i < 64; i++) {
    const x = p.b[i];
    if (sideOf(x) !== p.turn) continue;
    captures(p.b, i, x, [], [i], caps);
    if (caps.length) continue;
    const r = i >> 3, c = i & 7;
    for (const [dr, dc] of DIRS) {
      if (isKing(x)) {
        let rr = r + dr, cc = c + dc;
        while (on(rr, cc) && !p.b[rr * 8 + cc]) {
          quiet.push({ path: [i, rr * 8 + cc], captured: [] });
          rr += dr;
          cc += dc;
        }
      } else {
        const fwd = p.turn === 'w' ? -1 : 1;
        if (dr !== fwd || !on(r + dr, c + dc) || p.b[(r + dr) * 8 + c + dc]) continue;
        quiet.push({ path: [i, (r + dr) * 8 + c + dc], captured: [] });
      }
    }
  }
  return caps.length ? caps : quiet;
}

export function makeMove(p: CPos, m: CMove): CPos {
  const b = p.b.slice();
  const from = m.path[0], to = m.path[m.path.length - 1];
  let piece = b[from];
  b[from] = '';
  for (const c of m.captured) b[c] = '';
  // promotion if the path touched the last row
  const lastRow = p.turn === 'w' ? 0 : 7;
  if (m.path.some((s) => s >> 3 === lastRow)) piece = piece.toUpperCase();
  b[to] = piece;
  const quiet = m.captured.length || !isKing(p.b[from]) ? 0 : p.quiet + 1;
  return { b, turn: p.turn === 'w' ? 'b' : 'w', quiet };
}

export type CStatus = { over: false } | { over: true; result: Side | 'draw'; reason: string };

export function status(p: CPos): CStatus {
  if (!legalMoves(p).length)
    return { over: true, result: p.turn === 'w' ? 'b' : 'w', reason: p.b.some((x) => sideOf(x) === p.turn) ? 'Нет ходов' : 'Все шашки взяты' };
  if (p.quiet >= 30) return { over: true, result: 'draw', reason: '15 ходов дамками без взятий' };
  return { over: false };
}

// ---------- bot ----------
function evaluate(b: string[]): number {
  let s = 0;
  for (let i = 0; i < 64; i++) {
    const x = b[i];
    if (!x) continue;
    const r = i >> 3, c = i & 7;
    const center = c >= 2 && c <= 5 ? 4 : 0;
    if (x === 'w') s += 100 + (7 - r) * 4 + center;
    else if (x === 'b') s -= 100 + r * 4 + center;
    else if (x === 'W') s += 320;
    else s -= 320;
  }
  return s;
}

function negamax(p: CPos, d: number, a: number, beta: number, ply: number): number {
  const moves = legalMoves(p);
  if (!moves.length) return -100000 + ply;
  if (d <= 0 && !moves[0].captured.length) return (p.turn === 'w' ? 1 : -1) * evaluate(p.b);
  if (d <= -4) return (p.turn === 'w' ? 1 : -1) * evaluate(p.b);
  let best = -Infinity;
  moves.sort((x, y) => y.captured.length - x.captured.length);
  for (const m of moves) {
    const sc = -negamax(makeMove(p, m), d - 1, -beta, -a, ply + 1);
    if (sc > best) best = sc;
    if (sc > a) a = sc;
    if (a >= beta) break;
  }
  return best;
}

export function botMove(p: CPos, level: 1 | 2 | 3): CMove | null {
  const moves = legalMoves(p);
  if (!moves.length) return null;
  const depth = level === 1 ? 2 : level === 2 ? 4 : 7;
  if (level === 1 && Math.random() < 0.3) return moves[Math.floor(Math.random() * moves.length)];
  let best: CMove[] = [];
  let bs = -Infinity;
  for (const m of moves) {
    const sc = -negamax(makeMove(p, m), depth - 1, -Infinity, -bs + 1, 1);
    if (sc > bs) (bs = sc), (best = [m]);
    else if (sc === bs) best.push(m);
  }
  return best[Math.floor(Math.random() * best.length)];
}
