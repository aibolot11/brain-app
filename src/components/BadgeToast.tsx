// On the main screen: tells about a newly earned badge and gives its gems, one badge at a time.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import type { Badge } from '../lib/badges';
import { t } from '../lib/i18n';
import { GEMS, useProgress } from '../lib/progress';
import { play } from '../lib/sound';
import { C, PIXEL } from '../lib/theme';
import { useBadges } from '../lib/useBadges';
import { Icon } from './Icon';

export function BadgeWatcher() {
  const list = useBadges();
  const { state, earnBadges } = useProgress();
  const [show, setShow] = useState<Badge | null>(null);
  const got = list.filter((b) => b.have >= b.need);
  const fresh = state.badges ? got.find((b) => !state.badges!.includes(b.id)) : undefined;
  useEffect(() => {
    // the first time: what was earned before is simply noted
    if (!state.badges) return earnBadges(got.map((b) => b.id), 0);
    if (!fresh || show) return;
    const id = setTimeout(() => {
      play('levelup');
      setShow(fresh);
      earnBadges([fresh.id], GEMS.badge);
    }, 900);
    return () => clearTimeout(id);
  }, [fresh?.id, show, !state.badges]); // eslint-disable-line react-hooks/exhaustive-deps
  return show ? <Toast key={show.id} badge={show} onDone={() => setShow(null)} /> : null;
}

function Toast({ badge, onDone }: { badge: Badge; onDone: () => void }) {
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.spring(y, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }),
      Animated.delay(2400),
      Animated.timing(y, { toValue: 0, duration: 260, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(() => onDone());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Animated.View pointerEvents="none" style={[st.box, { transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [-180, 0] }) }] }]}>
      <Icon name={badge.icon} size={40} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={st.big}>{t('fx.badge')}</Text>
        <Text style={st.name}>{t(badge.title)}</Text>
        <Text style={st.sub}>{t(badge.desc)}</Text>
      </View>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  box: { position: 'absolute', top: 100, left: 12, right: 12, maxWidth: 480, alignSelf: 'center', marginHorizontal: 'auto', flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.card, borderWidth: 4, borderColor: C.warn, padding: 14, zIndex: 65 },
  big: { fontFamily: PIXEL, fontSize: 9, color: C.warn, lineHeight: 15 },
  name: { color: C.text, fontSize: 17, fontWeight: '800' },
  sub: { color: C.sub, fontSize: 13 },
});
