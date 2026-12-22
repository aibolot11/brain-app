import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '../lib/theme';
import { useKeys } from '../lib/useKeys';

export function ChoiceGrid({
  options,
  onPick,
  flash,
  renderLabel,
}: {
  options: (string | number)[];
  onPick: (v: string | number, i: number) => void;
  flash?: { i: number; ok: boolean } | null;
  renderLabel?: (v: string | number) => React.ReactNode;
}) {
  useKeys((k) => {
    const i = Number(k) - 1;
    if (!(i in options)) return false;
    onPick(options[i], i);
    return true;
  });
  return (
    <View style={styles.grid}>
      {options.map((o, i) => (
        <Bounce key={`${o}-${i}`} flash={flash?.i === i ? flash : null}>
          <Pressable
            onPress={() => onPick(o, i)}
            style={({ pressed }) => [
              styles.opt,
              pressed && { backgroundColor: C.cardHi, transform: [{ scale: 0.96 }] },
              flash?.i === i && { backgroundColor: flash.ok ? C.good : C.bad, borderColor: 'transparent' },
            ]}
          >
            {renderLabel ? renderLabel(o) : <Text style={styles.txt}>{o}</Text>}
          </Pressable>
        </Bounce>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  opt: {
    width: '100%',
    height: 84,
    backgroundColor: C.card,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txt: { color: C.text, fontSize: 30, fontWeight: '800' },
});

/** Right answer: a quick bounce; wrong answer: a shake */
function Bounce({ flash, children }: { flash: { ok: boolean } | null; children: React.ReactNode }) {
  const x = useRef(new Animated.Value(0)).current;
  const sc = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!flash) return;
    if (flash.ok)
      Animated.sequence([
        Animated.timing(sc, { toValue: 1.08, duration: 90, useNativeDriver: true }),
        Animated.spring(sc, { toValue: 1, friction: 4, useNativeDriver: true }),
      ]).start();
    else
      Animated.sequence([10, -10, 7, -7, 0].map((v) => Animated.timing(x, { toValue: v, duration: 45, useNativeDriver: true }))).start();
  }, [flash]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Animated.View style={{ width: '48.5%', transform: [{ translateX: x }, { scale: sc }] }}>{children}</Animated.View>;
}
