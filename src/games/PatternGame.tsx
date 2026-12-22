// "Flash": several squares light up at once for a moment, then the player marks them from memory.
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../components/Icon';
import { GameHeader } from '../components/ui';
import { CATEGORIES } from '../lib/games';
import { t } from '../lib/i18n';
import { tapBad, tapNote, tapOk } from '../lib/haptics';
import { shuffle } from '../lib/random';
import { play } from '../lib/sound';
import { C } from '../lib/theme';
import { useWide } from '../lib/useWide';
import { GameProps } from './types';

const LIVES = 3;
const sizeOf = (round: number) => (round < 3 ? 3 : round < 7 ? 4 : round < 12 ? 5 : 6);
const make = (round: number) => {
  const n = sizeOf(round) ** 2;
  return new Set(shuffle(Array.from({ length: n }, (_, i) => i)).slice(0, Math.min(round + 2, Math.floor(n / 2))));
};

export default function PatternGame({ meta, onFinish, onQuit }: GameProps) {
  const color = CATEGORIES[meta.category].color;
  const { gridMax } = useWide();
  const [round, setRound] = useState(1);
  const [turn, setTurn] = useState(0); // goes up with every new picture
  const [lives, setLives] = useState(LIVES);
  const [score, setScore] = useState(0);
  const [cells, setCells] = useState(() => make(1));
  const [found, setFound] = useState<Set<number>>(new Set());
  const [wrong, setWrong] = useState<number | null>(null);
  const [phase, setPhase] = useState<'show' | 'input' | 'ok' | 'fail'>('show');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  const size = sizeOf(round);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    play('select');
    later(() => setPhase('input'), 1100 + round * 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn]);

  const next = (r: number) => {
    setRound(r);
    setCells(make(r));
    setFound(new Set());
    setWrong(null);
    setPhase('show');
    setTurn((x) => x + 1);
  };

  const press = (i: number) => {
    if (phase !== 'input' || found.has(i)) return;
    if (cells.has(i)) {
      tapNote(i);
      const f = new Set(found).add(i);
      setFound(f);
      if (f.size === cells.size) {
        tapOk();
        setScore((s) => s + cells.size);
        setPhase('ok');
        later(() => next(round + 1), 650);
      }
      return;
    }
    tapBad();
    setWrong(i);
    setPhase('fail');
    setLives(lives - 1);
    later(() => (lives <= 1 ? onFinish(score) : next(round)), 1200);
  };

  const label = phase === 'show' ? t('mem.show') : phase === 'input' ? t('flash.input', { a: found.size, b: cells.size }) : phase === 'ok' ? t('mem.ok') : t('mem.miss');
  return (
    <View style={{ flex: 1 }}>
      <GameHeader onClose={onQuit} score={score} color={color} />
      <View style={st.info}>
        <Text style={st.round}>{t('mem.round', { n: round })}</Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {Array.from({ length: LIVES }, (_, i) => (
            <Icon key={i} name={i < lives ? 'heart' : 'heartEmpty'} size={20} outline={i < lives} />
          ))}
        </View>
      </View>
      <Text style={[st.label, phase === 'ok' && { color: C.good }, phase === 'fail' && { color: C.bad }]}>{label}</Text>
      <View style={st.center}>
        <View style={[st.grid, { maxWidth: gridMax(1, 1, 230) }]}>
          {Array.from({ length: size * size }, (_, i) => {
            const on = found.has(i) || (phase !== 'input' && cells.has(i));
            return (
              <View key={`${size}-${i}`} style={{ width: `${100 / size}%`, aspectRatio: 1, padding: 4 }}>
                <Pressable
                  accessibilityLabel={`${i + 1}`}
                  onPress={() => press(i)}
                  style={[st.cell, on && { backgroundColor: color, borderColor: color }, wrong === i && { backgroundColor: C.bad, borderColor: C.bad }]}
                />
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  info: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  round: { color: C.sub, fontSize: 16, fontWeight: '600' },
  label: { color: C.text, fontSize: 22, fontWeight: '700', textAlign: 'center', marginTop: 16 },
  center: { flex: 1, justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', width: '100%', alignSelf: 'center' },
  cell: { flex: 1, backgroundColor: C.card, borderRadius: 4, borderWidth: 3, borderColor: C.border },
});
