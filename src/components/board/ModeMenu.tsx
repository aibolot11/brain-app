import { YANDEX } from '../../lib/platform';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BOTS } from '../../lib/bots';
import { play } from '../../lib/sound';
import { C, PIXEL } from '../../lib/theme';
import { TC, TIME_CONTROLS } from '../../lib/useClock';
import { FadeUp } from '../anim';
import { Button, PixelText, Screen, TopBar } from '../ui';
import { t } from '../../lib/i18n';

type Side = 'w' | 'b';
type Tile = { key: string; label: string; icon: React.ReactNode; color: string; onPress?: () => void; live?: boolean };

/**
 * Compact one-screen menu for chess and checkers: rating strip, time chips, four mode tiles,
 * and the settings of the chosen mode above one big PLAY button.
 */
export function ModeMenu({
  title,
  rating,
  rank,
  rec,
  defaultTc,
  piece,
  fourth,
  note,
  onBack,
  onBot,
  onFriend,
  onOnline,
}: {
  title: string;
  rating: number;
  rank: string;
  rec: { w: number; l: number; d: number };
  defaultTc: number;
  /** draws a piece of the game: side w/b, kind k (king) or n (knight) */
  piece: (side: Side, kind: 'k' | 'n', size: number) => React.ReactNode;
  fourth: { label: string; icon: React.ReactNode; color: string; onPress: () => void };
  note?: string;
  onBack: () => void;
  onBot: (level: 1 | 2 | 3, you: Side, tc: TC | null) => void;
  onFriend: (tc: TC | null) => void;
  onOnline: () => void;
}) {
  const [tci, setTci] = useState(defaultTc);
  const [mode, setMode] = useState<'bot' | 'friend'>('bot');
  const [level, setLevel] = useState<1 | 2 | 3>(2);
  const [you, setYou] = useState<Side>('w');
  const tc = TIME_CONTROLS[tci].tc;
  const select = (f: () => void) => () => {
    play('select');
    f();
  };

  const tiles: Tile[] = [
    { key: 'bot', label: t('b.computer'), color: C.warn, icon: piece('w', 'k', 38) },
    {
      key: 'friend',
      label: t('b.together'),
      color: '#6bc5ff',
      icon: (
        <View style={{ flexDirection: 'row' }}>
          {piece('w', 'k', 30)}
          {piece('b', 'k', 30)}
        </View>
      ),
    },
    ...(YANDEX ? [] : [{ key: 'online', label: t('b.online'), color: C.good, icon: piece('w', 'n', 38), onPress: onOnline, live: true }]),
    { key: 'fourth', label: fourth.label, color: fourth.color, icon: fourth.icon, onPress: fourth.onPress },
  ];

  return (
    <Screen>
      <TopBar title={title} onBack={onBack} />
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }} showsVerticalScrollIndicator={false}>
        <FadeUp>
          <View style={s.rate}>
            <View>
              <PixelText size={7} color={C.sub}>{t('c.rating')}</PixelText>
              <PixelText size={20} color={C.warn} style={{ marginTop: 6 }}>{rating}</PixelText>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <PixelText size={8}>{rank.toUpperCase()}</PixelText>
              <Text style={s.rec}>
                {t('b.record', rec)}
              </Text>
            </View>
          </View>
        </FadeUp>

        <FadeUp delay={60}>
          <PixelText size={8} color={C.sub} style={s.h}>{t('c.time')}</PixelText>
          <View style={s.chips}>
            {TIME_CONTROLS.map((o, i) => {
              const on = tci === i;
              const [main, unit] = o.tc ? o.label.split(' ') : ['∞'];
              return (
                <Pressable key={i} onPress={select(() => setTci(i))} style={[s.chip, on && s.chipOn]}>
                  <Text style={[s.chipTxt, on && { color: C.bg }]}>{main}</Text>
                  {unit ? <Text style={[s.chipUnit, on && { color: C.bg }]}>{unit}</Text> : null}
                </Pressable>
              );
            })}
          </View>
        </FadeUp>

        <FadeUp delay={120} style={s.grid}>
          {tiles.map((tile) => {
            const on = tile.key === mode;
            return (
              <Pressable
                key={tile.key}
                onPress={tile.onPress ? () => (play('tap'), tile.onPress!()) : select(() => setMode(tile.key as 'bot' | 'friend'))}
                style={({ pressed }) => [s.tile, { borderBottomColor: tile.color }, on && { borderColor: tile.color, backgroundColor: C.cardHi }, pressed && { transform: [{ scale: 0.96 }] }]}
              >
                {tile.icon}
                <PixelText size={8}>{tile.label}</PixelText>
                {tile.live && <View style={s.live} />}
              </Pressable>
            );
          })}
        </FadeUp>

        <FadeUp delay={180}>
          {mode === 'bot' ? (
            <>
              <PixelText size={8} color={C.sub} style={s.h}>{t('b.levelColor')}</PixelText>
              <View style={s.chips}>
                {BOTS.map((b) => (
                  <Pressable key={b.level} onPress={select(() => setLevel(b.level))} style={[s.chip, s.chipTall, level === b.level && s.chipOn]}>
                    <Text style={[s.chipTxt, level === b.level && { color: C.bg }]}>{b.rating}</Text>
                    <Text style={[s.chipUnit, level === b.level && { color: C.bg }]}>{b.name.toLowerCase()}</Text>
                  </Pressable>
                ))}
                {(['w', 'b'] as const).map((c) => (
                  <Pressable key={c} onPress={select(() => setYou(c))} style={[s.side, you === c && s.chipOn]}>
                    {piece(c, 'k', 26)}
                  </Pressable>
                ))}
              </View>
            </>
          ) : (
            <Text style={s.hint}>{t('b.togetherHint')}</Text>
          )}
          {note ? <Text style={s.hint}>{note}</Text> : null}
          <Button
            title={t('c.play')}
            color={C.good}
            style={{ marginTop: 16 }}
            onPress={() => (mode === 'bot' ? onBot(level, you, tc) : onFriend(tc))}
          />
        </FadeUp>
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  rate: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: C.card, borderWidth: 3, borderColor: C.border, paddingVertical: 12, paddingHorizontal: 14 },
  rec: { color: C.sub, fontSize: 12, marginTop: 6 },
  h: { marginTop: 16, marginBottom: 8 },
  chips: { flexDirection: 'row', gap: 6 },
  chip: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 3, borderColor: C.border },
  chipTall: { flex: 1.3, paddingHorizontal: 2 },
  chipOn: { backgroundColor: C.warn, borderColor: C.warn },
  chipTxt: { fontFamily: PIXEL, fontSize: 10, color: C.text },
  chipUnit: { fontFamily: PIXEL, fontSize: 6, color: C.sub, marginTop: 4 },
  side: { width: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 3, borderColor: C.border },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 },
  tile: { width: '48%', flexGrow: 1, height: 96, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.card, borderWidth: 3, borderColor: C.border, borderBottomWidth: 6 },
  live: { position: 'absolute', top: 8, right: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: C.good },
  hint: { color: C.sub, fontSize: 13, lineHeight: 18, marginTop: 14 },
});
