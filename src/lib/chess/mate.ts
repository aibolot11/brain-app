// Forced-mate search for puzzles ("mate in N").
// The attacker's later moves are limited to checks (as in almost every real mating combination),
// which keeps the search fast enough for a phone. The first move may be quiet when `quietFirst` is set.
import { inCheck, legalMoves, makeMove, Move, Position } from './engine';

/** Side to move (the attacker) can force mate within n of its own moves */
export function forcesMate(p: Position, n: number, quietFirst = false): boolean {
  if (n <= 0) return false;
  for (const m of legalMoves(p)) {
    const q = makeMove(p, m);
    if (!quietFirst || n === 1) {
      if (!inCheck(q)) continue;
    }
    if (isMated(q, n - 1)) return true;
  }
  return false;
}

/** Side to move (the defender) is mated now, or gets mated within n attacker moves whatever it plays */
export function isMated(q: Position, n: number): boolean {
  const replies = legalMoves(q);
  if (!replies.length) return inCheck(q);
  if (n <= 0) return false;
  for (const r of replies) if (!forcesMate(makeMove(q, r), n)) return false;
  return true;
}

/** Attacker moves that keep a forced mate within n moves */
export function matingLine(p: Position, n: number, quietFirst = false): Move[] {
  return legalMoves(p).filter((m) => {
    const q = makeMove(p, m);
    if ((!quietFirst || n === 1) && !inCheck(q)) return false;
    return isMated(q, n - 1);
  });
}

/** Mate distance for the attacker to move (1..max), or 0 if no forced mate within max */
export function mateDistance(p: Position, max: number): number {
  for (let k = 1; k <= max; k++) if (forcesMate(p, k)) return k;
  return 0;
}

/** The defender's most stubborn reply: the one that delays mate longest (captures first on a tie) */
export function bestDefense(q: Position, max: number): Move | null {
  const replies = legalMoves(q);
  if (!replies.length) return null;
  let best: Move[] = [];
  let bestD = -1;
  for (const r of replies) {
    const d = mateDistance(makeMove(q, r), max) || 99;
    if (d > bestD) {
      bestD = d;
      best = [r];
    } else if (d === bestD) best.push(r);
  }
  const caps = best.filter((m) => m.capture);
  const pool = caps.length ? caps : best;
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Shortest mating move for the attacker (a hint) */
export function hintMove(p: Position, max: number, quietFirst = false): Move | null {
  for (let k = 1; k <= max; k++) {
    const ms = matingLine(p, k, quietFirst);
    if (ms.length) return ms[0];
  }
  return null;
}
