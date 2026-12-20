import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, ProgressBar, Screen } from '../components/ui';
import { CATEGORIES, GAMES, gameById } from '../lib/games';
import { useNav } from '../lib/nav';
import { useProgress } from '../lib/progress';
import { C } from '../lib/theme';

const greeting = () => {
  const h = new Date().getHours();
  if (h < 6) return 'Доброй ночи';
  if (h < 12) return 'Доброе утро';
  if (h < 18) return 'Добрый день';
  return 'Добрый вечер';
};

export default function Home() {
  const router = useNav();
  const { streak, level, levelProgress, brainScore, todayWorkout, workoutDoneToday, state, ready } = useProgress();
  if (!ready) return <Screen>{null}</Screen>;

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32, gap: 18 }}>
        <View style={s.top}>
          <View>
            <Text style={s.hello}>{greeting()} 👋</Text>
            <Text style={s.logo}>
              Brain<Text style={{ color: C.accent }}>Up</Text>
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable onPress={() => router.push('/stats')} style={s.streak}>
              <Text style={{ fontSize: 18 }}>🔥</Text>
              <Text style={s.streakNum}>{streak}</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/settings')} style={s.gear} hitSlop={6}>
              <Text style={{ fontSize: 18 }}>⚙️</Text>
            </Pressable>
          </View>
        </View>

        <Pressable onPress={() => router.push('/stats')}>
          <Card style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <View>
                <Text style={s.label}>Индекс мозга</Text>
                <Text style={s.score}>{brainScore}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={s.label}>Уровень</Text>
                <Text style={s.level}>{level}</Text>
              </View>
            </View>
            <ProgressBar value={levelProgress} />
            <Text style={s.small}>Ещё {Math.round((1 - levelProgress) * 300)} XP до уровня {level + 1} · Статистика →</Text>
          </Card>
        </Pressable>

        <Pressable onPress={() => router.push('/workout')} style={({ pressed }) => [s.workout, pressed && { opacity: 0.9 }]}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={s.wTag}>{workoutDoneToday ? '✅ ВЫПОЛНЕНО' : 'ТРЕНИРОВКА ДНЯ'}</Text>
            <Text style={s.wTitle}>{workoutDoneToday ? 'Пройти ещё раз' : '3 игры · ~3 минуты'}</Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
              {todayWorkout.map((id) => (
                <View key={id} style={s.wChip}>
                  <Text style={{ fontSize: 16 }}>{gameById(id)?.emoji}</Text>
                </View>
              ))}
            </View>
          </View>
          <View style={s.play}>
            <Text style={{ fontSize: 26, color: C.accent, marginLeft: 4 }}>▶</Text>
          </View>
        </Pressable>

        <Text style={s.section}>Все тренажёры</Text>
        <View style={s.grid}>
          {GAMES.map((g) => {
            const cat = CATEGORIES[g.category];
            const best = state.best[g.id];
            return (
              <Pressable
                key={g.id}
                onPress={() => router.push(`/game/${g.id}`)}
                style={({ pressed }) => [s.game, pressed && { backgroundColor: C.cardHi }]}
              >
                <View style={[s.gIcon, { backgroundColor: cat.color + '22' }]}>
                  <Text style={{ fontSize: 26 }}>{g.emoji}</Text>
                </View>
                <Text style={s.gTitle}>{g.title}</Text>
                <Text style={s.gShort}>{g.short}</Text>
                <Text style={[s.gCat, { color: cat.color }]}>
                  {cat.name}
                  {best !== undefined ? ` · 🏆 ${best}` : ''}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  hello: { color: C.sub, fontSize: 15 },
  logo: { color: C.text, fontSize: 32, fontWeight: '900', letterSpacing: -0.5 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.card, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: C.border },
  gear: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  streakNum: { color: C.warn, fontSize: 18, fontWeight: '800' },
  label: { color: C.sub, fontSize: 13, fontWeight: '600' },
  score: { color: C.text, fontSize: 44, fontWeight: '900', letterSpacing: -1 },
  level: { color: C.accent, fontSize: 28, fontWeight: '900' },
  small: { color: C.sub, fontSize: 13 },
  workout: { backgroundColor: C.accent, borderRadius: 24, padding: 20, flexDirection: 'row', alignItems: 'center' },
  wTag: { color: 'rgba(255,255,255,0.75)', fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  wTitle: { color: '#fff', fontSize: 22, fontWeight: '800' },
  wChip: { width: 34, height: 34, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  play: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  section: { color: C.text, fontSize: 20, fontWeight: '800', marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  game: { width: '48.5%', backgroundColor: C.card, borderRadius: 20, padding: 14, gap: 4, borderWidth: 1, borderColor: C.border },
  gIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  gTitle: { color: C.text, fontSize: 16, fontWeight: '800' },
  gShort: { color: C.sub, fontSize: 13 },
  gCat: { fontSize: 12, fontWeight: '700', marginTop: 4 },
});
