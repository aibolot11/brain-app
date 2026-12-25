// Trainers tab: filter by skill, every trainer with its record and up to three stars.
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CATEGORIES, Category, fmtScore, GAMES, starsOf, toBrainPoints } from '../../lib/games';
import { t } from '../../lib/i18n';
import { useNav } from '../../lib/nav';
import { useProgress } from '../../lib/progress';
import { play } from '../../lib/sound';
import { C, PIXEL } from '../../lib/theme';
import { useWide } from '../../lib/useWide';
import { FadeUp } from '../anim';
import { Icon } from '../Icon';
import { PixelText } from '../ui';

export function TrainersTab() {
  const nav = useNav();
  const { wide } = useWide();
  const { state } = useProgress();
  const [cat, setCat] = useState<Category | null>(null);
  const total = GAMES.reduce((a, g) => a + starsOf(toBrainPoints(g.id, state.best[g.id] ?? 0)), 0);
  const list = GAMES.filter((g) => !cat || g.category === cat);

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 20 }}>
      <View style={st.head}>
        <PixelText size={13}>{t('tab.trainers').toUpperCase()}</PixelText>
        <PixelText size={11} color={C.warn} style={{ marginLeft: 12, flex: 1 }}>★ {total}/{GAMES.length * 3}</PixelText>
        <Pressable onPress={() => (play('tap'), nav.push('/stats'))} hitSlop={6}>
          <Text style={st.link}>{t('tr.progress')} ›</Text>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {([null, ...(Object.keys(CATEGORIES) as Category[])] as (Category | null)[]).map((c) => {
          const on = c === cat;
          return (
            <Pressable key={c ?? 'all'} onPress={() => (play('select'), setCat(c))} style={[st.chip, on && { backgroundColor: C.warn, borderColor: C.warn }]}>
              {c && <View style={[st.dot, { backgroundColor: CATEGORIES[c].color }]} />}
              <Text style={[st.chipTxt, on && { color: C.bg }]}>{(c ? CATEGORIES[c].name : t('tr.all')).toUpperCase()}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <Pressable onPress={() => (play('tap'), nav.push('/workout'))} style={({ pressed }) => [st.workout, pressed && { transform: [{ scale: 0.98 }] }]}>
        <Icon name="play" size={18} />
        <View style={{ flex: 1 }}>
          <PixelText size={10} color="#fff">{t('tr.workout')}</PixelText>
          <Text style={[st.sub, { color: '#fff' }]}>{t('tr.workoutSub')}</Text>
        </View>
      </Pressable>
      <FadeUp style={[st.grid, wide && st.gridWide]}>
        {list.map((g) => {
          const best = state.best[g.id];
          const n = best === undefined ? 0 : starsOf(toBrainPoints(g.id, best));
          const color = CATEGORIES[g.category].color;
          return (
            <Pressable key={g.id} onPress={() => (play('tap'), nav.push(`/game/${g.id}`))} style={({ pressed }) => [st.tile, wide && st.tileWide, pressed && { backgroundColor: C.cardHi, transform: [{ scale: 0.97 }] }]}>
              <View style={[st.stripe, { backgroundColor: color }]} />
              <Icon name={g.icon} size={wide ? 60 : 30} />
              <Text style={st.title}>{g.title}</Text>
              <Text style={st.sub} numberOfLines={1}>
                {best === undefined ? t('tr.never') : t('tr.best', { s: fmtScore(g, best) })}
              </Text>
              <Text style={st.stars}>
                {'★'.repeat(n)}
                <Text style={{ opacity: 0.25 }}>{'★'.repeat(3 - n)}</Text>
              </Text>
            </Pressable>
          );
        })}
      </FadeUp>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  link: { color: C.sub, fontSize: 13 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 2, borderColor: C.border, backgroundColor: C.card, paddingHorizontal: 10, paddingVertical: 8 },
  chipTxt: { fontFamily: PIXEL, fontSize: 7, color: C.text },
  dot: { width: 8, height: 8 },
  workout: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.accent, borderBottomWidth: 5, borderBottomColor: C.accentDark, padding: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  tile: { width: '48.5%', backgroundColor: C.card, borderWidth: 3, borderColor: C.border, padding: 12, gap: 5, overflow: 'hidden' },
  gridWide: { justifyContent: 'flex-start', gap: 14, rowGap: 14 },
  tileWide: { width: '23.8%', paddingVertical: 24, paddingHorizontal: 18, gap: 10 },
  stripe: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 8 },
  title: { color: C.text, fontSize: 15, fontWeight: '800' },
  sub: { color: C.sub, fontSize: 12 },
  stars: { color: C.warn, fontSize: 13, letterSpacing: 1 },
});
