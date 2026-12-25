import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { starsOf, CATEGORIES, Category, GAMES, GameId, gameById, toBrainPoints } from './games';
import { seeded } from './random';
import { play } from './sound';
import { View } from 'react-native';
import { GemToast, LevelToast } from '../components/LevelToast';
import { Key, t } from './i18n';
import { loadCloud, markSynced, saveCloud, useAccount } from './account';
import { gameFinished } from './ads';
import type { Slot, Worn } from './wear';

const KEY = 'brainup:v1';

export type Play = { g: GameId; s: number; p: number; t: number };

export type RatingKey = 'chess' | 'checkers' | 'puzzles';
export type BoardResult = 'win' | 'loss' | 'draw';

type State = {
  plays: Play[];
  best: Partial<Record<GameId, number>>;
  streak: number;
  lastDay: string | null;
  workoutDays: string[];
  /** Elo ratings (start 1200) */
  ratings: Record<RatingKey, number>;
  ratingHist: { k: RatingKey; r: number; t: number }[];
  board: Record<RatingKey, { w: number; l: number; d: number }>;
  bonusXP: number;
  /** Gems: earned by playing, spent on pets */
  gems: number;
  pets: string[];
  pet: string;
  /** owned wearables and what the pet wears */
  items: string[];
  wear: Worn;
  /** bought board themes (the free ones are always there) */
  boards: string[];
  /** streak freezes in stock, and the day one last saved the streak */
  freezes: number;
  frozeOn: string | null;
  /** the New Year season whose gift was opened */
  gift: string | null;
  /** the biggest chest opened in this streak (3, 7, 14, 30 days) */
  chest: number;
  /** badges already announced (undefined: not looked at yet) */
  badges?: string[];
};

const EMPTY: State = {
  plays: [],
  best: {},
  streak: 0,
  lastDay: null,
  workoutDays: [],
  ratings: { chess: 1200, checkers: 1200, puzzles: 1200 },
  ratingHist: [],
  board: { chess: { w: 0, l: 0, d: 0 }, checkers: { w: 0, l: 0, d: 0 }, puzzles: { w: 0, l: 0, d: 0 } },
  bonusXP: 0,
  gems: 0,
  pets: ['blob'],
  pet: 'blob',
  items: [],
  wear: {},
  boards: [],
  freezes: 0,
  frozeOn: null,
  gift: null,
  chest: 0,
};

const xpOf = (s: { plays: Play[]; bonusXP: number }) => s.plays.reduce((a, p) => a + p.p, 0) + (s.bonusXP ?? 0);
const normalize = (saved: any): State => ({
  ...EMPTY,
  ...saved,
  ratings: { ...EMPTY.ratings, ...saved.ratings },
  board: { ...EMPTY.board, ...saved.board },
  // players from before the gems get a start for what they already played
  gems: typeof saved.gems === 'number' ? saved.gems : Math.floor(xpOf({ plays: saved.plays ?? [], bonusXP: saved.bonusXP ?? 0 }) / 15),
  pets: Array.isArray(saved.pets) && saved.pets.length ? saved.pets : ['blob'],
  pet: typeof saved.pet === 'string' ? saved.pet : 'blob',
  items: Array.isArray(saved.items) ? saved.items : [],
  wear: saved.wear && typeof saved.wear === 'object' ? saved.wear : {},
  boards: Array.isArray(saved.boards) ? saved.boards : [],
  chest: typeof saved.chest === 'number' ? saved.chest : 0,
  freezes: typeof saved.freezes === 'number' ? saved.freezes : 0,
});

/** How many gems each thing gives */
/** Price of one streak freeze, and how many can be kept */
export const FREEZE = { price: 50, max: 2 };
/** The New Year gift: gems and a hat */
export const GIFT = { gems: 50, item: 'santa' };

/** Chests for playing several days in a row: day → gems */
export const CHESTS: [number, number][] = [[3, 30], [7, 70], [14, 120], [30, 300]];

export const GEMS = { play: 3, record: 5, win: 5, draw: 3, loss: 2, friendly: 2, plan: 20, level: 25, ad: 15, star: 10, badge: 15 };

export const RANKS = [0, 1000, 1200, 1400, 1600, 1800];
export const rankOf = (r: number) => t(`rank.${RANKS.filter((m) => r >= m).length - 1}` as Key);

/** Elo: expected score and the change after one game */
export const eloDelta = (mine: number, theirs: number, score: number, games: number) => {
  const k = games < 10 ? 40 : 24;
  const expected = 1 / (1 + 10 ** ((theirs - mine) / 400));
  return Math.round(k * (score - expected));
};

export type RateResult = { before: number; after: number; delta: number; xp: number; levelUp: boolean };

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const daysBetween = (a: string, b: string) => {
  const da = new Date(a + 'T00:00:00');
  const db = new Date(b + 'T00:00:00');
  return Math.round((db.getTime() - da.getTime()) / 86400000);
};

export type SaveResult = { points: number; isRecord: boolean; prevBest: number | undefined; /** gems earned, and the total XP before this game */ gems: number; xp: number };

const bumpStreak = (s: State, today: string) =>
  s.lastDay === today ? s.streak : s.lastDay && daysBetween(s.lastDay, today) === 1 ? s.streak + 1 : 1;

type Ctx = {
  ready: boolean;
  state: State;
  /** streak that is still alive today (0 if a day was missed) */
  streak: number;
  totalXP: number;
  level: number;
  levelProgress: number;
  categoryScore: Record<Category, number>;
  brainScore: number;
  todayWorkout: GameId[];
  workoutDoneToday: boolean;
  save: (g: GameId, score: number) => SaveResult;
  /** Records a rated board game / puzzle against an opponent of the given rating */
  rate: (k: RatingKey, opponent: number, result: BoardResult, xp: number) => RateResult;
  /** A friendly game (no rating), still counts for the streak and XP */
  playedFriendly: (xp: number) => void;
  petMood: 'happy' | 'ok' | 'sad' | 'sleep';
  markWorkoutDone: () => void;
  reset: () => void;
  buyPet: (id: string, price: number) => boolean;
  choosePet: (id: string) => void;
  buy: (kind: 'pet' | 'item' | 'board' | 'freeze', id: string, price: number) => boolean;
  putOn: (slot: Slot, id: string | null) => void;
  claimGift: (season: string, item: string, gems: number) => void;
  addGems: (n: number) => void;
  openChest: () => void;
  earnBadges: (ids: string[], gems: number) => void;
};

const ProgressCtx = createContext<Ctx | null>(null);

export const XP_PER_LEVEL = 300;

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) {
          setState(normalize(JSON.parse(raw)));
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  // Cloud save for registered players: on sign-in keep whichever progress has more XP,
  // then upload changes 15 s after they happen.
  const { email } = useAccount();
  const syncedFor = React.useRef<string | null>(null);
  useEffect(() => {
    if (!ready || !email || syncedFor.current === email) return;
    syncedFor.current = email;
    loadCloud()
      .then((cloud) => {
        if (cloud?.plays && xpOf(normalize(cloud)) > xpOf(state)) {
          setState(normalize(cloud));
          markSynced();
        } else return saveCloud(state);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, email]);
  useEffect(() => {
    if (!ready || !email || syncedFor.current !== email) return;
    const id = setTimeout(() => saveCloud(state).catch(() => {}), 15_000);
    return () => clearTimeout(id);
  }, [state, ready, email]);
  useEffect(() => {
    if (!email) syncedFor.current = null;
  }, [email]);

  const totalXPNow = state.plays.reduce((a, p) => a + p.p, 0) + state.bonusXP;

  const save = useCallback(
    (g: GameId, score: number): SaveResult => {
      gameFinished();
      const points = toBrainPoints(g, score);
      const prevBest = state.best[g];
      const isRecord = prevBest === undefined ? score > 0 : score > prevBest;
      const stars = Math.max(0, starsOf(points) - starsOf(toBrainPoints(g, prevBest ?? 0)));
      const gems = GEMS.play + (isRecord ? GEMS.record : 0) + stars * GEMS.star;
      const today = dayKey();
      setState((s) => {
        const streak = bumpStreak(s, today);
        const best = { ...s.best };
        if (best[g] === undefined || score > (best[g] as number)) best[g] = score;
        const all = [...s.plays, { g, s: score, p: points, t: Date.now() }];
        const plays = all.slice(-500);
        // XP of the plays that no longer fit is kept
        const bonusXP = s.bonusXP + all.slice(0, -500).reduce((a, p) => a + p.p, 0);
        return { ...s, plays, bonusXP, best, streak, lastDay: today, gems: s.gems + gems };
      });
      return { points, isRecord, prevBest, gems, xp: totalXPNow };
    },
    [state.best, totalXPNow],
  );


  const rate = useCallback(
    (k: RatingKey, opponent: number, result: BoardResult, xp: number): RateResult => {
      gameFinished();
      const before = state.ratings[k];
      const games = state.board[k].w + state.board[k].l + state.board[k].d;
      const delta = eloDelta(before, opponent, result === 'win' ? 1 : result === 'draw' ? 0.5 : 0, games);
      const after = Math.max(100, before + delta);
      const levelUp = Math.floor((totalXPNow + xp) / XP_PER_LEVEL) > Math.floor(totalXPNow / XP_PER_LEVEL);
      const today = dayKey();
      setState((s) => {
        const rec = { ...s.board[k] };
        if (result === 'win') rec.w++;
        else if (result === 'loss') rec.l++;
        else rec.d++;
        return {
          ...s,
          ratings: { ...s.ratings, [k]: Math.max(100, s.ratings[k] + delta) },
          ratingHist: [...s.ratingHist, { k, r: after, t: Date.now() }].slice(-600),
          board: { ...s.board, [k]: rec },
          bonusXP: s.bonusXP + xp,
          gems: s.gems + GEMS[result],
          streak: bumpStreak(s, today),
          lastDay: today,
        };
      });
      return { before, after, delta, xp, levelUp };
    },
    [state.ratings, state.board, totalXPNow],
  );

  const addGems = useCallback((n: number) => setState((s) => ({ ...s, gems: s.gems + n })), []);

  /** Opens the chests that the streak has earned */
  const openChest = useCallback(
    () =>
      setState((s) => {
        const due = CHESTS.filter(([d]) => d <= s.streak && d > s.chest);
        return due.length ? { ...s, chest: due[due.length - 1][0], gems: s.gems + due.reduce((a, [, g]) => a + g, 0) } : s;
      }),
    [],
  );
  // a new streak earns the chests again
  useEffect(() => {
    if (ready && state.chest > state.streak) setState((s) => (s.chest > s.streak ? { ...s, chest: 0 } : s));
  }, [ready, state.chest, state.streak]);

  const earnBadges = useCallback(
    (ids: string[], gems: number) =>
      setState((s) => (s.badges && ids.every((i) => s.badges!.includes(i)) ? s : { ...s, gems: s.gems + gems, badges: [...new Set([...(s.badges ?? []), ...ids])] })),
    [],
  );

  const playedFriendly = useCallback((xp: number) => {
    gameFinished();
    const today = dayKey();
    setState((s) => ({ ...s, bonusXP: s.bonusXP + xp, gems: s.gems + GEMS.friendly, streak: bumpStreak(s, today), lastDay: today }));
  }, []);

  const markWorkoutDone = useCallback(() => {
    const today = dayKey();
    setState((s) => (s.workoutDays.includes(today) ? s : { ...s, gems: s.gems + GEMS.plan, workoutDays: [...s.workoutDays, today].slice(-400) }));
  }, []);

  const reset = useCallback(() => setState(EMPTY), []);

  /** Buys something from the shop (false if not enough gems): a pet, a wearable, a board theme or a streak freeze */
  const buy = useCallback(
    (kind: 'pet' | 'item' | 'board' | 'freeze', id: string, price: number) => {
      if (state.gems < price) return false;
      if (kind === 'freeze' && state.freezes >= FREEZE.max) return false;
      setState((s) => {
        if (s.gems < price) return s;
        const gems = s.gems - price;
        if (kind === 'pet') return s.pets.includes(id) ? s : { ...s, gems, pets: [...s.pets, id], pet: id };
        if (kind === 'item') return s.items.includes(id) ? s : { ...s, gems, items: [...s.items, id] };
        if (kind === 'board') return s.boards.includes(id) ? s : { ...s, gems, boards: [...s.boards, id] };
        return s.freezes >= FREEZE.max ? s : { ...s, gems, freezes: s.freezes + 1 };
      });
      return true;
    },
    [state.gems, state.freezes],
  );
  const buyPet = useCallback((id: string, price: number) => (state.pets.includes(id) ? (setState((s) => ({ ...s, pet: id })), true) : buy('pet', id, price)), [buy, state.pets]);
  const putOn = useCallback(
    (slot: Slot, id: string | null) => setState((s) => (id && !s.items.includes(id) ? s : { ...s, wear: { ...s.wear, [slot]: id } })),
    [],
  );
  const claimGift = useCallback(
    (season: string, item: string, gems: number) =>
      setState((s) =>
        s.gift === season
          ? s
          : { ...s, gift: season, gems: s.gems + gems, items: s.items.includes(item) ? s.items : [...s.items, item], wear: { ...s.wear, head: item } },
      ),
    [],
  );
  const choosePet = useCallback((id: string) => setState((s) => (s.pets.includes(id) ? { ...s, pet: id } : s)), []);

  // 8-bit fanfare when the pet reaches a new level (not on first load or after a reset)
  const levelNow = Math.floor(totalXPNow / XP_PER_LEVEL) + 1;
  const prevLevel = React.useRef<number | null>(null);
  const [toast, setToast] = useState<number | null>(null);
  useEffect(() => {
    if (!ready) return;
    if (prevLevel.current !== null && levelNow > prevLevel.current) {
      const lv = levelNow;
      setState((s) => ({ ...s, gems: s.gems + GEMS.level }));
      const t = setTimeout(() => {
        play('levelup');
        setToast(lv);
      }, 700);
      prevLevel.current = levelNow;
      return () => clearTimeout(t);
    }
    prevLevel.current = levelNow;
  }, [levelNow, ready]);

  // Streak freeze: if days were missed, spend freezes (one per missed day) so the streak lives on
  useEffect(() => {
    if (!ready) return;
    const today = dayKey();
    setState((s) => {
      if (!s.lastDay || s.streak <= 0) return s;
      const missed = daysBetween(s.lastDay, today) - 1;
      if (missed < 1 || s.freezes < missed) return s;
      const y = new Date();
      y.setDate(y.getDate() - 1);
      return { ...s, freezes: s.freezes - missed, lastDay: dayKey(y), frozeOn: today };
    });
  }, [ready]);

  // "+N" gem toast whenever gems are earned
  const prevGems = React.useRef<number | null>(null);
  const [gain, setGain] = useState<{ n: number; k: number } | null>(null);
  useEffect(() => {
    if (!ready) return;
    const before = prevGems.current;
    prevGems.current = state.gems;
    if (before !== null && state.gems > before) setGain({ n: state.gems - before, k: Date.now() });
  }, [state.gems, ready]);
  useEffect(() => {
    if (!gain) return;
    const id = setTimeout(() => setGain(null), 1800);
    return () => clearTimeout(id);
  }, [gain]);

  const value = useMemo<Ctx>(() => {
    const today = dayKey();
    const streak =
      state.lastDay && (state.lastDay === today || daysBetween(state.lastDay, today) === 1) ? state.streak : 0;
    const totalXP = totalXPNow;
    const level = Math.floor(totalXP / XP_PER_LEVEL) + 1;
    const levelProgress = (totalXP % XP_PER_LEVEL) / XP_PER_LEVEL;

    const categoryScore = {} as Record<Category, number>;
    (Object.keys(CATEGORIES) as Category[]).forEach((c) => {
      const recent = state.plays.filter((p) => gameById(p.g)?.category === c).slice(-5);
      categoryScore[c] = recent.length ? Math.round(recent.reduce((a, p) => a + p.p, 0) / recent.length) : 0;
    });
    const vals = Object.values(categoryScore);
    const brainScore = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10);

    const [y, m, d] = today.split('-').map(Number);
    const rnd = seeded(y * 10000 + m * 100 + d);
    const byCat = (Object.keys(CATEGORIES) as Category[]).map((c) => GAMES.filter((g) => g.category === c));
    const cats = [...byCat].sort(() => rnd() - 0.5).slice(0, 3);
    const todayWorkout = cats.map((list) => list[Math.floor(rnd() * list.length)].id);

    const hour = new Date().getHours();
    const petMood: Ctx['petMood'] =
      hour < 6 ? 'sleep' : state.lastDay === today ? 'happy' : streak > 0 || !state.lastDay ? 'ok' : 'sad';

    return {
      ready,
      state,
      rate,
      playedFriendly,
      petMood,
      streak,
      totalXP,
      level,
      levelProgress,
      categoryScore,
      brainScore,
      todayWorkout,
      workoutDoneToday: state.workoutDays.includes(today),
      save,
      markWorkoutDone,
      reset,
      buyPet,
      choosePet,
      buy,
      putOn,
      claimGift,
      addGems,
      openChest,
      earnBadges,
    };
  }, [state, ready, save, markWorkoutDone, reset, rate, playedFriendly, totalXPNow, buyPet, choosePet, buy, putOn, claimGift, addGems, openChest, earnBadges]);

  return (
    <ProgressCtx.Provider value={value}>
      <View style={{ flex: 1 }}>
        {children}
        {toast !== null && <LevelToast key={toast} level={toast} onDone={() => setToast(null)} />}
        {gain && <GemToast key={gain.k} n={gain.n} />}
      </View>
    </ProgressCtx.Provider>
  );
}

export const useProgress = () => {
  const ctx = useContext(ProgressCtx);
  if (!ctx) throw new Error('useProgress outside provider');
  return ctx;
};
