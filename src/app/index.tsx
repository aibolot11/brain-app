import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Pet } from '../components/Pet';
import { Card, PixelText, ProgressBar, Screen } from '../components/ui';
import { CATEGORIES, Category, GAMES, gameById } from '../lib/games';
import { useNav } from '../lib/nav';
import { XP_PER_LEVEL, rankOf, useProgress } from '../lib/progress';
import { C } from '../lib/theme';

export default function Home() {
  const router = useNav();
  const { streak, level, levelProgress, brainScore, categoryScore, todayWorkout, workoutDoneToday, state, ready, petMood } = useProgress();
  if (!ready) return <Screen>{null}</Screen>;

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32, gap: 16 }}>
        <View style={s.top}>
          <PixelText size={9} color={C.sub}>ДЕНЬ {Math.max(streak, 0)} 🔥</PixelText>
          <PixelText size={9} color={C.accent}>{'♥'.repeat(Math.min(3, Math.max(1, streak)))}</PixelText>
          <PixelText size={9} color={C.sub}>LV {level}</PixelText>
          <Pressable onPress={() => router.push('/settings')} hitSlop={8} style={s.gear} accessibilityLabel="Настройки">
            <PixelText size={10}>⚙</PixelText>
          </Pressable>
        </View>

        <Pet mood={petMood} level={level} />
        <View style={{ alignItems: 'center', gap: 8, marginTop: -4 }}>
          <PixelText size={13}>НЕЙРОНЧИК</PixelText>
          <View style={{ alignSelf: 'stretch', gap: 6 }}>
            <ProgressBar value={levelProgress} color={C.warn} height={10} />
            <Text style={s.small}>
              Ещё {Math.round((1 - levelProgress) * XP_PER_LEVEL)} XP до уровня {level + 1}
            </Text>
          </View>
        </View>

        <Pressable onPress={() => router.push('/stats')}>
          <Card style={{ gap: 9 }}>
            {(Object.keys(CATEGORIES) as Category[]).map((c) => (
              <View key={c} style={s.bar}>
                <PixelText size={8} style={{ width: 92 }}>{CATEGORIES[c].name.toUpperCase()}</PixelText>
                <View style={{ flex: 1 }}>
                  <ProgressBar value={categoryScore[c] / 100} color={CATEGORIES[c].color} height={10} />
                </View>
              </View>
            ))}
            <Text style={s.small}>Индекс мозга {brainScore} · подробнее →</Text>
          </Card>
        </Pressable>

        <View style={s.btns}>
          <Pressable onPress={() => router.push('/workout')} style={({ pressed }) => [s.big, { backgroundColor: C.accent, borderBottomColor: C.accentDark }, pressed && s.pressed]}>
            <PixelText size={11} color="#fff">▶ ИГРАТЬ</PixelText>
            <Text style={s.bigSub}>
              {workoutDoneToday ? 'Тренировка пройдена ✓' : 'Тренировка дня · '}
              {!workoutDoneToday && todayWorkout.map((id) => gameById(id)?.emoji).join(' ')}
            </Text>
          </Pressable>
          <Pressable onPress={() => router.push('/chess')} style={({ pressed }) => [s.big, { backgroundColor: C.good, borderBottomColor: C.goodDark }, pressed && s.pressed]}>
            <PixelText size={11} color={C.bg}>♞ ДУЭЛЬ</PixelText>
            <Text style={[s.bigSub, { color: C.bg }]}>Шахматы и шашки</Text>
          </Pressable>
        </View>

        <PixelText size={12} style={{ marginTop: 4 }}>ИГРОВАЯ</PixelText>
        <View style={s.grid}>
          <Pressable onPress={() => router.push('/chess')} style={({ pressed }) => [s.tile, pressed && { backgroundColor: C.cardHi }]}>
            <Text style={s.tileIcon}>♞</Text>
            <PixelText size={10}>ШАХМАТЫ</PixelText>
            <Text style={s.tileSub}>
              {state.ratings.chess} · {rankOf(state.ratings.chess)}
            </Text>
          </Pressable>
          <Pressable onPress={() => router.push('/checkers')} style={({ pressed }) => [s.tile, pressed && { backgroundColor: C.cardHi }]}>
            <Text style={s.tileIcon}>⛀</Text>
            <PixelText size={10}>ШАШКИ</PixelText>
            <Text style={s.tileSub}>
              {state.ratings.checkers} · {rankOf(state.ratings.checkers)}
            </Text>
          </Pressable>
        </View>

        <PixelText size={12} style={{ marginTop: 4 }}>ТРЕНАЖЁРЫ</PixelText>
        <View style={s.grid}>
          {GAMES.map((g) => {
            const cat = CATEGORIES[g.category];
            const best = state.best[g.id];
            return (
              <Pressable key={g.id} onPress={() => router.push(`/game/${g.id}`)} style={({ pressed }) => [s.tile, pressed && { backgroundColor: C.cardHi }]}>
                <View style={[s.icon, { borderColor: cat.color }]}>
                  <Text style={{ fontSize: 22 }}>{g.emoji}</Text>
                </View>
                <Text style={s.gTitle}>{g.title}</Text>
                <Text style={s.tileSub}>{g.short}</Text>
                <PixelText size={7} color={cat.color} style={{ marginTop: 4 }}>
                  {cat.name.toUpperCase()}
                  {best !== undefined ? ` · ${best}` : ''}
                </PixelText>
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
  gear: { width: 36, height: 36, borderWidth: 3, borderColor: C.border, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  small: { color: C.sub, fontSize: 12, textAlign: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btns: { flexDirection: 'row', gap: 10 },
  big: { flex: 1, paddingVertical: 14, paddingHorizontal: 10, borderBottomWidth: 6, alignItems: 'center', gap: 6 },
  pressed: { borderBottomWidth: 2, marginTop: 4 },
  bigSub: { color: '#fff', fontSize: 11, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  tile: { width: '48.5%', backgroundColor: C.card, borderWidth: 3, borderColor: C.border, padding: 12, gap: 4 },
  tileIcon: { fontSize: 34, color: C.text, lineHeight: 40 },
  icon: { width: 44, height: 44, borderWidth: 3, alignItems: 'center', justifyContent: 'center', marginBottom: 4, backgroundColor: C.bg },
  gTitle: { color: C.text, fontSize: 15, fontWeight: '800' },
  tileSub: { color: C.sub, fontSize: 12 },
});
