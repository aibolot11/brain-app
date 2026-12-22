import { Icon, IconName } from './Icon';
import { Confetti, CountUp, FadeUp, PopIn } from './anim';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GAME_COMPONENTS } from '../games';
import { CATEGORIES, fmtScore, GameMeta } from '../lib/games';
import { soundFinish, soundStart } from '../lib/haptics';
import { SaveResult, useProgress } from '../lib/progress';
import { C, PIXEL } from '../lib/theme';
import { Button, Card, ProgressBar, Screen } from './ui';
import { t } from '../lib/i18n';
import { adBreak } from '../lib/ads';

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
      <Screen side={<Info meta={meta} best={state.best[meta.id]} />}>
        <Game key={run} meta={meta} onFinish={finish} onQuit={onExit} />
      </Screen>
    );
  }

  if (phase === 'result' && res) {
    return (
      <Screen style={{ justifyContent: 'center', gap: 16 }}>
        {stepLabel && <Text style={styles.step}>{stepLabel}</Text>}
        {res.isRecord && <Confetti />}
        <PopIn style={{ alignSelf: 'center' }} delay={150} from={0.2}>
          <Icon name={res.isRecord ? 'trophy' : res.points >= 60 ? 'fire' : 'star'} size={84} />
        </PopIn>
        <Text style={styles.title}>{res.isRecord ? t('run.record') : res.points >= 60 ? t('run.great') : t('run.good')}</Text>
        <FadeUp delay={250}>
        <Card style={{ gap: 14 }}>
          <Row label={t('run.result')} value={fmtScore(meta, score)} />
          <Row label={t('run.best')} value={fmtScore(meta, Math.max(score, res.prevBest ?? 0))} />
          <View style={{ gap: 8 }}>
            <Row icon={cat.icon} label={cat.name} value={<CountUp prefix="+" suffix=" XP" to={res.points} delay={600} style={{ color: cat.color, fontSize: 16, fontWeight: '700' }} />} color={cat.color} />
            <ProgressBar value={res.points / 100} color={cat.color} />
          </View>
        </Card>
        </FadeUp>
        <View style={{ gap: 10, marginTop: 8 }}>
          {onNext ? (
            <Button title={nextLabel ?? t('run.next')} onPress={onNext} color={cat.color} />
          ) : (
            <Button
              title={t('c.again')}
              color={cat.color}
              onPress={() =>
                adBreak(() => {
                  soundStart();
                  setRun((r) => r + 1);
                  setPhase('play');
                })
              }
            />
          )}
          <Button title={onNext ? t('run.finish') : t('c.home')} variant="ghost" onPress={onExit} />
        </View>
      </Screen>
    );
  }

  const best = state.best[meta.id];
  return (
    <Screen style={{ justifyContent: 'center', gap: 16 }}>
      {stepLabel && <Text style={styles.step}>{stepLabel}</Text>}
      <PopIn style={[styles.badge, { backgroundColor: cat.color + '22' }]} from={0.5}>
        <Icon name={meta.icon} size={64} />
      </PopIn>
      <Text style={styles.title}>{meta.title}</Text>
      <View style={{ flexDirection: 'row', gap: 8, alignSelf: 'center', alignItems: 'center', marginTop: -8 }}>
        <Icon name={cat.icon} size={18} />
        <Text style={[styles.cat, { color: cat.color, marginTop: 0 }]}>{cat.name}</Text>
      </View>
      <Card>
        <Text style={styles.rules}>{meta.rules}</Text>
      </Card>
      {best !== undefined && <Text style={styles.best}>{t('run.yourBest', { v: fmtScore(meta, best) })}</Text>}
      <View style={{ gap: 10, marginTop: 8 }}>
        <Button
          title={t('run.start')}
          color={cat.color}
          onPress={() => {
            soundStart();
            setPhase('play');
          }}
        />
        <Button title={t('c.back')} variant="ghost" onPress={onExit} />
      </View>
    </Screen>
  );
}

const KEYS: Partial<Record<GameMeta['id'], string>> = { math: '1  2  3  4', sequence: '1  2  3  4', stroop: '1  2  3  4  5', compare: '←  ↓  →', arrows: '←  ↑  ↓  →', sum: '1 – 6', reaction: '␣' };

/** Computer screens: what this game is about, next to it */
function Info({ meta, best }: { meta: GameMeta; best?: number }) {
  const cat = CATEGORIES[meta.category];
  return (
    <Card style={{ flex: 1, justifyContent: 'center', gap: 18 }}>
      <View style={[styles.badge, { backgroundColor: cat.color + '22' }]}>
        <Icon name={meta.icon} size={64} />
      </View>
      <Text style={styles.title}>{meta.title}</Text>
      <Text style={[styles.rules, { color: C.sub, textAlign: 'center' }]}>{meta.rules}</Text>
      {best !== undefined && <Text style={[styles.best, { color: C.warn }]}>{t('run.yourBest', { v: fmtScore(meta, best) })}</Text>}
      {KEYS[meta.id] && <Text style={styles.keys}>{t('kb.keys')}: {KEYS[meta.id]}</Text>}
    </Card>
  );
}

function Row({ label, value, color = C.text, icon }: { label: string; value: React.ReactNode; color?: string; icon?: IconName }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        {icon && <Icon name={icon} size={18} />}
        <Text style={{ color: C.sub, fontSize: 16 }}>{label}</Text>
      </View>
      <Text style={{ color, fontSize: 16, fontWeight: '700' }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  keys: { color: C.sub, fontSize: 15, textAlign: 'center', borderWidth: 2, borderColor: C.border, paddingVertical: 8 },
  step: { color: C.sub, textAlign: 'center', fontFamily: PIXEL, fontSize: 10 },
  title: { color: C.text, fontSize: 20, fontFamily: PIXEL, textAlign: 'center', lineHeight: 30 },
  cat: { textAlign: 'center', fontSize: 16, fontWeight: '700', marginTop: -8 },
  badge: { width: 110, height: 110, borderRadius: 4, borderWidth: 3, borderColor: C.border, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  rules: { color: C.text, fontSize: 17, lineHeight: 25 },
  best: { color: C.sub, textAlign: 'center', fontSize: 15 },
});
