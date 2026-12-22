import { Icon, OBJECTS } from '../components/Icon';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleProp, ViewStyle, Pressable, StyleSheet, Text, View } from 'react-native';
import { GameHeader } from '../components/ui';
import { CATEGORIES } from '../lib/games';
import { tapBad, tapLight, tapOk } from '../lib/haptics';
import { shuffle } from '../lib/random';
import { useCountdown } from '../lib/useCountdown';
import { useCombo } from '../lib/useCombo';
import { useWide } from '../lib/useWide';
import { C } from '../lib/theme';
import { GameProps } from './types';
import { t } from '../lib/i18n';

const TOTAL = 75;

const makeBoard = (board: number) => {
  const pairs = board === 0 ? 6 : 8; // 3×4, then 4×4
  const faces = shuffle(OBJECTS).slice(0, pairs);
  return { cols: board === 0 ? 3 : 4, cards: shuffle([...faces, ...faces]) };
};

export default function PairsGame({ meta, onFinish, onQuit }: GameProps) {
  const color = CATEGORIES[meta.category].color;
  const score = useRef(0);
  const [found, setFound] = useState(0);
  const [boardNo, setBoardNo] = useState(0);
  const [board, setBoard] = useState(() => makeBoard(0));
  const [open, setOpen] = useState<number[]>([]);
  const [done, setDone] = useState<Set<number>>(new Set());
  const [preview, setPreview] = useState(true);
  const [miss, setMiss] = useState<number[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const { left, penalize } = useCountdown(TOTAL, () => onFinish(score.current));
  const combo = useCombo(penalize, 4);
  const { wide, gridMax } = useWide();
  // a computer screen is low: the first board lies on its side
  const cols = wide ? 4 : board.cols;

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // show every card briefly at the start of each board
  useEffect(() => {
    setPreview(true);
    timers.current.push(setTimeout(() => setPreview(false), boardNo === 0 ? 1600 : 1300));
  }, [boardNo]);

  const press = (i: number) => {
    if (preview || done.has(i) || open.includes(i) || open.length === 2) return;
    tapLight();
    const next = [...open, i];
    setOpen(next);
    if (next.length < 2) return;
    const [a, b] = next;
    if (board.cards[a] === board.cards[b]) {
      combo.mark(true);
      tapOk();
      score.current += 1;
      setFound(score.current);
      const d = new Set(done).add(a).add(b);
      setDone(d);
      setOpen([]);
      if (d.size === board.cards.length) {
        timers.current.push(
          setTimeout(() => {
            const n = boardNo + 1;
            setBoard(makeBoard(n));
            setDone(new Set());
            setBoardNo(n);
          }, 500),
        );
      }
    } else {
      combo.mark(false);
      timers.current.push(setTimeout(tapBad, 250));
      setMiss(next);
      timers.current.push(
        setTimeout(() => {
          setOpen([]);
          setMiss([]);
        }, 750),
      );
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <GameHeader onClose={onQuit} timeLeft={left} total={TOTAL} score={found} scoreLabel={t('pairs.label')} color={color} combo={combo} />
      <Text style={styles.hint}>{preview ? t('pairs.preview') : t('pairs.hint')}</Text>
      <View style={styles.center}>
        <View style={[styles.grid, { width: '100%', maxWidth: gridMax(cols, board.cards.length / cols), alignSelf: 'center' }]}>
          {board.cards.map((face, i) => {
            const shown = preview || open.includes(i) || done.has(i);
            return (
              <Pressable key={`${boardNo}-${i}`} onPress={() => press(i)} style={[styles.cellWrap, { width: `${100 / cols}%` }]}>
                <Flip
                  open={shown}
                  style={[
                    styles.card,
                    shown && styles.cardOpen,
                    done.has(i) && { borderColor: C.good, opacity: 0.55 },
                    miss.includes(i) && { borderColor: C.bad },
                    !shown && { backgroundColor: color + '33', borderColor: color + '66' },
                  ]}
                >
                  {shown && <Icon name={face} size={44} />}
                </Flip>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { color: C.sub, textAlign: 'center', fontSize: 15 },
  center: { flex: 1, justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cellWrap: { aspectRatio: 1, padding: 4 },
  card: { flex: 1, borderRadius: 4, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  cardOpen: { backgroundColor: C.card, borderColor: C.border },
  face: { fontSize: 34 },
});

/** Card that turns over (squeezes to an edge and back) whenever it opens or closes */
function Flip({ open, style, children }: { open: boolean; style: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const sx = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    sx.setValue(0.05);
    Animated.spring(sx, { toValue: 1, friction: 6, tension: 220, useNativeDriver: true }).start();
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Animated.View style={[style, { transform: [{ scaleX: sx }] }]}>{children}</Animated.View>;
}
