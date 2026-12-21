import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PopIn } from '../components/anim';
import { Avatar } from '../components/Avatar';
import { GameList } from '../components/GameList';
import { Card, PixelText, Screen, TopBar } from '../components/ui';
import { t, tx } from '../lib/i18n';
import { useNav } from '../lib/nav';
import { playerCard, PlayerCard } from '../lib/online/client';
import { rankOf } from '../lib/progress';
import { C } from '../lib/theme';

/** Another player's public card (from the leaderboard or a past game) */
export default function PlayerScreen() {
  const nav = useNav();
  const id = String(nav.params.id ?? '');
  const [card, setCard] = useState<PlayerCard | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    playerCard(id)
      .then(setCard)
      .catch((e) => setErr(tx(e?.message ?? 'Нет связи с сервером')));
  }, [id]);
  const p = card?.profile;
  return (
    <Screen>
      <TopBar title={t('pf.player')} onBack={nav.back} />
      {!card && !err && <ActivityIndicator color={C.sub} style={{ marginTop: 40 }} />}
      {!!err && <Text style={[st.sub, { textAlign: 'center', marginTop: 40 }]}>{err}</Text>}
      {p && card && (
        <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 40 }}>
          <PopIn>
            <Card style={{ alignItems: 'center', gap: 10 }}>
              <Avatar value={p.avatar} size={96} ring={C.warn} />
              <PixelText size={14}>{p.nick}</PixelText>
              <Text style={st.sub}>{t('pf.record')}: {p.wins} / {p.losses} / {p.draws}</Text>
            </Card>
          </PopIn>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {(['chess', 'checkers'] as const).map((k) => (
              <Card key={k} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                <PixelText size={16} color={C.warn}>{p[k]}</PixelText>
                <Text style={st.sub}>{k === 'chess' ? t('b.chess') : t('b.checkers')}</Text>
                <Text style={st.small}>{rankOf(p[k])} · {t('pf.gamesN', { n: k === 'chess' ? p.chess_games : p.checkers_games })}</Text>
              </Card>
            ))}
          </View>
          <PixelText size={10}>{t('pf.games')}</PixelText>
          <Card>
            <GameList card={card} onOpen={(o) => nav.replace(`/player?id=${o}`)} />
          </Card>
        </ScrollView>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  sub: { color: C.sub, fontSize: 13 },
  small: { color: C.sub, fontSize: 11 },
});
