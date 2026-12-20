import { useEffect, useRef, useState } from 'react';
import { play } from './sound';
import { t } from './i18n';

export type Side = 'w' | 'b';
/** Time control: minutes per side and seconds added after each move */
export type TC = { min: number; inc: number };

const tcOpt = (tc: TC | null) => ({
  tc,
  /** "Без часов", "5 мин", "3+2" */
  get label() {
    return !tc ? t('tc.none') : tc.inc ? `${tc.min}+${tc.inc}` : `${tc.min} ${t('tc.min')}`;
  },
});

export const TIME_CONTROLS: { label: string; tc: TC | null }[] = [
  tcOpt(null),
  tcOpt({ min: 1, inc: 0 }),
  tcOpt({ min: 3, inc: 2 }),
  tcOpt({ min: 5, inc: 0 }),
  tcOpt({ min: 10, inc: 0 }),
];

/**
 * Chess clock. The side to move loses time while `running`; when the turn changes, the side that
 * just moved gets the increment. Calls onFlag(side) once when a side runs out of time.
 */
export function useClock(tc: TC | null, turn: Side, running: boolean, onFlag: (side: Side) => void) {
  const base = tc ? tc.min * 60_000 : 0;
  const times = useRef<Record<Side, number>>({ w: base, b: base });
  const [shown, setShown] = useState<Record<Side, number>>({ w: base, b: base });
  const side = useRef<Side>(turn);
  const stamp = useRef(Date.now());
  const flagged = useRef(false);
  const flagRef = useRef(onFlag);
  flagRef.current = onFlag;

  const spend = () => {
    const now = Date.now();
    const s = side.current;
    const before = times.current[s];
    times.current[s] = Math.max(0, before - (now - stamp.current));
    stamp.current = now;
    // tick every second under 10 seconds
    if (times.current[s] < 10_000 && Math.ceil(before / 1000) !== Math.ceil(times.current[s] / 1000)) play('tick');
    if (times.current[s] === 0 && !flagged.current) {
      flagged.current = true;
      flagRef.current(s);
    }
  };

  // turn changed: charge the mover for the time since the last tick, then give the increment
  useEffect(() => {
    if (!tc || side.current === turn) return;
    if (running) spend();
    times.current[side.current] += tc.inc * 1000;
    side.current = turn;
    stamp.current = Date.now();
    setShown({ ...times.current });
  }, [turn]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!tc || !running) return;
    stamp.current = Date.now();
    const id = setInterval(() => {
      spend();
      setShown({ ...times.current });
    }, 100);
    return () => clearInterval(id);
  }, [tc, running]); // eslint-disable-line react-hooks/exhaustive-deps

  return tc ? shown : null;
}

/** 4:05, or 0:07.3 under ten seconds */
export function fmtClock(ms: number) {
  if (ms < 10_000) return `0:0${Math.floor(ms / 1000)}.${Math.floor((ms % 1000) / 100)}`;
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
