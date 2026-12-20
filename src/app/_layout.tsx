import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ProgressProvider } from '../lib/progress';
import { C } from '../lib/theme';

export default function RootLayout() {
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
        </Stack>
      </ProgressProvider>
    </SafeAreaProvider>
  );
}
