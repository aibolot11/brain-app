import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { GAME_COMPONENTS } from '../games';
import { adBreak } from '../lib/ads';
import { CATEGORIES, fmtScore, gameById, GameId, GameMeta, GAMES, starScore, starsOf, toBrainPoints } from '../lib/games';
import { soundFinish } from '../lib/haptics';
import { t } from '../lib/i18n';
import { petById } from '../lib/pets';
import { type Mood, petSprite } from '../lib/petSprite';
import { SaveResult, useProgress, XP_PER_LEVEL } from '../lib/progress';
import { play } from '../lib/sound';
import { C, PIXEL } from '../lib/theme';
import { WEAR_COLORS, type Worn } from '../lib/wear';
import { Confetti, CountUp, FadeUp, PopIn } from './anim';
import { Icon } from './Icon';
import { PixelSprite } from './PixelSprite';
import { Countdown, Stage } from './Stage';
import { Button, Card, ProgressBar, Screen } from './ui';

type Phase = 'intro' | 'ready' | 'play' | 'over' | 'result';

/** What to offer after this game: today's plan first, then the trainer with the fewest stars */
const otherGame = (id: GameId, plan: GameId[], state: { best: Partial<Record<GameId, number>>; plays: { g: GameId; t: number }[] }) => {
  const start = new Date().setHours(0, 0, 0, 0);
  const today = new Set(state.plays.filter((p) => p.t >= start).map((p) => p.g));
  const left = plan.find((g) => g !== id && !today.has(g));
  if (left) return gameById(left)!;
  const recent = state.plays.slice(-4).map((p) => p.g);
  const free = GAMES.filter((g) => g.id !== id && !recent.includes(g.id));
  const low = Math.min(...free.map((g) => starsOf(toBrainPoints(g.id, state.best[g.id] ?? 0))));
  const pool = free.filter((g) => starsOf(toBrainPoints(g.id, state.best[g.id] ?? 0)) === low);
  return pool[state.plays.length % pool.length];
};

const UNTIMED: GameId[] = ['memory', 'flash', 'reaction'];

export function GameRunner({
  meta,
  onExit,
  onNext,
  onOther,
  stepLabel,
  nextLabel,
}: {
  meta: GameMeta;
  onExit: () => void;
  /** when set, result screen shows a primary "next" button instead of "again" */
  onNext?: () => void;
  /** opens another trainer from the result screen */
  onOther?: (id: GameId) => void;
  stepLabel?: string;
  nextLabel?: string;
}) {
  const { save, state, todayWorkout } = useProgress();
  const [phase, setPhase] = useState<Phase>('intro');
  const [run, setRun] = useState(0);
  const [score, setScore] = useState(0);
  const [res, setRes] = useState<SaveResult | null>(null);
  const cat = CATEGORIES[meta.category];
  const Game = GAME_COMPONENTS[meta.id];
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const finish = (s: number) => {
    if (timer.current) return;
    setScore(s);
    setRes(save(meta.id, s));
    play('check');
    setPhase('over');
    // a moment to see that the game has ended
    timer.current = setTimeout(() => {
      timer.current = null;
      setPhase('result');
    }, 950);
  };

  if (phase === 'ready' || phase === 'play' || phase === 'over')
    return (
      <Stage key={run} color={cat.color} over={phase === 'over' ? t(UNTIMED.includes(meta.id) ? 'fx.over' : 'fx.time') : null}>
        <Screen side={<Info meta={meta} best={state.best[meta.id]} />}>
          {phase === 'ready' ? <Countdown color={cat.color} onDone={() => setPhase('play')} /> : <Game meta={meta} onFinish={finish} onQuit={onExit} />}
        </Screen>
      </Stage>
    );

  if (phase === 'result' && res)
    return (
      <Result
        meta={meta}
        score={score}
        res={res}
        stepLabel={stepLabel}
        buttons={
          <>
            {onNext ? (
              <Button title={nextLabel ?? t('run.next')} onPress={onNext} color={cat.color} />
            ) : (
              <Button
                title={t('c.again')}
                color={cat.color}
                onPress={() =>
                  adBreak(() => {
                    setRun((r) => r + 1);
                    setPhase('ready');
                  })
                }
              />
            )}
            {!onNext && onOther && <Other game={otherGame(meta.id, todayWorkout, state)} onPress={(id) => adBreak(() => onOther(id))} />}
            <Button title={onNext ? t('run.finish') : t('c.home')} variant="ghost" onPress={onExit} />
          </>
        }
      />
    );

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
      <Goals meta={meta} best={best} />
      {best !== undefined && <Text style={styles.best}>{t('run.yourBest', { v: fmtScore(meta, best) })}</Text>}
      <View style={{ gap: 10, marginTop: 8 }}>
        <Button
          title={t('run.start')}
          color={cat.color}
          onPress={() => setPhase('ready')}
        />
        <Button title={t('c.back')} variant="ghost" onPress={onExit} />
      </View>
    </Screen>
  );
}

/** The scores for one, two and three stars; the ones already earned shine */
function Goals({ meta, best }: { meta: GameMeta; best?: number }) {
  const n = best === undefined ? 0 : starsOf(toBrainPoints(meta.id, best));
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {[1, 2, 3].map((k) => (
        <View key={k} style={[styles.goal, k <= n && { borderColor: C.warn }]}>
          <Text style={{ color: C.warn, fontSize: 14, opacity: k <= n ? 1 : 0.55 }}>{'★'.repeat(k)}</Text>
          <Text style={{ color: k <= n ? C.text : C.sub, fontSize: 15, fontWeight: '800' }}>{starScore(meta, k)}</Text>
        </View>
      ))}
    </View>
  );
}

function Other({ game, onPress }: { game: GameMeta; onPress: (id: GameId) => void }) {
  return (
    <Pressable onPress={() => (play('tap'), onPress(game.id))} style={({ pressed }) => [styles.other, { borderColor: CATEGORIES[game.category].color }, pressed && { transform: [{ scale: 0.97 }], backgroundColor: C.cardHi }]}>
      <Icon name={game.icon} size={26} />
      <Text style={styles.otherTxt} numberOfLines={1}>{t('run.other', { g: game.title })}</Text>
      <Text style={{ color: C.sub, fontSize: 20 }}>›</Text>
    </Pressable>
  );
}

function Result({ meta, score, res, stepLabel, buttons }: { meta: GameMeta; score: number; res: SaveResult; stepLabel?: string; buttons: React.ReactNode }) {
  const { state } = useProgress();
  const cat = CATEGORIES[meta.category];
  const n = starsOf(res.points);
  useEffect(() => soundFinish(res.isRecord), []); // eslint-disable-line react-hooks/exhaustive-deps

  // one clear reason to play again
  const near =
    n < 3 && (res.isRecord || starScore(meta, n + 1) <= (res.prevBest ?? 0))
      ? t('run.toStar', { n: starScore(meta, n + 1) - score })
      : !res.isRecord && res.prevBest !== undefined && res.prevBest >= score
        ? t('run.toRec', { n: res.prevBest - score + 1 })
        : n < 3
          ? t('run.toStar', { n: starScore(meta, n + 1) - score })
          : null;

  const level = Math.floor((res.xp + res.points) / XP_PER_LEVEL) + 1;
  const into = (res.xp + res.points) % XP_PER_LEVEL;
  return (
    <Screen side={<Info meta={meta} best={Math.max(score, res.prevBest ?? 0)} />} style={{ justifyContent: 'center', gap: 14 }}>
      {stepLabel && <Text style={styles.step}>{stepLabel}</Text>}
      {res.isRecord && <Confetti />}
      <View style={{ alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginBottom: 10 }}>
          {[1, 2, 3].map((k) => (
            <View key={k} style={{ marginBottom: k === 2 ? 14 : 0 }}>
              <View style={{ opacity: 0.18 }}>
                <Icon name="star" size={k === 2 ? 58 : 46} />
              </View>
              {k <= n && (
                <PopIn style={StyleSheet.absoluteFill} delay={200 + k * 260} from={2.2} sound="pop">
                  <Icon name="star" size={k === 2 ? 58 : 46} />
                </PopIn>
              )}
            </View>
          ))}
        </View>
        <Cheer mood={n || res.isRecord ? 'happy' : 'ok'} jump={n > 1 || res.isRecord} level={level} pet={state.pet} worn={state.wear} />
      </View>
      <Text style={[styles.title, res.isRecord && { color: C.warn }]}>{res.isRecord ? t('run.record') : n > 1 ? t('run.great') : t('run.good')}</Text>
      <FadeUp delay={200}>
        <Card style={{ gap: 12 }}>
          <View style={{ alignItems: 'center', gap: 4 }}>
            <CountUp to={score} delay={300} style={{ color: cat.color, fontSize: 48, lineHeight: 54, fontWeight: '900' }} />
            <Text style={{ color: C.sub, fontSize: 15 }}>
              {res.isRecord ? (res.prevBest === undefined ? fmtScore(meta, score) : t('run.was', { v: fmtScore(meta, res.prevBest) })) : t('run.yourBest', { v: fmtScore(meta, Math.max(score, res.prevBest ?? 0)) })}
            </Text>
          </View>
          {near && (
            <View style={styles.near}>
              <Text style={{ color: C.warn, fontSize: 15, fontWeight: '800', textAlign: 'center' }}>{near}</Text>
            </View>
          )}
          <View style={{ gap: 7 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: C.sub, fontSize: 14 }}>{t('run.toLevel', { l: level + 1, n: XP_PER_LEVEL - into })}</Text>
              <CountUp prefix="+" suffix=" XP" to={res.points} delay={600} style={{ color: cat.color, fontSize: 15, fontWeight: '800' }} />
            </View>
            <ProgressBar value={into / XP_PER_LEVEL} color={cat.color} />
          </View>
        </Card>
      </FadeUp>
      <FadeUp delay={350} style={{ gap: 10 }}>{buttons}</FadeUp>
    </Screen>
  );
}

/** The player's pet: jumps after a good game */
function Cheer({ mood, jump, level, pet, worn }: { mood: Mood; jump: boolean; level: number; pet: string; worn: Worn }) {
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const up = jump ? -16 : -4;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(y, { toValue: up, duration: jump ? 190 : 500, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(y, { toValue: 0, duration: jump ? 190 : 500, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = useMemo(() => petSprite(mood, level, pet, worn), []); // eslint-disable-line react-hooks/exhaustive-deps
  const palette = useMemo(() => ({ ...WEAR_COLORS, ...petById(pet).colors }), [pet]);
  return (
    <Animated.View style={{ transform: [{ translateY: y }] }}>
      <PixelSprite rows={rows} palette={palette} size={110} outline="#0b0c18" />
    </Animated.View>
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

const styles = StyleSheet.create({
  keys: { color: C.sub, fontSize: 15, textAlign: 'center', borderWidth: 2, borderColor: C.border, paddingVertical: 8 },
  goal: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 2, borderColor: C.border, backgroundColor: C.card, paddingVertical: 8 },
  near: { borderWidth: 2, borderColor: C.warn, backgroundColor: '#3a3320', paddingVertical: 8, paddingHorizontal: 10 },
  other: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 3, borderBottomWidth: 5, backgroundColor: C.card, paddingVertical: 11, paddingHorizontal: 14 },
  otherTxt: { flex: 1, color: C.text, fontSize: 16, fontWeight: '800' },
  step: { color: C.sub, textAlign: 'center', fontFamily: PIXEL, fontSize: 10 },
  title: { color: C.text, fontSize: 20, fontFamily: PIXEL, textAlign: 'center', lineHeight: 30 },
  cat: { textAlign: 'center', fontSize: 16, fontWeight: '700', marginTop: -8 },
  badge: { width: 110, height: 110, borderRadius: 4, borderWidth: 3, borderColor: C.border, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  rules: { color: C.text, fontSize: 17, lineHeight: 25 },
  best: { color: C.sub, textAlign: 'center', fontSize: 15 },
});
