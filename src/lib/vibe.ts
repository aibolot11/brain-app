// Vibration that goes with each sound. Phone app: the system's own taps. Web: Android browsers
// (Safari on iPhone does not let web pages vibrate).
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { getSettings } from './settings';
import type { SoundName } from './soundSpecs';

const { Light, Medium, Heavy, Soft, Rigid } = Haptics.ImpactFeedbackStyle;
const { Success, Warning, Error: Fail } = Haptics.NotificationFeedbackType;
const hit = (s: Haptics.ImpactFeedbackStyle) => () => Haptics.impactAsync(s);
const say = (s: Haptics.NotificationFeedbackType) => () => Haptics.notificationAsync(s);

/** [phone app, web pattern in ms: on, off, on…]. Sounds that are not here do not vibrate. */
const V: Partial<Record<string, [() => Promise<void>, number | number[]]>> = {
  tap: [hit(Light), 10],
  select: [() => Haptics.selectionAsync(), 8],
  note: [hit(Light), 12],
  ok: [hit(Medium), 18],
  up: [hit(Medium), 18],
  combo: [say(Success), [15, 35, 30]],
  bad: [say(Fail), [35, 45, 55]],
  count: [hit(Soft), 14],
  start: [hit(Heavy), 30],
  finish: [hit(Medium), 25],
  record: [say(Success), [20, 50, 20, 50, 60]],
  move: [hit(Rigid), 16],
  capture: [hit(Heavy), [10, 25, 32]],
  check: [say(Warning), [22, 60, 22]],
  win: [say(Success), [20, 60, 20, 60, 80]],
  lose: [say(Warning), 60],
  draw: [hit(Medium), [20, 80, 20]],
  levelup: [say(Success), [20, 45, 20, 45, 70]],
  pet: [hit(Soft), [10, 40, 10]],
  coin: [hit(Light), 10],
  pop: [hit(Soft), 12],
};

const web = Platform.OS === 'web';
export const canVibrate =
  !web || (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && !!window.matchMedia?.('(pointer: coarse)').matches);

let strongAt = 0;
export function vibe(name: SoundName) {
  const x = V[name] ?? V[name.replace(/\d+$/, '')];
  if (!x || !canVibrate || !getSettings().haptics) return;
  try {
    if (!web) x[0]().catch(() => {});
    // the browser refuses (and warns) before the first touch
    else if (navigator.userActivation?.hasBeenActive !== false) {
      // a new pattern stops the one before: a short tap must not cut off a big moment
      const now = Date.now();
      if (Array.isArray(x[1])) strongAt = now;
      else if (now - strongAt < 150) return;
      navigator.vibrate(x[1]);
    }
  } catch {
    // vibration is optional
  }
}
