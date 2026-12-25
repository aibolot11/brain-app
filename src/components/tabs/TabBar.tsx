// Bottom tab bar: Home · Trainers · Games · Rating · Profile
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { t } from '../../lib/i18n';
import { play } from '../../lib/sound';
import { C } from '../../lib/theme';
import { useWide } from '../../lib/useWide';
import { YANDEX } from '../../lib/platform';
import { PopIn } from '../anim';
import { Icon, IconName } from '../Icon';
import { PixelText } from '../ui';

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
  const { wide } = useWide();
  return (
    <View style={wide ? st.menu : st.bar}>
      {wide && <PixelText size={16} color={C.warn} style={st.logo}>BRAINUP</PixelText>}
      {TABS.map((x) => {
        const on = x.id === tab;
        return (
          <Pressable
            key={x.id}
            onPress={() => {
              if (!on) play('select');
              onChange(x.id);
            }}
            style={({ pressed }) => (wide ? [st.menuItem, on && st.menuOn, pressed && { opacity: 0.8 }] : st.item)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t(`tab.${x.id}`)}
            hitSlop={4}
          >
            <PopIn key={on ? 'on' : 'off'} from={on ? 0.6 : 1}>
              <View style={[{ opacity: on ? 1 : 0.55 }, on && { transform: [{ scale: 1.12 }] }]}>
                <Icon name={x.icon} size={22} />
              </View>
            </PopIn>
            <Text style={[st.txt, wide && { fontSize: 16 }, on && { color: C.warn, fontWeight: '800' }]} numberOfLines={1}>
              {t(`tab.${x.id}`)}
            </Text>
            {on && !wide && <View style={st.dot} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: 3, borderTopColor: C.border, backgroundColor: '#151933', paddingTop: 7, paddingBottom: 4, marginHorizontal: -20 },
  item: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 2 },
  menu: { width: 210, gap: 8, marginTop: 4, marginBottom: 16, padding: 12, borderWidth: 3, borderColor: C.border, backgroundColor: '#151933' },
  logo: { textAlign: 'center', marginTop: 10, marginBottom: 16 },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 14, borderWidth: 3, borderColor: 'transparent' },
  menuOn: { borderColor: C.border, backgroundColor: C.cardHi },
  txt: { color: C.sub, fontSize: 10 },
  dot: { position: 'absolute', top: -10, width: 18, height: 3, backgroundColor: C.warn },
});
