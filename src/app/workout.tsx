import { Icon } from '../components/Icon';
import { Confetti, CountUp, PopIn, Pulse } from '../components/anim';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { GameRunner } from '../components/GameRunner';
import { Button, Card, Screen } from '../components/ui';
import { gameById, GameId } from '../lib/games';
import { useNav } from '../lib/nav';
import { useProgress } from '../lib/progress';
import { C, PIXEL } from '../lib/theme';
import { t, tn } from '../lib/i18n';

export default function Workout() {
  const { todayWorkout, markWorkoutDone, streak } = useProgress();
  const plan = useRef<GameId[]>(todayWorkout).current;
  const [step, setStep] = useState(0);
  const nav = useNav();
  const exit = nav.back;
  const done = step >= plan.length;

  useEffect(() => {
    if (done) markWorkoutDone();
  }, [done, markWorkoutDone]);

  if (done) {
    return (
      <Screen style={{ justifyContent: 'center', gap: 18 }}>
        <Confetti count={60} />
        <PopIn style={{ alignSelf: 'center' }} from={0.2} sound="win">
          <Icon name="party" size={96} />
        </PopIn>
        <Text style={{ color: C.text, fontSize: 18, fontFamily: PIXEL, textAlign: 'center', lineHeight: 28 }}>{t('wk.done')}</Text>
        <Card style={{ alignItems: 'center', gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Pulse>
              <Icon name="fire" size={40} />
            </Pulse>
            <CountUp from={Math.max(0, streak - 1)} to={streak} delay={700} duration={300} style={{ color: C.warn, fontSize: 40, fontWeight: '900' }} />
          </View>
          <Text style={{ color: C.sub, fontSize: 16 }}>
            {tn('u.days', streak).replace(/^\d+ /, '')} {t('wk.keep')}
          </Text>
        </Card>
        <Text style={{ color: C.sub, fontSize: 15, textAlign: 'center' }}>{t('wk.tomorrow')}</Text>
        <View style={{ gap: 10 }}>
          <Button title={t('c.home')} onPress={exit} />
          <Button title={t('wk.progress')} variant="ghost" onPress={() => nav.replace('/stats')} />
        </View>
      </Screen>
    );
  }

  const meta = gameById(plan[step])!;
  return (
    <GameRunner
      key={step}
      meta={meta}
      stepLabel={t('wk.step', { a: step + 1, b: plan.length })}
      onNext={() => setStep((s) => s + 1)}
      nextLabel={step + 1 === plan.length ? t('wk.finish') : t('wk.nextGame')}
      onExit={exit}
    />
  );
}
