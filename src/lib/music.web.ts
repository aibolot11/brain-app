// Web: plays the theme live with Web Audio (no file, so the single-file build stays small).
import { useEffect } from 'react';
import { arrange, loopOf, THEMES } from './music/arrange';
import { festive, useFestive } from './season';
import { useSettings } from './settings';
import { getAudioContext } from './sound.web';

const SONGS = { base: { notes: arrange(THEMES.base), loop: loopOf(THEMES.base) }, ny: { notes: arrange(THEMES.ny), loop: loopOf(THEMES.ny) } };
let song = SONGS.base;
const VOLUME = 0.45;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let loopStart = 0; // context time when the current loop began
let next = 0; // index of the next note to schedule

function schedule(c: AudioContext) {
  const until = c.currentTime + 0.5;
  for (;;) {
    if (next >= song.notes.length) {
      next = 0;
      loopStart += song.loop;
    }
    const n = song.notes[next];
    const t = loopStart + n.t;
    if (t > until) break;
    next++;
    if (t < c.currentTime - 0.05) continue;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(n.v, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + n.d);
    g.connect(master!);
    if (n.wave === 'noise') {
      const s = c.createBufferSource();
      s.buffer = noise;
      s.connect(g);
      s.start(t);
      s.stop(t + n.d + 0.02);
    } else {
      const o = c.createOscillator();
      o.type = n.wave;
      o.frequency.setValueAtTime(n.f, t);
      if (n.to) o.frequency.exponentialRampToValueAtTime(n.to, t + n.d);
      o.connect(g);
      o.start(t);
      o.stop(t + n.d + 0.02);
    }
  }
}

function start() {
  const c = getAudioContext();
  if (!c || timer) return;
  song = festive() ? SONGS.ny : SONGS.base;
  if (!master) {
    master = c.createGain();
    master.connect(c.destination);
    noise = c.createBuffer(1, Math.floor(c.sampleRate * 0.05), c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  master.gain.cancelScheduledValues(c.currentTime);
  master.gain.setValueAtTime(0, c.currentTime);
  master.gain.linearRampToValueAtTime(VOLUME, c.currentTime + 1.5);
  loopStart = c.currentTime + 0.1;
  next = 0;
  timer = setInterval(() => c.state === 'running' && schedule(c), 100);
}

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
  const c = getAudioContext();
  if (c && master) {
    master.gain.cancelScheduledValues(c.currentTime);
    master.gain.setValueAtTime(master.gain.value, c.currentTime);
    master.gain.linearRampToValueAtTime(0, c.currentTime + 0.3);
  }
}

/** Plays the background music while it is on in Settings and the page is visible */
export function useMusic() {
  const on = useSettings().music;
  const ny = useFestive();
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const sync = () => (on && !document.hidden ? start() : stop());
    sync();
    // browsers only allow audio after a tap
    const tap = () => on && !document.hidden && !timer && start();
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('pointerdown', tap, true);
    return () => {
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('pointerdown', tap, true);
      stop();
    };
  }, [on, ny]);
}
