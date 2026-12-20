import { useEffect, useRef, useState } from 'react';

/** Countdown in seconds. `penalize(s)` removes time. Calls onEnd once when reaching 0. */
export function useCountdown(total: number, onEnd: () => void, running = true) {
  const [left, setLeft] = useState(total);
  const endAt = useRef(Date.now() + total * 1000);
  const ended = useRef(false);
  const cb = useRef(onEnd);
  cb.current = onEnd;

  useEffect(() => {
    if (!running) return;
    endAt.current = Date.now() + left * 1000;
    const id = setInterval(() => {
      const l = Math.max(0, (endAt.current - Date.now()) / 1000);
      setLeft(l);
      if (l <= 0 && !ended.current) {
        ended.current = true;
        clearInterval(id);
        cb.current();
      }
    }, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const penalize = (s: number) => {
    endAt.current -= s * 1000;
  };

  return { left, penalize };
}
