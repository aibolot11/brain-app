import { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Card, PixelText, Screen, TopBar } from '../components/ui';
import { CheckerPiece, ChessPiece } from '../components/board/Pieces';
import { Icon } from '../components/Icon';
import { t } from '../lib/i18n';
import { useNav } from '../lib/nav';
import { APP_LINK } from '../lib/online/client';
import { play } from '../lib/sound';
import { TIME_CONTROLS } from '../lib/useClock';
import { C } from '../lib/theme';

/** Play with friends: make an invite link, or enter a friend's code */
export default function Friends() {
  const nav = useNav();
  const [kind, setKind] = useState<'chess' | 'checkers'>('chess');
  const [tci, setTci] = useState(3);
  const [code, setCode] = useState('');
  const tc = TIME_CONTROLS[tci].tc?.min ?? 0;

  const invite = () => {
    play('tap');
    nav.push(`/online/${kind}?invite=1&tc=${tc}`);
  };
  const join = () => {
    play('tap');
    nav.push(`/online/chess?join=${code}`);
  };
  const shareApp = () => {
    play('tap');
    Share.share({ message: t('fr.appMsg', { link: APP_LINK }) }).catch(() => {});
  };

  return (
    <Screen>
      <TopBar title={t('fr.title')} onBack={nav.back} />
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 32 }}>
        <Card style={{ gap: 12 }}>
          <View style={st.row}>
            <Icon name="swords" size={22} />
            <PixelText size={11}>{t('fr.invite')}</PixelText>
          </View>
          <Text style={st.sub}>{t('fr.inviteNote')}</Text>

          <View style={st.seg}>
            {(['chess', 'checkers'] as const).map((k) => (
              <Pressable
                key={k}
                onPress={() => {
                  play('select');
                  setKind(k);
                }}
                style={[st.kind, kind === k && st.on]}
              >
                {k === 'chess' ? <ChessPiece piece="N" size={30} /> : <CheckerPiece piece="W" size={30} />}
                <PixelText size={8} color={kind === k ? C.bg : C.text}>{k === 'chess' ? t('b.chess') : t('b.checkers')}</PixelText>
              </Pressable>
            ))}
          </View>

          <View style={st.seg}>
            {TIME_CONTROLS.map((o, i) => (
              <Pressable
                key={i}
                onPress={() => {
                  play('select');
                  setTci(i);
                }}
                style={[st.chip, tci === i && st.on]}
              >
                <Text style={[st.chipTxt, tci === i && { color: C.bg }]}>{o.label}</Text>
              </Pressable>
            ))}
          </View>
          <Button title={t('fr.create')} color={C.good} onPress={invite} />
        </Card>

        <Card style={{ gap: 12 }}>
          <PixelText size={10}>{t('fr.haveCode')}</PixelText>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TextInput
              value={code}
              onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
              placeholder={t('on.codePh')}
              placeholderTextColor={C.sub}
              keyboardType="number-pad"
              style={st.input}
            />
            <Button title={t('on.join')} disabled={code.length !== 6} onPress={join} style={{ width: 120 }} />
          </View>
        </Card>

        <Pressable onPress={shareApp} style={({ pressed }) => [st.app, pressed && { opacity: 0.8 }]}>
          <Icon name="star" size={26} />
          <View style={{ flex: 1, gap: 4 }}>
            <PixelText size={10}>{t('fr.app')}</PixelText>
            <Text style={st.sub}>{APP_LINK.replace('https://', '')}</Text>
          </View>
          <PixelText size={14} color={C.good}>▸</PixelText>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sub: { color: C.sub, fontSize: 14, lineHeight: 20 },
  seg: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  kind: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 10, borderWidth: 3, borderColor: C.border, backgroundColor: C.bg },
  chip: { flexGrow: 1, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 8, borderWidth: 3, borderColor: C.border, backgroundColor: C.bg },
  chipTxt: { color: C.text, fontSize: 14, fontWeight: '700' },
  on: { backgroundColor: C.good, borderColor: C.good },
  input: { flex: 1, minWidth: 0, color: C.text, fontSize: 20, letterSpacing: 4, paddingHorizontal: 14, borderWidth: 3, borderColor: C.border, backgroundColor: C.bg },
  app: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderWidth: 3, borderColor: C.border, backgroundColor: C.card },
});
