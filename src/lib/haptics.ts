// What a game answers to a touch: a sound with its vibration (vibe.ts) and the sparks (fx.ts).
import { emitFx, live } from './fx';
import { play } from './sound';

export const tapOk = () => {
  // in a streak every right answer sounds a step higher
  play(live.streak >= 2 ? `up${Math.min(live.streak - 2, 7)}` : 'ok');
  emitFx('ok');
};
export const tapBad = () => {
  play('bad');
  emitFx('bad');
};
export const tapLight = () => play('tap');
/** memory-grid cell: its own note */
export const tapNote = (i: number) => play(`note${i % 16}`);
export const soundFinish = (record: boolean) => play(record ? 'record' : 'finish');
