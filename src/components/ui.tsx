import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, TextStyle, View, ViewStyle, StyleProp } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { play } from '../lib/sound';
import { C, PIXEL, R } from '../lib/theme';
import { t } from '../lib/i18n';

/** darker shade of a #rrggbb color, for pixel-button bottoms */
export const shade = (hex: string, k = 0.6) => {
  const n = parseInt(hex.slice(1, 7), 16);
  const f = (v: number) => Math.round(v * k).toString(16).padStart(2, '0');
  return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`;
};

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
      onPress={() => {
        play('tap');
        onPress();
      }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        pressed && { transform: [{ scale: 0.97 }] },
        variant === 'solid'
          ? { backgroundColor: color, borderBottomWidth: pressed ? 2 : 5, borderBottomColor: shade(color), marginTop: pressed ? 3 : 0 }
          : { borderWidth: 3, borderColor: C.border, borderBottomWidth: pressed ? 3 : 5 },
        { opacity: disabled ? 0.4 : 1 },
        style,
      ]}
    >
      <Text style={[styles.btnText, variant === 'ghost' && { color: C.text }, variant === 'solid' && isLight(color) && { color: C.bg }]}>
        {title.toUpperCase()}
      </Text>
    </Pressable>
  );
}

const isLight = (hex: string) => {
  const n = parseInt(hex.slice(1, 7), 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 160;
};

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Bar that grows to its value (animated, also on first show) */
export function ProgressBar({ value, color = C.accent, height = 8 }: { value: number; color?: string; height?: number }) {
  const v = Math.max(0, Math.min(1, value));
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(a, { toValue: v, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [v]); // eslint-disable-line react-hooks/exhaustive-deps
  const width = a.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  return (
    <View style={{ height, backgroundColor: C.border, overflow: 'hidden', flexDirection: 'row' }}>
      <Animated.View style={{ width, height, backgroundColor: color }} />
    </View>
  );
}

export function GameHeader({
  onClose,
  timeLeft,
  total,
  score,
  scoreLabel,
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
          <Text style={[styles.timer, timeLeft <= 5 && { color: C.bad }]}>{Math.ceil(timeLeft)}</Text>
        )}
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ color: C.sub, fontSize: 12 }}>{scoreLabel ?? t('c.score')}</Text>
          <Text style={{ color: C.text, fontSize: 16, fontFamily: PIXEL, marginTop: 4 }}>{score}</Text>
        </View>
      </View>
      {timeLeft !== undefined && total !== undefined && <ProgressBar value={timeLeft / total} color={color} height={6} />}
    </View>
  );
}

export const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  inner: { flex: 1, paddingHorizontal: 20, paddingTop: 8, width: '100%', maxWidth: 560, alignSelf: 'center' },
  btn: { paddingVertical: 16, paddingHorizontal: 16, borderRadius: R.sm, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 12, fontFamily: PIXEL, lineHeight: 18, textAlign: 'center' },
  card: { backgroundColor: C.card, borderRadius: R.sm, padding: 16, borderWidth: 3, borderColor: C.border },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: { width: 40, height: 40, borderRadius: R.sm, borderWidth: 3, borderColor: C.border, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  timer: { color: C.text, fontSize: 18, fontFamily: PIXEL },
  h1: { color: C.text, fontSize: 20, fontFamily: PIXEL, lineHeight: 30 },
  h2: { color: C.text, fontSize: 14, fontFamily: PIXEL, lineHeight: 22 },
  sub: { color: C.sub, fontSize: 15 },
});

/** Top bar with a back button and a pixel title */
export function TopBar({ title, onBack, right, noBack }: { title: string; onBack: () => void; right?: React.ReactNode; noBack?: boolean }) {
  return (
    <View style={[styles.headerRow, { marginBottom: 12, marginTop: 4 }]}>
      {noBack ? (
        <View style={{ minWidth: 40 }} />
      ) : (
        <Pressable onPress={onBack} hitSlop={10} style={styles.close} accessibilityLabel={t('c.back')}>
          <Text style={{ color: C.text, fontFamily: PIXEL, fontSize: 12 }}>{'<'}</Text>
        </Pressable>
      )}
      <Text style={styles.h2}>{title}</Text>
      <View style={{ minWidth: 40, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

/** Small pixel label */
export function PixelText({ children, size = 10, color = C.text, style }: { children: React.ReactNode; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  return <Text style={[{ fontFamily: PIXEL, fontSize: size, color, lineHeight: size * 1.6 }, style]}>{children}</Text>;
}
