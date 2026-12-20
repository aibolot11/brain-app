import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GAME_COMPONENTS } from '../games';
import { CATEGORIES, GameMeta } from '../lib/games';
import { soundFinish, soundStart } from '../lib/haptics';
import { SaveResult, useProgress } from '../lib/progress';
import { C, PIXEL } from '../lib/theme';
import { Button, Card, ProgressBar, Screen } from './ui';

type Phase = 'intro' | 'play' | 'result';

export function GameRunner({
  meta,
  onExit,
  onNext,
  stepLabel,
  nextLabel,
}: {
  meta: GameMeta;
  onExit: () => void;
  /** when set, result screen shows a primary "next" button instead of "again" */
  onNext?: () => void;
  stepLabel?: string;
  nextLabel?: string;
}) {
  const { save, state } = useProgress();
  const [phase, setPhase] = useState<Phase>('intro');
  const [run, setRun] = useState(0);
  const [score, setScore] = useState(0);
  const [res, setRes] = useState<SaveResult | null>(null);
  const cat = CATEGORIES[meta.category];
  const Game = GAME_COMPONENTS[meta.id];

  const finish = (s: number) => {
    setScore(s);
    const r = save(meta.id, s);
    soundFinish(r.isRecord);
    setRes(r);
    setPhase('result');
  };

  if (phase === 'play') {
    return (
      <Screen>
        <Game key={run} meta={meta} onFinish={finish} onQuit={onExit} />
      </Screen>
    );
  }

  if (phase === 'result' && res) {
    return (
      <Screen style={{ justifyContent: 'center', gap: 16 }}>
        {stepLabel && <Text style={styles.step}>{stepLabel}</Text>}
        <Text style={styles.emoji}>{res.isRecord ? '🏆' : res.points >= 60 ? '🔥' : '💪'}</Text>
        <Text style={styles.title}>{res.isRecord ? 'Новый рекорд!' : res.points >= 60 ? 'Отлично!' : 'Хорошая тренировка'}</Text>
        <Card style={{ gap: 14 }}>
          <Row label="Результат" value={`${score} ${meta.unit}`} />
          <Row label="Рекорд" value={`${Math.max(score, res.prevBest ?? 0)} ${meta.unit}`} />
          <View style={{ gap: 8 }}>
            <Row label={`${cat.emoji} ${cat.name}`} value={`+${res.points} XP`} color={cat.color} />
            <ProgressBar value={res.points / 100} color={cat.color} />
          </View>
        </Card>
        <View style={{ gap: 10, marginTop: 8 }}>
          {onNext ? (
            <Button title={nextLabel ?? 'Дальше →'} onPress={onNext} color={cat.color} />
          ) : (
            <Button
              title="Ещё раз"
              color={cat.color}
              onPress={() => {
                soundStart();
                setRun((r) => r + 1);
                setPhase('play');
              }}
            />
          )}
          <Button title={onNext ? 'Закончить' : 'На главную'} variant="ghost" onPress={onExit} />
        </View>
      </Screen>
    );
  }

  const best = state.best[meta.id];
  return (
    <Screen style={{ justifyContent: 'center', gap: 16 }}>
      {stepLabel && <Text style={styles.step}>{stepLabel}</Text>}
      <View style={[styles.badge, { backgroundColor: cat.color + '22' }]}>
        <Text style={{ fontSize: 56 }}>{meta.emoji}</Text>
      </View>
      <Text style={styles.title}>{meta.title}</Text>
      <Text style={[styles.cat, { color: cat.color }]}>{cat.emoji} {cat.name}</Text>
      <Card>
        <Text style={styles.rules}>{meta.rules}</Text>
      </Card>
      {best !== undefined && <Text style={styles.best}>Твой рекорд: {best} {meta.unit}</Text>}
      <View style={{ gap: 10, marginTop: 8 }}>
        <Button
          title="Начать"
          color={cat.color}
          onPress={() => {
            soundStart();
            setPhase('play');
          }}
        />
        <Button title="Назад" variant="ghost" onPress={onExit} />
      </View>
    </Screen>
  );
}

function Row({ label, value, color = C.text }: { label: string; value: string; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text style={{ color: C.sub, fontSize: 16 }}>{label}</Text>
      <Text style={{ color, fontSize: 16, fontWeight: '700' }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  step: { color: C.sub, textAlign: 'center', fontFamily: PIXEL, fontSize: 10 },
  emoji: { fontSize: 72, textAlign: 'center' },
  title: { color: C.text, fontSize: 20, fontFamily: PIXEL, textAlign: 'center', lineHeight: 30 },
  cat: { textAlign: 'center', fontSize: 16, fontWeight: '700', marginTop: -8 },
  badge: { width: 110, height: 110, borderRadius: 4, borderWidth: 3, borderColor: C.border, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  rules: { color: C.text, fontSize: 17, lineHeight: 25 },
  best: { color: C.sub, textAlign: 'center', fontSize: 15 },
});
