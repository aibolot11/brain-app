import { router, useLocalSearchParams } from 'expo-router';
import { createContext, useContext } from 'react';
import { play } from './sound';

export type Nav = {
  push: (path: string) => void;
  replace: (path: string) => void;
  /** go back, or to the home screen when there is nowhere to go back to */
  back: () => void;
  params: Record<string, string | undefined>;
};

/** Set by the in-memory navigator (web build that must not touch the page URL). */
export const MemoryNavContext = createContext<Nav | null>(null);

export function useNav(): Nav {
  const memory = useContext(MemoryNavContext);
  if (memory) return memory;
  return expoRouterNav();
}

// Only reached inside Expo Router, so the hook below always runs in the same order there.
function expoRouterNav(): Nav {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const params = useLocalSearchParams() as Record<string, string | undefined>;
  return {
    push: (p) => {
      play('whoosh');
      router.push(p as never);
    },
    replace: (p) => router.replace(p as never),
    back: () => (router.canGoBack() ? router.back() : router.replace('/')),
    params,
  };
}
