import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PopIn } from '../components/anim';
import { GameHeader } from '../components/ui';
import { CATEGORIES } from '../lib/games';
import { tapBad, tapOk } from '../lib/haptics';
import { pick, rand } from '../lib/random';
import { useCountdown } from '../lib/useCountdown';
import { useCombo } from '../lib/useCombo';
import { useKeys } from '../lib/useKeys';
import { C } from '../lib/theme';
import { GameProps } from './types';
import { t } from '../lib/i18n';

const TOTAL = 45;
type Side = 'L' | 'R' | '=';

const expr = (level: number): { t: string; v: number } => {
  const k = 1 + Math.floor(level / 4);
  const op = pick(level < 3 ? ['+', '-'] : ['+', '-', '×', '÷']);
  if (op === '+') { const a = rand(2, 9 * k + 5), b = rand(2, 9 * k + 5); return { t: `${a} + ${b}`, v: a + b }; }
  if (op === '-') { const a = rand(8, 12 * k + 10), b = rand(1, a - 1); return { t: `${a} − ${b}`, v: a - b }; }
  if (op === '×') { const a = rand(2, 6 + k), b = rand(2, 9); return { t: `${a} × ${b}`, v: a * b }; }
  const b = rand(2, 9), v = rand(2, 6 + k); return { t: `${b * v} ÷ ${b}`, v };
};

const make = (level: number) => {
  const wantEqual = Math.random() < 0.15;
  const spread = Math.max(2, 8 - Math.floor(level / 2));
  const L = expr(level);
  let R = expr(level);
  for (let i = 0; i < 300; i++) {
    const ok = wantEqual ? R.v === L.v && R.t !== L.t : R.v !== L.v && Math.abs(R.v - L.v) <= spread;
    if (ok) break;
    R = expr(level);
  }
  const answer: Side = L.v > R.v ? 'L' : L.v < R.v ? 'R' : '=';
  return { L, R, answer };
};

export default function CompareGame({ meta, onFinish, onQuit }: GameProps) {
  const color = CATEGORIES[meta.category].color;
  const ref = useRef(0);
  const [score, setScore] = useState(0);
  const [q, setQ] = useState(() => make(0));
  const [turn, setTurn] = useState(0);
  const [flash, setFlash] = useState<{ side: Side; ok: boolean } | null>(null);
  const { left, penalize } = useCountdown(TOTAL, () => onFinish(Math.max(0, ref.current)));
  const combo = useCombo(penalize);

  const choose = (side: Side) => {
    if (flash) return;
    const ok = side === q.answer;
    ref.current += ok ? 1 : -1;
    setScore(ref.current);
    combo.mark(ok);
    ok ? tapOk() : tapBad();
    setFlash({ side, ok });
    setTimeout(() => {
      setFlash(null);
      setQ(make(Math.max(0, ref.current)));
      setTurn((x) => x + 1);
    }, ok ? 200 : 650);
  };

  useKeys((k) => {
    const side: Side | null = k === 'ArrowLeft' ? 'L' : k === 'ArrowRight' ? 'R' : k === 'ArrowDown' || k === ' ' ? '=' : null;
    if (side) choose(side);
    return !!side;
  });

  const bg = (side: Side) =>
    flash?.side === side ? { backgroundColor: flash.ok ? C.good : C.bad, borderColor: 'transparent' } : null;
  const reveal = flash && !flash.ok;

  return (
    <View style={{ flex: 1 }}>
      <GameHeader onClose={onQuit} timeLeft={left} total={TOTAL} score={score} color={color} combo={combo} />
      <Text style={styles.hint}>{t('cmp.hint')}</Text>
      <View style={styles.center}>
        <PopIn key={turn} from={0.88} style={styles.row}>
          {(['L', 'R'] as const).map((s) => (
            <Pressable key={s} onPress={() => choose(s)} style={({ pressed }) => [styles.side, pressed && { backgroundColor: C.cardHi }, bg(s)]}>
              <Text style={styles.expr} adjustsFontSizeToFit numberOfLines={1}>
                {q[s].t}
              </Text>
              <Text style={[styles.val, { opacity: reveal ? 1 : 0 }]}>= {q[s].v}</Text>
            </Pressable>
          ))}
        </PopIn>
      </View>
      <Pressable onPress={() => choose('=')} style={({ pressed }) => [styles.eq, pressed && { backgroundColor: C.cardHi }, bg('=')]}>
        <Text style={[styles.eqTxt, { color: flash?.side === '=' ? '#fff' : color }]}>{t('cmp.equal')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { color: C.sub, textAlign: 'center', fontSize: 16 },
  center: { flex: 1, justifyContent: 'center' },
  row: { flexDirection: 'row', gap: 12 },
  side: {
    flex: 1,
    height: 180,
    backgroundColor: C.card,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  expr: { color: C.text, fontSize: 32, fontWeight: '800' },
  val: { color: C.sub, fontSize: 16, marginTop: 8, fontWeight: '600' },
  eq: {
    height: 64,
    backgroundColor: C.card,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  eqTxt: { fontSize: 20, fontWeight: '800' },
});
