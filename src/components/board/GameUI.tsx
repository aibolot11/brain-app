import { Icon } from '../Icon';
import { ChessPiece } from './Pieces';
import { Confetti, CountUp, PopIn, Pulse } from '../anim';
import { fmtClock } from '../../lib/useClock';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RateResult, rankOf } from '../../lib/progress';
import { C, PIXEL } from '../../lib/theme';
import { Button, PixelText } from '../ui';
import { useWide } from '../../lib/useWide';
import { t, tx } from '../../lib/i18n';

export function PlayerRow({
  name,
  sub,
  active,
  color,
  clock,
  taken,
  adv,
}: {
  name: string;
  sub?: string;
  active?: boolean;
  color: string;
  clock?: number | null;
  /** chess pieces this player has taken (as piece codes) and the material lead */
  taken?: string[];
  adv?: number;
}) {
  const low = clock != null && clock < 20_000;
  return (
    <View style={[st.row, active && { borderColor: C.warn }]}>
      <View style={[st.chip, { backgroundColor: color }]} />
      <View style={{ flex: 1 }}>
        <PixelText size={10}>{name}</PixelText>
        {!!sub && <Text style={st.sub}>{sub}</Text>}
        {(!!taken?.length || !!adv) && (
          <View style={st.taken}>
            {taken?.map((pc, i) => (
              <View key={i} style={{ marginRight: i < taken.length - 1 && taken[i + 1] === pc ? -7 : 1 }}>
                <ChessPiece piece={pc} size={15} />
              </View>
            ))}
            {!!adv && adv > 0 && <Text style={st.adv}>+{adv}</Text>}
          </View>
        )}
      </View>
      {clock != null ? (
        <Pulse on={!!active && clock < 10_000}>
          <View style={[st.clock, active && { backgroundColor: low ? C.bad : C.text }]}>
            <PixelText size={13} color={active ? (low ? '#fff' : C.bg) : C.sub}>
              {fmtClock(clock)}
            </PixelText>
          </View>
        </Pulse>
      ) : (
        active && <PixelText size={8} color={C.warn}>{t('b.moving')}</PixelText>
      )}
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
  againLabel,
  onReview,
}: {
  title: string;
  reason: string;
  win: boolean | null;
  rated?: RateResult | null;
  onAgain: () => void;
  onMenu: () => void;
  againLabel?: string;
  onReview?: () => void;
}) {
  const { wide } = useWide();
  return (
    <View style={[st.overlay, wide && { left: -2000, right: -2000 }]}>
      {win === true && <Confetti />}
      <PopIn style={st.box} sound="pop" from={0.6}>
        <PopIn delay={250} from={0.2}>
          <Icon name={win === true ? 'trophy' : win === false ? 'heartEmpty' : 'scales'} size={56} outline={win !== false} />
        </PopIn>
        <Text style={[st.title, { color: win === true ? C.good : win === false ? C.bad : C.warn }]}>{title}</Text>
        <Text style={st.reason}>{tx(reason)}</Text>
        {rated && (
          <View style={st.rating}>
            <PixelText size={9} color={C.sub}>{t('c.rating')}</PixelText>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <PixelText size={16}>{rated.before} →</PixelText>
              <CountUp from={rated.before} to={rated.after} delay={500} style={st.rnum} />
            </View>
            <PopIn delay={1300}>
              <PixelText size={11} color={rated.delta >= 0 ? C.good : C.bad}>
                {rated.delta >= 0 ? '+' : ''}
                {rated.delta}
              </PixelText>
            </PopIn>
            <Text style={st.sub}>{rankOf(rated.after)} · +{rated.xp} XP</Text>
            {rated.levelUp && <PixelText size={10} color={C.warn} style={{ marginTop: 6 }}>{t('c.newLevel')}</PixelText>}
          </View>
        )}
        <View style={{ gap: 10, alignSelf: 'stretch', marginTop: 14 }}>
          <Button title={againLabel ?? t('b.anotherGame')} color={C.good} onPress={onAgain} />
          {onReview && <Button title={t('ch.review')} color="#6bc5ff" onPress={onReview} />}
          <Button title={t('c.menu')} variant="ghost" onPress={onMenu} />
        </View>
      </PopIn>
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 3, borderColor: C.border, backgroundColor: C.card, paddingVertical: 8, paddingHorizontal: 10 },
  clock: { paddingHorizontal: 10, paddingVertical: 7, backgroundColor: C.bg, borderWidth: 2, borderColor: C.border, minWidth: 86, alignItems: 'center' },
  rnum: { fontFamily: PIXEL, fontSize: 16, color: C.warn },
  chip: { width: 18, height: 18, borderWidth: 3, borderColor: C.bg },
  sub: { color: C.sub, fontSize: 12, marginTop: 2 },
  taken: { flexDirection: 'row', alignItems: 'center', marginTop: 3, minHeight: 16 },
  adv: { color: C.sub, fontSize: 12, fontWeight: '700', marginLeft: 4 },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(11,12,24,0.82)', alignItems: 'center', justifyContent: 'center', padding: 24, zIndex: 10 },
  box: { backgroundColor: C.card, borderWidth: 4, borderColor: C.text, padding: 20, alignItems: 'center', width: '100%', maxWidth: 380 },
  big: { fontFamily: PIXEL, fontSize: 34, color: C.warn, marginBottom: 8 },
  title: { fontFamily: PIXEL, fontSize: 18, textAlign: 'center', lineHeight: 28 },
  reason: { color: C.sub, fontSize: 15, marginTop: 6, textAlign: 'center' },
  rating: { alignItems: 'center', gap: 6, marginTop: 14, borderTopWidth: 3, borderTopColor: C.border, paddingTop: 12, alignSelf: 'stretch' },
});

/** Board size that fits the screen */
export const boardSize = (w: number) => Math.min(w - 48, 440);
