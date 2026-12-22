import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Confetti, PopIn, Pulse, useShake } from '../components/anim';
import { Board } from '../components/board/Board';
import { boardSize, PlayerRow, ResultOverlay } from '../components/board/GameUI';
import { ChessPiece } from '../components/board/Pieces';
import { ModeMenu } from '../components/board/ModeMenu';
import { Button, Card, PixelText, Screen, TopBar } from '../components/ui';
import { botMove, Color, colorOf, fromFEN, inCheck, legalMoves, makeMove, Move, Position, positionKey, status, Status } from '../lib/chess/engine';
import { material, san } from '../lib/chess/notation';
import { MoveList, ReviewArrows, Tool, ToolBar } from '../components/board/ChessTools';
import { nextTheme } from '../lib/boardTheme';
import { setSetting, useSettings } from '../lib/settings';
import { confirmAsk } from '../lib/confirm';
import { Puzzles } from '../components/board/Puzzles';
import { BOTS } from '../lib/bots';
import { useNav } from '../lib/nav';
import { RateResult, rankOf, useProgress } from '../lib/progress';
import { TC, TIME_CONTROLS, useClock } from '../lib/useClock';
import { useWide } from '../lib/useWide';
import { play } from '../lib/sound';
import { C, PIXEL } from '../lib/theme';
import { t } from '../lib/i18n';

type Mode = { kind: 'menu' } | { kind: 'bot'; level: 1 | 2 | 3; you: Color; tc: TC | null } | { kind: 'friend'; tc: TC | null } | { kind: 'puzzles' };


export default function ChessScreen() {
  const nav = useNav();
  const daily = nav.params.mode === 'daily';
  const direct = daily || nav.params.mode === 'puzzles'; // opened straight into puzzles
  const [mode, setMode] = useState<Mode>(direct ? { kind: 'puzzles' } : { kind: 'menu' });
  const [round, setRound] = useState(0);
  const menu = () => setMode({ kind: 'menu' });
  if (mode.kind === 'menu') return <Menu onBack={nav.back} onPick={setMode} />;
  if (mode.kind === 'puzzles') return <Puzzles onBack={direct ? nav.back : menu} daily={daily} />;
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
  const { wide, width, big } = useWide();
  const size = wide ? big : boardSize(width);
  const { state, rate, playedFriendly } = useProgress();
  const settings = useSettings();
  // the whole game: positions after each move (0 = start), the moves and their notation
  const [hist, setHist] = useState<Position[]>(() => [fromFEN()]);
  const [moves, setMoves] = useState<Move[]>([]);
  const [sans, setSans] = useState<string[]>([]);
  const [keys, setKeys] = useState<string[]>(() => [positionKey(fromFEN())]);
  const [view, setView] = useState<number | null>(null); // a past position being looked at
  const [sel, setSel] = useState<number | null>(null);
  const [promo, setPromo] = useState<{ from: number; to: number } | null>(null);
  const [st8, setSt8] = useState<Status>({ over: false, check: false });
  const [rated, setRated] = useState<RateResult | null>(null);
  const [thinking, setThinking] = useState(false);
  const [hint, setHint] = useState<number[]>([]);
  const [assisted, setAssisted] = useState(false);
  const [turned, setTurned] = useState(false);
  const [review, setReview] = useState(false);
  const done = useRef(false);
  const assistedRef = useRef(false);

  const pos = hist[hist.length - 1];
  const bot = mode.kind === 'bot' ? mode : null;
  const botInfo = bot ? BOTS[bot.level - 1] : null;
  const legal = useMemo(() => legalMoves(pos), [pos]);
  const targets = sel === null ? [] : legal.filter((m) => m.from === sel).map((m) => m.to);

  const finish = useCallback(
    (s: Extract<Status, { over: true }>) => {
      if (done.current) return;
      done.current = true;
      if (bot && botInfo && !assistedRef.current) {
        const res = s.result === 'draw' ? 'draw' : s.result === bot.you ? 'win' : 'loss';
        play(res === 'win' ? 'win' : res === 'loss' ? 'lose' : 'draw');
        setRated(rate('chess', botInfo.rating, res, res === 'win' ? botInfo.xp : res === 'draw' ? 15 : 5));
      } else {
        const lost = bot && s.result !== 'draw' && s.result !== bot.you;
        play(s.result === 'draw' ? 'draw' : lost ? 'lose' : 'win');
        playedFriendly(15);
      }
    },
    [bot, botInfo, rate, playedFriendly],
  );

  // latest game, so a move always applies to what is on the board
  const cur = useRef({ hist, keys, moves, sans });
  cur.current = { hist, keys, moves, sans };

  const apply = useCallback(
    (m: Move) => {
      const { hist: h, keys: k, moves: ms, sans: ss } = cur.current;
      const p = h[h.length - 1];
      const n = makeMove(p, m);
      const nk = [...k, positionKey(n)];
      const s = status(n, nk);
      const next = { hist: [...h, n], keys: nk, moves: [...ms, m], sans: [...ss, san(p, m)] };
      cur.current = next;
      setHist(next.hist);
      setKeys(nk);
      setMoves(next.moves);
      setSans(next.sans);
      setSt8(s);
      setSel(null);
      setHint([]);
      setView(null);
      if (s.over) finish(s);
      else play(s.check ? 'check' : m.capture ? 'capture' : 'move');
    },
    [finish],
  );

  // bot turn
  useEffect(() => {
    if (!bot || st8.over || pos.turn === bot.you) return;
    setThinking(true);
    const id = setTimeout(() => {
      const m = botMove(pos, bot.level);
      setThinking(false);
      if (m) apply(m);
    }, 380);
    return () => clearTimeout(id);
  }, [pos, bot, st8.over, apply]);

  const press = (i: number) => {
    if (view !== null) return setView(null); // back to the live position first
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

  /** Hints and take-backs against the bot make the game unrated (asked once) */
  const allowHelp = async () => {
    if (!bot || assistedRef.current) return true;
    if (!(await confirmAsk(t('ch.helpTitle'), t('ch.helpMsg'), t('ch.helpOk')))) return false;
    assistedRef.current = true;
    setAssisted(true);
    return true;
  };

  const showHint = async () => {
    if (st8.over || thinking || (bot && pos.turn !== bot.you)) return;
    if (!(await allowHelp())) return;
    const m = botMove(pos, 3);
    if (!m) return;
    play('pop');
    setView(null);
    setSel(m.from);
    setHint([m.from, m.to]);
  };

  const undo = async () => {
    if (st8.over || thinking) return;
    // against the bot take back the bot's answer and your move
    const n = bot ? (pos.turn === bot.you ? 2 : 1) : 1;
    if (moves.length < n) return;
    if (!(await allowHelp())) return;
    const h = hist.slice(0, -n);
    const prev = h[h.length - 1];
    cur.current = { hist: h, keys: keys.slice(0, -n), moves: moves.slice(0, -n), sans: sans.slice(0, -n) };
    setHist(h);
    setKeys(cur.current.keys);
    setMoves(cur.current.moves);
    setSans(cur.current.sans);
    setSt8(status(prev));
    setSel(null);
    setHint([]);
    setView(null);
    play('whoosh');
  };

  const resign = async () => {
    if (st8.over) return;
    if (!(await confirmAsk(t('b.resign'), t('ch.resignMsg'), t('b.resign')))) return;
    const loser = bot ? bot.you : pos.turn;
    const s: Status = { over: true, result: loser === 'w' ? 'b' : 'w', reason: 'Сдача' };
    setSt8(s);
    finish(s);
  };

  // clocks start with the first move and stop when the game is over
  const clock = useClock(mode.tc, pos.turn, keys.length > 1 && !st8.over, (side) => {
    const winner: Color = side === 'w' ? 'b' : 'w';
    const p = cur.current.hist[cur.current.hist.length - 1];
    const canMate = p.b.some((x) => x && colorOf(x) === winner && x.toLowerCase() !== 'k');
    const s: Status = canMate
      ? { over: true, result: winner, reason: 'Время вышло' }
      : { over: true, result: 'draw', reason: 'Время вышло, но матовать нечем' };
    setSt8(s);
    setSel(null);
    setPromo(null);
    finish(s);
  });

  // what the board shows: the live game or a past position
  const at = view ?? moves.length;
  const shown = hist[at];
  const live = at === moves.length;
  const lastShown = at > 0 ? [moves[at - 1].from, moves[at - 1].to] : [];
  const showCheck = live && !st8.over && st8.check;
  const kingInCheck = live ? (showCheck ? pos.b.indexOf(pos.turn === 'w' ? 'K' : 'k') : null) : inCheck(shown) ? shown.b.indexOf(shown.turn === 'w' ? 'K' : 'k') : null;
  const mat = material(shown.b);

  const flipped = (bot?.you === 'b') !== turned;
  const top: Color = flipped ? 'w' : 'b';
  const bottom: Color = flipped ? 'b' : 'w';
  const label = (c: Color) =>
    bot
      ? c === bot.you
        ? { name: t('c.youUp'), sub: `${state.ratings.chess} · ${rankOf(state.ratings.chess)}` }
        : { name: t('b.bot', { name: botInfo!.name.toUpperCase() }), sub: thinking ? t('b.thinking') : t('b.botRating', { r: botInfo!.rating }) }
      : { name: c === 'w' ? t('b.player1') : t('b.player2'), sub: c === 'w' ? t('b.white') : t('b.black') };
  const taken = (c: Color) => (c === 'w' ? mat.byWhite : mat.byBlack.map((k) => k.toUpperCase()));
  const adv = (c: Color) => (c === 'w' ? mat.diff : -mat.diff);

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

  const myTurn = !st8.over && !thinking && (!bot || pos.turn === bot.you);
  const tools: Tool[] = st8.over
    ? [
        { key: 'flip', label: t('ch.flip'), glyph: '⇅', onPress: () => (play('tap'), setTurned((x) => !x)) },
        { key: 'theme', label: t('ch.theme'), icon: 'palette', onPress: () => (play('select'), setSetting('board', nextTheme(settings.board, state.boards))) },
        { key: 'again', label: t('ch.again'), icon: 'play', onPress: onAgain },
      ]
    : [
        { key: 'undo', label: t('b.undo'), glyph: '↶', onPress: undo, disabled: !moves.length || thinking },
        ...(bot ? [{ key: 'hint', label: t('ch.hint'), icon: 'target' as const, onPress: showHint, disabled: !myTurn, on: hint.length > 0 }] : []),
        { key: 'flip', label: t('ch.flip'), glyph: '⇅', onPress: () => (play('tap'), setTurned((x) => !x)) },
        { key: 'theme', label: t('ch.theme'), icon: 'palette', onPress: () => (play('select'), setSetting('board', nextTheme(settings.board, state.boards))) },
        { key: 'resign', label: t('b.resign'), icon: 'flag', onPress: resign },
      ];

  const topRow = <PlayerRow {...label(top)} color={top === 'w' ? '#f6f1e3' : '#2b2b2b'} active={!st8.over && pos.turn === top} clock={clock?.[top]} taken={taken(top)} adv={adv(top)} />;
  const bottomRow = <PlayerRow {...label(bottom)} color={bottom === 'w' ? '#f6f1e3' : '#2b2b2b'} active={!st8.over && pos.turn === bottom} clock={clock?.[bottom]} taken={taken(bottom)} adv={adv(bottom)} />;
  const board = (
    <Board
          size={size}
          flipped={flipped}
          coords
          selected={live ? sel : null}
          targets={live ? targets : []}
          last={lastShown}
          danger={kingInCheck}
          hint={live ? hint : []}
          onPress={press}
          renderPiece={(i, cell) => (shown.b[i] ? <ChessPiece piece={shown.b[i]} size={cell} /> : null)}
        />
  );
  const notes = (
    <>
        {!live && (
          <Pressable onPress={() => setView(null)} style={st.pastNote}>
            <Text style={[st.sub, { color: C.bg, textAlign: 'center', fontWeight: '700' }]}>{t('ch.past', { n: at })}</Text>
          </Pressable>
        )}
        {showCheck && (
          <Pulse style={{ alignSelf: 'center' }}>
            <PixelText size={11} color={C.bad}>{t('b.check')}</PixelText>
          </Pulse>
        )}
        {assisted && !st8.over && <Text style={[st.sub, { textAlign: 'center' }]}>{t('ch.unrated')}</Text>}
    </>
  );
  const moveList = <MoveList sans={sans} at={at} tall={wide} onPick={(n) => setView(n === moves.length ? null : n)} />;
  const arrows = moves.length > 0 && <ReviewArrows at={at} total={moves.length} onGo={(n) => setView(n === moves.length ? null : n)} />;

  return (
    <Screen wide>
      <TopBar title={bot ? t('b.game') : t('b.together')} onBack={onMenu} />
      {wide ? (
        <View style={st.split}>
          {board}
          <View style={[st.panel, { height: size + 8 }]}>
            {topRow}
            {moveList ?? null}
            {notes}
            <View style={{ flexGrow: 1 }} />
            {arrows}
            <ToolBar tools={tools} />
            {bottomRow}
          </View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ gap: 8, paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
          {topRow}
          {board}
          {bottomRow}
          {notes}
          {moveList}
          {arrows}
          <ToolBar tools={tools} />
        </ScrollView>
      )}

      {promo && (
        <View style={[st.promo, wide && st.promoWide]}>
          <PixelText size={10}>{t('b.promote')}</PixelText>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            {PROMOS.map((k) => {
              const pc = pos.turn === 'w' ? k.toUpperCase() : k;
              return (
                <Pressable
                  key={k}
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
          <Pressable onPress={() => (setPromo(null), setSel(null))} hitSlop={8} style={{ marginTop: 12 }}>
            <Text style={st.sub}>{t('c.cancel')}</Text>
          </Pressable>
        </View>
      )}

      {st8.over && !review && (
        <ResultOverlay
          title={title}
          reason={st8.reason}
          win={win}
          rated={rated}
          onAgain={onAgain}
          onMenu={onMenu}
          onReview={moves.length ? () => (play('tap'), setReview(true), setView(0)) : undefined}
        />
      )}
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
  split: { flexDirection: 'row', justifyContent: 'center', gap: 24 },
  panel: { width: 360, gap: 10 },
  promoWide: { left: 120, right: undefined, width: 460 },
  promo: { position: 'absolute', left: 20, right: 20, top: '35%', backgroundColor: C.card, borderWidth: 4, borderColor: C.text, padding: 16, alignItems: 'center', zIndex: 5 },
  pastNote: { backgroundColor: C.warn, paddingVertical: 6 },
  promoBtn: { backgroundColor: '#c9d1ff', padding: 4, borderWidth: 3, borderColor: C.bg },
});
