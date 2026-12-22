// Bottom tab bar: Home · Trainers · Games · Rating · Profile
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { t } from '../../lib/i18n';
import { play } from '../../lib/sound';
import { C } from '../../lib/theme';
import { YANDEX } from '../../lib/platform';
import { Icon, IconName } from '../Icon';

export type Tab = 'home' | 'trainers' | 'games' | 'rating' | 'profile';
const ALL: { id: Tab; icon: IconName }[] = [
  { id: 'home', icon: 'house' },
  { id: 'trainers', icon: 'grid' },
  { id: 'games', icon: 'swords' },
  { id: 'rating', icon: 'trophy' },
  { id: 'profile', icon: 'brain' },
];
/** The rating table is online only, so Yandex Games does not have it */
export const TABS = ALL.filter((x) => !(YANDEX && x.id === 'rating'));

export function TabBar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <View style={st.bar}>
      {TABS.map((x) => {
        const on = x.id === tab;
        return (
          <Pressable
            key={x.id}
            onPress={() => {
              if (!on) play('select');
              onChange(x.id);
            }}
            style={st.item}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t(`tab.${x.id}`)}
            hitSlop={4}
          >
            <View style={[{ opacity: on ? 1 : 0.55 }, on && { transform: [{ scale: 1.12 }] }]}>
              <Icon name={x.icon} size={22} />
            </View>
            <Text style={[st.txt, on && { color: C.warn, fontWeight: '800' }]} numberOfLines={1}>
              {t(`tab.${x.id}`)}
            </Text>
            {on && <View style={st.dot} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: 3, borderTopColor: C.border, backgroundColor: '#151933', paddingTop: 7, paddingBottom: 4, marginHorizontal: -20 },
  item: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 2 },
  txt: { color: C.sub, fontSize: 10 },
  dot: { position: 'absolute', top: -10, width: 18, height: 3, backgroundColor: C.warn },
});
