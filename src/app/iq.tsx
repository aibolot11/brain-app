import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Line, Path, Rect } from 'react-native-svg';
import { Confetti, FadeUp, PopIn } from '../components/anim';
import { Figure } from '../components/iq/Figure';
import { Button, Card, PixelText, Screen, TopBar } from '../components/ui';
import { t } from '../lib/i18n';
import { estimate, type Item, makeItem, nextLevel, percentile, type Resp, rng } from '../lib/iq/matrices';
import { useNav } from '../lib/nav';
import { gameFinished } from '../lib/ads';
import { YANDEX } from '../lib/platform';
import { APP_LINK } from '../lib/online/client';
import { useWide } from '../lib/useWide';
import { Two } from '../components/Two';
import { play } from '../lib/sound';
import { C } from '../lib/theme';

const N = 20;
const LIMIT_MS = 20 * 60_000;
const KEY = 'brainup:iq';
type Saved = { at: number; iq: number; right: number; form: number; lo?: number; hi?: number; n?: number };
type Outcome = { resp: Resp[]; timeout: boolean };
/** Two warm-up items with feedback, not scored (so the first real answers are not lost to "how does this work") */
const PRACTICE = [makeItem(0, 7001), makeItem(1, 7002)];

export default function IQTest() {
  const nav = useNav();
  const [phase, setPhase] = useState<'intro' | 'practice' | 'test' | 'result'>('intro');
  const [history, setHistory] = useState<Saved[]>([]);
  const [out, setOut] = useState<Outcome | null>(null);
  const [startAt, setStartAt] = useState(0);
  const [endAt, setEndAt] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setHistory(JSON.parse(raw)))
      .catch(() => {});
  }, []);

  const begin = () => {
    play('start');
    setStartAt(Date.now());
    setPhase('test');
  };
  const finish = (o: Outcome) => {
    const e = estimate(o.resp);
    const rec: Saved = { at: Date.now(), iq: e.iq, lo: e.lo, hi: e.hi, right: o.resp.filter((r) => r.right).length, n: o.resp.length, form: 2 };
    const h = [...history, rec].slice(-20);
    gameFinished();
    setHistory(h);
    AsyncStorage.setItem(KEY, JSON.stringify(h)).catch(() => {});
    setOut(o);
    setEndAt(Date.now());
    setPhase('result');
    play('win');
  };

  if (phase === 'practice') return <Practice onExit={() => setPhase('intro')} onDone={begin} />;
  if (phase === 'test') return <Test startAt={startAt} onExit={() => setPhase('intro')} onDone={finish} />;
  if (phase === 'result' && out) {
    const last = history[history.length - 1];
    return <Result rec={last} out={out} ms={endAt - startAt} prev={history.slice(0, -1)} onBack={nav.back} onAgain={() => setPhase('intro')} />;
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
            <Text style={st.sub}>• {t('iq.rule4')}</Text>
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
            play('tap');
            setPhase('practice');
          }}
        />
      </ScrollView>
    </Screen>
  );
}

function useSizes() {
  const { wide, width, big } = useWide();
  if (wide) {
    const m = Math.min(big, 640);
    return { W: m, cell: Math.floor((m - 16) / 3), opt: Math.floor((420 - 30) / 4), optW: 420 };
  }
  const W = Math.min(width - 40, 420);
  return { W, cell: Math.floor((W - 16) / 3), opt: Math.floor((W - 30) / 4), optW: W };
}

function Matrix({ it, W, cell }: { it: Item; W: number; cell: number }) {
  return (
    <View style={[st.grid, { width: W }]}>
      {it.cells.map((f, k) => (
        <View key={k} style={[st.cell, { width: cell, height: cell }]}>
          {k < 8 ? <Figure f={f} size={cell - 8} /> : <PixelText size={22} color={C.warn}>?</PixelText>}
        </View>
      ))}
    </View>
  );
}

function Options({ it, W, opt, picked, show, onPick }: { it: Item; W: number; opt: number; picked: number | null; show?: boolean; onPick: (k: number) => void }) {
  return (
    <View style={[st.opts, { width: W }]}>
      {it.options.map((f, k) => (
        <Pressable
          key={k}
          onPress={() => onPick(k)}
          accessibilityLabel={`${k + 1}`}
          style={({ pressed }) => [
            st.opt,
            { width: opt, height: opt },
            (pressed || picked === k) && st.optOn,
            show && k === it.answer && { borderColor: C.good },
            show && picked === k && k !== it.answer && { borderColor: C.bad },
          ]}
        >
          <Figure f={f} size={opt - 10} />
        </Pressable>
      ))}
    </View>
  );
}

function Practice({ onExit, onDone }: { onExit: () => void; onDone: () => void }) {
  const { W, cell, opt, optW } = useSizes();
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const it = PRACTICE[i];
  const ok = picked === it.answer;
  return (
    <Screen wide>
      <TopBar title={t('iq.practice', { i: i + 1, n: PRACTICE.length })} onBack={onExit} />
      <ScrollView contentContainerStyle={{ alignItems: 'center', gap: 14, paddingBottom: 24 }}>
        <Two
          panel={optW}
          style={{ alignItems: 'center' }}
          left={<Matrix it={it} W={W} cell={cell} />}
          right={
            <View style={{ alignItems: 'center', gap: 14 }}>
        <Text style={st.sub}>{t('iq.pick')}</Text>
        <Options
          it={it}
          W={optW}
          opt={opt}
          picked={picked}
          show={picked !== null}
          onPick={(k) => {
            if (picked !== null) return;
            play(k === it.answer ? 'ok' : 'bad');
            setPicked(k);
          }}
        />
        {picked !== null && (
          <FadeUp>
            <Card style={{ gap: 8, width: W, borderColor: ok ? C.good : C.bad }}>
              <PixelText size={10} color={ok ? C.good : C.bad}>{ok ? t('iq.exRight') : t('iq.exWrong')}</PixelText>
              <Text style={st.sub}>{t(i === 0 ? 'iq.ex0' : 'iq.ex1')}</Text>
            </Card>
          </FadeUp>
        )}
        {picked !== null && (
          <Button
            title={i + 1 < PRACTICE.length ? t('iq.next') : t('iq.go')}
            color={C.good}
            onPress={() => {
              setPicked(null);
              if (i + 1 < PRACTICE.length) setI(i + 1);
              else onDone();
            }}
          />
        )}
            </View>
          }
        />
      </ScrollView>
    </Screen>
  );
}

function Test({ startAt, onExit, onDone }: { startAt: number; onExit: () => void; onDone: (o: Outcome) => void }) {
  const { W, cell, opt, optW } = useSizes();
  const g = useRef(rng(Date.now() % 1e9)).current; // a new set of items every attempt
  const seed = useRef(g.int(1e8)).current;
  const [resp, setResp] = useState<Resp[]>([]);
  const [it, setIt] = useState<Item>(() => makeItem(nextLevel([], g), seed));
  const [now, setNow] = useState(Date.now());
  const [picked, setPicked] = useState<number | null>(null);
  const shown = useRef(Date.now());
  const done = useRef(false);

  const end = (r: Resp[], timeout: boolean) => {
    if (done.current) return;
    done.current = true;
    onDone({ resp: r, timeout });
  };
  useEffect(() => {
    const id = setInterval(() => {
      setNow(Date.now());
      if (Date.now() - startAt >= LIMIT_MS) end(resp, true);
    }, 500);
    return () => clearInterval(id);
  });

  const answer = (k: number | null) => {
    if (picked !== null || done.current) return;
    play(k === null ? 'tap' : 'select');
    setPicked(k ?? -1);
    const r = [...resp, { level: it.level, right: k === it.answer, ms: Date.now() - shown.current, skip: k === null }];
    setResp(r);
    setTimeout(() => {
      setPicked(null);
      if (r.length >= N) return end(r, false);
      setIt(makeItem(nextLevel(r, g), seed + r.length * 7919));
      shown.current = Date.now();
    }, 260);
  };
  const left = Math.max(0, LIMIT_MS - (now - startAt));
  const clock = `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}`;

  return (
    <Screen wide>
      <TopBar title={`${resp.length + 1} / ${N}`} onBack={onExit} right={<PixelText size={10} color={left < 60000 ? C.bad : C.warn}>{clock}</PixelText>} />
      <View style={st.bar}>
        <View style={[st.barFill, { width: `${(resp.length / N) * 100}%` }]} />
      </View>
      <ScrollView contentContainerStyle={{ alignItems: 'center', gap: 14, paddingBottom: 24 }}>
        <Two
          panel={optW}
          style={{ alignItems: 'center' }}
          left={<View key={resp.length}>
          <Matrix it={it} W={W} cell={cell} />
        </View>}
          right={
            <View style={{ alignItems: 'center', gap: 14 }}>
        <Text style={st.sub}>{t('iq.pick')}</Text>
        <Options it={it} W={optW} opt={opt} picked={picked} onPick={answer} />
        <Pressable onPress={() => answer(null)} hitSlop={8}>
          <Text style={[st.sub, { textDecorationLine: 'underline' }]}>{t('iq.skip')}</Text>
        </Pressable>
            </View>
          }
        />
      </ScrollView>
    </Screen>
  );
}

function Bell({ iq, lo, hi, width }: { iq: number; lo: number; hi: number; width: number }) {
  const h = 90;
  const x = (v: number) => ((Math.min(145, Math.max(55, v)) - 55) / 90) * width;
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
      <Rect x={x(Math.max(55, lo))} y={0} width={Math.max(2, x(Math.min(145, hi)) - x(Math.max(55, lo)))} height={h} fill={C.warn} opacity={0.15} />
      <Line x1={x(iq)} y1={0} x2={x(iq)} y2={h} stroke={C.warn} strokeWidth={3} />
      {[70, 85, 100, 115, 130].map((v) => (
        <Rect key={v} x={x(v) - 1} y={h - 6} width={2} height={6} fill={C.sub} />
      ))}
    </Svg>
  );
}

function Result({ rec, out, ms, prev, onBack, onAgain }: { rec: Saved; out: Outcome; ms: number; prev: Saved[]; onBack: () => void; onAgain: () => void }) {
  const { width } = useWindowDimensions();
  const W = Math.min(width - 72, 400);
  const { iq, lo = iq - 10, hi = iq + 10, right } = rec;
  const pct = percentile(iq);
  const band = iq >= 130 ? 4 : iq >= 115 ? 3 : iq >= 85 ? 2 : iq >= 70 ? 1 : 0;
  // signs that the answers measure hurry, not reasoning
  const hard = out.resp.filter((r) => r.level >= 5 && !r.skip);
  const rushed = hard.filter((r) => (r.ms ?? 1e9) < 4000).length >= Math.max(4, hard.length / 3);
  const skips = out.resp.filter((r) => r.skip).length;
  const notes = [
    out.timeout && t('iq.wTime', { n: out.resp.length, all: N }),
    rushed && t('iq.wFast'),
    skips >= 4 && t('iq.wSkip', { n: skips }),
    prev.length > 0 && t('iq.wRetake'),
  ].filter(Boolean) as string[];
  const share = () => {
    play('tap');
    Share.share({ message: t('iq.shareMsg', { iq, pct: Math.round(pct), link: APP_LINK }) }).catch(() => {});
  };
  return (
    <Screen>
      <TopBar title={t('iq.title')} onBack={onBack} />
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 30 }}>
        {iq >= 115 && !rushed && <Confetti count={40} />}
        <PopIn>
          <Card style={{ alignItems: 'center', gap: 8 }}>
            <PixelText size={9} color={C.sub}>{t('iq.yourIQ')}</PixelText>
            <PixelText size={44} color={C.warn}>{iq}</PixelText>
            <PixelText size={9}>{t(`iq.band${band}` as 'iq.band0')}</PixelText>
            <Text style={[st.txt, { textAlign: 'center' }]}>{t('iq.pct', { pct: pct < 1 ? '<1' : pct >= 99 ? pct.toFixed(1) : Math.round(pct) })}</Text>
            <Bell iq={iq} lo={lo} hi={hi} width={W} />
            <Text style={[st.txt, { textAlign: 'center' }]}>{t('iq.range', { lo, hi })}</Text>
            <Text style={st.sub}>{t('iq.stats', { right, n: out.resp.length, min: Math.floor(ms / 60000), sec: String(Math.floor((ms % 60000) / 1000)).padStart(2, '0') })}</Text>
            {prev.length > 0 && <Text style={st.sub}>{t('iq.prev', { list: prev.slice(-4).map((p) => p.iq).join(' → ') })}</Text>}
          </Card>
        </PopIn>
        {notes.length > 0 && (
          <Card style={{ gap: 6, borderColor: C.bad }}>
            <PixelText size={9} color={C.bad}>{t('iq.wTitle')}</PixelText>
            {notes.map((n) => (
              <Text key={n} style={st.sub}>• {n}</Text>
            ))}
          </Card>
        )}
        <Card style={{ gap: 6 }}>
          <PixelText size={9} color={C.warn}>{t('iq.honestTitle')}</PixelText>
          <Text style={st.sub}>{t('iq.honestResult')}</Text>
        </Card>
        {!YANDEX && <Button title={t('iq.share')} color={C.good} onPress={share} />}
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
