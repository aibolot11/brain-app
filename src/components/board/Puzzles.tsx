// Chess puzzles: mate in 1, 2 and 3 with a puzzle rating, difficulty levels, themes and a timed "Storm".
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Confetti, PopIn, useShake } from '../anim';
import { Board } from './Board';
import { boardSize } from './GameUI';
import { ChessPiece } from './Pieces';
import { Button, Card, PixelText, Screen, TopBar } from '../ui';
import { fromFEN, legalMoves, makeMove, Move, Position } from '../../lib/chess/engine';
import { bestDefense, hintMove, isMated } from '../../lib/chess/mate';
import { dailyPuzzle, LEVELS, markSeen, saveDaily, nextPuzzle, Puzzle, PUZZLES, saveRush, setPuzzlePrefs, usePuzzleStore } from '../../lib/chess/puzzleStore';
import { RateResult, rankOf, useProgress } from '../../lib/progress';
import { Pet } from '../Pet';
import { useWide } from '../../lib/useWide';
import { play } from '../../lib/sound';
import { C, PIXEL } from '../../lib/theme';
import { t, tn } from '../../lib/i18n';

const RUSH_MS = 3 * 60_000;
const RUSH_LIVES = 3;

export function Puzzles({ onBack, daily }: { onBack: () => void; daily?: boolean }) {
  const [run, setRun] = useState<null | 'rated' | 'rush' | 'daily'>(daily ? 'daily' : null);
  if (run) return <Solver key={run} rush={run === 'rush'} daily={run === 'daily'} onExit={() => (run === 'daily' ? onBack() : setRun(null))} />;
  return <PuzzleMenu onBack={onBack} onStart={setRun} />;
}

function PuzzleMenu({ onBack, onStart }: { onBack: () => void; onStart: (r: 'rated' | 'rush') => void }) {
  const { state } = useProgress();
  const store = usePuzzleStore();
  const r = state.ratings.puzzles;
  const rec = state.board.puzzles;
  const themes = [t('pz.all'), ...[1, 2, 3].map((n) => t('pz.mateIn', { n }))];
  const left = PUZZLES.filter((p) => !store.seen.includes(p.id)).length;
  const chip = (on: boolean) => [st.chip, on && st.chipOn];

  return (
    <Screen>
      <TopBar title={t('b.puzzles')} onBack={onBack} />
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 30 }}>
        <Card style={st.rating}>
          <ChessPiece piece="Q" size={44} />
          <View style={{ flex: 1, gap: 4 }}>
            <PixelText size={8} color={C.sub}>{t('pz.yourRating')}</PixelText>
            <PixelText size={18} color={C.warn}>{r}</PixelText>
            <Text style={st.sub}>{rankOf(r)} · {t('pz.solved', { w: rec.w, l: rec.l })}</Text>
          </View>
        </Card>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable onPress={() => (play('tap'), onStart('rated'))} style={({ pressed }) => [st.tile, { borderColor: C.good }, pressed && st.pressed]}>
            <PixelText size={22}>♛</PixelText>
            <PixelText size={9}>{t('pz.rated')}</PixelText>
            <Text style={st.tileSub}>{t('pz.ratedSub')}</Text>
          </Pressable>
          <Pressable onPress={() => (play('tap'), onStart('rush'))} style={({ pressed }) => [st.tile, { borderColor: C.warn }, pressed && st.pressed]}>
            <PixelText size={22} color={C.warn}>⚡</PixelText>
            <PixelText size={9}>{t('pz.rush')}</PixelText>
            <Text style={st.tileSub}>{t('pz.rushSub', { best: store.rushBest })}</Text>
          </Pressable>
        </View>

        <PixelText size={9} color={C.sub}>{t('pz.theme')}</PixelText>
        <View style={st.chips}>
          {themes.map((label, i) => (
            <Pressable key={i} onPress={() => (play('select'), setPuzzlePrefs({ theme: i }))} style={chip(store.theme === i)}>
              <Text style={[st.chipTxt, store.theme === i && { color: C.bg }]}>{label}</Text>
            </Pressable>
          ))}
        </View>

        <PixelText size={9} color={C.sub}>{t('pz.level')}</PixelText>
        <View style={st.chips}>
          {LEVELS.map((lv, i) => (
            <Pressable key={lv.key} onPress={() => (play('select'), setPuzzlePrefs({ level: i }))} style={chip(store.level === i)}>
              <Text style={[st.chipTxt, store.level === i && { color: C.bg }]}>{t(lv.key)}</Text>
              <Text style={[st.chipNum, store.level === i && { color: C.bg }]}>~{Math.max(400, r + lv.offset)}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={[st.sub, { textAlign: 'center' }]}>{t('pz.left', { n: left, all: PUZZLES.length })}</Text>
        <Button title={t('pz.start')} color={C.good} onPress={() => (play('tap'), onStart('rated'))} />
      </ScrollView>
    </Screen>
  );
}

type Phase = 'solve' | 'reply' | 'retry' | 'right' | 'wrong' | 'over';

function Solver({ rush, daily, onExit }: { rush: boolean; daily?: boolean; onExit: () => void }) {
  const { wide, width, big } = useWide();
  const size = wide ? big : boardSize(width);
  const { state, rate, petMood, level } = useProgress();
  const store = usePuzzleStore();
  const used = useRef(new Set<string>());
  const theme = rush ? 0 : store.theme;
  const target = () => (rush ? 500 + used.current.size * 70 : state.ratings.puzzles + LEVELS[store.level].offset);
  const pick = () => {
    const p = nextPuzzle(target(), theme, used.current);
    used.current.add(p.id);
    return p;
  };

  const [puz, setPuz] = useState<Puzzle>(() => {
    if (!daily) return pick();
    const p = dailyPuzzle(state.ratings.puzzles);
    used.current.add(p.id);
    return p;
  });
  const isDaily = useRef(!!daily);
  const [pos, setPos] = useState<Position>(() => fromFEN(puz.fen));
  const [left, setLeft] = useState(puz.n); // attacker moves still to make
  const [sel, setSel] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>('solve');
  const [hint, setHint] = useState<number[]>([]);
  const [hinted, setHinted] = useState(false);
  const [misses, setMisses] = useState(0); // a wrong move gives one more try (the rating counts the first one)
  const [last, setLast] = useState<number[]>([]);
  const [streak, setStreak] = useState(0);
  const [res, setRes] = useState<RateResult | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(RUSH_LIVES);
  const [endAt] = useState(() => Date.now() + RUSH_MS);
  const [now, setNow] = useState(Date.now());
  const shaker = useShake();

  const side = fromFEN(puz.fen).turn;
  const first = left === puz.n;
  const legal = useMemo(() => legalMoves(pos), [pos]);
  const targets = sel === null || phase !== 'solve' ? [] : legal.filter((m) => m.from === sel).map((m) => m.to);

  // Storm clock
  useEffect(() => {
    if (!rush || phase === 'over') return;
    const id = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= endAt) setPhase('over');
    }, 250);
    return () => clearInterval(id);
  }, [rush, phase, endAt]);
  useEffect(() => {
    if (phase === 'over') {
      saveRush(score);
      play(score > 0 ? 'win' : 'lose');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  /** a move is right if it mates or keeps a forced mate within the moves left */
  const works = (m: Move) => {
    const q = makeMove(pos, m);
    return isMated(q, 0) || (left > 1 && isMated(q, left - 1));
  };

  const solved = () => {
    play('win');
    setPhase('right');
    setStreak((s) => s + 1);
    markSeen(puz.id);
    if (isDaily.current) saveDaily(true);
    if (rush) {
      setScore((s) => s + 1);
      setTimeout(next, 700);
    } else if (!hinted && !misses) setRes(rate('puzzles', puz.rating, 'win', 10 + 5 * puz.n));
  };

  const failed = (before: Position) => {
    if (!rush && misses === 0) {
      // softer: take the move back and let them think again
      play('bad');
      shaker.shake();
      setStreak(0);
      setMisses(1);
      if (!hinted) setRes(rate('puzzles', puz.rating, 'loss', 2));
      setPhase('retry');
      setTimeout(() => {
        setPos(before);
        setLast([]);
        setPhase((ph) => (ph === 'retry' ? 'solve' : ph));
      }, 1100);
      return;
    }
    play('lose');
    shaker.shake();
    setStreak(0);
    markSeen(puz.id);
    if (isDaily.current) saveDaily(false);
    const h = hintMove(before, left, first && puz.n <= 2);
    if (h) setHint([h.from, h.to]);
    if (rush) {
      const l = lives - 1;
      setLives(l);
      setPhase(l <= 0 ? 'over' : 'wrong');
      if (l > 0) setTimeout(next, 1300);
    } else {
      setPhase('wrong');
      if (!hinted && !misses) setRes(rate('puzzles', puz.rating, 'loss', 2));
    }
  };

  const press = (i: number) => {
    if (phase !== 'solve') return;
    if (sel !== null && targets.includes(i)) {
      const options = legal.filter((m) => m.from === sel && m.to === i);
      const mv = options.find(works) ?? options.find((m) => !m.promo || m.promo.toLowerCase() === 'q') ?? options[0];
      const ok = works(mv);
      const q = makeMove(pos, mv);
      const before = pos;
      setPos(q);
      setLast([mv.from, mv.to]);
      setSel(null);
      setHint([]);
      if (!ok) return failed(before);
      if (isMated(q, 0)) return solved();
      // right move, the opponent answers
      play(mv.capture ? 'capture' : 'move');
      setPhase('reply');
      setTimeout(() => {
        const r = bestDefense(q, left - 1);
        if (!r) return solved();
        setPos(makeMove(q, r));
        setLast([r.from, r.to]);
        setLeft((n) => n - 1);
        play(r.capture ? 'capture' : 'move');
        setPhase('solve');
      }, 450);
      return;
    }
    const x = pos.b[i];
    if (x && (x === x.toUpperCase() ? 'w' : 'b') === side) {
      play('tap');
      setSel(i);
    } else setSel(null);
  };

  const showHint = () => {
    const h = hintMove(pos, left, first && puz.n <= 2);
    if (!h) return;
    play('select');
    setHinted(true);
    setSel(h.from);
    setHint([h.from, h.to]);
  };

  function next() {
    const p = pick();
    isDaily.current = false;
    setPuz(p);
    setPos(fromFEN(p.fen));
    setLeft(p.n);
    setPhase((ph) => (ph === 'over' ? ph : 'solve'));
    setHint([]);
    setHinted(false);
    setMisses(0);
    setLast([]);
    setSel(null);
    setRes(null);
  }

  const timeLeft = Math.max(0, endAt - now);
  const clock = `${Math.floor(timeLeft / 60000)}:${String(Math.floor((timeLeft % 60000) / 1000)).padStart(2, '0')}`;

  if (phase === 'over') {
    return (
      <Screen>
        <TopBar title={t('pz.rush')} onBack={onExit} />
        <PopIn style={{ gap: 14, alignItems: 'center', marginTop: 40 }}>
          {score > 0 && <Confetti count={40} />}
          <PixelText size={14} color={C.warn}>{t('pz.rushOver')}</PixelText>
          <PixelText size={40}>{score}</PixelText>
          <Text style={st.sub}>{t('pz.rushBest', { n: Math.max(score, store.rushBest) })}</Text>
          <Button title={t('pz.again')} color={C.good} onPress={onExit} style={{ alignSelf: 'stretch' }} />
        </PopIn>
      </Screen>
    );
  }

  const head = (
    <Card style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flex: 1, gap: 2 }}>
            <PixelText size={11}>{side === 'w' ? t('pz.whiteMove') : t('pz.blackMove')}</PixelText>
            <Text style={st.sub}>
              {tn('pz.task', puz.n)}
              {puz.n > 1 && left < puz.n ? ` · ${tn('pz.movesLeft', left)}` : ''}
            </Text>
          </View>
          {rush ? (
            <View style={{ alignItems: 'flex-end' }}>
              <PixelText size={14} color={C.good}>{score}</PixelText>
              <Text style={{ color: C.bad, fontSize: 16, letterSpacing: 2 }}>{'♥'.repeat(lives)}{'♡'.repeat(RUSH_LIVES - lives)}</Text>
            </View>
          ) : (
            <View style={{ alignItems: 'flex-end' }}>
              <PixelText size={8} color={C.sub}>{t('pz.puzzle')}</PixelText>
              <PixelText size={11} color={C.warn}>{puz.rating}</PixelText>
            </View>
          )}
        </Card>
  );
  const board = (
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
  );
  const status = phase === 'solve' || phase === 'reply' || phase === 'retry' || rush ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={[st.sub, { flex: 1 }, !rush && misses > 0 && { color: C.warn }]}>
              {!rush && misses > 0 ? t('pz.think') : rush && phase === 'right' ? t('pz.right') : rush && phase === 'wrong' ? t('pz.wrongShort') : t('pz.streak', { n: streak })}
            </Text>
            {!rush && (
              <Pressable onPress={showHint} disabled={phase !== 'solve'} style={st.hintBtn} hitSlop={8}>
                <PixelText size={8} color={C.warn}>{t('pz.hint')}</PixelText>
              </Pressable>
            )}
          </View>
        ) : (
          <PopIn>
            <Card style={{ gap: 8, alignItems: 'center' }}>
              <PixelText size={13} color={phase === 'right' ? C.good : C.warn}>{phase === 'right' ? (misses ? t('pz.right2') : t('pz.right')) : t('pz.wrong')}</PixelText>
              {phase === 'wrong' && <Text style={[st.sub, { textAlign: 'center' }]}>{t('pz.shown')}</Text>}
              {phase === 'right' && misses > 0 && !hinted && <Text style={[st.sub, { textAlign: 'center' }]}>{t('pz.firstTry')}</Text>}
              {hinted && <Text style={st.sub}>{t('pz.hintedNote')}</Text>}
              {res && (
                <PixelText size={10} color={res.delta >= 0 ? C.good : C.sub}>
                  {res.before} → {res.after} ({res.delta >= 0 ? '+' : ''}
                  {res.delta})
                </PixelText>
              )}
              <Button title={t('pz.next')} color={C.good} onPress={next} style={{ alignSelf: 'stretch' }} />
            </Card>
          </PopIn>
        );

  return (
    <Screen wide>
      <TopBar
        title={rush ? t('pz.rush') : t('b.puzzles')}
        onBack={onExit}
        right={<PixelText size={10} color={C.warn}>{rush ? clock : state.ratings.puzzles}</PixelText>}
      />
      {phase === 'right' && !rush && <Confetti count={30} />}
      {wide ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 24 }}>
          {board}
          <View style={{ width: 360, gap: 14, height: size + 8 }}>
            {head}
            <View style={{ flex: 1 }}>
              <Pet mood={petMood} level={level} size={170} tall />
            </View>
            {status}
          </View>
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          {head}
          {board}
          {status}
        </View>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  sub: { color: C.sub, fontSize: 13, lineHeight: 18 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  tile: { flex: 1, alignItems: 'center', gap: 6, padding: 14, backgroundColor: C.card, borderWidth: 3 },
  tileSub: { color: C.sub, fontSize: 12, textAlign: 'center' },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexGrow: 1, alignItems: 'center', paddingVertical: 9, paddingHorizontal: 8, borderWidth: 3, borderColor: C.border, backgroundColor: C.card },
  chipOn: { backgroundColor: C.warn, borderColor: C.warn },
  chipTxt: { color: C.text, fontFamily: PIXEL, fontSize: 8 },
  chipNum: { color: C.sub, fontSize: 11, marginTop: 4 },
  hintBtn: { paddingVertical: 8, paddingHorizontal: 12, borderWidth: 3, borderColor: C.warn },
});
