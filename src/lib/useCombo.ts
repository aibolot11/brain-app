import { useEffect, useRef, useState } from 'react';
import { emitFx, live } from './fx';
import { play } from './sound';

const BONUS = 3; // seconds
const LIMIT = 5; // bonuses in one game, so a game always ends

export type Combo = { n: number; bonus: boolean; mark: (ok: boolean) => void };

/** Right answers in a row. Every `every` of them add 3 seconds (`penalize` with a minus gives time). */
export function useCombo(penalize: (s: number) => void, every = 10): Combo {
  const count = useRef(0);
  const given = useRef(0);
  const [n, setN] = useState(0);
  const [bonus, setBonus] = useState(false);
  useEffect(() => () => void (live.streak = 0), []);
  const mark = (ok: boolean) => {
    count.current = ok ? count.current + 1 : 0;
    live.streak = count.current;
    setN(count.current);
    if (ok && count.current % every === 0 && given.current < LIMIT) {
      given.current++;
      penalize(-BONUS);
      play('combo');
      setTimeout(() => emitFx('combo'), 60);
      setBonus(true);
      setTimeout(() => setBonus(false), 1200);
    }
  };
  return { n, bonus, mark };
}
