import { Icon } from '../components/Icon';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GameHeader } from '../components/ui';
import { CATEGORIES } from '../lib/games';
import { tapBad, tapNote, tapOk } from '../lib/haptics';
import { play } from '../lib/sound';
import { rand } from '../lib/random';
import { C } from '../lib/theme';
import { useWide } from '../lib/useWide';
import { GameProps } from './types';
import { t } from '../lib/i18n';

type Phase = 'show' | 'input' | 'ok' | 'fail';

export default function MemoryGame({ meta, onFinish, onQuit }: GameProps) {
  const color = CATEGORIES[meta.category].color;
  const { gridMax } = useWide();
  const [round, setRound] = useState(1);
  const [lives, setLives] = useState(2);
  const [score, setScore] = useState(0);
  const [seq, setSeq] = useState<number[]>([]);
  const [lit, setLit] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>('show');
  const [pos, setPos] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const size = round < 5 ? 3 : 4;
  const len = round + 2;

  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // start a round
  useEffect(() => {
    const cells = size * size;
    const s: number[] = [];
    for (let i = 0; i < len; i++) {
      let n = rand(0, cells - 1);
      while (n === s[s.length - 1]) n = rand(0, cells - 1);
      s.push(n);
    }
    setSeq(s);
    setPos(0);
    setWrong(null);
    setPhase('show');
    const step = Math.max(380, 650 - round * 25);
    s.forEach((cell, i) => {
      later(() => {
        setLit(cell);
        play(`note${cell}`);
      }, 700 + i * step);
      later(() => setLit(null), 700 + i * step + step * 0.6);
    });
    later(() => setPhase('input'), 700 + s.length * step);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round, lives]);

  const press = (i: number) => {
    if (phase !== 'input') return;
    if (seq[pos] === i) {
      tapNote(i);
      setLit(i);
      later(() => setLit((l) => (l === i ? null : l)), 180);
      if (pos + 1 === seq.length) {
        tapOk();
        setPhase('ok');
        setScore((s) => s + len);
        later(() => setRound((r) => r + 1), 700);
      } else setPos(pos + 1);
    } else {
      tapBad();
      setWrong(i);
      setPhase('fail');
      if (lives <= 1) later(() => onFinish(score), 900);
      else later(() => setLives((l) => l - 1), 900);
    }
  };

  const label =
    phase === 'show' ? t('mem.show') : phase === 'input' ? t('mem.input', { a: pos, b: seq.length }) : phase === 'ok' ? t('mem.ok') : t('mem.miss');

  return (
    <View style={{ flex: 1 }}>
      <GameHeader onClose={onQuit} score={score} color={color} />
      <View style={styles.info}>
        <Text style={styles.round}>{t('mem.round', { n: round })}</Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {[0, 1].map((i) => (
            <Icon key={i} name={i < lives ? 'heart' : 'heartEmpty'} size={20} outline={i < lives} />
          ))}
        </View>
      </View>
      <Text style={[styles.label, phase === 'ok' && { color: C.good }, phase === 'fail' && { color: C.bad }]}>{label}</Text>
      <View style={styles.gridWrap}>
        <View style={[styles.grid, { maxWidth: gridMax(1, 1, 230), alignSelf: 'center' }]}>
          {Array.from({ length: size * size }).map((_, i) => (
            <Pressable
              key={`${size}-${i}`}
              onPress={() => press(i)}
              style={[
                styles.cell,
                { width: `${100 / size - 3}%` },
                lit === i && { backgroundColor: color, borderColor: color },
                wrong === i && { backgroundColor: C.bad, borderColor: C.bad },
              ]}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  info: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  round: { color: C.sub, fontSize: 16, fontWeight: '600' },
  lives: { fontSize: 18 },
  label: { color: C.text, fontSize: 22, fontWeight: '700', textAlign: 'center', marginTop: 24 },
  gridWrap: { flex: 1, justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, aspectRatio: 1, width: '100%', alignContent: 'space-between' },
  cell: { aspectRatio: 1, backgroundColor: C.card, borderRadius: 4, borderWidth: 3, borderColor: C.border },
});
