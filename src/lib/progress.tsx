import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { CATEGORIES, Category, GAMES, GameId, gameById, toBrainPoints } from './games';
import { seeded } from './random';

const KEY = 'brainup:v1';

export type Play = { g: GameId; s: number; p: number; t: number };

type State = {
  plays: Play[];
  best: Partial<Record<GameId, number>>;
  streak: number;
  lastDay: string | null;
  workoutDays: string[];
};

const EMPTY: State = { plays: [], best: {}, streak: 0, lastDay: null, workoutDays: [] };

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const daysBetween = (a: string, b: string) => {
  const da = new Date(a + 'T00:00:00');
  const db = new Date(b + 'T00:00:00');
  return Math.round((db.getTime() - da.getTime()) / 86400000);
};

export type SaveResult = { points: number; isRecord: boolean; prevBest: number | undefined };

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
  markWorkoutDone: () => void;
  reset: () => void;
};

const ProgressCtx = createContext<Ctx | null>(null);

export const XP_PER_LEVEL = 300;

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setState({ ...EMPTY, ...JSON.parse(raw) });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  const save = useCallback(
    (g: GameId, score: number): SaveResult => {
      const points = toBrainPoints(g, score);
      const prevBest = state.best[g];
      const isRecord = prevBest === undefined ? score > 0 : score > prevBest;
      const today = dayKey();
      setState((s) => {
        let streak = s.streak;
        if (s.lastDay !== today) {
          streak = s.lastDay && daysBetween(s.lastDay, today) === 1 ? s.streak + 1 : 1;
        }
        const best = { ...s.best };
        if (best[g] === undefined || score > (best[g] as number)) best[g] = score;
        const plays = [...s.plays, { g, s: score, p: points, t: Date.now() }].slice(-500);
        return { ...s, plays, best, streak, lastDay: today };
      });
      return { points, isRecord, prevBest };
    },
    [state.best],
  );

  const markWorkoutDone = useCallback(() => {
    const today = dayKey();
    setState((s) => (s.workoutDays.includes(today) ? s : { ...s, workoutDays: [...s.workoutDays, today].slice(-400) }));
  }, []);

  const reset = useCallback(() => setState(EMPTY), []);

  const value = useMemo<Ctx>(() => {
    const today = dayKey();
    const streak =
      state.lastDay && (state.lastDay === today || daysBetween(state.lastDay, today) === 1) ? state.streak : 0;
    const totalXP = state.plays.reduce((a, p) => a + p.p, 0);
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

    return {
      ready,
      state,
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
    };
  }, [state, ready, save, markWorkoutDone, reset]);

  return <ProgressCtx.Provider value={value}>{children}</ProgressCtx.Provider>;
}

export const useProgress = () => {
  const ctx = useContext(ProgressCtx);
  if (!ctx) throw new Error('useProgress outside provider');
  return ctx;
};
