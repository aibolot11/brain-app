import { PressStart2P_400Regular } from '@expo-google-fonts/press-start-2p';
import { useFonts } from 'expo-font';
import { Platform } from 'react-native';
import { PIXEL } from './theme';

/** On the phone the pixel font is loaded here; the web build embeds it as CSS (scripts/web-single.js). */
export function useAppFonts(): boolean {
  if (Platform.OS === 'web') return true;
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [loaded, error] = useFonts({ [PIXEL]: PressStart2P_400Regular });
  return loaded || !!error;
}
