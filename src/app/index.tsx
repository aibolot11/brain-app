import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../components/Icon';
import { Avatar } from '../components/Avatar';
import { useAccount } from '../lib/account';
import { FadeUp } from '../components/anim';
import { Pet } from '../components/Pet';
import { CheckerPiece, ChessPiece } from '../components/board/Pieces';
import { Card, PixelText, ProgressBar, Screen } from '../components/ui';
import { CATEGORIES, Category, GAMES, gameById } from '../lib/games';
import { useNav } from '../lib/nav';
import { XP_PER_LEVEL, rankOf, useProgress } from '../lib/progress';
import { C } from '../lib/theme';
import { t } from '../lib/i18n';

export default function Home() {
  const router = useNav();
  const account = useAccount();
  const { streak, level, levelProgress, brainScore, categoryScore, todayWorkout, workoutDoneToday, state, ready, petMood } = useProgress();
  if (!ready) return <Screen>{null}</Screen>;

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32, gap: 16 }}>
        <View style={s.top}>
          <Pressable onPress={() => router.push('/profile')} hitSlop={8} accessibilityLabel={t('pf.title')}>
            <Avatar value={account.profile?.avatar} size={34} ring={C.border} />
          </Pressable>
          <View style={s.row}>
            <Icon name="fire" size={16} />
            <PixelText size={9} color={C.sub}>{t('home.day', { n: Math.max(streak, 0) })}</PixelText>
          </View>
          <View style={s.row}>
            {[0, 1, 2].map((i) => (
              <Icon key={i} name={i < Math.min(3, Math.max(1, streak)) ? 'heart' : 'heartEmpty'} size={14} outline={i < Math.min(3, Math.max(1, streak))} />
            ))}
          </View>
          <PixelText size={9} color={C.sub}>LV {level}</PixelText>
          <Pressable onPress={() => router.push('/settings')} hitSlop={8} style={s.gear} accessibilityLabel={t('home.settings')}>
            <Icon name="gear" size={22} />
          </Pressable>
        </View>

        <Pet mood={petMood} level={level} />
        <View style={{ alignItems: 'center', gap: 8, marginTop: -4 }}>
          <PixelText size={13}>{t('pet.name').toUpperCase()}</PixelText>
          <View style={{ alignSelf: 'stretch', gap: 6 }}>
            <ProgressBar value={levelProgress} color={C.warn} height={10} />
            <Text style={s.small}>
              {t('home.toLevel', { xp: Math.round((1 - levelProgress) * XP_PER_LEVEL), level: level + 1 })}
            </Text>
          </View>
        </View>

        <FadeUp delay={80}>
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
            <Text style={s.small}>{t('home.brainIndex', { n: brainScore })}</Text>
          </Card>
        </Pressable>
        </FadeUp>

        <FadeUp delay={160}>
        <View style={s.btns}>
          <Pressable onPress={() => router.push('/workout')} style={({ pressed }) => [s.big, { backgroundColor: C.accent, borderBottomColor: C.accentDark }, pressed && s.pressed]}>
            <View style={s.row}>
              <Icon name="play" size={14} />
              <PixelText size={11} color="#fff">{t('home.play')}</PixelText>
            </View>
            {workoutDoneToday ? (
              <Text style={s.bigSub}>{t('home.workoutDone')}</Text>
            ) : (
              <View style={s.row}>
                <Text style={s.bigSub}>{t('home.workout')}</Text>
                {todayWorkout.map((id) => {
                  const g = gameById(id);
                  return g ? <Icon key={id} name={g.icon} size={16} /> : null;
                })}
              </View>
            )}
          </Pressable>
          <Pressable onPress={() => router.push('/chess')} style={({ pressed }) => [s.big, { backgroundColor: C.good, borderBottomColor: C.goodDark }, pressed && s.pressed]}>
            <View style={s.row}>
              <Icon name="swords" size={16} />
              <PixelText size={11} color={C.bg}>{t('home.duel')}</PixelText>
            </View>
            <Text style={[s.bigSub, { color: C.bg }]}>{t('home.duelSub')}</Text>
          </Pressable>
        </View>
        </FadeUp>

        <FadeUp delay={240} style={{ gap: 16 }}>
        <PixelText size={12} style={{ marginTop: 4 }}>{t('home.arena')}</PixelText>
        <View style={s.grid}>
          <Pressable onPress={() => router.push('/chess')} style={({ pressed }) => [s.tile, pressed && s.tileOn]}>
            <ChessPiece piece="N" size={44} />
            <PixelText size={10}>{t('b.chess')}</PixelText>
            <Text style={s.tileSub}>
              {state.ratings.chess} · {rankOf(state.ratings.chess)}
            </Text>
          </Pressable>
          <Pressable onPress={() => router.push('/checkers')} style={({ pressed }) => [s.tile, pressed && s.tileOn]}>
            <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <CheckerPiece piece="W" size={44} />
            </View>
            <PixelText size={10}>{t('b.checkers')}</PixelText>
            <Text style={s.tileSub}>
              {state.ratings.checkers} · {rankOf(state.ratings.checkers)}
            </Text>
          </Pressable>
        </View>
          <Pressable onPress={() => router.push('/online/chess')} style={({ pressed }) => [s.online, pressed && s.tileOn]}>
            <Icon name="swords" size={34} />
            <View style={{ flex: 1, gap: 4 }}>
              <PixelText size={11}>{t('home.online')}</PixelText>
              <Text style={s.tileSub}>{t('home.onlineSub')}</Text>
            </View>
            <PixelText size={14} color={C.good}>▸</PixelText>
          </Pressable>
          <Pressable onPress={() => router.push('/friends')} style={({ pressed }) => [s.online, pressed && s.tileOn]}>
            <Icon name="star" size={34} />
            <View style={{ flex: 1, gap: 4 }}>
              <PixelText size={11}>{t('home.friends')}</PixelText>
              <Text style={s.tileSub}>{t('home.friendsSub')}</Text>
            </View>
            <PixelText size={14} color={C.good}>▸</PixelText>
          </Pressable>
        </FadeUp>

        <FadeUp delay={280}>
          <Pressable onPress={() => router.push('/iq')} style={({ pressed }) => [s.online, { borderColor: C.warn }, pressed && s.tileOn]}>
            <Icon name="brain" size={34} />
            <View style={{ flex: 1, gap: 4 }}>
              <PixelText size={11} color={C.warn}>{t('home.iq')}</PixelText>
              <Text style={s.tileSub}>{t('home.iqSub')}</Text>
            </View>
            <PixelText size={14} color={C.warn}>▸</PixelText>
          </Pressable>
        </FadeUp>

        <FadeUp delay={320} style={{ gap: 16 }}>
        <PixelText size={12} style={{ marginTop: 4 }}>{t('home.trainers')}</PixelText>
        <View style={s.grid}>
          {GAMES.map((g) => {
            const cat = CATEGORIES[g.category];
            const best = state.best[g.id];
            return (
              <Pressable key={g.id} onPress={() => router.push(`/game/${g.id}`)} style={({ pressed }) => [s.tile, pressed && s.tileOn]}>
                <View style={[s.icon, { borderColor: cat.color }]}>
                  <Icon name={g.icon} size={28} />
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
        </FadeUp>
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  gear: { width: 36, height: 36, borderWidth: 3, borderColor: C.border, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  small: { color: C.sub, fontSize: 12, textAlign: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btns: { flexDirection: 'row', gap: 10 },
  big: { flex: 1, paddingVertical: 14, paddingHorizontal: 10, borderBottomWidth: 6, alignItems: 'center', gap: 6 },
  pressed: { borderBottomWidth: 2, marginTop: 4, transform: [{ scale: 0.98 }] },
  bigSub: { color: '#fff', fontSize: 11, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  online: { flexDirection: 'row', alignItems: 'center', gap: 12, width: '100%', backgroundColor: C.card, borderWidth: 3, borderColor: C.good, padding: 14 },
  tileOn: { backgroundColor: C.cardHi, transform: [{ scale: 0.96 }] },
  tile: { width: '48.5%', backgroundColor: C.card, borderWidth: 3, borderColor: C.border, padding: 12, gap: 4 },
  icon: { width: 44, height: 44, borderWidth: 3, alignItems: 'center', justifyContent: 'center', marginBottom: 4, backgroundColor: C.bg },
  gTitle: { color: C.text, fontSize: 15, fontWeight: '800' },
  tileSub: { color: C.sub, fontSize: 12 },
});
