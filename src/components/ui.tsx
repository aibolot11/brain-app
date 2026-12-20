import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle, StyleProp } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, R } from '../lib/theme';

export function Screen({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={[styles.inner, style]}>{children}</View>
    </SafeAreaView>
  );
}

export function Button({
  title,
  onPress,
  color = C.accent,
  variant = 'solid',
  style,
  disabled,
}: {
  title: string;
  onPress: () => void;
  color?: string;
  variant?: 'solid' | 'ghost';
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        variant === 'solid' ? { backgroundColor: color } : { borderWidth: 1.5, borderColor: C.border },
        { opacity: disabled ? 0.4 : pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        style,
      ]}
    >
      <Text style={[styles.btnText, variant === 'ghost' && { color: C.text }]}>{title}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function ProgressBar({ value, color = C.accent, height = 8 }: { value: number; color?: string; height?: number }) {
  return (
    <View style={{ height, backgroundColor: C.border, borderRadius: height, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height, backgroundColor: color, borderRadius: height }} />
    </View>
  );
}

export function GameHeader({
  onClose,
  timeLeft,
  total,
  score,
  scoreLabel = 'Очки',
  color = C.accent,
}: {
  onClose: () => void;
  timeLeft?: number;
  total?: number;
  score: number | string;
  scoreLabel?: string;
  color?: string;
}) {
  return (
    <View style={{ gap: 12, marginBottom: 16 }}>
      <View style={styles.headerRow}>
        <Pressable onPress={onClose} hitSlop={12} style={styles.close}>
          <Text style={{ color: C.sub, fontSize: 20 }}>✕</Text>
        </Pressable>
        {timeLeft !== undefined && (
          <Text style={[styles.timer, timeLeft <= 5 && { color: C.bad }]}>⏱ {Math.ceil(timeLeft)}</Text>
        )}
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ color: C.sub, fontSize: 12 }}>{scoreLabel}</Text>
          <Text style={{ color: C.text, fontSize: 22, fontWeight: '800' }}>{score}</Text>
        </View>
      </View>
      {timeLeft !== undefined && total !== undefined && <ProgressBar value={timeLeft / total} color={color} height={6} />}
    </View>
  );
}

export const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  inner: { flex: 1, paddingHorizontal: 20, paddingTop: 8, width: '100%', maxWidth: 560, alignSelf: 'center' },
  btn: { paddingVertical: 16, paddingHorizontal: 20, borderRadius: R.md, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  card: { backgroundColor: C.card, borderRadius: R.lg, padding: 18, borderWidth: 1, borderColor: C.border },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  timer: { color: C.text, fontSize: 20, fontWeight: '700', fontVariant: ['tabular-nums'] },
  h1: { color: C.text, fontSize: 30, fontWeight: '800' },
  h2: { color: C.text, fontSize: 20, fontWeight: '700' },
  sub: { color: C.sub, fontSize: 15 },
});
