// Feedback = sound + vibration, each switchable in Settings.
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { getSettings } from './settings';
import { play } from './sound';

const native = Platform.OS === 'ios' || Platform.OS === 'android';
const vibe = (fn: () => Promise<void>) => {
  if (native && getSettings().haptics) fn().catch(() => {});
};

export const tapOk = () => {
  play('ok');
  vibe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
};
export const tapBad = () => {
  play('bad');
  vibe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
};
export const tapLight = () => {
  play('tap');
  vibe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
};
/** memory-grid cell: its own note */
export const tapNote = (i: number) => {
  play(`note${i % 16}`);
  vibe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
};
export const soundStart = () => play('start');
export const soundFinish = (record: boolean) => {
  play(record ? 'record' : 'finish');
  if (record) vibe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
};
