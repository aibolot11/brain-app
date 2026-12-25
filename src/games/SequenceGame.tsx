import React, { useRef, useState } from 'react';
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

type Gen = () => number[];

const easy: Gen[] = [
  () => { const a = rand(1, 20), d = rand(2, 9); return Array.from({ length: 5 }, (_, i) => a + d * i); },
  () => { const a = rand(40, 90), d = rand(2, 8); return Array.from({ length: 5 }, (_, i) => a - d * i); },
  () => { const a = rand(1, 4), r = rand(2, 3); return Array.from({ length: 5 }, (_, i) => a * r ** i); },
];
const hard: Gen[] = [
  () => { const s = rand(0, 4); return Array.from({ length: 5 }, (_, i) => (i + 1 + s) ** 2); },
  () => { const a = rand(1, 5), b = rand(1, 6); const r = [a, b]; while (r.length < 5) r.push(r[r.length - 1] + r[r.length - 2]); return r; },
  () => { const a = rand(1, 10), d = rand(1, 3); const r = [a]; for (let i = 1; i < 5; i++) r.push(r[i - 1] + d * i); return r; },
  () => { const a = rand(2, 9), x = rand(2, 6), y = rand(1, 4); const r = [a]; for (let i = 1; i < 5; i++) r.push(i % 2 ? r[i - 1] + x : r[i - 1] - y); return r; },
  () => { const a = rand(1, 5); const r = [a]; for (let i = 1; i < 5; i++) r.push(r[i - 1] * 2 + 1); return r; },
  () => { const a = rand(1, 3); const r = [a]; for (let i = 1; i < 5; i++) r.push(r[i - 1] * (i + 1)); return r; },
];

const make = (level: number) => {
  const s = pick(level < 3 ? easy : level < 6 ? [...easy, ...hard] : hard)();
  const ans = s[4];
  return { shown: s.slice(0, 4), ans, options: numberOptions(ans, Math.max(3, Math.round(Math.abs(ans) * 0.15))) };
};

export default function SequenceGame({ meta, onFinish, onQuit }: GameProps) {
  const color = CATEGORIES[meta.category].color;
  const ref = useRef(0);
  const [correct, setCorrect] = useState(0);
  const [q, setQ] = useState(() => make(0));
  const [turn, setTurn] = useState(0);
  const [flash, setFlash] = useState<{ i: number; ok: boolean } | null>(null);
  const [reveal, setReveal] = useState(false);
  const { left, penalize } = useCountdown(TOTAL, () => onFinish(ref.current));
  const combo = useCombo(penalize, 5);

  const onPick = (v: string | number, i: number) => {
    if (flash) return;
    const ok = v === q.ans;
    setFlash({ i, ok });
    combo.mark(ok);
    setReveal(true);
    if (ok) {
      tapOk();
      ref.current += 1;
      setCorrect(ref.current);
    } else tapBad();
    setTimeout(() => {
      setFlash(null);
      setReveal(false);
      setQ(make(ref.current));
      setTurn((x) => x + 1);
    }, ok ? 350 : 1000);
  };

  return (
    <View style={{ flex: 1 }}>
      <GameHeader onClose={onQuit} timeLeft={left} total={TOTAL} score={correct} scoreLabel={t('seq.label')} color={color} combo={combo} />
      <Text style={styles.hint}>{t('seq.hint')}</Text>
      <View style={styles.center}>
        <PopIn key={turn} from={0.88} style={styles.row}>
          {q.shown.map((n, i) => (
            <View key={i} style={styles.num}>
              <Text style={styles.numTxt} adjustsFontSizeToFit numberOfLines={1}>{n}</Text>
            </View>
          ))}
          <View style={[styles.num, { borderColor: color, borderStyle: 'dashed' }]}>
            <Text style={[styles.numTxt, { color }]} adjustsFontSizeToFit numberOfLines={1}>{reveal ? q.ans : '?'}</Text>
          </View>
        </PopIn>
      </View>
      <View style={{ marginBottom: 16 }}>
        <ChoiceGrid options={q.options} onPick={onPick} flash={flash} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { color: C.sub, textAlign: 'center', fontSize: 16 },
  center: { flex: 1, justifyContent: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  num: {
    flex: 1,
    aspectRatio: 0.85,
    backgroundColor: C.card,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  numTxt: { color: C.text, fontSize: 24, fontWeight: '800' },
});
