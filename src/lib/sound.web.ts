// Web: synthesizes the sounds live with Web Audio (no files, so the single-file build stays self-contained).
import { getSettings } from './settings';
import { SOUNDS, SoundName } from './soundSpecs';

let ctx: AudioContext | null = null;

/** Shared with the background music */
export const getAudioContext = () => getCtx();

const getCtx = () => {
  if (ctx) return ctx;
  const AC = (globalThis as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext ??
    (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
};

// iPhone only lets audio start from a touch: unlock on the first one
if (typeof window !== 'undefined') {
  const unlock = () => {
    const c = getCtx();
    if (c && c.state !== 'running') c.resume().catch(() => {});
    // a silent blip fully unlocks older iOS
    if (c) {
      const b = c.createBuffer(1, 1, 22050);
      const s = c.createBufferSource();
      s.buffer = b;
      s.connect(c.destination);
      s.start(0);
    }
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('touchend', unlock, true);
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('touchend', unlock, true);
}

export function play(name: SoundName) {
  if (!getSettings().sound) return;
  const tones = SOUNDS[name];
  const c = getCtx();
  if (!tones || !c) return;
  try {
    if (c.state !== 'running') c.resume().catch(() => {});
    let t = c.currentTime + 0.01;
    for (const tone of tones) {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = tone.wave;
      o.frequency.setValueAtTime(tone.f, t);
      if (tone.to) o.frequency.linearRampToValueAtTime(tone.to, t + tone.d);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(tone.v, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + tone.d);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + tone.d + 0.02);
      t += tone.d;
    }
  } catch {
    // sound is optional
  }
}
