// Games tab: online, chess, checkers, puzzles, friends and the IQ test as big colour cards.
import type React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { t } from '../../lib/i18n';
import { useNav } from '../../lib/nav';
import { rankOf, useProgress } from '../../lib/progress';
import { YANDEX } from '../../lib/platform';
import { play } from '../../lib/sound';
import { useWide } from '../../lib/useWide';
import { C, PIXEL } from '../../lib/theme';
import { FadeUp } from '../anim';
import { Icon, IconName } from '../Icon';
import { CheckerPiece, ChessPiece } from '../board/Pieces';
import { PixelText } from '../ui';

export function GamesTab() {
  const nav = useNav();
  const { wide } = useWide();
  const { state } = useProgress();
  const r = state.ratings;
  const card = (key: string, bg: string, icon: React.ReactNode, title: string, sub: string, path: string, dark = true) => (
    <Pressable key={key} onPress={() => (play('tap'), nav.push(path))} style={({ pressed }) => [st.card, wide && st.wide, { backgroundColor: bg }, pressed && st.pressed]}>
      <View style={[st.icon, wide && { width: 90, transform: [{ scale: 1.9 }] }]}>{icon}</View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[st.title, { color: dark ? C.bg : '#fff' }, wide && { fontSize: 16, lineHeight: 26 }]}>{title}</Text>
        <Text style={[st.sub, { color: dark ? C.bg : '#fff' }, wide && { fontSize: 16 }]}>{sub}</Text>
      </View>
      <Text style={[st.title, { color: dark ? C.bg : '#fff' }]}>›</Text>
    </Pressable>
  );
  const small = (key: string, bg: string, icon: IconName, title: string, path: string) => (
    <Pressable key={key} onPress={() => (play('tap'), nav.push(path))} style={({ pressed }) => [st.card, st.half, { backgroundColor: bg }, pressed && st.pressed]}>
      <Icon name={icon} size={30} />
      <Text style={[st.title, { color: C.bg, fontSize: 9 }]}>{title}</Text>
    </Pressable>
  );
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 20 }}>
      <PixelText size={13} style={{ marginTop: 8 }}>{t('tab.games').toUpperCase()}</PixelText>
      <FadeUp style={wide ? st.two : { gap: 12 }}>
        {!YANDEX && card('online', C.good, <Icon name="swords" size={40} />, t('home.online'), t('gm.onlineSub'), '/online/chess')}
        {card('chess', '#e8e6c9', <ChessPiece piece="N" size={44} />, t('b.chess'), t('gm.botSub', { r: r.chess, rank: rankOf(r.chess) }), '/chess')}
        {card('checkers', '#4dc3ff', <CheckerPiece piece="W" size={40} />, t('b.checkers'), t('gm.botSub', { r: r.checkers, rank: rankOf(r.checkers) }), '/checkers')}
        {card('puzzles', C.warn, <Icon name="target" size={40} />, t('b.puzzles'), t('gm.puzzlesSub', { r: r.puzzles }), '/chess?mode=puzzles')}
        {(wide || YANDEX) && card('iq', '#b48cff', <Icon name="brain" size={48} />, t('home.iq'), t('home.iqSub'), '/iq')}
        {!YANDEX && <View style={{ flexDirection: 'row', gap: 12, width: '100%' }}>
          {small('friends', '#ff8a3d', 'star', t('home.friends'), '/friends')}
          {!wide && small('iq', '#b48cff', 'brain', t('home.iq'), '/iq')}
        </View>}
      </FadeUp>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderWidth: 3, borderColor: '#0b0c18', borderBottomWidth: 6 },
  two: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  wide: { width: '48%', flexGrow: 1, minHeight: 330, padding: 30, gap: 26 },
  half: { flex: 1, flexDirection: 'column', alignItems: 'flex-start', gap: 10 },
  pressed: { transform: [{ scale: 0.98 }], borderBottomWidth: 3, marginTop: 3 },
  icon: { width: 48, alignItems: 'center' },
  title: { fontFamily: PIXEL, fontSize: 11, lineHeight: 16 },
  sub: { fontSize: 13 },
});
