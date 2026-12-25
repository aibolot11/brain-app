import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PopIn } from '../components/anim';
import { GameHeader } from '../components/ui';
import { CATEGORIES } from '../lib/games';
import { tapBad, tapOk } from '../lib/haptics';
import { numberOptions, pick, rand } from '../lib/random';
import { useCountdown } from '../lib/useCountdown';
import { useCombo } from '../lib/useCombo';
import { C } from '../lib/theme';
import { GameProps } from './types';
import { ChoiceGrid } from './ChoiceGrid';
import { t } from '../lib/i18n';

const TOTAL = 60;

const makeProblem = (level: number) => {
  const op = pick(level < 3 ? ['+', '-'] : level < 7 ? ['+', '-', '×'] : ['+', '-', '×', '÷']);
  const k = 1 + Math.floor(level / 3);
  let a = 0, b = 0, ans = 0;
  if (op === '+') { a = rand(2, 10 * k); b = rand(2, 10 * k); ans = a + b; }
  if (op === '-') { a = rand(5, 10 * k + 5); b = rand(1, a); ans = a - b; }
  if (op === '×') { a = rand(2, 5 + k); b = rand(2, 9); ans = a * b; }
  if (op === '÷') { b = rand(2, 9); ans = rand(2, 5 + k); a = b * ans; }
  return { text: `${a} ${op} ${b}`, ans, options: numberOptions(ans, Math.max(3, Math.round(ans * 0.2))) };
};

export default function MathGame({ meta, onFinish, onQuit }: GameProps) {
  const color = CATEGORIES[meta.category].color;
  const [correct, setCorrect] = useState(0);
  const [p, setP] = useState(() => makeProblem(0));
  const [flash, setFlash] = useState<{ i: number; ok: boolean } | null>(null);
  const [turn, setTurn] = useState(0);
  const [penalty, setPenalty] = useState(false);
  const correctRef = React.useRef(0);
  const { left, penalize } = useCountdown(TOTAL, () => onFinish(correctRef.current));
  const combo = useCombo(penalize);

  const onPick = (v: string | number, i: number) => {
    if (flash) return;
    const ok = v === p.ans;
    setFlash({ i, ok });
    combo.mark(ok);
    if (ok) {
      tapOk();
      correctRef.current += 1;
      setCorrect(correctRef.current);
    } else {
      tapBad();
      penalize(3);
      setPenalty(true);
      setTimeout(() => setPenalty(false), 600);
    }
    setTimeout(() => {
      setFlash(null);
      setP(makeProblem(correctRef.current));
      setTurn((x) => x + 1);
    }, ok ? 180 : 450);
  };

  return (
    <View style={{ flex: 1 }}>
      <GameHeader onClose={onQuit} timeLeft={left} total={TOTAL} score={correct} scoreLabel={t('seq.label')} color={color} combo={combo} />
      <View style={styles.center}>
        <PopIn key={turn} from={0.8}>
          <Text style={styles.problem}>{p.text}</Text>
        </PopIn>
        <Text style={[styles.penalty, { opacity: penalty ? 1 : 0 }]}>{t('c.sec', { n: 3 })}</Text>
      </View>
      <View style={{ marginBottom: 16 }}>
        <ChoiceGrid options={p.options} onPick={onPick} flash={flash} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  problem: { color: C.text, fontSize: 56, fontWeight: '800', fontVariant: ['tabular-nums'] },
  penalty: { color: C.bad, fontSize: 18, fontWeight: '700', marginTop: 8 },
});
