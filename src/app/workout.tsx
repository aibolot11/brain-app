import { Icon } from '../components/Icon';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { GameRunner } from '../components/GameRunner';
import { Button, Card, Screen } from '../components/ui';
import { gameById, GameId } from '../lib/games';
import { useNav } from '../lib/nav';
import { useProgress } from '../lib/progress';
import { C, PIXEL } from '../lib/theme';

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
        <View style={{ alignSelf: 'center' }}>
          <Icon name="party" size={96} />
        </View>
        <Text style={{ color: C.text, fontSize: 18, fontFamily: PIXEL, textAlign: 'center', lineHeight: 28 }}>Тренировка завершена!</Text>
        <Card style={{ alignItems: 'center', gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Icon name="fire" size={40} />
            <Text style={{ color: C.warn, fontSize: 40, fontWeight: '900' }}>{streak}</Text>
          </View>
          <Text style={{ color: C.sub, fontSize: 16 }}>
            {streak === 1 ? 'день подряд' : 'дней подряд'} — так держать!
          </Text>
        </Card>
        <Text style={{ color: C.sub, fontSize: 15, textAlign: 'center' }}>Возвращайся завтра за новой тренировкой</Text>
        <View style={{ gap: 10 }}>
          <Button title="На главную" onPress={exit} />
          <Button title="Мой прогресс" variant="ghost" onPress={() => nav.replace('/stats')} />
        </View>
      </Screen>
    );
  }

  const meta = gameById(plan[step])!;
  return (
    <GameRunner
      key={step}
      meta={meta}
      stepLabel={`Тренировка · ${step + 1} из ${plan.length}`}
      onNext={() => setStep((s) => s + 1)}
      nextLabel={step + 1 === plan.length ? 'Завершить' : 'Следующая игра →'}
      onExit={exit}
    />
  );
}
