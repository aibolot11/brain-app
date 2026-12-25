export const APP_VERSION = '3.0.0';

export type Category = 'memory' | 'speed' | 'logic' | 'attention';
export type GameId = 'memory' | 'reaction' | 'math' | 'stroop' | 'sequence' | 'odd' | 'pairs' | 'compare' | 'flash' | 'arrows' | 'sum' | 'numbers';

import type { IconName } from '../components/Icon';
import { Key, t, tn } from './i18n';

const cat = (id: Category, color: string, icon: IconName) => ({
  color,
  icon,
  get name() {
    return t(`cat.${id}` as Key);
  },
});
export const CATEGORIES: Record<Category, { name: string; color: string; icon: IconName }> = {
  memory: cat('memory', '#b48cff', 'brain'),
  speed: cat('speed', '#ffcf3f', 'bolt'),
  logic: cat('logic', '#3ddc97', 'puzzle'),
  attention: cat('attention', '#4dc3ff', 'target'),
};

export type GameMeta = {
  id: GameId;
  title: string;
  icon: IconName;
  category: Category;
  short: string;
  rules: string;
  /** Score treated as 100 brain points */
  maxRef: number;
  /** plural unit key, e.g. u.points → "5 очков" (see fmtScore) */
  unit: Key;
};

const game = (id: GameId, icon: IconName, category: Category, maxRef: number, unit: Key): GameMeta => ({
  id,
  icon,
  category,
  maxRef,
  unit,
  get title() {
    return t(`g.${id}.title` as Key);
  },
  get short() {
    return t(`g.${id}.short` as Key);
  },
  get rules() {
    return t(`g.${id}.rules` as Key);
  },
});

export const GAMES: GameMeta[] = [
  game('memory', 'grid', 'memory', 60, 'u.points'),
  game('reaction', 'bolt', 'speed', 500, 'u.points'),
  game('math', 'plusminus', 'speed', 30, 'u.correct'),
  game('stroop', 'palette', 'attention', 35, 'u.points'),
  game('sequence', 'chart', 'logic', 14, 'u.correct'),
  game('odd', 'eye', 'attention', 25, 'u.found'),
  game('pairs', 'cards', 'memory', 20, 'u.pairs'),
  game('compare', 'scales', 'logic', 25, 'u.points'),
  game('flash', 'flash', 'memory', 60, 'u.points'),
  game('arrows', 'arrows', 'speed', 50, 'u.points'),
  game('sum', 'sum', 'logic', 16, 'u.correct'),
  game('numbers', 'numbers', 'attention', 60, 'u.points'),
];

/** Points needed for one, two and three stars */
export const STARS = [20, 50, 80];
export const starsOf = (points: number) => STARS.filter((s) => points >= s).length;
/** The score that gives the n-th star (1–3) */
export const starScore = (g: GameMeta, n: number) => {
  let s = Math.floor((STARS[n - 1] / 100) * g.maxRef) - 1;
  while (toBrainPoints(g.id, s) < STARS[n - 1]) s++;
  return s;
};

/** "12 очков" / "12 points" */
export const fmtScore = (g: GameMeta, n: number) => tn(g.unit, n);

export const gameById = (id: string) => GAMES.find((g) => g.id === id);

export const toBrainPoints = (id: GameId, score: number) => {
  const g = gameById(id);
  if (!g) return 0;
  return Math.max(0, Math.min(100, Math.round((score / g.maxRef) * 100)));
};
