// Turns theme.json into a list of notes. scripts/make-music.py follows the same rules for the phone file.
import theme from './theme.json';

export type MNote = { t: number; d: number; f: number; to?: number; wave: 'triangle' | 'square' | 'sine' | 'noise'; v: number };

const NAMES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (n: string) => 12 * (Number(n.slice(-1)) + 1) + NAMES[n[0]] + (n[1] === '#' ? 1 : 0);
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

// bass root (MIDI) and chord tones above it
const CHORDS: Record<string, [number, number[]]> = {
  C: [48, [0, 4, 7]],
  Am: [45, [0, 3, 7]],
  F: [41, [0, 4, 7]],
  G: [43, [0, 4, 7]],
  Dm: [50, [0, 3, 7]],
  Em: [40, [0, 3, 7]],
};

export const STEP = 60 / theme.bpm / 2;
export const LOOP = theme.chords.length * 8 * STEP;

export function arrange(): MNote[] {
  const out: MNote[] = [];
  const mel = theme.melody.split(/\s+/).filter((x) => x && x !== '|');
  mel.forEach((tok, i) => {
    if (tok === '-' || tok === '.') return;
    let len = 1;
    while (mel[i + len] === '-') len++;
    out.push({ t: i * STEP, d: len * STEP * 0.95, f: hz(midi(tok)), wave: 'triangle', v: 0.16 });
  });
  theme.chords.forEach((name, bar) => {
    const [root, tones] = CHORDS[name];
    const t0 = bar * 8 * STEP;
    out.push({ t: t0, d: 3 * STEP, f: hz(root), wave: 'triangle', v: 0.22 });
    out.push({ t: t0 + 4 * STEP, d: 3 * STEP, f: hz(root + 7), wave: 'triangle', v: 0.2 });
    [0, 1, 2, 1, 0, 1, 2, 1].forEach((k, s) => {
      out.push({ t: t0 + s * STEP, d: 0.13, f: hz(root + 12 + tones[k] + (root < 45 ? 12 : 0)), wave: 'square', v: 0.028 });
    });
    for (const s of [0, 4]) out.push({ t: t0 + s * STEP, d: 0.12, f: 140, to: 45, wave: 'sine', v: 0.3 });
    for (const s of [1, 3, 5, 7]) out.push({ t: t0 + s * STEP, d: 0.03, f: 0, wave: 'noise', v: 0.025 });
  });
  return out.sort((a, b) => a.t - b.t);
}
