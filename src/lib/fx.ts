// Game feel: the games say what happened (right, wrong), and <Stage> shows it as sparks, a glow or a shake.
type Fx = 'ok' | 'bad' | 'combo';
const subs = new Set<(f: Fx) => void>();
export const emitFx = (f: Fx) => subs.forEach((s) => s(f));
export const onFx = (s: (f: Fx) => void) => {
  subs.add(s);
  return () => void subs.delete(s);
};

/** `streak`: right answers in a row, the sound climbs with it. `frozen`: the game has ended, keys do nothing. */
export const live = { streak: 0, frozen: false };
