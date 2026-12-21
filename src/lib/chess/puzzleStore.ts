// Puzzle list, choice of the next puzzle, and what the player has already seen (kept on the phone).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { PUZZLES_RAW } from './puzzles';

export type Puzzle = { id: string; fen: string; n: number; rating: number };

const hash = (s: string) => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
};

export const PUZZLES: Puzzle[] = PUZZLES_RAW.map((line) => {
  const [fen, n, rating] = line.split('|');
  return { id: hash(fen), fen, n: Number(n), rating: Number(rating) };
});

/** Difficulty, as an offset from the player's puzzle rating */
export const LEVELS = [
  { key: 'pz.lvEasy', offset: -300 },
  { key: 'pz.lvNormal', offset: 0 },
  { key: 'pz.lvHard', offset: 300 },
  { key: 'pz.lvMax', offset: 600 },
] as const;

type Store = { seen: string[]; rushBest: number; level: number; theme: number; daily: string };
const KEY = 'brainup:puzzles';
let store: Store = { seen: [], rushBest: 0, level: 1, theme: 0, daily: '' };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (raw) {
      store = { ...store, ...JSON.parse(raw) };
      emit();
    }
  })
  .catch(() => {});

function save(patch: Partial<Store>) {
  store = { ...store, ...patch };
  AsyncStorage.setItem(KEY, JSON.stringify(store)).catch(() => {});
  emit();
}

export const usePuzzleStore = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    () => store,
    () => store,
  );

export const setPuzzlePrefs = (p: { level?: number; theme?: number }) => save(p);
export const markSeen = (id: string) => {
  if (!store.seen.includes(id)) save({ seen: [...store.seen, id].slice(-2000) });
};
export const saveRush = (score: number) => {
  if (score > store.rushBest) save({ rushBest: score });
};

/**
 * Next puzzle near `target`, never one the player has already seen (until a theme runs out,
 * then that theme starts over). theme: 0 = all, 1..3 = mate in N. `skip` = ids used this session.
 */
export function nextPuzzle(target: number, theme: number, skip: Set<string> = new Set()): Puzzle {
  const inTheme = PUZZLES.filter((p) => !theme || p.n === theme);
  let pool = inTheme.filter((p) => !store.seen.includes(p.id) && !skip.has(p.id));
  if (!pool.length) {
    // everything seen: forget this theme's history and start again
    const ids = new Set(inTheme.map((p) => p.id));
    save({ seen: store.seen.filter((id) => !ids.has(id)) });
    pool = inTheme.filter((p) => !skip.has(p.id));
    if (!pool.length) pool = inTheme;
  }
  const near = pool.sort((a, b) => Math.abs(a.rating - target) - Math.abs(b.rating - target)).slice(0, 6);
  return near[Math.floor(Math.random() * near.length)];
}

export const unseenCount = () => PUZZLES.filter((p) => !store.seen.includes(p.id)).length;

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

/** Today's puzzle: the same all day, a mate in 2 near the player's rating */
export function dailyPuzzle(rating: number): Puzzle {
  const d = new Date();
  const seed = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate();
  const pool = PUZZLES.filter((p) => p.n === 2 && Math.abs(p.rating - rating) <= 150);
  const list = pool.length ? pool : PUZZLES.filter((p) => p.n === 2);
  return list[(seed * 7919) % list.length];
}
/** 'won' / 'lost' for today's puzzle, or null if not tried yet */
export const dailyResult = (s: Store = store): 'won' | 'lost' | null => {
  const [day, r] = s.daily.split('|');
  return day === today() ? (r === '1' ? 'won' : 'lost') : null;
};
export const saveDaily = (won: boolean) => {
  if (!dailyResult()) save({ daily: `${today()}|${won ? 1 : 0}` });
};
