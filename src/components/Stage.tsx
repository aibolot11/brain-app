// Everything around a running trainer: the 3-2-1 before it, sparks and shakes in it, and the "TIME!" after it.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import { t } from '../lib/i18n';
import { live, onFx } from '../lib/fx';
import { play } from '../lib/sound';
import { C } from '../lib/theme';
import { useKeys } from '../lib/useKeys';
import { PopIn, useShake } from './anim';
import { PixelText } from './ui';

type Point = { x: number; y: number };
const calm = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function Stage({ children, color, over }: { children: React.ReactNode; color: string; /** the big word when the game has ended */ over?: string | null }) {
  const box = useRef<React.ComponentRef<typeof View>>(null);
  const at = useRef<Point | null>(null);
  const [bursts, setBursts] = useState<(Point & { k: number; big: boolean })[]>([]);
  const [glow, setGlow] = useState(C.good);
  const edge = useRef(new Animated.Value(0)).current;
  const { style, shake } = useShake();
  const size = useRef({ w: 390, h: 700 });

  // where the player last touched, in this view's own units (the page can be zoomed)
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = box.current as unknown as HTMLElement;
    const down = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const k = r.width / el.offsetWidth || 1;
      at.current = { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
    };
    const key = () => (at.current = null);
    el.addEventListener('pointerdown', down, true);
    window.addEventListener('keydown', key, true);
    return () => {
      el.removeEventListener('pointerdown', down, true);
      window.removeEventListener('keydown', key, true);
    };
  }, []);

  useEffect(() => {
    let k = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const still = calm();
    const off = onFx((f) => {
      setGlow(f === 'bad' ? C.bad : f === 'combo' ? C.warn : C.good);
      edge.setValue(f === 'ok' ? 0.55 : 1);
      Animated.timing(edge, { toValue: 0, duration: f === 'ok' ? 260 : 480, useNativeDriver: true }).start();
      if (f === 'bad') return void (still || shake());
      if (still) return;
      const id = ++k;
      const p = at.current ?? { x: size.current.w / 2, y: size.current.h * 0.4 };
      setBursts((b) => [...b.slice(-4), { ...p, k: id, big: f === 'combo' }]);
      timers.push(setTimeout(() => setBursts((b) => b.filter((x) => x.k !== id)), 700));
    });
    return () => {
      off();
      timers.forEach(clearTimeout);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    live.frozen = !!over;
    return () => void (live.frozen = false);
  }, [over]);

  return (
    <View
      ref={box}
      style={{ flex: 1, overflow: 'hidden' }}
      onLayout={(e) => (size.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      onStartShouldSetResponderCapture={(e) => {
        if (Platform.OS !== 'web') at.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
        return false;
      }}
    >
      <Animated.View style={[{ flex: 1 }, style]}>{children}</Animated.View>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderWidth: 6, borderColor: glow, opacity: edge }]} />
      {bursts.map((b) => (
        <Burst key={b.k} x={b.x} y={b.y} big={b.big} color={color} />
      ))}
      {!!over && (
        <View style={st.over}>
          <PopIn from={0.3}>
            <PixelText size={34} color={color} style={st.shadow}>{over}</PixelText>
          </PopIn>
        </View>
      )}
    </View>
  );
}

/** Pixel sparks flying out of a point */
function Burst({ x, y, big, color }: Point & { big: boolean; color: string }) {
  const v = useRef(new Animated.Value(0)).current;
  const bits = useRef(
    Array.from({ length: big ? 22 : 9 }, (_, i) => {
      const a = (i / (big ? 22 : 9)) * Math.PI * 2 + Math.random() * 0.6;
      const d = (big ? 90 : 48) * (0.6 + Math.random() * 0.7);
      return { dx: Math.cos(a) * d, dy: Math.sin(a) * d, s: big ? 9 : 5 + Math.floor(Math.random() * 2) * 3, c: [color, C.warn, '#ffffff'][i % 3] };
    }),
  ).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: big ? 650 : 420, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x, top: y, zIndex: 40 }}>
      {bits.map((b, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            width: b.s,
            height: b.s,
            marginLeft: -b.s / 2,
            marginTop: -b.s / 2,
            backgroundColor: b.c,
            opacity: v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] }),
            transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, b.dx] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, b.dy] }) }],
          }}
        />
      ))}
    </View>
  );
}

/** 3 · 2 · 1 · GO before a game. A tap or a key skips it. */
export function Countdown({ color, onDone }: { color: string; onDone: () => void }) {
  const [n, setN] = useState(3);
  const done = useRef(false);
  const go = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };
  useEffect(() => {
    play(n ? 'count' : 'start');
    const id = setTimeout(() => (n ? setN(n - 1) : go()), n ? 480 : 380);
    return () => clearTimeout(id);
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps
  useKeys((k) => (k === ' ' || k === 'Enter' ? (go(), true) : false));
  return (
    <Pressable onPress={go} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={n ? `${n}` : t('fx.go')}>
      <PopIn key={n} from={1.8}>
        <PixelText size={n ? 84 : 40} color={n ? C.text : color} style={st.shadow}>{n || t('fx.go')}</PixelText>
      </PopIn>
    </Pressable>
  );
}

const st = StyleSheet.create({
  over: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(11,12,24,0.72)', alignItems: 'center', justifyContent: 'center', zIndex: 45 },
  shadow: { textAlign: 'center', textShadowColor: '#0b0c18', textShadowOffset: { width: 4, height: 4 }, textShadowRadius: 0 },
});
