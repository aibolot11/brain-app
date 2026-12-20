import { Icon, IconName } from '../components/Icon';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Card, Screen } from '../components/ui';
import { APP_VERSION, GAMES } from '../lib/games';
import { tapLight } from '../lib/haptics';
import { useNav } from '../lib/nav';
import { useProgress } from '../lib/progress';
import { setSetting, useSettings } from '../lib/settings';
import { C, PIXEL } from '../lib/theme';

export default function Settings() {
  const nav = useNav();
  const s = useSettings();
  const { reset } = useProgress();
  const native = Platform.OS !== 'web';

  const confirmReset = () => {
    const msg = 'Сбросить весь прогресс? Рекорды, серия и достижения удалятся. Это нельзя отменить.';
    if (Platform.OS === 'web') {
      // eslint-disable-next-line no-alert
      if (globalThis.confirm?.(msg)) reset();
    } else {
      Alert.alert('Сброс', msg, [
        { text: 'Отмена', style: 'cancel' },
        { text: 'Сбросить', style: 'destructive', onPress: reset },
      ]);
    }
  };

  return (
    <Screen>
      <View style={st.head}>
        <Pressable onPress={nav.back} style={st.back} hitSlop={10}>
          <Text style={{ color: C.text, fontSize: 20 }}>‹</Text>
        </Pressable>
        <Text style={st.title}>Настройки</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 32 }}>
        <Card style={{ gap: 4, paddingVertical: 6 }}>
          <Row
            icon="speaker"
            label="Звуки"
            sub="В беззвучном режиме iPhone звуков не будет"
            value={s.sound}
            onChange={(v) => {
              setSetting('sound', v);
              if (v) tapLight();
            }}
          />
          {native && (
            <>
              <View style={st.sep} />
              <Row icon="phone" label="Вибрация" value={s.haptics} onChange={(v) => setSetting('haptics', v)} />
            </>
          )}
        </Card>

        <Card style={{ gap: 6 }}>
          <Text style={st.h}>О приложении</Text>
          <Text style={st.sub}>BrainUp · версия {APP_VERSION}</Text>
          <Text style={st.sub}>{GAMES.length} тренажёров: память, скорость, логика и внимание. Прогресс хранится только на этом устройстве.</Text>
        </Card>

        <Pressable onPress={confirmReset} style={({ pressed }) => [st.danger, pressed && { opacity: 0.7 }]}>
          <Text style={{ color: C.bad, fontSize: 16, fontWeight: '700' }}>Сбросить прогресс</Text>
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
  danger: { alignSelf: 'center', padding: 14 },
});
