import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Board } from '../components/board/Board';
import { boardSize, PlayerRow, ResultOverlay } from '../components/board/GameUI';
import { CheckerPiece } from '../components/board/Pieces';
import { Button, Card, PixelText, Screen, TopBar } from '../components/ui';
import { botMove, CMove, CPos, CStatus, legalMoves, makeMove, Side, sideOf, startPos, status } from '../lib/checkers/engine';
import { BOTS } from '../lib/bots';
import { useNav } from '../lib/nav';
import { RateResult, rankOf, useProgress } from '../lib/progress';
import { TC, TIME_CONTROLS, useClock } from '../lib/useClock';
import { play } from '../lib/sound';
import { C, PIXEL } from '../lib/theme';

type Mode = { kind: 'menu' } | { kind: 'bot'; level: 1 | 2 | 3; you: Side; tc: TC | null } | { kind: 'friend'; tc: TC | null };

export default function CheckersScreen() {
  const nav = useNav();
  const [mode, setMode] = useState<Mode>({ kind: 'menu' });
  const [round, setRound] = useState(0);
  if (mode.kind === 'menu') return <Menu onBack={nav.back} onPick={setMode} />;
  return <Game key={JSON.stringify(mode) + round} mode={mode} onMenu={() => setMode({ kind: 'menu' })} onAgain={() => setRound((r) => r + 1)} />;
}

function Menu({ onBack, onPick }: { onBack: () => void; onPick: (m: Mode) => void }) {
  const nav = useNav();
  const { state } = useProgress();
  const [you, setYou] = useState<Side>('w');
  const [tci, setTci] = useState(0);
  const tc = TIME_CONTROLS[tci].tc;
  const r = state.ratings.checkers;
  const rec = state.board.checkers;
  return (
    <Screen>
      <TopBar title="ШАШКИ" onBack={onBack} />
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 30 }}>
        <Card style={{ alignItems: 'center', gap: 6 }}>
          <PixelText size={9} color={C.sub}>ТВОЙ РЕЙТИНГ</PixelText>
          <PixelText size={28} color={C.warn}>{r}</PixelText>
          <PixelText size={10}>{rankOf(r).toUpperCase()}</PixelText>
          <Text style={st.sub}>
            Побед {rec.w} · Поражений {rec.l} · Ничьих {rec.d}
          </Text>
        </Card>
        <Card>
          <Text style={st.sub}>
            Русские шашки: бить обязательно, бить можно назад, дамка ходит на любое расстояние. Шашка, дошедшая до края во время взятия, сразу бьёт дальше как дамка.
          </Text>
        </Card>

        <PixelText size={11}>ВРЕМЯ НА ПАРТИЮ</PixelText>
        <View style={st.seg}>
          {TIME_CONTROLS.map((t, i) => (
            <Pressable
              key={t.label}
              onPress={() => {
                play('select');
                setTci(i);
              }}
              style={[st.segBtn, st.segTc, tci === i && st.segOn]}
            >
              <Text style={[st.segTxt, st.segTcTxt, tci === i && { color: C.bg }]}>{t.label}</Text>
            </Pressable>
          ))}
        </View>

        <PixelText size={11} style={{ marginTop: 6 }}>ПРОТИВ КОМПЬЮТЕРА</PixelText>
        <View style={st.seg}>
          {(['w', 'b'] as const).map((c) => (
            <Pressable
              key={c}
              onPress={() => {
                play('select');
                setYou(c);
              }} style={[st.segBtn, you === c && st.segOn]}>
              <Text style={[st.segTxt, you === c && { color: C.bg }]}>{c === 'w' ? 'Белыми' : 'Красными'}</Text>
            </Pressable>
          ))}
        </View>
        {BOTS.map((b) => (
          <Button key={b.level} title={`${b.name} · ${b.rating}`} color={b.level === 1 ? C.good : b.level === 2 ? C.warn : C.accent} onPress={() => onPick({ kind: 'bot', level: b.level, you, tc })} />
        ))}
        <PixelText size={11} style={{ marginTop: 6 }}>С ДРУГОМ</PixelText>
        <Button title="Вдвоём на одном телефоне" color="#6bc5ff" onPress={() => onPick({ kind: 'friend', tc })} />
        <Button title="Онлайн: друг или соперник" color={C.good} onPress={() => nav.push('/online/checkers')} />
      </ScrollView>
    </Screen>
  );
}

function Game({ mode, onMenu, onAgain }: { mode: Extract<Mode, { kind: 'bot' } | { kind: 'friend' }>; onMenu: () => void; onAgain: () => void }) {
  const { width } = useWindowDimensions();
  const size = boardSize(width);
  const { state, rate, playedFriendly } = useProgress();
  const [pos, setPos] = useState<CPos>(startPos);
  const [stack, setStack] = useState<CPos[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [last, setLast] = useState<number[]>([]);
  const [st8, setSt8] = useState<CStatus>({ over: false });
  const [rated, setRated] = useState<RateResult | null>(null);
  const [thinking, setThinking] = useState(false);
  const done = useRef(false);
  const cur = useRef(pos);
  cur.current = pos;

  const bot = mode.kind === 'bot' ? mode : null;
  const botInfo = bot ? BOTS[bot.level - 1] : null;
  const legal = useMemo(() => legalMoves(pos), [pos]);
  const movable = useMemo(() => [...new Set(legal.map((m) => m.path[0]))], [legal]);
  const targets = sel === null ? [] : legal.filter((m) => m.path[0] === sel).map((m) => m.path[m.path.length - 1]);

  const finish = useCallback(
    (s: Extract<CStatus, { over: true }>) => {
      if (done.current) return;
      done.current = true;
      if (bot && botInfo) {
        const res = s.result === 'draw' ? 'draw' : s.result === bot.you ? 'win' : 'loss';
        play(res === 'win' ? 'win' : res === 'loss' ? 'lose' : 'draw');
        setRated(rate('checkers', botInfo.rating, res, res === 'win' ? botInfo.xp : res === 'draw' ? 15 : 5));
      } else {
        play(s.result === 'draw' ? 'draw' : 'win');
        playedFriendly(15);
      }
    },
    [bot, botInfo, rate, playedFriendly],
  );

  const apply = useCallback(
    (m: CMove) => {
      const p = cur.current;
      const n = makeMove(p, m);
      cur.current = n;
      const s = status(n);
      setPos(n);
      setStack((x) => [...x, p]);
      setSt8(s);
      setLast(m.path);
      setSel(null);
      if (s.over) finish(s);
      else play(m.captured.length ? 'capture' : 'move');
    },
    [finish],
  );

  useEffect(() => {
    if (!bot || st8.over || pos.turn === bot.you) return;
    setThinking(true);
    const t = setTimeout(() => {
      const m = botMove(pos, bot.level);
      setThinking(false);
      if (m) apply(m);
    }, 420);
    return () => clearTimeout(t);
  }, [pos, bot, st8.over, apply]);

  const press = (i: number) => {
    if (st8.over || thinking) return;
    if (bot && pos.turn !== bot.you) return;
    if (sel !== null && targets.includes(i)) {
      apply(legal.find((m) => m.path[0] === sel && m.path[m.path.length - 1] === i)!);
      return;
    }
    if (sideOf(pos.b[i]) === pos.turn) {
      if (movable.includes(i)) {
        play('tap');
        setSel(i);
      } else {
        play('bad');
        setSel(null);
      }
    } else setSel(null);
  };

  const resign = () => {
    if (st8.over) return;
    const loser = bot ? bot.you : pos.turn;
    const s: CStatus = { over: true, result: loser === 'w' ? 'b' : 'w', reason: 'Сдача' };
    setSt8(s);
    finish(s);
  };

  const undo = () => {
    if (!stack.length || st8.over) return;
    cur.current = stack[stack.length - 1];
    setPos(stack[stack.length - 1]);
    setStack((s) => s.slice(0, -1));
    setLast([]);
    setSel(null);
  };

  const clock = useClock(mode.tc, pos.turn, stack.length > 0 && !st8.over, (side) => {
    const s: CStatus = { over: true, result: side === 'w' ? 'b' : 'w', reason: 'Время вышло' };
    setSt8(s);
    setSel(null);
    finish(s);
  });

  const mustCapture = !st8.over && legal[0]?.captured.length > 0;
  const flipped = bot?.you === 'b';
  const top: Side = flipped ? 'w' : 'b';
  const bottom: Side = flipped ? 'b' : 'w';
  const count = (sd: Side) => pos.b.filter((x) => sideOf(x) === sd).length;
  const label = (c: Side) =>
    bot
      ? c === bot.you
        ? { name: 'ТЫ', sub: `${state.ratings.checkers} · шашек: ${count(c)}` }
        : { name: `БОТ · ${botInfo!.name.toUpperCase()}`, sub: thinking ? 'думает…' : `рейтинг ${botInfo!.rating} · шашек: ${count(c)}` }
      : { name: c === 'w' ? 'ИГРОК 1' : 'ИГРОК 2', sub: `${c === 'w' ? 'белые' : 'чёрные'} · шашек: ${count(c)}` };

  let title = '';
  let win: boolean | null = null;
  if (st8.over) {
    if (st8.result === 'draw') title = 'НИЧЬЯ';
    else if (bot) {
      win = st8.result === bot.you;
      title = win ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ';
    } else {
      win = true;
      title = st8.result === 'w' ? 'БЕЛЫЕ ПОБЕДИЛИ' : 'ЧЁРНЫЕ ПОБЕДИЛИ';
    }
  }

  return (
    <Screen>
      <TopBar title={bot ? 'ПАРТИЯ' : 'ВДВОЁМ'} onBack={onMenu} />
      <View style={{ gap: 10 }}>
        <PlayerRow {...label(top)} color={top === 'w' ? '#f6f1e3' : '#2b2b2b'} active={!st8.over && pos.turn === top} clock={clock?.[top]} />
        <Board
          size={size}
          flipped={flipped}
          selected={sel}
          targets={targets}
          last={last}
          onPress={press}
          renderPiece={(i, cell) => (pos.b[i] ? <CheckerPiece piece={pos.b[i]} size={cell * 0.86} /> : null)}
        />
        <PlayerRow {...label(bottom)} color={bottom === 'w' ? '#f6f1e3' : '#2b2b2b'} active={!st8.over && pos.turn === bottom} clock={clock?.[bottom]} />
        {mustCapture && <PixelText size={10} color={C.warn} style={{ textAlign: 'center' }}>НУЖНО БИТЬ!</PixelText>}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {!bot && <Button title="Отменить" variant="ghost" onPress={undo} style={{ flex: 1 }} />}
          <Button title="Сдаться" variant="ghost" onPress={resign} style={{ flex: 1 }} />
        </View>
      </View>
      {st8.over && (
        <ResultOverlay
          title={title}
          reason={st8.reason}
          win={win}
          rated={rated}
          onAgain={onAgain}
          onMenu={onMenu}
        />
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  sub: { color: C.sub, fontSize: 13, lineHeight: 19 },
  seg: { flexDirection: 'row', borderWidth: 3, borderColor: C.border },
  segTc: { paddingHorizontal: 2, justifyContent: 'center' },
  segTcTxt: { fontSize: 7, textAlign: 'center', lineHeight: 12 },
  segBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', backgroundColor: C.card },
  segOn: { backgroundColor: C.warn },
  segTxt: { fontFamily: PIXEL, fontSize: 9, color: C.text },
});
