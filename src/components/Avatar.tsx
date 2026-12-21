import { View } from 'react-native';
import { AVATAR_COLORS, parseAvatar } from '../lib/avatars';
import { C } from '../lib/theme';
import { Icon } from './Icon';

/** A player's avatar: pixel icon on a coloured square tile */
export function Avatar({ value, size = 48, ring }: { value?: string | null; size?: number; ring?: string }) {
  const a = parseAvatar(value);
  return (
    <View
      style={{
        width: size,
        height: size,
        backgroundColor: AVATAR_COLORS[a.color],
        borderWidth: Math.max(2, Math.round(size / 18)),
        borderColor: ring ?? C.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={a.icon} size={Math.round(size * 0.62)} />
    </View>
  );
}
