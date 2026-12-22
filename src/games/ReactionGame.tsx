import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { GameHeader } from '../components/ui';
import { tapBad, tapOk } from '../lib/haptics';
import { C } from '../lib/theme';
import { useKeys } from '../lib/useKeys';
import { GameProps } from './types';
import { t } from '../lib/i18n';

const TRIES = 5;
type Phase = 'idle' | 'wait' | 'go' | 'result' | 'early';

export default function ReactionGame({ onFinish, onQuit }: GameProps) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [times, setTimes] = useState<number[]>([]);
  const [last, setLast] = useState(0);
  const goAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const startWait = () => {
    setPhase('wait');
    timer.current = setTimeout(() => {
      goAt.current = Date.now();
      setPhase('go');
    }, 1200 + Math.random() * 2800);
  };

  const finish = (all: number[]) => {
    const avg = all.reduce((a, b) => a + b, 0) / all.length;
    onFinish(Math.max(0, Math.round(700 - avg)));
  };

  const press = () => {
    if (phase === 'idle' || phase === 'result' || phase === 'early') {
      if (times.length >= TRIES) return finish(times);
      return startWait();
    }
    if (phase === 'wait') {
      if (timer.current) clearTimeout(timer.current);
      tapBad();
      // penalty: counts as a slow try
      const next = [...times, 700];
      setTimes(next);
      setLast(-1);
      setPhase('early');
      return;
    }
    if (phase === 'go') {
      tapOk();
      const ms = Date.now() - goAt.current;
      const next = [...times, ms];
      setTimes(next);
      setLast(ms);
      setPhase('result');
    }
  };

  useKeys((k) => (k === ' ' || k === 'Enter' ? (press(), true) : false));

  const bg = phase === 'wait' ? '#B3263E' : phase === 'go' ? C.good : C.card;
  const avg = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;
  const done = times.length >= TRIES;

  let big = t('react.start');
  let small = t('react.tries', { n: TRIES });
  if (phase === 'wait') (big = t('react.wait')), (small = t('react.calm'));
  if (phase === 'go') (big = t('react.go')), (small = '');
  if (phase === 'result') (big = t('c.ms', { n: last })), (small = done ? t('react.seeResult') : t('react.next'));
  if (phase === 'early') (big = t('react.early')), (small = done ? t('react.seeResult') : t('react.penalty'));

  return (
    <View style={{ flex: 1 }}>
      <GameHeader onClose={onQuit} score={avg ? t('c.ms', { n: avg }) : '—'} scoreLabel={t('react.avg')} />
      <Text style={styles.count}>
        {t('react.attempt', { a: Math.min(times.length + (phase === 'wait' || phase === 'go' ? 1 : 0), TRIES) || 1, b: TRIES })}
      </Text>
      {Platform.OS === 'web' ? (
        // On web, react to the very first pointer contact (Pressable delays onPressIn on quick clicks)
        <View {...({ onPointerDown: press } as object)} style={[styles.pad, { backgroundColor: bg, cursor: 'pointer' } as object]}>
          <Text style={styles.big} selectable={false}>{big}</Text>
          {!!small && <Text style={styles.small} selectable={false}>{small}</Text>}
        </View>
      ) : (
        <Pressable onPressIn={press} style={[styles.pad, { backgroundColor: bg }]}>
          <Text style={styles.big}>{big}</Text>
          {!!small && <Text style={styles.small}>{small}</Text>}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  count: { color: C.sub, textAlign: 'center', fontSize: 15, marginBottom: 12 },
  pad: { flex: 1, borderRadius: 4, alignItems: 'center', justifyContent: 'center', marginBottom: 12, padding: 20 },
  big: { color: '#fff', fontSize: 40, fontWeight: '800', textAlign: 'center' },
  small: { color: 'rgba(255,255,255,0.8)', fontSize: 16, marginTop: 10, textAlign: 'center' },
});
