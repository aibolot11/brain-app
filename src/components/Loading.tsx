import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { C, PIXEL } from '../lib/theme';
import { PET_PALETTE, petSprite } from './Pet';
import { PixelSprite } from './PixelSprite';

const TITLE = 'BRAINUP';
const TITLE_COLORS = ['#ff5c8a', '#ff8a3d', '#ffcf3f', '#3ddc97', '#4dc3ff', '#b48cff', '#ff5c8a'];
const BLOCKS = 14;
const STAR = ['.y.', 'yyy', '.y.'];

const FACTS = [
  'Мозг весит около 1,4 кг, но тратит пятую часть всей энергии тела',
  'Новые навыки создают новые связи между нейронами — в любом возрасте',
  'Сон помогает мозгу закрепить то, что ты выучил за день',
  'Короткие тренировки каждый день полезнее одной длинной раз в неделю',
  'В мозге около 86 миллиардов нейронов',
  'Шахматы тренируют память, внимание и умение планировать',
  'Сигнал по нервам может мчаться быстрее 100 метров в секунду',
];

/**
 * Animated start screen: twinkling stars, the pet hopping in, the title dropping
 * letter by letter and a pixel progress bar. Calls onDone when it has faded out.
 */
export function Loading({ onDone, duration = 2200 }: { onDone: () => void; duration?: number }) {
  const { width, height } = useWindowDimensions();
  const rows = useMemo(() => petSprite('happy', 3), []);
  const fact = useMemo(() => FACTS[Math.floor(Math.random() * FACTS.length)], []);
  const stars = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        x: Math.random() * (width - 20),
        y: Math.random() * (height - 20),
        s: Math.random() < 0.3 ? 15 : 9,
        d: (i % 5) * 220,
      })),
    [width, height],
  );

  const fade = useRef(new Animated.Value(1)).current;
  const petY = useRef(new Animated.Value(0)).current;
  const letters = useRef(TITLE.split('').map(() => new Animated.Value(0))).current;
  const twinkle = useRef(stars.map(() => new Animated.Value(0.2))).current;
  const [filled, setFilled] = useState(0);

  useEffect(() => {
    // pet hops in place in pixel steps
    const hop = Animated.loop(
      Animated.sequence([
        Animated.timing(petY, { toValue: -14, duration: 260, easing: Easing.step0, useNativeDriver: true }),
        Animated.timing(petY, { toValue: 0, duration: 260, easing: Easing.step0, useNativeDriver: true }),
      ]),
    );
    hop.start();
    // letters drop one by one
    Animated.stagger(
      90,
      letters.map((v) => Animated.spring(v, { toValue: 1, friction: 5, tension: 140, useNativeDriver: true })),
    ).start();
    // stars blink
    const blinks = twinkle.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(stars[i].d),
          Animated.timing(v, { toValue: 1, duration: 300, easing: Easing.step0, useNativeDriver: true }),
          Animated.timing(v, { toValue: 0.2, duration: 500, easing: Easing.step0, useNativeDriver: true }),
        ]),
      ),
    );
    blinks.forEach((b) => b.start());
    // progress bar fills block by block
    const step = (duration - 300) / BLOCKS;
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (let i = 1; i <= BLOCKS; i++) timers.push(setTimeout(() => setFilled(i), step * i));
    timers.push(
      setTimeout(() => {
        Animated.timing(fade, { toValue: 0, duration: 350, useNativeDriver: true }).start(() => onDone());
      }, duration),
    );
    return () => {
      hop.stop();
      blinks.forEach((b) => b.stop());
      timers.forEach(clearTimeout);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const petSize = Math.min(200, width * 0.5);
  return (
    <Animated.View style={[st.wrap, { opacity: fade }]} pointerEvents="none">
      {stars.map((s, i) => (
        <Animated.View key={i} style={{ position: 'absolute', left: s.x, top: s.y, opacity: twinkle[i] }}>
          <PixelSprite rows={STAR} palette={{ y: i % 3 ? '#ffcf3f' : '#c9d1ff' }} size={s.s} />
        </Animated.View>
      ))}

      <Animated.View style={{ transform: [{ translateY: petY }] }}>
        <PixelSprite rows={rows} palette={PET_PALETTE} size={petSize} outline="#0b0c18" />
      </Animated.View>
      <View style={[st.shadow, { width: petSize * 0.6 }]} />

      <View style={st.title}>
        {TITLE.split('').map((ch, i) => (
          <Animated.View
            key={i}
            style={{
              opacity: letters[i],
              transform: [{ translateY: letters[i].interpolate({ inputRange: [0, 1], outputRange: [-60, 0] }) }],
            }}
          >
            <Text style={[st.letter, st.letterShadow]}>{ch}</Text>
            <Text style={[st.letter, { color: TITLE_COLORS[i], position: 'absolute' }]}>{ch}</Text>
          </Animated.View>
        ))}
      </View>
      <Text style={st.sub}>ТРЕНИРОВКА ДЛЯ МОЗГА</Text>

      <View style={st.bar}>
        {Array.from({ length: BLOCKS }, (_, i) => (
          <View key={i} style={[st.block, i < filled && { backgroundColor: i < BLOCKS / 2 ? C.accent : C.warn }]} />
        ))}
      </View>
      <Text style={st.pct}>ЗАГРУЗКА {Math.round((filled / BLOCKS) * 100)}%</Text>

      <View style={st.factBox}>
        <Text style={st.factHead}>А ТЫ ЗНАЛ?</Text>
        <Text style={st.fact}>{fact}</Text>
      </View>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: C.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    zIndex: 100,
  },
  shadow: { height: 8, backgroundColor: '#11142a', marginTop: 6 },
  title: { flexDirection: 'row', marginTop: 34, gap: 2 },
  letter: { fontFamily: PIXEL, fontSize: 30, lineHeight: 40, color: C.text },
  letterShadow: { color: '#0b0c18', transform: [{ translateX: 3 }, { translateY: 3 }] },
  sub: { fontFamily: PIXEL, fontSize: 9, color: C.sub, marginTop: 12, letterSpacing: 1 },
  bar: { flexDirection: 'row', gap: 3, marginTop: 40, padding: 4, borderWidth: 3, borderColor: C.text },
  block: { width: 14, height: 16, backgroundColor: C.card },
  pct: { fontFamily: PIXEL, fontSize: 9, color: C.text, marginTop: 10 },
  factBox: {
    position: 'absolute',
    bottom: 54,
    left: 24,
    right: 24,
    borderWidth: 3,
    borderColor: C.border,
    backgroundColor: C.card,
    padding: 14,
    gap: 8,
  },
  factHead: { fontFamily: PIXEL, fontSize: 9, color: C.warn },
  fact: { color: C.text, fontSize: 14, lineHeight: 20 },
});
