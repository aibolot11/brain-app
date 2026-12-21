import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '../../lib/theme';
import { PopIn, SlideIn } from '../anim';
import { useBoardTheme } from '../../lib/boardTheme';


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
  const th = useBoardTheme();
  const LIGHT = th.light, DARK = th.dark;
  const cell = size / 8;
  // the last move's piece slides from its start square (display coordinates respect flipping)
  const to = last.length > 1 ? last[last.length - 1] : -1;
  const from = last.length > 1 ? last[0] : -1;
  const disp = (i: number) => (flipped ? 63 - i : i);
  const dx = to >= 0 ? ((disp(from) & 7) - (disp(to) & 7)) * cell : 0;
  const dy = to >= 0 ? ((disp(from) >> 3) - (disp(to) >> 3)) * cell : 0;
  return (
    <View style={[st.frame, { width: size + 8, height: size + 8, borderColor: th.frame }]}>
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
              style={{ width: cell, height: cell, backgroundColor: isDark ? DARK : LIGHT, alignItems: 'center', justifyContent: 'center', zIndex: i === to ? 3 : selected === i ? 2 : 1 }}
            >
              {last.includes(i) && <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,51,0.45)' }]} />}
              {hint.includes(i) && <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(60,160,255,0.55)' }]} />}
              {danger === i && <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,77,109,0.75)' }]} />}
              {selected === i && <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,51,0.55)' }]} />}
              {piece && i === to ? (
                <SlideIn key={last.join(',')} dx={dx} dy={dy}>
                  {piece}
                </SlideIn>
              ) : piece && selected === i ? (
                <PopIn from={0.85}>{piece}</PopIn>
              ) : (
                piece
              )}
              {target &&
                (piece ? (
                  <View style={[StyleSheet.absoluteFill, { borderWidth: cell * 0.09, borderColor: 'rgba(0,0,0,0.2)', borderRadius: cell }]} />
                ) : (
                  <View style={{ position: 'absolute', width: cell * 0.32, height: cell * 0.32, borderRadius: cell, backgroundColor: 'rgba(0,0,0,0.2)' }} />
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
  frame: { borderWidth: 3, borderColor: '#4b6b35', borderRadius: 4, overflow: 'hidden', alignSelf: 'center', backgroundColor: C.bg },
  coord: { position: 'absolute', fontSize: 10, fontWeight: '700' },
});
