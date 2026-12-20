import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAppFonts } from '../lib/fonts';
import { ProgressProvider } from '../lib/progress';
import { C } from '../lib/theme';

export default function RootLayout() {
  const fontsReady = useAppFonts();
  if (!fontsReady) return null;
  return (
    <SafeAreaProvider>
      <ProgressProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_right' }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="game/[id]" options={{ gestureEnabled: false }} />
          <Stack.Screen name="workout" options={{ gestureEnabled: false }} />
          <Stack.Screen name="stats" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="chess" options={{ gestureEnabled: false }} />
          <Stack.Screen name="checkers" options={{ gestureEnabled: false }} />
        </Stack>
      </ProgressProvider>
    </SafeAreaProvider>
  );
}
