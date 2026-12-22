// "In order": find 1, 2, 3… on a shuffled grid (a Schulte table). The grids grow: 3×3, 4×4, then 5×5.
import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PopIn } from '../components/anim';
import { GameHeader } from '../components/ui';
import { CATEGORIES } from '../lib/games';
import { t } from '../lib/i18n';
import { tapBad, tapLight, tapOk } from '../lib/haptics';
import { shuffle } from '../lib/random';
import { C } from '../lib/theme';
import { useCountdown } from '../lib/useCountdown';
import { useWide } from '../lib/useWide';
import { GameProps } from './types';

const TOTAL = 60;
const make = (board: number) => {
  const size = Math.min(5, 3 + board);
  return { size, nums: shuffle(Array.from({ length: size * size }, (_, i) => i + 1)) };
};

export default function NumbersGame({ meta, onFinish, onQuit }: GameProps) {
  const color = CATEGORIES[meta.category].color;
  const { gridMax } = useWide();
  const ref = useRef(0);
  const [score, setScore] = useState(0);
  const [boardNo, setBoardNo] = useState(0);
  const [board, setBoard] = useState(() => make(0));
  const [next, setNext] = useState(1);
  const [bad, setBad] = useState<number | null>(null);
  const { left, penalize } = useCountdown(TOTAL, () => onFinish(ref.current));

  const press = (n: number) => {
    if (n < next) return;
    if (n !== next) {
      tapBad();
      penalize(1);
      setBad(n);
      setTimeout(() => setBad(null), 250);
      return;
    }
    setScore(++ref.current);
    if (n < board.nums.length) {
      tapLight();
      return setNext(n + 1);
    }
    tapOk();
    setBoard(make(boardNo + 1));
    setBoardNo(boardNo + 1);
    setNext(1);
  };

  return (
    <View style={{ flex: 1 }}>
      <GameHeader onClose={onQuit} timeLeft={left} total={TOTAL} score={score} color={color} />
      <Text style={st.hint}>{t('numbers.hint')}</Text>
      <Text style={[st.next, { color }]}>{next}</Text>
      <View style={st.center}>
        <PopIn key={boardNo} from={0.9} style={[st.grid, { maxWidth: gridMax(1, 1, 230) }]}>
          {board.nums.map((n) => (
            <View key={n} style={{ width: `${100 / board.size}%`, aspectRatio: 1, padding: 3 }}>
              <Pressable
                accessibilityLabel={`${n}`}
                onPress={() => press(n)}
                style={({ pressed }) => [st.cell, n < next && st.done, pressed && { backgroundColor: C.cardHi }, bad === n && { backgroundColor: C.bad }]}
              >
                <Text style={[st.num, { fontSize: board.size > 4 ? 24 : 32 }]} selectable={false}>{n}</Text>
              </Pressable>
            </View>
          ))}
        </PopIn>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  hint: { color: C.sub, textAlign: 'center', fontSize: 15 },
  next: { fontSize: 40, fontWeight: '900', textAlign: 'center', marginTop: 6 },
  center: { flex: 1, justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', width: '100%', alignSelf: 'center' },
  cell: { flex: 1, backgroundColor: C.card, borderRadius: 4, borderWidth: 3, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  done: { opacity: 0.3 },
  num: { color: C.text, fontWeight: '800' },
});
