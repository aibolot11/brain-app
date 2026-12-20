import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GameHeader } from '../components/ui';
import { CATEGORIES } from '../lib/games';
import { tapBad, tapOk } from '../lib/haptics';
import { pick, rand } from '../lib/random';
import { useCountdown } from '../lib/useCountdown';
import { C } from '../lib/theme';
import { GameProps } from './types';

const TOTAL = 60;
const PAIRS_EASY: [string, string][] = [
  ['🍎', '🍅'], ['🐶', '🐱'], ['⭐', '🌟'], ['🌕', '🍪'], ['🚗', '🚕'], ['🍋', '🍌'], ['🐟', '🐠'],
];
const PAIRS_HARD: [string, string][] = [
  ['O', 'Q'], ['6', '9'], ['b', 'd'], ['E', 'F'], ['М', 'Н'], ['Ш', 'Щ'], ['8', 'B'], ['p', 'q'], ['З', '3'], ['l', 'I'], ['W', 'VV'], ['😀', '😃'],
];

const make = (level: number) => {
  const size = Math.min(7, 3 + Math.floor(level / 3));
  const pairs = level < 4 ? PAIRS_EASY : level < 8 ? [...PAIRS_EASY, ...PAIRS_HARD] : PAIRS_HARD;
  const [a, b] = Math.random() < 0.5 ? pick(pairs) : [...pick(pairs)].reverse() as [string, string];
  return { size, base: a, odd: b, idx: rand(0, size * size - 1) };
};

export default function OddGame({ meta, onFinish, onQuit }: GameProps) {
  const color = CATEGORIES[meta.category].color;
  const ref = useRef(0);
  const [found, setFound] = useState(0);
  const [q, setQ] = useState(() => make(0));
  const [bad, setBad] = useState<number | null>(null);
  const { left, penalize } = useCountdown(TOTAL, () => onFinish(ref.current));

  const press = (i: number) => {
    if (i === q.idx) {
      tapOk();
      ref.current += 1;
      setFound(ref.current);
      setQ(make(ref.current));
      setBad(null);
    } else {
      tapBad();
      penalize(2);
      setBad(i);
      setTimeout(() => setBad(null), 300);
    }
  };

  const fs = Math.max(18, 44 - q.size * 4);

  return (
    <View style={{ flex: 1 }}>
      <GameHeader onClose={onQuit} timeLeft={left} total={TOTAL} score={found} scoreLabel="Найдено" color={color} />
      <Text style={styles.hint}>Найди лишний символ · ошибка −2 сек</Text>
      <View style={styles.center}>
        <View style={styles.grid}>
          {Array.from({ length: q.size * q.size }).map((_, i) => (
            <Pressable
              key={`${ref.current}-${i}`}
              onPress={() => press(i)}
              style={[styles.cell, { width: `${100 / q.size}%` }]}
            >
              <View style={[styles.inner, bad === i && { backgroundColor: C.bad }]}>
                <Text style={{ fontSize: fs, color: C.text, fontWeight: '700' }}>{i === q.idx ? q.odd : q.base}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { color: C.sub, textAlign: 'center', fontSize: 15 },
  center: { flex: 1, justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', width: '100%', aspectRatio: 1 },
  cell: { aspectRatio: 1, padding: 3 },
  inner: { flex: 1, backgroundColor: C.card, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
