import { router, Stack } from 'expo-router';
import { ErrorBoundary } from '../components/ErrorBoundary';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Loading } from '../components/Loading';
import { useAppFonts } from '../lib/fonts';
import { useLang } from '../lib/i18n';
import { useMusic } from '../lib/music';
import { ProgressProvider } from '../lib/progress';
import { C } from '../lib/theme';

// Keep the native splash (same pet on the same background) until our animated loading screen can draw
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const fontsReady = useAppFonts();
  const [booting, setBooting] = useState(true);
  // A new language redraws every screen (the stack starts again from home)
  const lang = useLang();
  useMusic();
  useEffect(() => {
    if (fontsReady) SplashScreen.hideAsync().catch(() => {});
  }, [fontsReady]);
  if (!fontsReady) return null;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
    <SafeAreaProvider>
      <ProgressProvider>
        <StatusBar style="light" />
        <ErrorBoundary onReset={() => router.replace('/')}>
        <Stack key={lang} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_right' }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="game/[id]" options={{ gestureEnabled: false }} />
          <Stack.Screen name="workout" options={{ gestureEnabled: false }} />
          <Stack.Screen name="stats" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="friends" />
          <Stack.Screen name="profile" />
          <Stack.Screen name="player" />
          <Stack.Screen name="auth" />
          <Stack.Screen name="pets" />
          <Stack.Screen name="iq" options={{ gestureEnabled: false }} />
          <Stack.Screen name="chess" options={{ gestureEnabled: false }} />
          <Stack.Screen name="checkers" options={{ gestureEnabled: false }} />
          <Stack.Screen name="online/[kind]" options={{ gestureEnabled: false }} />
        </Stack>
        </ErrorBoundary>
      </ProgressProvider>
    </SafeAreaProvider>
      {booting && <Loading onDone={() => setBooting(false)} />}
    </View>
  );
}
