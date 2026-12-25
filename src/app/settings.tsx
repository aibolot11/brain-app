import { Icon, IconName } from '../components/Icon';
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Card, Screen } from '../components/ui';
import { APP_VERSION, GAMES } from '../lib/games';
import { tapLight } from '../lib/haptics';
import { play } from '../lib/sound';
import { canVibrate } from '../lib/vibe';
import { useNav } from '../lib/nav';
import { useProgress } from '../lib/progress';
import { setSetting, useSettings } from '../lib/settings';
import { BOARD_THEMES, boardTheme, ownsTheme } from '../lib/boardTheme';
import { inSeason } from '../lib/season';
import { YANDEX } from '../lib/platform';
import { C, PIXEL } from '../lib/theme';
import { LANGS, setLang, t, tx } from '../lib/i18n';
import { confirmAsk, notify } from '../lib/confirm';
import { deleteOnlineAccount, privacyLink } from '../lib/online/client';

export default function Settings() {
  const nav = useNav();
  const s = useSettings();
  const { reset, state: progress } = useProgress();
  const ny = inSeason();
  const native = Platform.OS !== 'web';

  const confirmReset = () => {
    const msg = t('set.resetMsg');
    if (YANDEX) return void confirmAsk(t('set.resetTitle'), msg, t('set.resetOk')).then((ok) => ok && reset());
    if (Platform.OS === 'web') {
      // eslint-disable-next-line no-alert
      if (globalThis.confirm?.(msg)) reset();
    } else {
      Alert.alert(t('set.resetTitle'), msg, [
        { text: t('c.cancel'), style: 'cancel' },
        { text: t('set.resetOk'), style: 'destructive', onPress: reset },
      ]);
    }
  };

  const deleteAccount = async () => {
    if (!(await confirmAsk(t('set.delAcc'), t('set.delAccMsg'), t('set.delAccOk')))) return;
    try {
      await deleteOnlineAccount();
      notify(t('set.delAccDone'));
    } catch (e: any) {
      notify(tx(e?.message ?? 'Нет связи с сервером'));
    }
  };

  return (
    <Screen>
      <View style={st.head}>
        <Pressable onPress={nav.back} style={st.back} hitSlop={10}>
          <Text style={{ color: C.text, fontSize: 20 }}>‹</Text>
        </Pressable>
        <Text style={st.title}>{t('set.title')}</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 32 }}>
        <Card style={{ gap: 4, paddingVertical: 6 }}>
          <Row
            icon="speaker"
            label={t('set.sound')}
            sub={YANDEX ? undefined : t('set.soundSub')}
            value={s.sound}
            onChange={(v) => {
              setSetting('sound', v);
              if (v) tapLight();
            }}
          />
          <View style={st.sep} />
          <Row icon="music" label={t('set.music')} sub={t('set.musicSub')} value={s.music} onChange={(v) => setSetting('music', v)} />
          {ny && (
            <>
              <View style={st.sep} />
              <Row icon="tree" label={t('ny.setting')} sub={t('ny.settingSub')} value={s.ny !== false} onChange={(v) => setSetting('ny', v)} />
            </>
          )}
          {canVibrate && (
            <>
              <View style={st.sep} />
              <Row icon="phone" label={t('set.haptics')} value={s.haptics} onChange={(v) => {
                setSetting('haptics', v);
                if (v) tapLight();
              }} />
            </>
          )}
        </Card>

        <Card style={{ gap: 10 }}>
          <Text style={st.h}>{t('ch.boardTitle')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {BOARD_THEMES.map((b) => {
              const on = boardTheme(s.board).id === b.id;
              const mine = ownsTheme(b, progress.boards);
              return (
                <Pressable
                  key={b.id}
                  accessibilityLabel={b.id}
                  onPress={() => (play('select'), mine ? setSetting('board', b.id) : nav.push('/pets?tab=boards'))}
                  style={{ width: '17.6%', aspectRatio: 1, borderWidth: 3, borderColor: on ? C.warn : C.border, flexDirection: 'row', flexWrap: 'wrap' }}
                >
                  {[0, 1, 2, 3].map((k) => (
                    <View key={k} style={{ width: '50%', height: '50%', backgroundColor: k === 0 || k === 3 ? b.light : b.dark }} />
                  ))}
                  {!mine && (
                    <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(15,18,40,0.55)' }]}>
                      <Icon name="lock" size={18} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </Card>

        <Card style={{ gap: 10 }}>
          <Text style={st.h}>{t('set.language')}</Text>
          <View style={st.langs}>
            {[{ id: null, name: t('set.auto') }, ...LANGS].map((l) => {
              const on = s.lang === l.id || (l.id === null && !s.lang);
              return (
                <Pressable
                  key={l.id ?? 'auto'}
                  onPress={() => {
                    play('select');
                    setLang(l.id);
                  }}
                  style={[st.lang, on && st.langOn, l.id === null && { width: '100%' }]}
                >
                  <Text style={[st.langTxt, on && { color: C.bg }]}>{l.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        <Card style={{ gap: 6 }}>
          <Text style={st.h}>{t('set.about')}</Text>
          <Text style={st.sub}>{t('set.version', { v: APP_VERSION })}</Text>
          {!YANDEX && <Text style={st.sub}>{t('set.aboutText', { n: GAMES.length })}</Text>}
          <Text style={st.small}>{t('set.credits')}</Text>
          {!YANDEX && (
            <Pressable onPress={() => Linking.openURL(privacyLink())} hitSlop={6}>
              <Text style={[st.small, { color: C.sub, textDecorationLine: 'underline', marginTop: 4 }]}>{t('set.privacy')}</Text>
            </Pressable>
          )}
        </Card>

        {!YANDEX && (
          <Pressable onPress={deleteAccount} style={({ pressed }) => [st.danger, pressed && { opacity: 0.7 }]}>
            <Text style={{ color: C.bad, fontSize: 16, fontWeight: '700' }}>{t('set.delAcc')}</Text>
            <Text style={[st.small, { textAlign: 'center' }]}>{t('set.delAccSub')}</Text>
          </Pressable>
        )}

        <Pressable onPress={confirmReset} style={({ pressed }) => [st.danger, pressed && { opacity: 0.7 }]}>
          <Text style={{ color: C.bad, fontSize: 16, fontWeight: '700' }}>{t('set.reset')}</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

function Row({ icon, label, sub, value, onChange }: { icon: IconName; label: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={st.row}>
      <Icon name={icon} size={24} />
      <View style={{ flex: 1 }}>
        <Text style={st.label}>{label}</Text>
        {sub && <Text style={st.small}>{sub}</Text>}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: C.accent, false: C.border }} thumbColor="#fff" />
    </View>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, marginTop: 4 },
  back: { width: 40, height: 40, borderWidth: 3, borderColor: C.border, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  title: { color: C.text, fontSize: 14, fontFamily: PIXEL },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  sep: { height: 1, backgroundColor: C.border },
  label: { color: C.text, fontSize: 17, fontWeight: '700' },
  small: { color: C.sub, fontSize: 13, marginTop: 2 },
  h: { color: C.text, fontSize: 11, fontFamily: PIXEL },
  sub: { color: C.sub, fontSize: 15, lineHeight: 21 },
  danger: { alignSelf: 'center', alignItems: 'center', padding: 14 },
  langs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  lang: { width: '48%', flexGrow: 1, paddingVertical: 11, alignItems: 'center', backgroundColor: C.bg, borderWidth: 3, borderColor: C.border },
  langOn: { backgroundColor: C.warn, borderColor: C.warn },
  langTxt: { color: C.text, fontSize: 15, fontWeight: '600' },
});
