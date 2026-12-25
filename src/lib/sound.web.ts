// Web: synthesizes the sounds live with Web Audio (no files, so the single-file build stays self-contained).
import { getSettings } from './settings';
import { festive } from './season';
import { NY_SOUNDS, render, SOUNDS, SoundName } from './soundSpecs';
import { vibe } from './vibe';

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

/** Rendered once, then replayed */
const cache = new Map<string, AudioBuffer>();
let out: DynamicsCompressorNode | null = null;
const lastAt: Record<string, number> = {};
/** These are heard all the time: a slightly different pitch each time keeps them pleasant */
const VARY: SoundName[] = ['tap', 'select', 'move', 'capture', 'pop'];

export function play(name: SoundName) {
  if (held.size) return;
  vibe(name);
  if (!getSettings().sound) return;
  const ny = festive() && NY_SOUNDS[name];
  const tones = ny || SOUNDS[name];
  const c = getCtx();
  if (!tones || !c) return;
  try {
    if (c.state !== 'running') c.resume().catch(() => {});
    // the same sound twice at once is only louder, not better
    const now = Date.now();
    if (now - (lastAt[name] ?? 0) < 25) return;
    lastAt[name] = now;
    const key = ny ? `ny_${name}` : name;
    let buf = cache.get(key);
    if (!buf) {
      const data = render(tones, c.sampleRate);
      buf = c.createBuffer(1, data.length, c.sampleRate);
      buf.copyToChannel(data, 0);
      cache.set(key, buf);
    }
    if (!out) {
      // several sounds together stay clean
      out = c.createDynamicsCompressor();
      out.threshold.value = -8;
      out.ratio.value = 6;
      out.connect(c.destination);
    }
    const s = c.createBufferSource();
    s.buffer = buf;
    if (VARY.includes(name)) s.playbackRate.value = 0.96 + Math.random() * 0.08;
    s.connect(out);
    s.start();
  } catch {
    // sound is optional
  }
}
