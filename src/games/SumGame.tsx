// "Make the sum": pick the numbers that add up exactly to the target.
import React, { useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useShake, PopIn } from '../components/anim';
import { GameHeader } from '../components/ui';
import { CATEGORIES } from '../lib/games';
import { t } from '../lib/i18n';
import { tapBad, tapLight, tapOk } from '../lib/haptics';
import { rand, shuffle } from '../lib/random';
import { C } from '../lib/theme';
import { useCombo } from '../lib/useCombo';
import { useCountdown } from '../lib/useCountdown';
import { useKeys } from '../lib/useKeys';
import { useWide } from '../lib/useWide';
import { GameProps } from './types';

const TOTAL = 75;
const make = (level: number) => {
  const parts = level < 3 ? 2 : level < 9 ? 3 : 4;
  const max = 9 + Math.floor(level / 2) * 2;
  let nums: number[] = [];
  let target = 0;
  // the target must not be on a tile itself
  do {
    const set = new Set<number>();
    while (set.size < 6) set.add(rand(1, max));
    nums = [...set];
    target = nums.slice(0, parts).reduce((a, b) => a + b, 0);
  } while (nums.includes(target));
  return { nums: shuffle(nums), target };
};

export default function SumGame({ meta, onFinish, onQuit }: GameProps) {
  const color = CATEGORIES[meta.category].color;
  const { gridMax } = useWide();
  const ref = useRef(0);
  const [score, setScore] = useState(0);
  const [q, setQ] = useState(() => make(0));
  const [turn, setTurn] = useState(0);
  const [on, setOn] = useState<number[]>([]);
  const [res, setRes] = useState<'ok' | 'bad' | null>(null);
  const shaker = useShake();
  const { left, penalize } = useCountdown(TOTAL, () => onFinish(ref.current));
  const combo = useCombo(penalize, 5);
  const sum = on.reduce((a, i) => a + q.nums[i], 0);

  const press = (i: number) => {
    if (res) return;
    const next = on.includes(i) ? on.filter((x) => x !== i) : [...on, i];
    const s = next.reduce((a, k) => a + q.nums[k], 0);
    setOn(next);
    if (s < q.target) return tapLight();
    const ok = s === q.target;
    combo.mark(ok);
    setRes(ok ? 'ok' : 'bad');
    if (ok) {
      tapOk();
      setScore(++ref.current);
    } else {
      tapBad();
      shaker.shake();
      penalize(2);
    }
    setTimeout(() => {
      setRes(null);
      setOn([]);
      if (!ok) return;
      setQ(make(ref.current));
      setTurn((x) => x + 1);
    }, 420);
  };
  useKeys((k) => {
    const i = '123456'.indexOf(k);
    if (i < 0 || k.length !== 1) return false;
    press(i);
    return true;
  });

  return (
    <View style={{ flex: 1 }}>
      <GameHeader onClose={onQuit} timeLeft={left} total={TOTAL} score={score} scoreLabel={t('seq.label')} color={color} combo={combo} />
      <Text style={st.hint}>{t('sum.hint')}</Text>
      <View style={st.center}>
        <PopIn key={turn} from={0.7}>
          <Text style={st.target}>{q.target}</Text>
        </PopIn>
        <Text style={[st.sum, { color: res === 'ok' ? C.good : res === 'bad' ? C.bad : C.sub }]}>{on.length ? `${on.map((i) => q.nums[i]).join(' + ')} = ${sum}` : ' '}</Text>
      </View>
      <Animated.View style={[st.grid, { maxWidth: gridMax(3, 2, 330) }, shaker.style]}>
        {q.nums.map((n, i) => (
          <View key={i} style={st.wrap}>
            <Pressable
              accessibilityLabel={`${n}`}
              onPress={() => press(i)}
              style={({ pressed }) => [
                st.tile,
                pressed && { transform: [{ scale: 0.95 }] },
                on.includes(i) && { backgroundColor: res === 'bad' ? C.bad : res === 'ok' ? C.good : color, borderColor: 'transparent' },
              ]}
            >
              <Text style={[st.num, on.includes(i) && { color: C.bg }]} selectable={false}>{n}</Text>
            </Pressable>
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  hint: { color: C.sub, textAlign: 'center', fontSize: 15 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  target: { color: C.text, fontSize: 72, fontWeight: '900' },
  sum: { fontSize: 20, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', width: '100%', alignSelf: 'center', marginBottom: 16 },
  wrap: { width: '33.33%', aspectRatio: 1.15, padding: 5 },
  tile: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 3, borderColor: C.border },
  num: { color: C.text, fontSize: 34, fontWeight: '800' },
});
