import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PopIn } from '../components/anim';
import { GameHeader } from '../components/ui';
import { CATEGORIES } from '../lib/games';
import { tapBad, tapOk } from '../lib/haptics';
import { pick, shuffle } from '../lib/random';
import { useCountdown } from '../lib/useCountdown';
import { useCombo } from '../lib/useCombo';
import { useKeys } from '../lib/useKeys';
import { C } from '../lib/theme';
import { GameProps } from './types';
import { t, tl } from '../lib/i18n';

const TOTAL = 45;
const COLORS = ['#FF4D5E', '#3D8BFF', '#2ED47A', '#FFD23F', '#B36BFF'].map((hex, i) => ({
  hex,
  get name() {
    return tl('stroop.colors')[i];
  },
}));

const make = (n: number) => {
  const palette = shuffle(COLORS).slice(0, n < 8 ? 4 : 5);
  const word = pick(palette);
  let ink = pick(palette);
  // mostly incongruent
  while (ink === word && Math.random() < 0.8) ink = pick(palette);
  return { word: word.name, ink, options: shuffle(palette) };
};

export default function StroopGame({ meta, onFinish, onQuit }: GameProps) {
  const color = CATEGORIES[meta.category].color;
  const scoreRef = useRef(0);
  const [score, setScore] = useState(0);
  const [q, setQ] = useState(() => make(0));
  const [turn, setTurn] = useState(0);
  const [fb, setFb] = useState<'ok' | 'bad' | null>(null);
  const { left, penalize } = useCountdown(TOTAL, () => onFinish(Math.max(0, scoreRef.current)));
  const combo = useCombo(penalize);

  const choose = (hex: string) => {
    const ok = hex === q.ink.hex;
    scoreRef.current += ok ? 1 : -1;
    setScore(scoreRef.current);
    combo.mark(ok);
    ok ? tapOk() : tapBad();
    setFb(ok ? 'ok' : 'bad');
    setTimeout(() => setFb(null), 250);
    setQ(make(Math.max(0, scoreRef.current)));
    setTurn((x) => x + 1);
  };

  useKeys((k) => {
    const c = q.options[Number(k) - 1];
    if (c) choose(c.hex);
    return !!c;
  });

  return (
    <View style={{ flex: 1 }}>
      <GameHeader onClose={onQuit} timeLeft={left} total={TOTAL} score={score} color={color} combo={combo} />
      <Text style={styles.hint}>{t('stroop.hint')}</Text>
      <View style={styles.center}>
        <PopIn key={turn} from={0.8}>
        <Text
          style={[styles.word, { color: q.ink.hex, fontSize: q.word.length > 8 ? 34 : 46 }]}
          adjustsFontSizeToFit
          numberOfLines={1}
        >
          {q.word}
        </Text>
        </PopIn>
        <Text style={[styles.fb, { color: fb === 'ok' ? C.good : C.bad, opacity: fb ? 1 : 0 }]}>
          {fb === 'ok' ? '+1' : '−1'}
        </Text>
      </View>
      <View style={styles.opts}>
        {q.options.map((c) => (
          <Pressable
            key={c.hex}
            onPress={() => choose(c.hex)}
            style={({ pressed }) => [styles.opt, { opacity: pressed ? 0.7 : 1 }]}
          >
            <View style={[styles.dot, { backgroundColor: c.hex }]} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { color: C.sub, textAlign: 'center', fontSize: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  word: { fontSize: 48, fontWeight: '900', letterSpacing: 1 },
  fb: { fontSize: 22, fontWeight: '800', marginTop: 10 },
  opts: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginBottom: 20 },
  opt: {
    width: 76,
    height: 76,
    borderRadius: 4,
    backgroundColor: C.card,
    borderWidth: 1.5,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: 46, height: 46, borderRadius: 23 },
});
