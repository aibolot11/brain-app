import { View } from 'react-native';
import { Icon } from './Icon';
import { PixelText } from './ui';

export const BLUE = '#8fd3ff';

/** Gem icon with a number (the game currency) */
export function GemCount({ n, size = 10 }: { n: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <Icon name="gem" size={size + 6} />
      <PixelText size={size} color={BLUE}>{n}</PixelText>
    </View>
  );
}
