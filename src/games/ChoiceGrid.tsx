import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '../lib/theme';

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
  return (
    <View style={styles.grid}>
      {options.map((o, i) => (
        <Pressable
          key={`${o}-${i}`}
          onPress={() => onPick(o, i)}
          style={({ pressed }) => [
            styles.opt,
            pressed && { backgroundColor: C.cardHi },
            flash?.i === i && { backgroundColor: flash.ok ? C.good : C.bad, borderColor: 'transparent' },
          ]}
        >
          {renderLabel ? renderLabel(o) : <Text style={styles.txt}>{o}</Text>}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  opt: {
    width: '48.5%',
    height: 84,
    backgroundColor: C.card,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txt: { color: C.text, fontSize: 30, fontWeight: '800' },
});
