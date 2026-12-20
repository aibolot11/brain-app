// A navigator that keeps screens in memory and never touches the page URL.
// Used for the single-file web build (see scripts/web-single.js); the phone app uses Expo Router.
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Home from '../app/index';
import GameScreen from '../app/game/[id]';
import Stats from '../app/stats';
import Workout from '../app/workout';
import Settings from '../app/settings';
import Chess from '../app/chess';
import Checkers from '../app/checkers';
import { Loading } from '../components/Loading';
import { MemoryNavContext, Nav } from '../lib/nav';
import { ProgressProvider } from '../lib/progress';
import { C } from '../lib/theme';

const route = (path: string) => {
  const game = path.match(/^\/game\/([\w-]+)$/);
  if (game) return { Screen: GameScreen, params: { id: game[1] } };
  if (path === '/stats') return { Screen: Stats, params: {} };
  if (path === '/workout') return { Screen: Workout, params: {} };
  if (path === '/settings') return { Screen: Settings, params: {} };
  if (path === '/chess') return { Screen: Chess, params: {} };
  if (path === '/checkers') return { Screen: Checkers, params: {} };
  return { Screen: Home, params: {} };
};

export default function MemoryApp() {
  const [booting, setBooting] = useState(true);
  const [stack, setStack] = useState<{ path: string; key: number }[]>([{ path: '/', key: 0 }]);
  const top = stack[stack.length - 1];
  const { Screen, params } = route(top.path);

  const nav = useMemo<Nav>(
    () => ({
      push: (path) => setStack((s) => [...s, { path, key: Date.now() }]),
      replace: (path) => setStack((s) => [...s.slice(0, -1), { path, key: Date.now() }]),
      back: () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : [{ path: '/', key: Date.now() }])),
      params,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [top.key],
  );

  return (
    <SafeAreaProvider>
      <ProgressProvider>
        <StatusBar style="light" />
        <View style={{ flex: 1, backgroundColor: C.bg }}>
          <MemoryNavContext.Provider value={nav}>
            <Screen key={top.key} />
          </MemoryNavContext.Provider>
          {booting && <Loading onDone={() => setBooting(false)} />}
        </View>
      </ProgressProvider>
    </SafeAreaProvider>
  );
}
