import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Board } from '../components/board/Board';
import { boardSize, PlayerRow, ResultOverlay } from '../components/board/GameUI';
import { CheckerPiece } from '../components/board/Pieces';
import { ModeMenu } from '../components/board/ModeMenu';
import { Button, Card, PixelText, Screen, TopBar } from '../components/ui';
import { botMove, CMove, CPos, CStatus, legalMoves, makeMove, Side, sideOf, startPos, status } from '../lib/checkers/engine';
import { BOTS } from '../lib/bots';
import { useNav } from '../lib/nav';
import { RateResult, rankOf, useProgress } from '../lib/progress';
import { TC, TIME_CONTROLS, useClock } from '../lib/useClock';
import { Pet } from '../components/Pet';
import { useWide } from '../lib/useWide';
import { play } from '../lib/sound';
import { C, PIXEL } from '../lib/theme';
import { t } from '../lib/i18n';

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
  const [rules, setRules] = useState(false);
  const r = state.ratings.checkers;
  return (
    <ModeMenu
      title={t('b.checkers')}
      rating={r}
      rank={rankOf(r)}
      rec={state.board.checkers}
      defaultTc={0}
      piece={(side, kind, size) => <CheckerPiece piece={kind === 'n' ? side.toUpperCase() : side} size={size} />}
      fourth={{ label: t('b.rules'), color: C.accent, icon: <PixelText size={26} color={C.accent}>?</PixelText>, onPress: () => setRules((v) => !v) }}
      note={rules ? t('b.checkersRules') : undefined}
      onBack={onBack}
      onBot={(level, you, tc) => onPick({ kind: 'bot', level, you, tc })}
      onFriend={(tc) => onPick({ kind: 'friend', tc })}
      onOnline={() => nav.push('/online/checkers')}
    />
  );
}

function Game({ mode, onMenu, onAgain }: { mode: Extract<Mode, { kind: 'bot' } | { kind: 'friend' }>; onMenu: () => void; onAgain: () => void }) {
  const { wide, width, big } = useWide();
  const size = wide ? big : boardSize(width);
  const { state, rate, playedFriendly, level } = useProgress();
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
        ? { name: t('c.youUp'), sub: `${state.ratings.checkers} · ${t('b.pieces', { n: count(c) })}` }
        : { name: t('b.bot', { name: botInfo!.name.toUpperCase() }), sub: thinking ? t('b.thinking') : `${t('b.botRating', { r: botInfo!.rating })} · ${t('b.pieces', { n: count(c) })}` }
      : { name: c === 'w' ? t('b.player1') : t('b.player2'), sub: `${c === 'w' ? t('b.white') : t('b.black')} · ${t('b.pieces', { n: count(c) })}` };

  let title = '';
  let win: boolean | null = null;
  if (st8.over) {
    if (st8.result === 'draw') title = t('b.draw');
    else if (bot) {
      win = st8.result === bot.you;
      title = win ? t('b.win') : t('b.loss');
    } else {
      win = true;
      title = st8.result === 'w' ? t('b.whiteWon') : t('b.blackWon');
    }
  }

  const topRow = <PlayerRow {...label(top)} color={top === 'w' ? '#f6f1e3' : '#2b2b2b'} active={!st8.over && pos.turn === top} clock={clock?.[top]} />;
  const bottomRow = <PlayerRow {...label(bottom)} color={bottom === 'w' ? '#f6f1e3' : '#2b2b2b'} active={!st8.over && pos.turn === bottom} clock={clock?.[bottom]} />;
  const board = (
    <Board
          size={size}
          flipped={flipped}
          selected={sel}
          targets={targets}
          last={last}
          onPress={press}
          renderPiece={(i, cell) => (pos.b[i] ? <CheckerPiece piece={pos.b[i]} size={cell * 0.86} /> : null)}
        />
  );
  const must = mustCapture && <PixelText size={10} color={C.warn} style={{ textAlign: 'center' }}>{t('b.mustCapture')}</PixelText>;
  const buttons = (
    <View style={{ flexDirection: 'row', gap: 10 }}>
          {!bot && <Button title={t('b.undo')} variant="ghost" onPress={undo} style={{ flex: 1 }} />}
          <Button title={t('b.resign')} variant="ghost" onPress={resign} style={{ flex: 1 }} />
        </View>
  );

  return (
    <Screen wide>
      <TopBar title={bot ? t('b.game') : t('b.together')} onBack={onMenu} />
      {wide ? (
        <View style={st.split}>
          {board}
          <View style={[st.panel, { height: size + 8 }]}>
            {topRow}
            <View style={{ flex: 1 }}>
              <Pet mood="happy" level={level} size={170} tall />
            </View>
            {must}
            {buttons}
            {bottomRow}
          </View>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {topRow}
          {board}
          {bottomRow}
          {must}
          {buttons}
        </View>
      )}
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
  split: { flexDirection: 'row', justifyContent: 'center', gap: 24 },
  panel: { width: 360, gap: 12 },
  seg: { flexDirection: 'row', borderWidth: 3, borderColor: C.border },
  segTc: { paddingHorizontal: 2, justifyContent: 'center' },
  segTcTxt: { fontSize: 7, textAlign: 'center', lineHeight: 12 },
  segBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', backgroundColor: C.card },
  segOn: { backgroundColor: C.warn },
  segTxt: { fontFamily: PIXEL, fontSize: 9, color: C.text },
});
