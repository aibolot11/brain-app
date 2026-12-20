// Every sound is synthesized from these specs: live with Web Audio on the web,
// and pre-rendered to WAV files (scripts/make-sounds.py, same numbers) for the phone app.
export type Tone = { f: number; to?: number; d: number; wave: OscillatorType; v: number };
export type SoundName = 'tap' | 'ok' | 'bad' | 'record' | 'finish' | 'start' | `note${number}`;

/** C-major pentatonic, one note per memory-grid cell */
export const NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760, 2093, 2349, 2637, 3136, 3520, 4186];

export const SOUNDS: Record<string, Tone[]> = {
  tap: [{ f: 700, d: 0.04, wave: 'sine', v: 0.25 }],
  ok: [
    { f: 660, d: 0.07, wave: 'triangle', v: 0.35 },
    { f: 990, d: 0.11, wave: 'triangle', v: 0.35 },
  ],
  bad: [{ f: 220, to: 130, d: 0.22, wave: 'square', v: 0.12 }],
  start: [
    { f: 440, d: 0.08, wave: 'triangle', v: 0.3 },
    { f: 880, d: 0.14, wave: 'triangle', v: 0.3 },
  ],
  finish: [
    { f: 523, d: 0.1, wave: 'triangle', v: 0.35 },
    { f: 659, d: 0.1, wave: 'triangle', v: 0.35 },
    { f: 784, d: 0.22, wave: 'triangle', v: 0.35 },
  ],
  record: [
    { f: 523, d: 0.09, wave: 'triangle', v: 0.35 },
    { f: 659, d: 0.09, wave: 'triangle', v: 0.35 },
    { f: 784, d: 0.09, wave: 'triangle', v: 0.35 },
    { f: 1047, d: 0.32, wave: 'triangle', v: 0.4 },
  ],
};
NOTES.forEach((f, i) => {
  SOUNDS[`note${i}`] = [{ f, d: 0.22, wave: 'sine', v: 0.4 }];
});
