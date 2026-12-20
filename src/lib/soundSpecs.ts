// Every sound is synthesized from these specs: live with Web Audio on the web,
// and pre-rendered to WAV files (scripts/make-sounds.py, same numbers) for the phone app.
export type Tone = { f: number; to?: number; d: number; wave: OscillatorType; v: number };
export type SoundName =
  | 'tap' | 'ok' | 'bad' | 'record' | 'finish' | 'start'
  | 'move' | 'capture' | 'check' | 'win' | 'lose' | 'draw' | 'pet' | 'levelup'
  | 'tick' | 'select' | 'coin' | 'whoosh' | 'pop'
  | `note${number}`;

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
// 8-bit board-game and pet sounds
Object.assign(SOUNDS, {
  move: [{ f: 220, to: 330, d: 0.05, wave: 'square', v: 0.12 }],
  capture: [
    { f: 160, to: 90, d: 0.07, wave: 'square', v: 0.16 },
    { f: 440, d: 0.05, wave: 'square', v: 0.1 },
  ],
  check: [
    { f: 880, d: 0.07, wave: 'square', v: 0.12 },
    { f: 660, d: 0.07, wave: 'square', v: 0.12 },
    { f: 880, d: 0.1, wave: 'square', v: 0.12 },
  ],
  win: [
    { f: 523, d: 0.09, wave: 'square', v: 0.13 },
    { f: 659, d: 0.09, wave: 'square', v: 0.13 },
    { f: 784, d: 0.09, wave: 'square', v: 0.13 },
    { f: 1047, d: 0.12, wave: 'square', v: 0.13 },
    { f: 784, d: 0.07, wave: 'square', v: 0.13 },
    { f: 1047, d: 0.3, wave: 'square', v: 0.14 },
  ],
  lose: [
    { f: 392, d: 0.15, wave: 'square', v: 0.12 },
    { f: 330, d: 0.15, wave: 'square', v: 0.12 },
    { f: 262, d: 0.15, wave: 'square', v: 0.12 },
    { f: 196, to: 150, d: 0.4, wave: 'square', v: 0.12 },
  ],
  draw: [
    { f: 440, d: 0.12, wave: 'square', v: 0.12 },
    { f: 440, d: 0.2, wave: 'square', v: 0.12 },
  ],
  pet: [
    { f: 900, to: 1400, d: 0.06, wave: 'square', v: 0.09 },
    { f: 1200, to: 1700, d: 0.08, wave: 'square', v: 0.09 },
  ],
  levelup: [
    { f: 392, d: 0.07, wave: 'square', v: 0.12 },
    { f: 523, d: 0.07, wave: 'square', v: 0.12 },
    { f: 659, d: 0.07, wave: 'square', v: 0.12 },
    { f: 784, d: 0.07, wave: 'square', v: 0.12 },
    { f: 1047, d: 0.07, wave: 'square', v: 0.12 },
    { f: 1319, d: 0.25, wave: 'square', v: 0.12 },
  ],
} satisfies Record<string, Tone[]>);

NOTES.forEach((f, i) => {
  SOUNDS[`note${i}`] = [{ f, d: 0.22, wave: 'sine', v: 0.4 }];
});

// UI sounds: low-time clock tick, piece pick, reward coin, screen open, pop-up
Object.assign(SOUNDS, {
  tick: [{ f: 1760, d: 0.03, wave: 'square', v: 0.07 }],
  select: [{ f: 520, d: 0.035, wave: 'square', v: 0.07 }],
  coin: [
    { f: 988, d: 0.05, wave: 'square', v: 0.1 },
    { f: 1319, d: 0.14, wave: 'square', v: 0.1 },
  ],
  whoosh: [{ f: 260, to: 760, d: 0.09, wave: 'sine', v: 0.12 }],
  pop: [{ f: 400, to: 1200, d: 0.06, wave: 'sine', v: 0.3 }],
});
