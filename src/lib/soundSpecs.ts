// Every sound is synthesized from these specs by `render`: on the fly on the web, and into
// WAV files for the phone app (node scripts/make-sounds.mjs). Both play exactly the same samples.
// A sound = a short low "thump" that is felt + a soft click + the musical part.

/** wood: marimba-like, bell: ringing, noise: the click of a key */
type Wave = 'sine' | 'triangle' | 'square' | 'noise' | 'wood' | 'bell';
/** f → to: pitch, d: length, v: volume, at: start in seconds, lp: low-pass in Hz (softer) */
export type Tone = { f: number; to?: number; d: number; wave: Wave; v: number; at?: number; lp?: number };
export type SoundName =
  | 'tap' | 'ok' | 'bad' | 'record' | 'finish' | 'start'
  | 'move' | 'capture' | 'check' | 'win' | 'lose' | 'draw' | 'pet' | 'levelup'
  | 'tick' | 'select' | 'coin' | 'whoosh' | 'pop' | 'count' | 'combo'
  | `note${number}` | `up${number}`;

const thump = (f = 170, v = 0.4, d = 0.06, at = 0): Tone => ({ f, to: f * 0.5, d, wave: 'sine', v, at });
const click = (lp = 3200, v = 0.22, d = 0.014, at = 0): Tone => ({ f: 0, d, wave: 'noise', v, at, lp });
/** Notes one after another that keep ringing over each other */
const run = (fs: number[], step: number, d: number, wave: Wave, v: number, last = d, lp?: number): Tone[] =>
  fs.map((f, i) => ({ f, d: i === fs.length - 1 ? last : d, wave, v, at: i * step, lp }));

/** Pentatonic, one note per memory-grid cell */
export const NOTES = [392, 440, 494, 587, 659, 784, 880, 988, 1175, 1319, 1568, 1760, 1976, 2349, 2637, 3136];
/** Right answers in a row climb these steps */
export const STEPS = [659, 740, 784, 880, 988, 1175, 1319, 1568];

export const SOUNDS: Record<string, Tone[]> = {
  tap: [thump(190, 0.42, 0.05), click(3400, 0.24), { f: 620, to: 540, d: 0.045, wave: 'wood', v: 0.16, at: 0 }],
  select: [thump(240, 0.26, 0.035), click(4600, 0.2, 0.01), { f: 880, d: 0.04, wave: 'wood', v: 0.12, at: 0 }],
  ok: [thump(180, 0.34), click(4200, 0.14), ...run([587, 880], 0.055, 0.2, 'wood', 0.36, 0.28)],
  bad: [thump(120, 0.55, 0.13), click(900, 0.3, 0.04), { f: 196, to: 147, d: 0.2, wave: 'triangle', v: 0.3, at: 0 }, { f: 147, to: 110, d: 0.24, wave: 'square', v: 0.1, at: 0.09, lp: 700 }],
  count: [thump(200, 0.4, 0.06), click(2600, 0.2), { f: 523, d: 0.13, wave: 'wood', v: 0.34, at: 0 }],
  start: [thump(150, 0.5, 0.1), click(3000, 0.2), ...run([523, 784, 1047], 0.045, 0.22, 'wood', 0.3, 0.42)],
  finish: [thump(150, 0.4, 0.08), ...run([523, 659, 784], 0.1, 0.3, 'wood', 0.36, 0.5)],
  record: [thump(140, 0.5, 0.1), ...run([523, 659, 784, 1047, 1319], 0.085, 0.3, 'wood', 0.34, 0.6), { f: 1568, d: 0.7, wave: 'bell', v: 0.16, at: 0.43 }],
  combo: [thump(160, 0.4), ...run([784, 988, 1175, 1568], 0.05, 0.2, 'bell', 0.2, 0.4)],
  // the board: a wooden piece on wood
  move: [thump(160, 0.6, 0.07), click(1800, 0.42, 0.02), { f: 330, d: 0.07, wave: 'wood', v: 0.28, at: 0 }],
  capture: [click(3600, 0.4, 0.016), { f: 520, d: 0.05, wave: 'wood', v: 0.26, at: 0 }, thump(125, 0.7, 0.11, 0.045), click(1400, 0.5, 0.035, 0.045), { f: 247, d: 0.1, wave: 'wood', v: 0.3, at: 0.045 }],
  check: [thump(150, 0.55, 0.08), click(2400, 0.36, 0.02), ...run([784, 1047], 0.1, 0.18, 'wood', 0.3, 0.32)],
  win: [thump(140, 0.5, 0.1), ...run([523, 659, 784, 1047, 784, 1047], 0.1, 0.28, 'wood', 0.34, 0.7), { f: 523, d: 0.7, wave: 'triangle', v: 0.14, at: 0.5 }, { f: 2093, d: 0.7, wave: 'bell', v: 0.1, at: 0.5 }],
  lose: [thump(110, 0.4, 0.12), ...run([392, 349, 294, 247], 0.15, 0.32, 'wood', 0.3, 0.6)],
  draw: [thump(150, 0.4, 0.08), ...run([440, 440], 0.14, 0.24, 'wood', 0.3, 0.34)],
  pet: [{ f: 700, to: 1150, d: 0.09, wave: 'triangle', v: 0.2, at: 0 }, { f: 950, to: 1500, d: 0.12, wave: 'triangle', v: 0.2, at: 0.085 }, thump(210, 0.25, 0.05)],
  levelup: [thump(140, 0.5, 0.1), ...run([392, 523, 659, 784, 1047, 1319], 0.07, 0.28, 'wood', 0.32, 0.6), { f: 1568, d: 0.8, wave: 'bell', v: 0.16, at: 0.42 }],
  tick: [click(5200, 0.16, 0.008), { f: 1320, d: 0.025, wave: 'wood', v: 0.1, at: 0 }],
  coin: [click(6000, 0.1, 0.008), ...run([1319, 1760], 0.06, 0.16, 'bell', 0.17, 0.32)],
  whoosh: [{ f: 0, d: 0.13, wave: 'noise', v: 0.09, at: 0, lp: 1500 }, { f: 240, to: 520, d: 0.11, wave: 'sine', v: 0.1, at: 0 }],
  pop: [thump(230, 0.3, 0.045), { f: 380, to: 900, d: 0.07, wave: 'sine', v: 0.28, at: 0 }],
};
NOTES.forEach((f, i) => {
  SOUNDS[`note${i}`] = [thump(190, 0.26, 0.045), { f, d: 0.32, wave: 'wood', v: 0.42 * Math.min(1, (900 / f) ** 0.4), at: 0 }];
});
STEPS.forEach((f, i) => {
  SOUNDS[`up${i}`] = [thump(180 + i * 8, 0.36), click(4200, 0.14), ...run([f, f * 1.5], 0.055, 0.2, 'wood', 0.36 * Math.min(1, (900 / f) ** 0.4), 0.3)];
});

/** New Year versions (bells and chimes), used in the festive season */
export const NY_SOUNDS: Record<string, Tone[]> = {
  tap: [thump(200, 0.36, 0.045), click(5200, 0.16, 0.01), { f: 1175, d: 0.09, wave: 'bell', v: 0.11, at: 0 }],
  select: [thump(240, 0.24, 0.035), { f: 1568, d: 0.08, wave: 'bell', v: 0.1, at: 0 }],
  ok: [thump(180, 0.34), ...run([988, 1319], 0.06, 0.2, 'bell', 0.24, 0.36)],
  coin: run([1760, 2093, 1760, 2637], 0.045, 0.14, 'bell', 0.12, 0.34),
  start: [thump(150, 0.5, 0.1), ...run([784, 1175, 1568], 0.06, 0.24, 'bell', 0.2, 0.45)],
  finish: [thump(150, 0.4, 0.08), ...run([784, 1319, 1175, 1047], 0.1, 0.3, 'bell', 0.24, 0.55)],
  record: [thump(140, 0.5, 0.1), ...run([1047, 1319, 1568, 2093], 0.085, 0.3, 'bell', 0.24, 0.7)],
  win: [thump(140, 0.5, 0.1), ...run([784, 1047, 1047, 1175, 1047, 988, 1047], 0.11, 0.26, 'bell', 0.24, 0.65)],
  levelup: [thump(140, 0.5, 0.1), ...run([1047, 1175, 1319, 1568, 1760, 2093], 0.065, 0.26, 'bell', 0.2, 0.7)],
  pet: [thump(210, 0.25, 0.05), { f: 1175, to: 1760, d: 0.09, wave: 'sine', v: 0.18, at: 0 }, { f: 1568, to: 2349, d: 0.12, wave: 'sine', v: 0.16, at: 0.085 }],
};

/** Extra partials: [times the pitch, volume, how much faster it fades] */
const PARTIALS: Partial<Record<Wave, [number, number, number][]>> = {
  wood: [[1, 1, 1], [2, 0.16, 1.8], [3.95, 0.22, 4]],
  bell: [[1, 1, 1], [2, 0.35, 1.6], [2.76, 0.22, 2.6], [5.4, 0.08, 4]],
};
const SOFT = 0.7;
/** Loud peaks bend instead of crackling */
const limit = (x: number) => (Math.abs(x) <= SOFT ? x : Math.sign(x) * (SOFT + (1 - SOFT) * Math.tanh((Math.abs(x) - SOFT) / (1 - SOFT))));

export function render(tones: Tone[], rate: number): Float32Array<ArrayBuffer> {
  const end = Math.max(...tones.map((x) => (x.at ?? 0) + x.d));
  const out = new Float32Array(Math.ceil((end + 0.01) * rate));
  for (const x of tones) {
    const from = Math.round((x.at ?? 0) * rate);
    const n = Math.floor(x.d * rate);
    const parts = PARTIALS[x.wave] ?? [[1, 1, 1]];
    const attack = (x.wave === 'noise' ? 0.0005 : 0.002) * rate;
    const release = Math.min(n / 3, 0.006 * rate);
    const k = x.lp ? 1 - Math.exp((-2 * Math.PI * x.lp) / rate) : 1;
    let phase = 0;
    let low = 0;
    let seed = 1234567; // the same noise every time
    for (let i = 0; i < n; i++) {
      const p = i / n;
      const f = x.f + ((x.to ?? x.f) - x.f) * p;
      phase += f / rate;
      let s = 0;
      if (x.wave === 'noise') {
        seed = (seed * 16807) % 2147483647;
        s = ((seed / 2147483647) * 2 - 1) * Math.exp(-4 * p);
      } else if (x.wave === 'square' || x.wave === 'triangle') {
        const q = phase % 1;
        s = (x.wave === 'square' ? (q < 0.5 ? 1 : -1) : 1 - 4 * Math.abs(((q + 0.25) % 1) - 0.5)) * Math.exp(-4 * p);
      } else {
        for (const [m, v, fade] of parts) if (f * m < rate * 0.45) s += v * Math.sin(2 * Math.PI * phase * m) * Math.exp(-4.5 * fade * p);
      }
      low += (s - low) * k;
      out[from + i] += x.v * low * Math.min(1, i / attack) * Math.min(1, (n - i) / release);
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = limit(out[i]);
  return out;
}
