// Web: synthesizes the sounds live with Web Audio (no files, so the single-file build stays self-contained).
import { getSettings } from './settings';
import { festive } from './season';
import { NY_SOUNDS, SOUNDS, SoundName } from './soundSpecs';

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

/** Silences everything while there is a reason to (an ad, a hidden page), then goes on */
const held = new Set<string>();
export function holdAudio(why: string, on: boolean) {
  if (on) held.add(why);
  else held.delete(why);
  if (!ctx) return;
  if (held.size) ctx.suspend().catch(() => {});
  else ctx.resume().catch(() => {});
}

// A short silent WAV: playing it through an <audio> element switches older iPhones to the "media"
// audio session, so the sounds are not muted by the ring/silent switch.
const SILENT =
  'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
let tag: HTMLAudioElement | null = null;

/**
 * iPhone only lets audio start from a touch, and it suspends ("interrupted") the audio after a call,
 * the lock screen or switching apps. So on every touch, wake the audio up again if it sleeps.
 */
function wake() {
  if (held.size) return;
  const c = getCtx();
  if (!c) return;
  // Safari 17+: play like a media app, even with the silent switch on
  const nav = navigator as Navigator & { audioSession?: { type: string } };
  const { sound, music } = getSettings();
  try {
    if ((sound || music) && nav.audioSession && nav.audioSession.type !== 'playback') nav.audioSession.type = 'playback';
  } catch {
    // not supported
  }
  if ((sound || music) && !nav.audioSession && !tag && typeof Audio !== 'undefined') {
    tag = new Audio(SILENT);
    tag.loop = true;
    tag.setAttribute('playsinline', '');
    tag.play().catch(() => (tag = null));
  }
  if (c.state !== 'running') {
    c.resume().catch(() => {});
    // a silent blip fully unlocks older iOS
    const buf = c.createBuffer(1, 1, 22050);
    const src = c.createBufferSource();
    src.buffer = buf;
    src.connect(c.destination);
    src.start(0);
  }
}
if (typeof window !== 'undefined') {
  for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) window.addEventListener(ev, wake, true);
}

export function play(name: SoundName) {
  if (!getSettings().sound || held.size) return;
  const tones = (festive() && NY_SOUNDS[name]) || SOUNDS[name];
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
