import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { play } from '../lib/sound';
import { C, PIXEL } from '../lib/theme';
import { PixelSprite } from './PixelSprite';
import { Key, t, tl } from '../lib/i18n';
import { PETS, petById } from '../lib/pets';
import { festive } from '../lib/season';
import { dress, WEAR_COLORS, type Worn } from '../lib/wear';
import { useProgress } from '../lib/progress';

export type Mood = 'happy' | 'ok' | 'sad' | 'sleep';

const SPROUT = ['..........gg..........', '.........gggg.........', '..........g...........'];
const CROWN = ['......y...yy...y......', '......yy.yyyy.yy......', '......yyyyyyyyyy......'];
const NONE = ['......................', '......................', '......................'];

/** The first pet's colours (the loading screen uses them) */
export const PET_PALETTE = PETS[0].colors;

/** The pet's name in the player's language */
export const petName = (id: string) => (id === 'blob' ? t('pet.name') : t(`pets.${id}` as Key));

const set = (rows: string[], r: number, c: number, ch: string) => {
  rows[r] = rows[r].slice(0, c) + ch + rows[r].slice(c + 1);
};

export function petSprite(mood: Mood, level: number, kind?: string, worn?: Worn): string[] {
  // a hat takes the place of the sprout or crown
  const top = worn?.head ? NONE : level >= 6 ? CROWN : level >= 3 ? SPROUT : NONE;
  const body = [...petById(kind).body];
  const o = 0; // body row offset
  if (mood === 'sleep' || mood === 'sad') {
    for (const c of [5, 6, 7, 14, 15, 16]) set(body, o + 8, c, 'k');
    if (mood === 'sad') {
      set(body, o + 7, 5, 'k'); set(body, o + 7, 16, 'k'); // sad brows
      for (const c of [9, 10, 11, 12]) set(body, o + 10, c, 'm');
      set(body, o + 11, 8, 'm'); set(body, o + 11, 13, 'm');
    } else {
      for (const c of [10, 11]) set(body, o + 10, c, 'm');
    }
  } else {
    for (const [r, c] of [[7, 6], [7, 7], [8, 6], [8, 7], [7, 14], [7, 15], [8, 14], [8, 15]]) set(body, o + r, c, 'k');
    set(body, o + 7, 6, 'w'); set(body, o + 7, 14, 'w');
    if (mood === 'happy') {
      set(body, o + 10, 8, 'm'); set(body, o + 10, 13, 'm');
      for (const c of [9, 10, 11, 12]) set(body, o + 11, c, 'm');
      for (const c of [4, 5, 16, 17]) set(body, o + 9, c, 'c');
    } else {
      for (const c of [9, 10, 11, 12]) set(body, o + 10, c, 'm');
    }
  }
  return dress([...top, ...body], worn);
}

const LINES = new Proxy({} as Record<Mood, string[]>, {
  // in the New Year season an awake pet also says festive things
  get: (_, mood) => (festive() && mood !== 'sleep' ? [...tl(`pet.${String(mood)}` as Key), ...tl('pet.ny')] : tl(`pet.${String(mood)}` as Key)),
});

export function Pet({ mood, level, size = 132, say, compact, children, kind, worn }: { mood: Mood; level: number; size?: number; say?: string; compact?: boolean; children?: React.ReactNode; kind?: string; worn?: Worn }) {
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
    <Pressable onPress={poke} style={st.box} accessibilityLabel={t('pet.name')}>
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#2b3266', borderWidth: 3, borderColor: C.border, padding: 10 },
  bubbleRow: { backgroundColor: '#fff', borderWidth: 3, borderColor: C.bg, paddingHorizontal: 8, paddingVertical: 6, alignSelf: 'flex-start' },
  bubble: { position: 'absolute', top: 10, right: 10, backgroundColor: '#fff', borderWidth: 3, borderColor: C.bg, paddingHorizontal: 8, paddingVertical: 6, maxWidth: 150 },
  bubbleTxt: { fontFamily: PIXEL, fontSize: 8, lineHeight: 13, color: C.bg },
});
