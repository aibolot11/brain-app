import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { C, PIXEL } from '../lib/theme';
import { Confetti } from './anim';
import { Icon } from './Icon';
import { t } from '../lib/i18n';
import { play } from '../lib/sound';
import { petName } from './Pet';
import { useProgress } from '../lib/progress';

/** Banner that drops in from the top with confetti when the player reaches a new level */
export function LevelToast({ level, onDone }: { level: number; onDone: () => void }) {
  const pet = useProgress().state.pet;
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.spring(y, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }),
      Animated.delay(2200),
      Animated.timing(y, { toValue: 0, duration: 260, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(() => onDone());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const ty = y.interpolate({ inputRange: [0, 1], outputRange: [-160, 0] });
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Confetti count={50} />
      <Animated.View style={[st.box, { transform: [{ translateY: ty }] }]}>
        <Icon name="crown" size={40} />
        <View style={{ flex: 1 }}>
          <Text style={st.big}>{t('c.newLevel')}</Text>
          <Text style={st.sub}>{t('pet.grew', { pet: petName(pet), level })}</Text>
        </View>
        <Text style={st.lv}>{level}</Text>
      </Animated.View>
    </View>
  );
}

/** Small "+N gems" pill that pops in at the top when gems are earned */
export function GemToast({ n }: { n: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    play('coin');
    Animated.sequence([
      Animated.spring(v, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }),
      Animated.delay(1100),
      Animated.timing(v, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Animated.View
      pointerEvents="none"
      style={[st.gem, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-30, 0] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }]}
    >
      <Icon name="gem" size={18} />
      <Text style={st.gemTxt}>+{n}</Text>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  gem: { position: 'absolute', top: 12, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.card, borderWidth: 3, borderColor: '#58b7ff', paddingVertical: 6, paddingHorizontal: 12, zIndex: 70 },
  gemTxt: { fontFamily: PIXEL, fontSize: 11, color: '#8fd3ff' },
  box: {
    position: 'absolute',
    top: 54,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: C.card,
    borderWidth: 4,
    borderColor: C.warn,
    padding: 14,
    zIndex: 60,
  },
  big: { fontFamily: PIXEL, fontSize: 12, color: C.warn, lineHeight: 18 },
  sub: { color: C.text, fontSize: 13, marginTop: 4 },
  lv: { fontFamily: PIXEL, fontSize: 24, color: C.text },
});
