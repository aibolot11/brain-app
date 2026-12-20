// Small reusable animations: slide, pop-in, fade-up, shake, number count-up and pixel confetti.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleProp, Text, TextStyle, useWindowDimensions, View, ViewStyle } from 'react-native';
import { play } from '../lib/sound';
import { SoundName } from '../lib/soundSpecs';

const native = true;

/** Starts shifted by (dx, dy) and slides into place: used for pieces moving on the board */
export function SlideIn({ dx, dy, duration = 170, children }: { dx: number; dy: number; duration?: number; children: React.ReactNode }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const tx = t.interpolate({ inputRange: [0, 1], outputRange: [dx, 0] });
  const ty = t.interpolate({ inputRange: [0, 1], outputRange: [dy, 0] });
  return <Animated.View style={{ transform: [{ translateX: tx }, { translateY: ty }], zIndex: 5 }}>{children}</Animated.View>;
}

/** Springs in from small to full size */
export function PopIn({
  children,
  delay = 0,
  from = 0.4,
  sound,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  from?: number;
  sound?: SoundName;
  style?: StyleProp<ViewStyle>;
}) {
  const s = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const t = setTimeout(() => {
      if (sound) play(sound);
      Animated.spring(s, { toValue: 1, friction: 5, tension: 160, useNativeDriver: native }).start();
    }, delay);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const scale = s.interpolate({ inputRange: [0, 1], outputRange: [from, 1] });
  const opacity = s.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] });
  return <Animated.View style={[style, { opacity, transform: [{ scale }] }]}>{children}</Animated.View>;
}

/** Fades in while rising a little; give increasing delays for a staggered list */
export function FadeUp({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: 320, delay, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const ty = t.interpolate({ inputRange: [0, 1], outputRange: [18, 0] });
  return <Animated.View style={[style, { opacity: t, transform: [{ translateY: ty }] }]}>{children}</Animated.View>;
}

/** Returns a translateX value and a function that shakes it (wrong answer) */
export function useShake() {
  const x = useRef(new Animated.Value(0)).current;
  const shake = () => {
    x.setValue(0);
    Animated.sequence(
      [10, -10, 7, -7, 3, 0].map((v) => Animated.timing(x, { toValue: v, duration: 45, useNativeDriver: native })),
    ).start();
  };
  return { style: { transform: [{ translateX: x }] }, shake };
}

/** Repeating soft pulse (scale), e.g. for a running-out clock or a «ШАХ!» label */
export function Pulse({ children, on = true, style }: { children: React.ReactNode; on?: boolean; style?: StyleProp<ViewStyle> }) {
  const s = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!on) {
      s.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(s, { toValue: 1.08, duration: 260, useNativeDriver: native }),
        Animated.timing(s, { toValue: 1, duration: 260, useNativeDriver: native }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Animated.View style={[style, { transform: [{ scale: s }] }]}>{children}</Animated.View>;
}

/** Counts a number from `from` to `to`, with a soft tick while it runs */
export function CountUp({
  from = 0,
  to,
  duration = 700,
  delay = 200,
  prefix = '',
  suffix = '',
  style,
  sound = true,
}: {
  from?: number;
  to: number;
  duration?: number;
  delay?: number;
  prefix?: string;
  suffix?: string;
  style?: StyleProp<TextStyle>;
  sound?: boolean;
}) {
  const [v, setV] = useState(from);
  useEffect(() => {
    let raf = 0;
    let start = 0;
    let lastTick = 0;
    const t = setTimeout(() => {
      const step = (ts: number) => {
        if (!start) start = ts;
        const p = Math.min(1, (ts - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        setV(Math.round(from + (to - from) * eased));
        if (sound && ts - lastTick > 90 && p < 1) {
          lastTick = ts;
          play('tick');
        }
        if (p < 1) raf = requestAnimationFrame(step);
        else if (sound && to !== from) play('coin');
      };
      raf = requestAnimationFrame(step);
    }, delay);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
    };
  }, [from, to]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Text style={style}>
      {prefix}
      {v}
      {suffix}
    </Text>
  );
}

const CONFETTI_COLORS = ['#ff5c8a', '#ffcf3f', '#3ddc97', '#4dc3ff', '#b48cff', '#ff8a3d', '#e8f0ff'];

/** Pixel confetti falling over the whole screen (does not catch touches) */
export function Confetti({ count = 40 }: { count?: number }) {
  const { width, height } = useWindowDimensions();
  const bits = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        x: Math.random() * width,
        size: 6 + Math.floor(Math.random() * 3) * 3,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        delay: Math.random() * 500,
        dur: 1400 + Math.random() * 1200,
        drift: (Math.random() - 0.5) * 120,
        spin: (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 4),
      })),
    [count, width],
  );
  const vals = useRef(bits.map(() => new Animated.Value(0))).current;
  useEffect(() => {
    Animated.parallel(
      vals.map((v, i) => Animated.timing(v, { toValue: 1, duration: bits[i].dur, delay: bits[i].delay, easing: Easing.in(Easing.quad), useNativeDriver: native })),
    ).start();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 50, overflow: 'hidden' }}>
      {bits.map((b, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: b.x,
            top: -20,
            width: b.size,
            height: b.size,
            backgroundColor: b.color,
            opacity: vals[i].interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateY: vals[i].interpolate({ inputRange: [0, 1], outputRange: [0, height + 40] }) },
              { translateX: vals[i].interpolate({ inputRange: [0, 1], outputRange: [0, b.drift] }) },
              { rotate: vals[i].interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${b.spin * 180}deg`] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}
