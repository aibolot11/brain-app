import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Line, Path, Rect } from 'react-native-svg';
import { Confetti, FadeUp, PopIn } from '../components/anim';
import { Figure } from '../components/iq/Figure';
import { Button, Card, PixelText, Screen, TopBar } from '../components/ui';
import { t } from '../lib/i18n';
import { estimateIQ, makeTest, percentile } from '../lib/iq/matrices';
import { useNav } from '../lib/nav';
import { APP_LINK } from '../lib/online/client';
import { play } from '../lib/sound';
import { C } from '../lib/theme';

const N = 24;
const LIMIT_MS = 20 * 60_000;
const KEY = 'brainup:iq';
type Saved = { at: number; iq: number; right: number; form: number };

export default function IQTest() {
  const nav = useNav();
  const [phase, setPhase] = useState<'intro' | 'test' | 'result'>('intro');
  const [history, setHistory] = useState<Saved[]>([]);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [startAt, setStartAt] = useState(0);
  const [endAt, setEndAt] = useState(0);
  const form = useMemo(() => 1 + (history.length % 5), [history.length]); // a new form on each retake
  const items = useMemo(() => makeTest(form, N), [form]);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setHistory(JSON.parse(raw)))
      .catch(() => {});
  }, []);

  const finish = (ans: (number | null)[]) => {
    const right = items.map((it, i) => ans[i] === it.answer);
    const iq = estimateIQ(items, right);
    const rec: Saved = { at: Date.now(), iq, right: right.filter(Boolean).length, form };
    const h = [...history, rec].slice(-20);
    setHistory(h);
    AsyncStorage.setItem(KEY, JSON.stringify(h)).catch(() => {});
    setAnswers(ans);
    setEndAt(Date.now());
    setPhase('result');
    play('win');
  };

  if (phase === 'test')
    return <Test items={items} startAt={startAt} onExit={() => setPhase('intro')} onDone={finish} />;
  if (phase === 'result') {
    const last = history[history.length - 1];
    return <Result iq={last.iq} right={last.right} ms={endAt - startAt} prev={history.slice(0, -1)} onBack={nav.back} onAgain={() => setPhase('intro')} answers={answers} />;
  }
  return (
    <Screen>
      <TopBar title={t('iq.title')} onBack={nav.back} />
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 30 }}>
        <FadeUp>
          <Card style={{ gap: 10 }}>
            <PixelText size={12}>{t('iq.introTitle')}</PixelText>
            <Text style={st.txt}>{t('iq.intro', { n: N, min: LIMIT_MS / 60000 })}</Text>
            <Text style={st.sub}>• {t('iq.rule1')}</Text>
            <Text style={st.sub}>• {t('iq.rule2')}</Text>
            <Text style={st.sub}>• {t('iq.rule3')}</Text>
          </Card>
        </FadeUp>
        <Card style={{ gap: 6, borderColor: C.warn }}>
          <PixelText size={9} color={C.warn}>{t('iq.honestTitle')}</PixelText>
          <Text style={st.sub}>{t('iq.honest')}</Text>
        </Card>
        {history.length > 0 && (
          <Text style={[st.sub, { textAlign: 'center' }]}>{t('iq.lastResult', { iq: history[history.length - 1].iq, n: history.length })}</Text>
        )}
        <Button
          title={t('iq.start')}
          color={C.good}
          onPress={() => {
            play('start');
            setStartAt(Date.now());
            setPhase('test');
          }}
        />
      </ScrollView>
    </Screen>
  );
}

function Test({ items, startAt, onExit, onDone }: { items: ReturnType<typeof makeTest>; startAt: number; onExit: () => void; onDone: (a: (number | null)[]) => void }) {
  const { width } = useWindowDimensions();
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<(number | null)[]>(() => items.map(() => null));
  const [now, setNow] = useState(Date.now());
  const [picked, setPicked] = useState<number | null>(null);
  const done = useRef(false);
  const W = Math.min(width - 40, 420);
  const cell = Math.floor((W - 16) / 3);
  const opt = Math.floor((W - 20) / 3);

  const end = (a: (number | null)[]) => {
    if (done.current) return;
    done.current = true;
    onDone(a);
  };
  useEffect(() => {
    const id = setInterval(() => {
      setNow(Date.now());
      if (Date.now() - startAt >= LIMIT_MS) end(ans);
    }, 500);
    return () => clearInterval(id);
  });

  const it = items[i];
  const choose = (k: number) => {
    if (picked !== null) return;
    play('select');
    setPicked(k);
    const a = ans.slice();
    a[i] = k;
    setAns(a);
    setTimeout(() => {
      setPicked(null);
      if (i + 1 >= items.length) end(a);
      else setI(i + 1);
    }, 260);
  };
  const left = Math.max(0, LIMIT_MS - (now - startAt));
  const clock = `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}`;

  return (
    <Screen>
      <TopBar title={`${i + 1} / ${items.length}`} onBack={onExit} right={<PixelText size={10} color={left < 60000 ? C.bad : C.warn}>{clock}</PixelText>} />
      <View style={st.bar}>
        <View style={[st.barFill, { width: `${(i / items.length) * 100}%` }]} />
      </View>
      <ScrollView contentContainerStyle={{ alignItems: 'center', gap: 14, paddingBottom: 24 }}>
        <View key={i} style={[st.grid, { width: W }]}>
          {it.cells.map((f, k) => (
            <View key={k} style={[st.cell, { width: cell, height: cell }]}>
              {k < 8 ? <Figure f={f} size={cell - 8} /> : <PixelText size={22} color={C.warn}>?</PixelText>}
            </View>
          ))}
        </View>
        <Text style={st.sub}>{t('iq.pick')}</Text>
        <View style={[st.opts, { width: W }]}>
          {it.options.map((f, k) => (
            <Pressable key={k} onPress={() => choose(k)} style={({ pressed }) => [st.opt, { width: opt, height: opt }, (pressed || picked === k) && st.optOn]}>
              <Figure f={f} size={opt - 12} />
            </Pressable>
          ))}
        </View>
        <Pressable
          onPress={() => {
            play('tap');
            if (i + 1 >= items.length) end(ans);
            else setI(i + 1);
          }}
          hitSlop={8}
        >
          <Text style={[st.sub, { textDecorationLine: 'underline' }]}>{t('iq.skip')}</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

function Bell({ iq, width }: { iq: number; width: number }) {
  const h = 90;
  const x = (v: number) => ((v - 55) / 90) * width;
  const y = (v: number) => h - Math.exp(-(((v - 100) / 15) ** 2) / 2) * (h - 8);
  let d = `M0 ${h}`;
  for (let v = 55; v <= 145; v += 2) d += ` L${x(v).toFixed(1)} ${y(v).toFixed(1)}`;
  d += ` L${width} ${h} Z`;
  let mine = `M${x(55)} ${h}`;
  for (let v = 55; v <= iq; v += 1) mine += ` L${x(v).toFixed(1)} ${y(v).toFixed(1)}`;
  mine += ` L${x(iq).toFixed(1)} ${h} Z`;
  return (
    <Svg width={width} height={h + 2}>
      <Path d={d} fill={C.cardHi} />
      <Path d={mine} fill={C.good} opacity={0.6} />
      <Line x1={x(iq)} y1={0} x2={x(iq)} y2={h} stroke={C.warn} strokeWidth={3} />
      {[70, 85, 100, 115, 130].map((v) => (
        <Rect key={v} x={x(v) - 1} y={h - 6} width={2} height={6} fill={C.sub} />
      ))}
    </Svg>
  );
}

function Result({ iq, right, ms, prev, answers, onBack, onAgain }: { iq: number; right: number; ms: number; prev: Saved[]; answers: (number | null)[]; onBack: () => void; onAgain: () => void }) {
  const { width } = useWindowDimensions();
  const W = Math.min(width - 72, 400);
  const pct = percentile(iq);
  const band = iq >= 130 ? 4 : iq >= 115 ? 3 : iq >= 85 ? 2 : iq >= 70 ? 1 : 0;
  const share = () => {
    play('tap');
    Share.share({ message: t('iq.shareMsg', { iq, pct: Math.round(pct), link: APP_LINK }) }).catch(() => {});
  };
  return (
    <Screen>
      <TopBar title={t('iq.title')} onBack={onBack} />
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 30 }}>
        {iq >= 115 && <Confetti count={40} />}
        <PopIn>
          <Card style={{ alignItems: 'center', gap: 8 }}>
            <PixelText size={9} color={C.sub}>{t('iq.yourIQ')}</PixelText>
            <PixelText size={44} color={C.warn}>{iq}</PixelText>
            <PixelText size={9}>{t(`iq.band${band}` as 'iq.band0')}</PixelText>
            <Text style={[st.txt, { textAlign: 'center' }]}>{t('iq.pct', { pct: Math.round(pct) })}</Text>
            <Bell iq={iq} width={W} />
            <Text style={st.sub}>{t('iq.stats', { right, n: answers.length, min: Math.floor(ms / 60000), sec: String(Math.floor((ms % 60000) / 1000)).padStart(2, '0') })}</Text>
            {prev.length > 0 && <Text style={st.sub}>{t('iq.prev', { list: prev.slice(-4).map((p) => p.iq).join(' → ') })}</Text>}
          </Card>
        </PopIn>
        <Card style={{ gap: 6 }}>
          <PixelText size={9} color={C.warn}>{t('iq.honestTitle')}</PixelText>
          <Text style={st.sub}>{t('iq.honestResult')}</Text>
        </Card>
        <Button title={t('iq.share')} color={C.good} onPress={share} />
        <Button title={t('iq.retake')} onPress={onAgain} />
      </ScrollView>
    </Screen>
  );
}

const st = StyleSheet.create({
  txt: { color: C.text, fontSize: 15, lineHeight: 22 },
  sub: { color: C.sub, fontSize: 13, lineHeight: 19 },
  bar: { height: 6, backgroundColor: C.card, marginBottom: 12 },
  barFill: { height: 6, backgroundColor: C.good },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 0 },
  cell: { alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 2, borderColor: C.border },
  opts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  opt: { alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg, borderWidth: 3, borderColor: C.border },
  optOn: { borderColor: C.warn, backgroundColor: C.cardHi },
});
