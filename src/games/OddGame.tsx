import { Icon, IconName, ICONS } from '../components/Icon';
import React, { useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { PopIn, useShake } from '../components/anim';
import { GameHeader } from '../components/ui';
import { CATEGORIES } from '../lib/games';
import { tapBad, tapOk } from '../lib/haptics';
import { pick, rand } from '../lib/random';
import { useCountdown } from '../lib/useCountdown';
import { useCombo } from '../lib/useCombo';
import { useWide } from '../lib/useWide';
import { C } from '../lib/theme';
import { GameProps } from './types';
import { t } from '../lib/i18n';

const TOTAL = 60;
// Picture pairs: different but similar icons, or the same icon mirrored ("<" suffix)
const PAIRS_EASY: [string, string][] = [
  ['apple', 'cherry'], ['sun', 'star'], ['tree', 'cactus'], ['bell', 'trophy'], ['ghost', 'donut'], ['moon', 'bolt'], ['fish', 'gem'],
];
const PAIRS_MID: [string, string][] = [
  ['fish', 'fish<'], ['flag', 'flag<'], ['key', 'key<'], ['moon', 'moon<'], ['cactus', 'cactus<'], ['bolt', 'bolt<'], ['rocket', 'house'],
];
const PAIRS_HARD: [string, string][] = [
  ['O', 'Q'], ['6', '9'], ['b', 'd'], ['E', 'F'], ['М', 'Н'], ['Ш', 'Щ'], ['8', 'B'], ['p', 'q'], ['З', '3'], ['l', 'I'], ['W', 'VV'],
];

const make = (level: number) => {
  const size = Math.min(7, 3 + Math.floor(level / 3));
  const pairs = level < 4 ? PAIRS_EASY : level < 8 ? [...PAIRS_MID, ...PAIRS_HARD] : PAIRS_HARD;
  const [a, b] = Math.random() < 0.5 ? pick(pairs) : [...pick(pairs)].reverse() as [string, string];
  return { size, base: a, odd: b, idx: rand(0, size * size - 1) };
};

export default function OddGame({ meta, onFinish, onQuit }: GameProps) {
  const color = CATEGORIES[meta.category].color;
  const ref = useRef(0);
  const [found, setFound] = useState(0);
  const [q, setQ] = useState(() => make(0));
  const shaker = useShake();
  const [bad, setBad] = useState<number | null>(null);
  const { left, penalize } = useCountdown(TOTAL, () => onFinish(ref.current));
  const combo = useCombo(penalize);
  const { gridMax } = useWide();

  const press = (i: number) => {
    if (i === q.idx) {
      combo.mark(true);
      tapOk();
      ref.current += 1;
      setFound(ref.current);
      setQ(make(ref.current));
      setBad(null);
    } else {
      combo.mark(false);
      tapBad();
      penalize(2);
      setBad(i);
      shaker.shake();
      setTimeout(() => setBad(null), 300);
    }
  };

  const fs = Math.max(18, 44 - q.size * 4);

  return (
    <View style={{ flex: 1 }}>
      <GameHeader onClose={onQuit} timeLeft={left} total={TOTAL} score={found} scoreLabel={t('odd.label')} color={color} combo={combo} />
      <Text style={styles.hint}>{t('odd.hint')}</Text>
      <View style={styles.center}>
        <Animated.View style={[{ width: '100%', maxWidth: gridMax(1, 1), alignSelf: 'center' }, shaker.style]}>
        <PopIn key={ref.current} from={0.9} style={styles.grid}>
          {Array.from({ length: q.size * q.size }).map((_, i) => (
            <Pressable
              key={`${ref.current}-${i}`}
              onPress={() => press(i)}
              style={[styles.cell, { width: `${100 / q.size}%` }]}
            >
              <View style={[styles.inner, bad === i && { backgroundColor: C.bad }]}>
                <Cell v={i === q.idx ? q.odd : q.base} fs={fs} />
              </View>
            </Pressable>
          ))}
        </PopIn>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { color: C.sub, textAlign: 'center', fontSize: 15 },
  center: { flex: 1, justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', width: '100%', aspectRatio: 1 },
  cell: { aspectRatio: 1, padding: 3 },
  inner: { flex: 1, backgroundColor: C.card, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
});

function Cell({ v, fs }: { v: string; fs: number }) {
  const name = v.replace('<', '');
  if (name in ICONS) return <Icon name={name as IconName} size={fs * 1.25} mirror={v.endsWith('<')} />;
  return <Text style={{ fontSize: fs, color: C.text, fontWeight: '700' }}>{v}</Text>;
}
