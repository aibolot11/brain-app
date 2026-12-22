// A navigator that keeps screens in memory and never touches the page URL.
// Used for the single-file web build (see scripts/web-single.js); the phone app uses Expo Router.
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Home from '../app/index';
import GameScreen from '../app/game/[id]';
import Stats from '../app/stats';
import Workout from '../app/workout';
import Settings from '../app/settings';
import Chess from '../app/chess';
import Checkers from '../app/checkers';
import Online from '../app/online/[kind]';
import Friends from '../app/friends';
import IQTest from '../app/iq';
import Profile from '../app/profile';
import Auth from '../app/auth';
import Pets from '../app/pets';
import Player from '../app/player';
import { Loading } from '../components/Loading';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { play } from '../lib/sound';
import { adBreak, gameReady, setPlaying } from '../lib/ads';
import { MemoryNavContext, Nav } from '../lib/nav';
import { useLang } from '../lib/i18n';
import { useMusic } from '../lib/music';
import { startRecovery } from '../lib/account';
import { ProgressProvider } from '../lib/progress';
import { YANDEX } from '../lib/platform';
import { C } from '../lib/theme';

const route = (full: string) => {
  const [path, search = ''] = full.split('?');
  const query = Object.fromEntries(new URLSearchParams(search));
  const r = matchPath(path);
  return { Screen: r.Screen, params: { ...query, ...r.params } as Record<string, string> };
};

const matchPath = (path: string) => {
  const game = path.match(/^\/game\/([\w-]+)$/);
  if (game) return { Screen: GameScreen, params: { id: game[1] } };
  const online = path.match(/^\/online\/(chess|checkers)$/);
  if (online) return { Screen: Online, params: { kind: online[1] } };
  if (path === '/stats') return { Screen: Stats, params: {} };
  if (path === '/workout') return { Screen: Workout, params: {} };
  if (path === '/settings') return { Screen: Settings, params: {} };
  if (path === '/friends') return { Screen: Friends, params: {} };
  if (path === '/iq') return { Screen: IQTest, params: {} };
  if (path === '/profile') return { Screen: Profile, params: {} };
  if (path === '/auth') return { Screen: Auth, params: {} };
  if (path === '/pets') return { Screen: Pets, params: {} };
  if (path === '/player') return { Screen: Player, params: {} };
  if (path === '/chess') return { Screen: Chess, params: {} };
  if (path === '/checkers') return { Screen: Checkers, params: {} };
  return { Screen: Home, params: {} };
};

/** An invite link (…/brain-app/?join=123456) opens straight into that online game */
function initialStack() {
  const stack = [{ path: '/', key: 0 }];
  if (typeof location === 'undefined') return stack;
  const join = new URLSearchParams(location.search).get('join')?.replace(/\D/g, '').slice(0, 6);
  if (join?.length === 6) {
    stack.push({ path: `/online/chess?join=${join}`, key: 1 });
    history.replaceState(null, '', location.pathname);
  }
  // Link from a "reset password" email: …/brain-app/#access_token=…&refresh_token=…&type=recovery
  const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
  if (hash.get('type') === 'recovery' && hash.get('access_token') && hash.get('refresh_token')) {
    startRecovery(hash.get('access_token')!, hash.get('refresh_token')!);
    stack.push({ path: '/profile?recovery=1', key: 1 });
  } else if (hash.get('error_code')) {
    stack.push({ path: '/profile?recovery=expired', key: 1 });
  }
  if (hash.toString()) history.replaceState(null, '', location.pathname);
  return stack;
}

export default function MemoryApp() {
  const [booting, setBooting] = useState(true);
  const lang = useLang();
  useMusic();
  const dir = useRef(1);
  const [stack, setStack] = useState<{ path: string; key: number }[]>(initialStack);
  const top = stack[stack.length - 1];
  const { Screen, params } = route(top.path);

  // tells Yandex Games when a game is on (nothing elsewhere)
  const inGame = !booting && /^\/(game|workout|chess|checkers|iq)/.test(top.path);
  useEffect(() => setPlaying(inGame), [inGame]);

  const nav = useMemo<Nav>(
    () => ({
      push: (path) => {
        dir.current = 1;
        play('whoosh');
        setStack((s) => [...s, { path, key: Date.now() }]);
      },
      replace: (path) => setStack((s) => [...s.slice(0, -1), { path, key: Date.now() }]),
      back: () => {
        dir.current = -1;
        setStack((s) => (s.length > 1 ? s.slice(0, -1) : [{ path: '/', key: Date.now() }]));
        adBreak();
      },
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
            <Slide key={top.key} dir={dir.current}>
              <ErrorBoundary onReset={() => setStack([{ path: '/', key: Date.now() }])}>
                <Screen key={lang} />
              </ErrorBoundary>
            </Slide>
          </MemoryNavContext.Provider>
          {booting && <Loading onDone={() => (setBooting(false), gameReady())} duration={YANDEX ? 900 : undefined} />}
        </View>
      </ProgressProvider>
    </SafeAreaProvider>
  );
}

/** New screens slide in from the right (or from the left when going back) */
function Slide({ dir, children }: { dir: number; children: React.ReactNode }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const tx = t.interpolate({ inputRange: [0, 1], outputRange: [dir * 48, 0] });
  return <Animated.View style={{ flex: 1, opacity: t, transform: [{ translateX: tx }] }}>{children}</Animated.View>;
}
