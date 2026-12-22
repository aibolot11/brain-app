import type React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { useWide } from '../lib/useWide';

/** Two columns on a computer, one under the other on a phone. `left` keeps its size, `right` takes `panel` px (or the rest). */
export function Two({ left, right, panel, gap = 14, style }: { left: React.ReactNode; right: React.ReactNode; panel?: number; gap?: number; style?: StyleProp<ViewStyle> }) {
  const { wide } = useWide();
  if (!wide)
    return (
      <View style={{ gap }}>
        {left}
        {right}
      </View>
    );
  return (
    <View style={[{ flexDirection: 'row', justifyContent: 'center', gap: 24 }, style]}>
      <View style={panel ? undefined : { flex: 1, minWidth: 0, gap }}>{left}</View>
      <View style={[{ gap, minWidth: 0 }, panel ? { width: panel } : { flex: 1 }]}>{right}</View>
    </View>
  );
}
