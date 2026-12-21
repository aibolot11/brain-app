// Rating tab: online leaderboard with a podium for the top three, your place always shown below.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAccount } from '../../lib/account';
import { t } from '../../lib/i18n';
import { useNav } from '../../lib/nav';
import { Kind, leaderboard, placeOf, Profile } from '../../lib/online/client';
import { play } from '../../lib/sound';
import { C, PIXEL } from '../../lib/theme';
import { FadeUp, PopIn } from '../anim';
import { Avatar } from '../Avatar';
import { Icon } from '../Icon';
import { Button, PixelText } from '../ui';

export function RatingTab({ focused }: { focused: boolean }) {
  const nav = useNav();
  const acc = useAccount();
  const me = acc.profile;
  const [kind, setKind] = useState<Kind>('chess');
  const [top, setTop] = useState<Profile[] | null>(null);
  const [place, setPlace] = useState<number | null>(null);
  const [err, setErr] = useState(false);

  useEffect(() => {
    if (!focused) return;
    let live = true;
    setErr(false);
    leaderboard(kind, 50)
      .then((r) => live && setTop(r))
      .catch(() => live && (setTop([]), setErr(true)));
    return () => {
      live = false;
    };
  }, [kind, focused]);

  const myRating = me ? (kind === 'chess' ? me.chess : me.checkers) : null;
  const myGames = me ? (kind === 'chess' ? me.chess_games : me.checkers_games) : 0;
  useEffect(() => {
    setPlace(null);
    if (!top || !me || myRating == null) return;
    const i = top.findIndex((p) => p.id === me.id);
    if (i >= 0) setPlace(i + 1);
    else placeOf(kind, myRating).then(setPlace).catch(() => {});
  }, [top, me, myRating, kind]);

  const rating = (p: Profile) => (kind === 'chess' ? p.chess : p.checkers);
  const open = (p: Profile) => (play('tap'), nav.push(p.id === me?.id ? '/profile' : `/player?id=${p.id}`));
  const podium = top?.slice(0, 3) ?? [];
  const rest = top?.slice(3) ?? [];
  // podium order on screen: 2nd, 1st, 3rd
  const order = [podium[1], podium[0], podium[2]];
  const heights = [74, 104, 56];
  const colors = ['#c9d1ff', C.warn, '#ff8a3d'];

  return (
    <View style={{ flex: 1 }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 16 }}>
        <PixelText size={13} style={{ marginTop: 8 }}>{t('tab.rating').toUpperCase()}</PixelText>
        <View style={st.seg}>
          {(['chess', 'checkers'] as const).map((k) => (
            <Pressable key={k} onPress={() => (play('select'), setKind(k), setTop(null))} style={[st.segBtn, kind === k && st.segOn]}>
              <Text style={[st.segTxt, kind === k && { color: C.bg }]}>{(k === 'chess' ? t('b.chess') : t('b.checkers')).toUpperCase()}</Text>
            </Pressable>
          ))}
        </View>

        {top === null && <ActivityIndicator color={C.sub} style={{ marginTop: 30 }} />}
        {top?.length === 0 && <Text style={[st.sub, { textAlign: 'center', marginTop: 20 }]}>{err ? t('on.error') : t('on.topEmpty')}</Text>}

        {!!podium.length && (
          <FadeUp style={st.podium}>
            {order.map((p, i) =>
              p ? (
                <Pressable key={p.id} onPress={() => open(p)} style={st.podCol}>
                  {i === 1 && <Icon name="crown" size={22} />}
                  <Avatar value={p.avatar} size={i === 1 ? 52 : 42} ring={colors[i]} />
                  <Text style={st.podName} numberOfLines={1}>{p.nick}</Text>
                  <PixelText size={8} color={C.sub}>{rating(p)}</PixelText>
                  <PopIn delay={150 + i * 120} style={[st.step, { height: heights[i], backgroundColor: colors[i] }]}>
                    <PixelText size={16} color={C.bg}>{i === 1 ? 1 : i === 0 ? 2 : 3}</PixelText>
                  </PopIn>
                </Pressable>
              ) : (
                <View key={i} style={st.podCol} />
              ),
            )}
          </FadeUp>
        )}

        {!!rest.length && (
          <View style={st.card}>
            {rest.map((p, i) => (
              <Pressable key={p.id} onPress={() => open(p)} style={[st.row, p.id === me?.id && { backgroundColor: C.cardHi }, i === rest.length - 1 && { borderBottomWidth: 0 }]}>
                <PixelText size={9} color={C.sub} style={{ width: 30 }}>{i + 4}</PixelText>
                <Avatar value={p.avatar} size={26} />
                <Text style={st.name} numberOfLines={1}>{p.nick}</Text>
                <PixelText size={10}>{rating(p)}</PixelText>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>

      {me && myGames > 0 ? (
        <Pressable onPress={() => (play('tap'), nav.push('/profile'))} style={st.me}>
          <PixelText size={9} color={C.warn} style={{ width: 30 }}>{place ?? '…'}</PixelText>
          <Avatar value={me.avatar} size={26} />
          <Text style={[st.name, { fontWeight: '800' }]} numberOfLines={1}>{t('rt.you', { nick: me.nick })}</Text>
          <PixelText size={10} color={C.warn}>{myRating}</PixelText>
        </Pressable>
      ) : (
        <View style={[st.me, { flexDirection: 'column', alignItems: 'stretch', gap: 8 }]}>
          <Text style={st.sub}>{t('rt.join')}</Text>
          <Button title={t('home.online')} color={C.good} onPress={() => nav.push(`/online/${kind}`)} />
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  sub: { color: C.sub, fontSize: 13, lineHeight: 19 },
  seg: { flexDirection: 'row', borderWidth: 3, borderColor: C.border },
  segBtn: { flex: 1, paddingVertical: 11, alignItems: 'center', backgroundColor: C.card },
  segOn: { backgroundColor: C.warn },
  segTxt: { fontFamily: PIXEL, fontSize: 8, color: C.text },
  podium: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 8, marginTop: 4 },
  podCol: { flex: 1, alignItems: 'center', gap: 5, maxWidth: 110 },
  podName: { color: C.text, fontSize: 13, fontWeight: '700', maxWidth: 100 },
  step: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#0b0c18' },
  card: { backgroundColor: C.card, borderWidth: 3, borderColor: C.border, paddingHorizontal: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: C.border, marginHorizontal: -12, paddingHorizontal: 12 },
  name: { flex: 1, color: C.text, fontSize: 15 },
  me: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.cardHi, borderWidth: 3, borderColor: C.warn, padding: 12, marginBottom: 10 },
});
