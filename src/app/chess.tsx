import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Confetti, PopIn, Pulse, useShake } from '../components/anim';
import { Board } from '../components/board/Board';
import { boardSize, PlayerRow, ResultOverlay } from '../components/board/GameUI';
import { ChessPiece } from '../components/board/Pieces';
import { ModeMenu } from '../components/board/ModeMenu';
import { Button, Card, PixelText, Screen, TopBar } from '../components/ui';
import { botMove, Color, colorOf, fromFEN, legalMoves, makeMove, matingMoves, Move, Position, positionKey, status, Status } from '../lib/chess/engine';
import { MATE_IN_ONE } from '../lib/chess/puzzles';
import { BOTS } from '../lib/bots';
import { useNav } from '../lib/nav';
import { RateResult, rankOf, useProgress } from '../lib/progress';
import { TC, TIME_CONTROLS, useClock } from '../lib/useClock';
import { play } from '../lib/sound';
import { C, PIXEL } from '../lib/theme';
import { t } from '../lib/i18n';

type Mode = { kind: 'menu' } | { kind: 'bot'; level: 1 | 2 | 3; you: Color; tc: TC | null } | { kind: 'friend'; tc: TC | null } | { kind: 'puzzles' };


export default function ChessScreen() {
  const nav = useNav();
  const [mode, setMode] = useState<Mode>({ kind: 'menu' });
  const [round, setRound] = useState(0);
  const menu = () => setMode({ kind: 'menu' });
  if (mode.kind === 'menu') return <Menu onBack={nav.back} onPick={setMode} />;
  if (mode.kind === 'puzzles') return <Puzzles onBack={menu} />;
  return <Game key={JSON.stringify(mode) + round} mode={mode} onMenu={menu} onAgain={() => setRound((r) => r + 1)} />;
}

function Menu({ onBack, onPick }: { onBack: () => void; onPick: (m: Mode) => void }) {
  const nav = useNav();
  const { state } = useProgress();
  const r = state.ratings.chess;
  return (
    <ModeMenu
      title={t('b.chess')}
      rating={r}
      rank={rankOf(r)}
      rec={state.board.chess}
      defaultTc={3}
      piece={(side, kind, size) => <ChessPiece piece={side === 'w' ? kind.toUpperCase() : kind} size={size} />}
      fourth={{ label: t('b.puzzles'), color: C.accent, icon: <ChessPiece piece="Q" size={38} />, onPress: () => onPick({ kind: 'puzzles' }) }}
      onBack={onBack}
      onBot={(level, you, tc) => onPick({ kind: 'bot', level, you, tc })}
      onFriend={(tc) => onPick({ kind: 'friend', tc })}
      onOnline={() => nav.push('/online/chess')}
    />
  );
}

const PROMOS = ['q', 'r', 'b', 'n'];

function Game({ mode, onMenu, onAgain }: { mode: Extract<Mode, { kind: 'bot' } | { kind: 'friend' }>; onMenu: () => void; onAgain: () => void }) {
  const { width } = useWindowDimensions();
  const size = boardSize(width);
  const { state, rate, playedFriendly } = useProgress();
  const [pos, setPos] = useState<Position>(() => fromFEN());
  const [stack, setStack] = useState<Position[]>([]);
  const [keys, setKeys] = useState<string[]>(() => [positionKey(fromFEN())]);
  const [sel, setSel] = useState<number | null>(null);
  const [last, setLast] = useState<number[]>([]);
  const [promo, setPromo] = useState<{ from: number; to: number } | null>(null);
  const [st8, setSt8] = useState<Status>({ over: false, check: false });
  const [rated, setRated] = useState<RateResult | null>(null);
  const [thinking, setThinking] = useState(false);
  const done = useRef(false);

  const bot = mode.kind === 'bot' ? mode : null;
  const botInfo = bot ? BOTS[bot.level - 1] : null;
  const you = bot?.you ?? pos.turn;
  const legal = useMemo(() => legalMoves(pos), [pos]);
  const targets = sel === null ? [] : legal.filter((m) => m.from === sel).map((m) => m.to);

  const finish = useCallback(
    (s: Extract<Status, { over: true }>) => {
      if (done.current) return;
      done.current = true;
      if (bot && botInfo) {
        const res = s.result === 'draw' ? 'draw' : s.result === bot.you ? 'win' : 'loss';
        play(res === 'win' ? 'win' : res === 'loss' ? 'lose' : 'draw');
        setRated(rate('chess', botInfo.rating, res, res === 'win' ? botInfo.xp : res === 'draw' ? 15 : 5));
      } else {
        play(s.result === 'draw' ? 'draw' : 'win');
        playedFriendly(15);
      }
    },
    [bot, botInfo, rate, playedFriendly],
  );

  // latest position and history, so a move always applies to what is on the board
  const cur = useRef({ pos, keys });
  cur.current = { pos, keys };

  const apply = useCallback(
    (m: Move) => {
      const { pos: p, keys: k } = cur.current;
      const n = makeMove(p, m);
      const nk = [...k, positionKey(n)];
      const s = status(n, nk);
      cur.current = { pos: n, keys: nk };
      setPos(n);
      setStack((st) => [...st, p]);
      setKeys(nk);
      setSt8(s);
      setLast([m.from, m.to]);
      setSel(null);
      if (s.over) finish(s);
      else play(s.check ? 'check' : m.capture ? 'capture' : 'move');
    },
    [finish],
  );

  // bot turn
  useEffect(() => {
    if (!bot || st8.over || pos.turn === bot.you) return;
    setThinking(true);
    const t = setTimeout(() => {
      const m = botMove(pos, bot.level);
      setThinking(false);
      if (m) apply(m);
    }, 380);
    return () => clearTimeout(t);
  }, [pos, bot, st8.over, apply]);

  const press = (i: number) => {
    if (st8.over || thinking || promo) return;
    if (bot && pos.turn !== bot.you) return;
    const x = pos.b[i];
    if (sel !== null && targets.includes(i)) {
      const ms = legal.filter((m) => m.from === sel && m.to === i);
      if (ms.some((m) => m.promo)) setPromo({ from: sel, to: i });
      else apply(ms[0]);
      return;
    }
    if (x && (x === x.toUpperCase() ? 'w' : 'b') === pos.turn) {
      play('tap');
      setSel(i);
    } else setSel(null);
  };

  const resign = () => {
    if (st8.over) return;
    const loser = bot ? bot.you : pos.turn;
    const s: Status = { over: true, result: loser === 'w' ? 'b' : 'w', reason: 'Сдача' };
    setSt8(s);
    finish(s);
  };

  const undo = () => {
    if (!stack.length || st8.over) return;
    const prev = stack[stack.length - 1];
    setPos(prev);
    setSt8(status(prev));
    cur.current = { pos: prev, keys: keys.slice(0, -1) };
    setStack((s) => s.slice(0, -1));
    setKeys((k) => k.slice(0, -1));
    setLast([]);
    setSel(null);
  };

  // clocks start with the first move and stop when the game is over
  const clock = useClock(mode.tc, pos.turn, keys.length > 1 && !st8.over, (side) => {
    const winner: Color = side === 'w' ? 'b' : 'w';
    const canMate = cur.current.pos.b.some((x) => x && colorOf(x) === winner && x.toLowerCase() !== 'k');
    const s: Status = canMate
      ? { over: true, result: winner, reason: 'Время вышло' }
      : { over: true, result: 'draw', reason: 'Время вышло, но матовать нечем' };
    setSt8(s);
    setSel(null);
    setPromo(null);
    finish(s);
  });

  const kingInCheck = !st8.over && st8.check ? pos.b.indexOf(pos.turn === 'w' ? 'K' : 'k') : null;
  const flipped = bot?.you === 'b';
  const top: Color = flipped ? 'w' : 'b';
  const bottom: Color = flipped ? 'b' : 'w';
  const label = (c: Color) =>
    bot
      ? c === bot.you
        ? { name: t('c.youUp'), sub: `${state.ratings.chess} · ${rankOf(state.ratings.chess)}` }
        : { name: t('b.bot', { name: botInfo!.name.toUpperCase() }), sub: thinking ? t('b.thinking') : t('b.botRating', { r: botInfo!.rating }) }
      : { name: c === 'w' ? t('b.player1') : t('b.player2'), sub: c === 'w' ? t('b.white') : t('b.black') };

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

  return (
    <Screen>
      <TopBar title={bot ? t('b.game') : t('b.together')} onBack={onMenu} />
      <View style={{ gap: 10 }}>
        <PlayerRow {...label(top)} color={top === 'w' ? '#f6f1e3' : '#2b2b2b'} active={!st8.over && pos.turn === top} clock={clock?.[top]} />
        <Board
          size={size}
          flipped={flipped}
          coords
          selected={sel}
          targets={targets}
          last={last}
          danger={kingInCheck}
          onPress={press}
          renderPiece={(i, cell) => (pos.b[i] ? <ChessPiece piece={pos.b[i]} size={cell} /> : null)}
        />
        <PlayerRow {...label(bottom)} color={bottom === 'w' ? '#f6f1e3' : '#2b2b2b'} active={!st8.over && pos.turn === bottom} clock={clock?.[bottom]} />
        {!st8.over && st8.check && (
          <Pulse style={{ alignSelf: 'center' }}>
            <PixelText size={11} color={C.bad}>{t('b.check')}</PixelText>
          </Pulse>
        )}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {!bot && <Button title={t('b.undo')} variant="ghost" onPress={undo} style={{ flex: 1 }} />}
          <Button title={t('b.resign')} variant="ghost" onPress={resign} style={{ flex: 1 }} />
        </View>
      </View>

      {promo && (
        <View style={st.promo}>
          <PixelText size={10}>{t('b.promote')}</PixelText>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            {PROMOS.map((t) => {
              const pc = pos.turn === 'w' ? t.toUpperCase() : t;
              return (
                <Pressable
                  key={t}
                  style={st.promoBtn}
                  onPress={() => {
                    const m = legal.find((x) => x.from === promo.from && x.to === promo.to && x.promo === pc);
                    setPromo(null);
                    if (m) apply(m);
                  }}
                >
                  <ChessPiece piece={pc} size={44} />
                </Pressable>
              );
            })}
          </View>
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

function Puzzles({ onBack }: { onBack: () => void }) {
  const { width } = useWindowDimensions();
  const size = boardSize(width);
  const { state, rate } = useProgress();
  const seen = useRef<Set<number>>(new Set());
  const pick = useCallback(() => {
    const r = state.ratings.puzzles;
    const pool = MATE_IN_ONE.map((p, i) => ({ ...p, i })).filter((p) => !seen.current.has(p.i));
    const list = (pool.length ? pool : MATE_IN_ONE.map((p, i) => ({ ...p, i }))).sort((a, b) => Math.abs(a.rating - r) - Math.abs(b.rating - r)).slice(0, 8);
    const p = list[Math.floor(Math.random() * list.length)];
    seen.current.add(p.i);
    return p;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [puz, setPuz] = useState(pick);
  const [pos, setPos] = useState(() => fromFEN(puz.fen));
  const [sel, setSel] = useState<number | null>(null);
  const shaker = useShake();
  const [phase, setPhase] = useState<'solve' | 'right' | 'wrong'>('solve');
  const [hint, setHint] = useState<number[]>([]);
  const [last, setLast] = useState<number[]>([]);
  const [streak, setStreak] = useState(0);
  const [res, setRes] = useState<RateResult | null>(null);

  const legal = useMemo(() => legalMoves(pos), [pos]);
  const targets = sel === null || phase !== 'solve' ? [] : legal.filter((m) => m.from === sel).map((m) => m.to);
  const side = fromFEN(puz.fen).turn;

  const press = (i: number) => {
    if (phase !== 'solve') return;
    const x = pos.b[i];
    if (sel !== null && targets.includes(i)) {
      const mates = matingMoves(fromFEN(puz.fen));
      const ok = mates.find((m) => m.from === sel && m.to === i);
      const mv = ok ?? legal.find((m) => m.from === sel && m.to === i && (!m.promo || m.promo.toLowerCase() === 'q'))!;
      setPos(makeMove(pos, mv));
      setLast([mv.from, mv.to]);
      setSel(null);
      if (ok) {
        play('win');
        setPhase('right');
        setStreak((s) => s + 1);
        setRes(rate('puzzles', puz.rating, 'win', 10));
      } else {
        play('lose');
        setPhase('wrong');
        shaker.shake();
        setStreak(0);
        setHint([mates[0].from, mates[0].to]);
        setRes(rate('puzzles', puz.rating, 'loss', 2));
      }
      return;
    }
    if (x && (x === x.toUpperCase() ? 'w' : 'b') === side) {
      play('tap');
      setSel(i);
    } else setSel(null);
  };

  const next = () => {
    const p = pick();
    setPuz(p);
    setPos(fromFEN(p.fen));
    setPhase('solve');
    setHint([]);
    setLast([]);
    setSel(null);
    setRes(null);
  };

  return (
    <Screen>
      <TopBar title={t('b.puzzles')} onBack={onBack} right={<PixelText size={10} color={C.warn}>{state.ratings.puzzles}</PixelText>} />
      <View style={{ gap: 12 }}>
        <Card style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <PixelText size={11}>{side === 'w' ? t('pz.whiteMove') : t('pz.blackMove')}</PixelText>
            <Text style={st.sub}>{t('pz.task')}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <PixelText size={8} color={C.sub}>{t('pz.puzzle')}</PixelText>
            <PixelText size={11} color={C.warn}>{puz.rating}</PixelText>
          </View>
        </Card>
        {phase === 'right' && <Confetti count={30} />}
        <Animated.View style={shaker.style}>
        <Board
          size={size}
          flipped={side === 'b'}
          coords
          selected={sel}
          targets={targets}
          last={last}
          hint={hint}
          onPress={press}
          renderPiece={(i, cell) => (pos.b[i] ? <ChessPiece piece={pos.b[i]} size={cell} /> : null)}
        />
        </Animated.View>
        {phase === 'solve' ? (
          <Text style={[st.sub, { textAlign: 'center' }]}>{t('pz.streak', { n: streak })}</Text>
        ) : (
          <PopIn>
          <Card style={{ gap: 8, alignItems: 'center' }}>
            <PixelText size={13} color={phase === 'right' ? C.good : C.bad}>{phase === 'right' ? t('pz.right') : t('pz.wrong')}</PixelText>
            {phase === 'wrong' && <Text style={st.sub}>{t('pz.shown')}</Text>}
            {res && (
              <PixelText size={10} color={res.delta >= 0 ? C.good : C.bad}>
                {res.before} → {res.after} ({res.delta >= 0 ? '+' : ''}
                {res.delta})
              </PixelText>
            )}
            <Button title={t('pz.next')} color={C.good} onPress={next} style={{ alignSelf: 'stretch' }} />
          </Card>
          </PopIn>
        )}
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  sub: { color: C.sub, fontSize: 13, lineHeight: 18 },
  txt: { color: C.text, fontSize: 15 },
  seg: { flexDirection: 'row', borderWidth: 3, borderColor: C.border },
  segTc: { paddingHorizontal: 2, justifyContent: 'center' },
  segTcTxt: { fontSize: 7, textAlign: 'center', lineHeight: 12 },
  segBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', backgroundColor: C.card },
  segOn: { backgroundColor: C.warn },
  segTxt: { fontFamily: PIXEL, fontSize: 9, color: C.text },
  promo: { position: 'absolute', left: 20, right: 20, top: '35%', backgroundColor: C.card, borderWidth: 4, borderColor: C.text, padding: 16, alignItems: 'center', zIndex: 5 },
  promoBtn: { backgroundColor: '#c9d1ff', padding: 4, borderWidth: 3, borderColor: C.bg },
});
