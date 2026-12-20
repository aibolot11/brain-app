import React from 'react';
import { Icon, IconName } from '../components/Icon';
import { CheckerPiece, ChessPiece } from '../components/board/Pieces';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, ProgressBar, Screen } from '../components/ui';
import { CATEGORIES, Category, GAMES } from '../lib/games';
import { useNav } from '../lib/nav';
import { RatingKey, dayKey, rankOf, useProgress } from '../lib/progress';
import { C, PIXEL } from '../lib/theme';
import { Key, t, tl } from '../lib/i18n';

const RATED: { k: RatingKey; nameKey: Key; icon: React.ReactNode }[] = [
  { k: 'chess', nameKey: 'st.chess', icon: <ChessPiece piece="N" size={24} /> },
  { k: 'checkers', nameKey: 'st.checkers', icon: <CheckerPiece piece="w" size={24} /> },
  { k: 'puzzles', nameKey: 'st.puzzles', icon: <Icon name="target" size={20} /> },
];


export default function Stats() {
  const p = useProgress();
  const nav = useNav();
  const { state, categoryScore, brainScore, level, totalXP, streak } = p;

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = dayKey(d);
    const xp = state.plays.filter((pl) => dayKey(new Date(pl.t)) === key).reduce((a, pl) => a + pl.p, 0);
    return { label: tl('st.week')[d.getDay()], xp, today: i === 6 };
  });
  const maxXP = Math.max(100, ...days.map((d) => d.xp));

  const achievements = [
    { e: 'flag' as IconName, t: t('ach.first'), d: t('ach.firstD'), ok: state.plays.length >= 1 },
    { e: 'target' as IconName, t: t('ach.warm'), d: t('ach.warmD'), ok: state.workoutDays.length >= 1 },
    { e: 'fire' as IconName, t: t('ach.rhythm'), d: t('ach.rhythmD'), ok: state.streak >= 3 },
    { e: 'gem' as IconName, t: t('ach.week'), d: t('ach.weekD'), ok: state.streak >= 7 },
    { e: 'compass' as IconName, t: t('ach.explorer'), d: t('ach.explorerD', { n: GAMES.length }), ok: GAMES.every((g) => state.best[g.id] !== undefined) },
    { e: 'medal' as IconName, t: t('ach.master'), d: t('ach.masterD'), ok: state.plays.some((pl) => pl.p >= 90) },
    { e: 'chart' as IconName, t: t('ach.lvl5'), d: t('ach.lvl5D'), ok: level >= 5 },
    { e: 'brain' as IconName, t: t('ach.genius'), d: t('ach.geniusD'), ok: brainScore >= 800 },
  ];

  return (
    <Screen>
      <View style={s.head}>
        <Pressable onPress={nav.back} style={s.back} hitSlop={10}>
          <Text style={{ color: C.text, fontSize: 20 }}>‹</Text>
        </Pressable>
        <Text style={s.title}>{t('st.title')}</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 16, paddingBottom: 32 }}>
        <View style={s.tiles}>
          <Tile v={brainScore} l={t('st.index')} color={C.accent} />
          <Tile v={level} l={t('st.level')} />
          <Tile v={streak} l={t('st.streak')} color={C.warn} icon="fire" />
        </View>

        <Card style={{ gap: 14 }}>
          <Text style={s.h}>{t('st.rating')}</Text>
          {RATED.map(({ k, nameKey, icon }) => {
            const name = t(nameKey);
            const r = state.ratings[k];
            const b = state.board[k];
            const hist = [1200, ...state.ratingHist.filter((h) => h.k === k).map((h) => h.r)].slice(-20);
            const lo = Math.min(...hist) - 20;
            const hi = Math.max(...hist) + 20;
            return (
              <View key={k} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={s.iconRow}>
                    {icon}
                    <Text style={s.row}>{name}</Text>
                  </View>
                  <Text style={{ color: C.warn, fontFamily: PIXEL, fontSize: 12 }}>{r}</Text>
                </View>
                <Text style={s.note}>
                  {t('st.record', { rank: rankOf(r), w: b.w, l: b.l })}{k === 'puzzles' ? '' : t('st.draws', { d: b.d })}
                </Text>
                {hist.length > 1 && (
                  <View style={s.spark}>
                    {hist.map((v, i) => (
                      <View key={i} style={{ flex: 1, height: 4 + ((v - lo) / (hi - lo)) * 32, backgroundColor: i === hist.length - 1 ? C.warn : C.frame }} />
                    ))}
                  </View>
                )}
              </View>
            );
          })}
          <Text style={s.note}>{t('st.eloNote')}</Text>
        </Card>

        <Card style={{ gap: 14 }}>
          <Text style={s.h}>{t('st.skills')}</Text>
          {(Object.keys(CATEGORIES) as Category[]).map((c) => (
            <View key={c} style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <View style={s.iconRow}>
                  <Icon name={CATEGORIES[c].icon} size={18} />
                  <Text style={s.row}>{CATEGORIES[c].name}</Text>
                </View>
                <Text style={[s.row, { color: CATEGORIES[c].color, fontWeight: '800' }]}>{categoryScore[c]}</Text>
              </View>
              <ProgressBar value={categoryScore[c] / 100} color={CATEGORIES[c].color} />
            </View>
          ))}
          <Text style={s.note}>{t('st.skillsNote')}</Text>
        </Card>

        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={s.h}>{t('st.weekTitle')}</Text>
            <Text style={s.note}>{t('st.total', { n: totalXP })}</Text>
          </View>
          <View style={s.chart}>
            {days.map((d, i) => (
              <View key={i} style={s.barCol}>
                <Text style={s.barVal}>{d.xp || ''}</Text>
                <View style={s.barTrack}>
                  <View style={[s.bar, { height: `${(d.xp / maxXP) * 100}%`, backgroundColor: d.today ? C.accent : '#4B3FA8' }]} />
                </View>
                <Text style={[s.barLbl, d.today && { color: C.text }]}>{d.label}</Text>
              </View>
            ))}
          </View>
        </Card>

        <Card style={{ gap: 10 }}>
          <Text style={s.h}>{t('st.records')}</Text>
          {GAMES.map((g) => (
            <View key={g.id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={s.iconRow}>
                <Icon name={g.icon} size={18} />
                <Text style={s.row}>{g.title}</Text>
              </View>
              <Text style={[s.row, { fontWeight: '700' }]}>{state.best[g.id] ?? '—'}</Text>
            </View>
          ))}
        </Card>

        <Text style={[s.h, { marginTop: 4 }]}>{t('st.achievements')}</Text>
        <View style={s.ach}>
          {achievements.map((a) => (
            <View key={a.t} style={[s.achItem, !a.ok && { opacity: 0.35 }]}>
              <Icon name={a.ok ? a.e : 'lock'} size={34} />
              <Text style={s.achT}>{a.t}</Text>
              <Text style={s.achD}>{a.d}</Text>
            </View>
          ))}
        </View>

      </ScrollView>
    </Screen>
  );
}

function Tile({ v, l, color = C.text, icon }: { v: string | number; l: string; color?: string; icon?: IconName }) {
  return (
    <Card style={{ flex: 1, alignItems: 'center', paddingVertical: 14, paddingHorizontal: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {icon && <Icon name={icon} size={22} />}
        <Text style={{ color, fontSize: 24, fontWeight: '900' }}>{v}</Text>
      </View>
      <Text style={{ color: C.sub, fontSize: 13, marginTop: 2 }}>{l}</Text>
    </Card>
  );
}

const s = StyleSheet.create({
  iconRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  spark: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 36 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, marginTop: 4 },
  back: { width: 40, height: 40, borderRadius: 4, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  title: { color: C.text, fontSize: 14, fontFamily: PIXEL },
  tiles: { flexDirection: 'row', gap: 10 },
  h: { color: C.text, fontSize: 11, fontFamily: PIXEL },
  row: { color: C.text, fontSize: 15 },
  note: { color: C.sub, fontSize: 13 },
  chart: { flexDirection: 'row', height: 140, gap: 8 },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barVal: { color: C.sub, fontSize: 10, height: 14 },
  barTrack: { flex: 1, width: '100%', justifyContent: 'flex-end', backgroundColor: C.bg, borderRadius: 8, overflow: 'hidden' },
  bar: { width: '100%', borderRadius: 8 },
  barLbl: { color: C.sub, fontSize: 12 },
  ach: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  achItem: { width: '48.5%', backgroundColor: C.card, borderRadius: 4, padding: 14, gap: 4, borderWidth: 1, borderColor: C.border },
  achT: { color: C.text, fontSize: 15, fontWeight: '800' },
  achD: { color: C.sub, fontSize: 12 },
});
