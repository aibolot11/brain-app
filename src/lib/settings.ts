import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

/** lang: chosen language id, or null to follow the phone */
/** ny: New Year look and sounds (only in the season) */
export type Settings = { sound: boolean; music: boolean; haptics: boolean; lang: string | null; board: string; ny: boolean };

const KEY = 'brainup:settings';
let current: Settings = { sound: true, music: true, haptics: true, lang: null, board: 'forest', ny: true };
const listeners = new Set<() => void>();

AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (raw) {
      current = { ...current, ...JSON.parse(raw) };
      listeners.forEach((l) => l());
    }
  })
  .catch(() => {});

export const getSettings = () => current;

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  current = { ...current, [key]: value };
  AsyncStorage.setItem(KEY, JSON.stringify(current)).catch(() => {});
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const useSettings = () => useSyncExternalStore(subscribe, getSettings, getSettings);
