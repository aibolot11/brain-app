// "Arrows": five arrows, answer where the middle one points while the others distract (the flanker task).
import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PixelSprite } from '../components/PixelSprite';
import { PopIn } from '../components/anim';
import { GameHeader } from '../components/ui';
import { CATEGORIES } from '../lib/games';
import { t } from '../lib/i18n';
import { tapBad, tapOk } from '../lib/haptics';
import { pick } from '../lib/random';
import { C } from '../lib/theme';
import { useCombo } from '../lib/useCombo';
import { useCountdown } from '../lib/useCountdown';
import { useKeys } from '../lib/useKeys';
import { GameProps } from './types';

const TOTAL = 45;
const DIRS = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'] as const;
type Dir = (typeof DIRS)[number];
const TURN: Record<Dir, string> = { ArrowRight: '0deg', ArrowDown: '90deg', ArrowLeft: '180deg', ArrowUp: '270deg' };
const ROWS = ['.....x....', '.....xx...', '.....xxx..', 'xxxxxxxxx.', 'xxxxxxxxxx', 'xxxxxxxxxx', 'xxxxxxxxx.', '.....xxx..', '.....xx...', '.....x....'];

function Arrow({ dir, size, color }: { dir: Dir; size: number; color: string }) {
  return (
    <View style={{ transform: [{ rotate: TURN[dir] }] }}>
      <PixelSprite rows={ROWS} palette={{ x: color }} size={size} />
    </View>
  );
}

const make = (n: number) => {
  // left and right first, then all four ways
  const pool: readonly Dir[] = n < 8 ? ['ArrowLeft', 'ArrowRight'] : DIRS;
  const mid = pick(pool);
  const r = Math.random();
  const other = pick(pool.filter((d) => d !== mid));
  const around: Dir[] = r < 0.3 ? [mid, mid, mid, mid] : r < 0.8 || n < 15 ? [other, other, other, other] : [pick(pool), pick(pool), pick(pool), pick(pool)];
  return { mid, row: [around[0], around[1], mid, around[2], around[3]] };
};

export default function ArrowsGame({ meta, onFinish, onQuit }: GameProps) {
  const color = CATEGORIES[meta.category].color;
  const ref = useRef(0);
  const [score, setScore] = useState(0);
  const [turn, setTurn] = useState(0);
  const [q, setQ] = useState(() => make(0));
  const [flash, setFlash] = useState<{ d: Dir; ok: boolean } | null>(null);
  const { left, penalize } = useCountdown(TOTAL, () => onFinish(ref.current));
  const combo = useCombo(penalize);

  const choose = (d: Dir) => {
    if (flash) return;
    const ok = d === q.mid;
    combo.mark(ok);
    if (ok) {
      tapOk();
      setScore(++ref.current);
    } else {
      tapBad();
      penalize(2);
    }
    setFlash({ d, ok });
    setTimeout(() => {
      setFlash(null);
      setQ(make(ref.current));
      setTurn((x) => x + 1);
    }, ok ? 90 : 400);
  };
  useKeys((k) => {
    const d = DIRS.find((x) => x === k);
    if (d) choose(d);
    return !!d;
  });

  return (
    <View style={{ flex: 1 }}>
      <GameHeader onClose={onQuit} timeLeft={left} total={TOTAL} score={score} color={color} combo={combo} />
      <Text style={st.hint}>{t('arrows.hint')}</Text>
      <View style={st.center}>
        <PopIn key={turn} from={0.92} style={st.row}>
          {q.row.map((d, i) => (
            <View key={i} style={[st.box, i === 2 && { borderColor: color }]}>
              <Arrow dir={d} size={42} color={flash && i === 2 ? (flash.ok ? C.good : C.bad) : C.text} />
            </View>
          ))}
        </PopIn>
      </View>
      <View style={st.pad}>
        {DIRS.map((d) => (
          <Pressable
            key={d}
            accessibilityLabel={d}
            onPress={() => choose(d)}
            style={({ pressed }) => [st.btn, pressed && { backgroundColor: C.cardHi, transform: [{ scale: 0.95 }] }, flash?.d === d && { backgroundColor: flash.ok ? C.good : C.bad }]}
          >
            <Arrow dir={d} size={38} color={flash?.d === d ? '#fff' : color} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  hint: { color: C.sub, textAlign: 'center', fontSize: 15 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', gap: 6 },
  box: { width: 60, height: 76, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'transparent' },
  pad: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  btn: { flex: 1, height: 96, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 3, borderColor: C.border },
});
