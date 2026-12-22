import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { play } from '../lib/sound';
import { C, PIXEL } from '../lib/theme';
import { PixelSprite } from './PixelSprite';
import { Key, t, tl } from '../lib/i18n';
import { PETS, petById } from '../lib/pets';
import { festive } from '../lib/season';
import { WEAR_COLORS, type Worn } from '../lib/wear';
import { type Mood, petSprite } from '../lib/petSprite';

export { petSprite, type Mood };
import { useProgress } from '../lib/progress';

/** The first pet's colours (the loading screen uses them) */
export const PET_PALETTE = PETS[0].colors;

/** The pet's name in the player's language */
export const petName = (id: string) => (id === 'blob' ? t('pet.name') : t(`pets.${id}` as Key));

const LINES = new Proxy({} as Record<Mood, string[]>, {
  // in the New Year season an awake pet also says festive things
  get: (_, mood) => (festive() && mood !== 'sleep' ? [...tl(`pet.${String(mood)}` as Key), ...tl('pet.ny')] : tl(`pet.${String(mood)}` as Key)),
});

export function Pet({ mood, level, size = 132, say, compact, tall, children, kind, worn }: { mood: Mood; level: number; size?: number; say?: string; compact?: boolean; /** fills the height (computer screens) */ tall?: boolean; children?: React.ReactNode; kind?: string; worn?: Worn }) {
  const { state } = useProgress();
  const pet = petById(kind ?? state.pet);
  const dressed = worn ?? state.wear;
  const key = JSON.stringify(dressed);
  const rows = useMemo(() => petSprite(mood, level, pet.id, dressed), [mood, level, pet.id, key]); // eslint-disable-line react-hooks/exhaustive-deps
  const colors = useMemo(() => ({ ...WEAR_COLORS, ...pet.colors }), [pet]);
  const [line, setLine] = useState(() => LINES[mood][0]);
  const [poked, setPoked] = useState(false);
  const text = say && !poked ? say : line;
  const y = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setLine(LINES[mood][Math.floor(Math.random() * LINES[mood].length)]);
  }, [mood]);

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(y, { toValue: mood === 'sleep' ? -2 : -5, duration: mood === 'sleep' ? 1400 : 500, easing: Easing.step0, useNativeDriver: true }),
        Animated.timing(y, { toValue: 0, duration: mood === 'sleep' ? 1400 : 500, easing: Easing.step0, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [mood, y]);

  const poke = () => {
    play('pet');
    const all = LINES[mood === 'sleep' ? 'ok' : mood];
    setLine(all[Math.floor(Math.random() * all.length)]);
    setPoked(true);
    Animated.sequence([
      Animated.timing(y, { toValue: -18, duration: 120, useNativeDriver: true }),
      Animated.timing(y, { toValue: 0, duration: 160, easing: Easing.bounce, useNativeDriver: true }),
    ]).start();
  };

  if (compact)
    return (
      <View style={st.row}>
        <Pressable onPress={poke} accessibilityLabel={t('pet.name')}>
          <Animated.View style={{ transform: [{ translateY: y }] }}>
            <PixelSprite rows={rows} palette={colors} size={size} outline={C.bg} />
          </Animated.View>
        </Pressable>
        <View style={{ flex: 1, gap: 7 }}>
          <View style={st.bubbleRow}>
            <Text style={st.bubbleTxt}>{text}</Text>
          </View>
          {children}
        </View>
      </View>
    );
  return (
    <Pressable onPress={poke} style={[st.box, tall && st.tall]} accessibilityLabel={t('pet.name')}>
      <View style={st.bubble}>
        <Text style={st.bubbleTxt}>{text}</Text>
      </View>
      <Animated.View style={{ transform: [{ translateY: y }], marginTop: 8 }}>
        <PixelSprite rows={rows} palette={colors} size={size} outline={C.bg} />
      </Animated.View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  box: {
    backgroundColor: '#2b3266',
    borderWidth: 4,
    borderColor: C.text,
    paddingVertical: 14,
    alignItems: 'center',
    minHeight: 200,
    justifyContent: 'flex-end',
    // outer pixel frame
    shadowColor: C.frame,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
  },
  tall: { flex: 1, justifyContent: 'center', borderWidth: 3, borderColor: C.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#2b3266', borderWidth: 3, borderColor: C.border, padding: 10 },
  bubbleRow: { backgroundColor: '#fff', borderWidth: 3, borderColor: C.bg, paddingHorizontal: 8, paddingVertical: 6, alignSelf: 'flex-start' },
  bubble: { position: 'absolute', top: 10, right: 10, backgroundColor: '#fff', borderWidth: 3, borderColor: C.bg, paddingHorizontal: 8, paddingVertical: 6, maxWidth: 150 },
  bubbleTxt: { fontFamily: PIXEL, fontSize: 8, lineHeight: 13, color: C.bg },
});
