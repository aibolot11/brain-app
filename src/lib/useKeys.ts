import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { live } from './fx';

/** Keyboard control on a computer. `onKey` returns true when it used the key. */
export function useKeys(onKey: (key: string) => boolean) {
  const cb = useRef(onKey);
  cb.current = onKey;
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const f = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || live.frozen) return;
      if (cb.current(e.key)) e.preventDefault();
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, []);
}
