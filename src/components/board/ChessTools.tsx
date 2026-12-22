// Shared chess helpers for the game screens: move list, tool buttons, review arrows.
import { ReactNode, useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { C, PIXEL } from '../../lib/theme';
import { play } from '../../lib/sound';
import { Icon, IconName } from '../Icon';

/** "1. e4 e5 2. Nf3 …" — tap a move to see the board after it */
export function MoveList({ sans, at, onPick, tall }: { sans: string[]; at: number; tall?: boolean; onPick: (ply: number) => void }) {
  const ref = useRef<any>(null);
  useEffect(() => {
    if (at === sans.length) ref.current?.scrollToEnd({ animated: true });
  }, [sans.length, at]);
  if (!sans.length && !tall) return null;
  const items: ReactNode[] = [];
  sans.forEach((s, i) => {
    if (i % 2 === 0) items.push(<Text key={`n${i}`} style={st.num}>{i / 2 + 1}.</Text>);
    const on = at === i + 1;
    items.push(
      <Pressable key={i} onPress={() => (play('tap'), onPick(i + 1))} style={[st.mv, on && st.mvOn]} hitSlop={4}>
        <Text style={[st.mvTxt, on && { color: C.bg }]}>{s}</Text>
      </Pressable>,
    );
  });
  // on a computer: a column with one full move per line
  if (tall)
    return (
      <ScrollView ref={ref} style={[st.list, { flexShrink: 1, flexGrow: 100 }]} contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 8 }}>
        {sans.map((_, i) =>
          i % 2 ? null : (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 2 }}>
              <View style={{ width: 44 }}>{items[(i / 2) * 3]}</View>
              <View style={{ flex: 1, alignItems: 'flex-start' }}>{items[(i / 2) * 3 + 1]}</View>
              <View style={{ flex: 1, alignItems: 'flex-start' }}>{items[(i / 2) * 3 + 2]}</View>
            </View>
          ),
        )}
      </ScrollView>
    );
  return (
    <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} style={st.list} contentContainerStyle={st.listIn}>
      {items}
    </ScrollView>
  );
}

export type Tool = { key: string; label: string; icon?: IconName; glyph?: string; onPress: () => void; disabled?: boolean; on?: boolean };

/** A row of square buttons with a small caption */
export function ToolBar({ tools }: { tools: Tool[] }) {
  return (
    <View style={st.bar}>
      {tools.map((x) => (
        <Pressable
          key={x.key}
          disabled={x.disabled}
          onPress={x.onPress}
          accessibilityLabel={x.label}
          style={({ pressed }) => [st.tool, x.on && { borderColor: C.warn, backgroundColor: C.cardHi }, pressed && { transform: [{ scale: 0.94 }] }, x.disabled && { opacity: 0.35 }]}
        >
          {x.icon ? <Icon name={x.icon} size={20} /> : <Text style={st.glyph}>{x.glyph}</Text>}
          <Text style={st.cap} numberOfLines={1}>{x.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Review arrows: first · back · forward · live */
export function ReviewArrows({ at, total, onGo }: { at: number; total: number; onGo: (ply: number) => void }) {
  const go = (n: number) => {
    const v = Math.max(0, Math.min(total, n));
    if (v !== at) {
      play('tap');
      onGo(v);
    }
  };
  const btn = (g: string, n: number, dis: boolean, key: string) => (
    <Pressable key={key} onPress={() => go(n)} disabled={dis} style={({ pressed }) => [st.arrow, dis && { opacity: 0.3 }, pressed && { backgroundColor: C.cardHi }]} hitSlop={4}>
      <Text style={st.arrowTxt}>{g}</Text>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {btn('|‹', 0, at === 0, 'a')}
      {btn('‹', at - 1, at === 0, 'b')}
      {btn('›', at + 1, at === total, 'c')}
      {btn('›|', total, at === total, 'd')}
    </View>
  );
}

const st = StyleSheet.create({
  list: { flexGrow: 0, borderWidth: 3, borderColor: C.border, backgroundColor: C.card },
  listIn: { alignItems: 'center', paddingHorizontal: 8, paddingVertical: 6, gap: 2 },
  num: { color: C.sub, fontSize: 13, marginLeft: 6, marginRight: 2 },
  mv: { paddingHorizontal: 6, paddingVertical: 3 },
  mvOn: { backgroundColor: C.warn },
  mvTxt: { color: C.text, fontSize: 14, fontWeight: '700' },
  bar: { flexDirection: 'row', gap: 6 },
  tool: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 7, borderWidth: 3, borderColor: C.border, backgroundColor: C.card, minHeight: 54 },
  glyph: { color: C.text, fontSize: 20, lineHeight: 22, fontWeight: '700' },
  cap: { color: C.sub, fontSize: 10 },
  arrow: { flex: 1, alignItems: 'center', paddingVertical: 8, borderWidth: 3, borderColor: C.border, backgroundColor: C.card },
  arrowTxt: { color: C.text, fontFamily: PIXEL, fontSize: 11 },
});
