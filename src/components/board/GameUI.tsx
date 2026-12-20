import { Icon } from '../Icon';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RateResult, rankOf } from '../../lib/progress';
import { C, PIXEL } from '../../lib/theme';
import { Button, PixelText } from '../ui';

export function PlayerRow({ name, sub, active, color }: { name: string; sub?: string; active?: boolean; color: string }) {
  return (
    <View style={[st.row, active && { borderColor: C.warn }]}>
      <View style={[st.chip, { backgroundColor: color }]} />
      <View style={{ flex: 1 }}>
        <PixelText size={10}>{name}</PixelText>
        {!!sub && <Text style={st.sub}>{sub}</Text>}
      </View>
      {active && <PixelText size={8} color={C.warn}>ХОДИТ</PixelText>}
    </View>
  );
}

export function ResultOverlay({
  title,
  reason,
  win,
  rated,
  onAgain,
  onMenu,
  againLabel = 'Ещё партия',
}: {
  title: string;
  reason: string;
  win: boolean | null;
  rated?: RateResult | null;
  onAgain: () => void;
  onMenu: () => void;
  againLabel?: string;
}) {
  return (
    <View style={st.overlay}>
      <View style={st.box}>
        <Icon name={win === true ? 'trophy' : win === false ? 'heartEmpty' : 'scales'} size={56} outline={win !== false} />
        <Text style={[st.title, { color: win === true ? C.good : win === false ? C.bad : C.warn }]}>{title}</Text>
        <Text style={st.reason}>{reason}</Text>
        {rated && (
          <View style={st.rating}>
            <PixelText size={9} color={C.sub}>РЕЙТИНГ</PixelText>
            <PixelText size={16}>
              {rated.before} → {rated.after}
            </PixelText>
            <PixelText size={11} color={rated.delta >= 0 ? C.good : C.bad}>
              {rated.delta >= 0 ? '+' : ''}
              {rated.delta}
            </PixelText>
            <Text style={st.sub}>{rankOf(rated.after)} · +{rated.xp} XP</Text>
            {rated.levelUp && <PixelText size={10} color={C.warn} style={{ marginTop: 6 }}>НОВЫЙ УРОВЕНЬ!</PixelText>}
          </View>
        )}
        <View style={{ gap: 10, alignSelf: 'stretch', marginTop: 14 }}>
          <Button title={againLabel} color={C.good} onPress={onAgain} />
          <Button title="В меню" variant="ghost" onPress={onMenu} />
        </View>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 3, borderColor: C.border, backgroundColor: C.card, paddingVertical: 8, paddingHorizontal: 10 },
  chip: { width: 18, height: 18, borderWidth: 3, borderColor: C.bg },
  sub: { color: C.sub, fontSize: 12, marginTop: 2 },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(11,12,24,0.82)', alignItems: 'center', justifyContent: 'center', padding: 24, zIndex: 10 },
  box: { backgroundColor: C.card, borderWidth: 4, borderColor: C.text, padding: 20, alignItems: 'center', width: '100%', maxWidth: 380 },
  big: { fontFamily: PIXEL, fontSize: 34, color: C.warn, marginBottom: 8 },
  title: { fontFamily: PIXEL, fontSize: 18, textAlign: 'center', lineHeight: 28 },
  reason: { color: C.sub, fontSize: 15, marginTop: 6, textAlign: 'center' },
  rating: { alignItems: 'center', gap: 6, marginTop: 14, borderTopWidth: 3, borderTopColor: C.border, paddingTop: 12, alignSelf: 'stretch' },
});

/** Board size that fits the screen */
export const boardSize = (w: number) => Math.min(w - 48, 440);
