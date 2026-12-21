// The pet's pixel picture: body, face for the mood, sprout or crown by level, and what it wears.
import { petById } from './pets';
import { dress, type Worn } from './wear';

export type Mood = 'happy' | 'ok' | 'sad' | 'sleep';

const SPROUT = ['..........gg..........', '.........gggg.........', '..........g...........'];
const CROWN = ['......y...yy...y......', '......yy.yyyy.yy......', '......yyyyyyyyyy......'];
const NONE = ['......................', '......................', '......................'];

const set = (rows: string[], r: number, c: number, ch: string) => {
  rows[r] = rows[r].slice(0, c) + ch + rows[r].slice(c + 1);
};

export function petSprite(mood: Mood, level: number, kind?: string, worn?: Worn): string[] {
  // a hat takes the place of the sprout or crown
  const top = worn?.head ? NONE : level >= 6 ? CROWN : level >= 3 ? SPROUT : NONE;
  const body = [...petById(kind).body];
  const o = 0; // body row offset
  if (mood === 'sleep' || mood === 'sad') {
    for (const c of [5, 6, 7, 14, 15, 16]) set(body, o + 8, c, 'k');
    if (mood === 'sad') {
      set(body, o + 7, 5, 'k'); set(body, o + 7, 16, 'k'); // sad brows
      for (const c of [9, 10, 11, 12]) set(body, o + 10, c, 'm');
      set(body, o + 11, 8, 'm'); set(body, o + 11, 13, 'm');
    } else {
      for (const c of [10, 11]) set(body, o + 10, c, 'm');
    }
  } else {
    for (const [r, c] of [[7, 6], [7, 7], [8, 6], [8, 7], [7, 14], [7, 15], [8, 14], [8, 15]]) set(body, o + r, c, 'k');
    set(body, o + 7, 6, 'w'); set(body, o + 7, 14, 'w');
    if (mood === 'happy') {
      set(body, o + 10, 8, 'm'); set(body, o + 10, 13, 'm');
      for (const c of [9, 10, 11, 12]) set(body, o + 11, c, 'm');
      for (const c of [4, 5, 16, 17]) set(body, o + 9, c, 'c');
    } else {
      for (const c of [9, 10, 11, 12]) set(body, o + 10, c, 'm');
    }
  }
  return dress([...top, ...body], worn);
}
