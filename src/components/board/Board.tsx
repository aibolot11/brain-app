import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C, PIXEL } from '../../lib/theme';

export const LIGHT = '#c9d1ff';
export const DARK = '#5a63c4';

type Props = {
  size: number;
  flipped?: boolean;
  renderPiece: (i: number, cell: number) => React.ReactNode;
  onPress: (i: number) => void;
  selected?: number | null;
  targets?: number[];
  last?: number[];
  danger?: number | null;
  hint?: number[];
  coords?: boolean;
};

function BoardBase({ size, flipped, renderPiece, onPress, selected, targets = [], last = [], danger, hint = [], coords }: Props) {
  const cell = size / 8;
  return (
    <View style={[st.frame, { width: size + 8, height: size + 8 }]}>
      <View style={{ width: size, height: size, flexDirection: 'row', flexWrap: 'wrap' }}>
        {Array.from({ length: 64 }, (_, k) => {
          const i = flipped ? 63 - k : k;
          const r = i >> 3, c = i & 7;
          const isDark = (r + c) % 2 === 1;
          const target = targets.includes(i);
          const piece = renderPiece(i, cell);
          return (
            <Pressable
              key={k}
              onPress={() => onPress(i)}
              style={{ width: cell, height: cell, backgroundColor: isDark ? DARK : LIGHT, alignItems: 'center', justifyContent: 'center' }}
            >
              {last.includes(i) && <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,207,63,0.38)' }]} />}
              {hint.includes(i) && <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(61,220,151,0.55)' }]} />}
              {danger === i && <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,77,109,0.75)' }]} />}
              {selected === i && <View style={[StyleSheet.absoluteFill, { borderWidth: 3, borderColor: C.warn }]} />}
              {piece}
              {target &&
                (piece ? (
                  <View style={[StyleSheet.absoluteFill, { borderWidth: 4, borderColor: 'rgba(61,220,151,0.95)' }]} />
                ) : (
                  <View style={{ position: 'absolute', width: cell * 0.28, height: cell * 0.28, backgroundColor: 'rgba(61,220,151,0.95)' }} />
                ))}
              {coords && (k & 7) === 0 && (
                <Text style={[st.coord, { top: 1, left: 2, color: isDark ? LIGHT : DARK }]}>{8 - r}</Text>
              )}
              {coords && k >> 3 === 7 && (
                <Text style={[st.coord, { bottom: 1, right: 2, color: isDark ? LIGHT : DARK }]}>{'abcdefgh'[c]}</Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export const Board = memo(BoardBase);

const st = StyleSheet.create({
  frame: { borderWidth: 4, borderColor: C.text, alignSelf: 'center', backgroundColor: C.bg },
  coord: { position: 'absolute', fontFamily: PIXEL, fontSize: 6 },
});
