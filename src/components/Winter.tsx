// New Year decorations: pixel snow falling over the screen and a blinking garland.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';

/** Pixel snowflakes falling slowly (does not catch touches) */
export function Snow({ count = 22 }: { count?: number }) {
  const { width, height } = useWindowDimensions();
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width,
        size: 3 + Math.floor(Math.random() * 3),
        dur: 7000 + Math.random() * 7000,
        delay: -Math.random() * 12000,
        drift: (Math.random() - 0.5) * 50,
        key: i,
      })),
    [count, width],
  );
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {flakes.map((f) => (
        <Flake key={f.key} x={f.x} size={f.size} dur={f.dur} delay={f.delay} drift={f.drift} height={height} />
      ))}
    </View>
  );
}

function Flake({ x, size, dur, delay, drift, height }: { x: number; size: number; dur: number; delay: number; drift: number; height: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    // start part-way through so the screen is not empty at first
    const part = (-delay % dur) / dur;
    v.setValue(part);
    let anim = Animated.timing(v, { toValue: 1, duration: dur * (1 - part), easing: Easing.linear, useNativeDriver: true });
    let stopped = false;
    const loop = () =>
      anim.start(({ finished }) => {
        if (!finished || stopped) return;
        v.setValue(0);
        anim = Animated.timing(v, { toValue: 1, duration: dur, easing: Easing.linear, useNativeDriver: true });
        loop();
      });
    loop();
    return () => {
      stopped = true;
      anim.stop();
    };
  }, [v, dur, delay]);
  const ty = v.interpolate({ inputRange: [0, 1], outputRange: [-10, height + 10] });
  const tx = v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, drift, 0] });
  return <Animated.View style={{ position: 'absolute', left: x, top: 0, width: size, height: size, backgroundColor: '#eef4ff', opacity: 0.75, transform: [{ translateY: ty }, { translateX: tx }] }} />;
}

const BULBS = ['#ff4d6d', '#ffcf3f', '#3ddc97', '#4dc3ff', '#b48cff'];

/** A row of pixel lights on a wire that blink in turn */
export function Garland({ n = 14 }: { n?: number }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((k) => k + 1), 650);
    return () => clearInterval(id);
  }, []);
  return (
    <View style={st.wrap} pointerEvents="none">
      <View style={st.wire} />
      {Array.from({ length: n }, (_, i) => {
        const on = (i + tick) % 3 !== 0;
        return (
          <View key={i} style={[st.bulbBox, { marginTop: i % 2 ? 6 : 0 }]}>
            <View style={st.cap} />
            <View style={[st.bulb, { backgroundColor: BULBS[i % BULBS.length], opacity: on ? 1 : 0.3 }]} />
          </View>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flexDirection: 'row', justifyContent: 'space-between', height: 22, marginHorizontal: -4 },
  wire: { position: 'absolute', left: 0, right: 0, top: 3, height: 2, backgroundColor: '#3a4378' },
  bulbBox: { alignItems: 'center' },
  cap: { width: 4, height: 3, backgroundColor: '#5a63c4' },
  bulb: { width: 8, height: 10 },
});
