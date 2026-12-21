import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { FadeUp, PopIn, Pulse } from '../../components/anim';
import { Board } from '../../components/board/Board';
import { boardSize, PlayerRow, ResultOverlay } from '../../components/board/GameUI';
import { CheckerPiece, ChessPiece } from '../../components/board/Pieces';
import { Pet } from '../../components/Pet';
import { Button, Card, PixelText, Screen, TopBar } from '../../components/ui';
import * as chess from '../../lib/chess/engine';
import * as ck from '../../lib/checkers/engine';
import { useNav } from '../../lib/nav';
import * as Clipboard from 'expo-clipboard';
import { confirmAsk, notify } from '../../lib/confirm';
import { Avatar } from '../../components/Avatar';
import { Icon } from '../../components/Icon';
import { latinNick, refreshAccount, useAccount } from '../../lib/account';
import { material, replay } from '../../lib/chess/notation';
import { MoveList, ReviewArrows, ToolBar } from '../../components/board/ChessTools';
import { nextTheme } from '../../lib/boardTheme';
import { setSetting, useSettings } from '../../lib/settings';
import { activeGame, api, clockNow, ensureUser, inviteLink, isGame, reportPlayer, getProfile, getProfiles, Kind, leaderboard, OnlineGame, Profile, Side, watchGame } from '../../lib/online/client';
import { RateResult, rankOf, useProgress } from '../../lib/progress';
import { play } from '../../lib/sound';
import { C, PIXEL } from '../../lib/theme';
import { TIME_CONTROLS } from '../../lib/useClock';
import { t, tx } from '../../lib/i18n';

const NAMES = { get chess() { return t('b.chess'); }, get checkers() { return t('b.checkers'); } } as Record<Kind, string>;

type Phase =
  | { k: 'loading' }
  | { k: 'error'; msg: string }
  | { k: 'nick' }
  | { k: 'lobby' }
  | { k: 'waiting'; game: OnlineGame }
  | { k: 'game'; game: OnlineGame };

export default function OnlineScreen() {
  const nav = useNav();
  const [kind, setKind] = useState<Kind>(nav.params.kind === 'checkers' ? 'checkers' : 'chess');
  const [uid, setUid] = useState('');
  const [me, setMe] = useState<Profile | null>(null);
  const [phase, setPhase] = useState<Phase>({ k: 'loading' });
  // Opened from an invite link (?join=123456) or from Friends (?invite=1&tc=5): do that once signed in
  const pending = useRef<{ action: string; body: Record<string, unknown> } | null>(
    nav.params.join
      ? { action: 'join', body: { code: String(nav.params.join).replace(/\D/g, '').slice(0, 6) } }
      : nav.params.invite
        ? { action: 'create', body: { kind, tc: Number(nav.params.tc) || null } }
        : null,
  );

  const runPending = useCallback(async () => {
    const job = pending.current;
    pending.current = null;
    if (!job) return setPhase({ k: 'lobby' });
    setPhase({ k: 'loading' });
    try {
      const r = await api(job.action, job.body);
      play(r.game.status === 'active' ? 'start' : 'pop');
      setKind(r.game.kind);
      setPhase(r.game.status === 'waiting' ? { k: 'waiting', game: r.game } : { k: 'game', game: r.game });
    } catch (e: any) {
      play('bad');
      setPhase({ k: 'error', msg: tx(e?.message ?? 'Нет связи с сервером') });
    }
  }, []);

  const start = useCallback(async () => {
    setPhase({ k: 'loading' });
    try {
      const id = await ensureUser();
      setUid(id);
      const p = await getProfile(id);
      setMe(p);
      if (!p) return setPhase({ k: 'nick' });
      // back into an unfinished game (after leaving the screen, a crash or a restart)
      if (!pending.current) {
        const g = await activeGame(id).catch(() => null);
        if (g) {
          setKind(g.kind);
          return setPhase(g.status === 'waiting' ? { k: 'waiting', game: g } : { k: 'game', game: g });
        }
      }
      await runPending();
    } catch (e: any) {
      setPhase({ k: 'error', msg: tx(e?.message ?? 'Нет связи с сервером') });
    }
  }, [runPending]);
  // also when the player signs in / out (another account = another profile and games)
  useEffect(() => {
    start();
  }, [start]);
  const accUid = useAccount().uid;
  useEffect(() => {
    if (accUid && uid && accUid !== uid) start();
  }, [accUid]); // eslint-disable-line react-hooks/exhaustive-deps

  const refreshMe = useCallback(async () => setMe(await getProfile(uid)), [uid]);

  if (phase.k === 'game')
    return (
      <OnlineGameView
        key={phase.game.id}
        uid={uid}
        initial={phase.game}
        onExit={() => {
          refreshMe();
          setPhase({ k: 'lobby' });
        }}
      />
    );

  return (
    <Screen>
      <TopBar title={t('on.title')} onBack={phase.k === 'waiting' ? () => cancelWaiting(phase.game, () => setPhase({ k: 'lobby' })) : nav.back} />
      {phase.k === 'loading' && <Loading />}
      {phase.k === 'error' && (
        <Card style={{ gap: 12, alignItems: 'center' }}>
          <PixelText size={11} color={C.bad}>{t('on.error')}</PixelText>
          <Text style={st.txt}>{phase.msg}</Text>
          <Button title={t('c.again')} onPress={start} style={{ alignSelf: 'stretch' }} />
        </Card>
      )}
      {phase.k === 'nick' && (
        <NickForm
          onDone={(p) => {
            setMe(p);
            refreshAccount();
            runPending();
          }}
        />
      )}
      {phase.k === 'lobby' && me && (
        <Lobby
          me={me}
          kind={kind}
          setKind={setKind}
          onRename={() => setPhase({ k: 'nick' })}
          onGame={(g) => setPhase(g.status === 'waiting' ? { k: 'waiting', game: g } : { k: 'game', game: g })}
        />
      )}
      {phase.k === 'waiting' && (
        <Waiting game={phase.game} onStart={(g) => setPhase({ k: 'game', game: g })} onCancel={() => setPhase({ k: 'lobby' })} />
      )}
    </Screen>
  );
}

function cancelWaiting(g: OnlineGame, then: () => void) {
  api('cancel', { id: g.id }).catch(() => {});
  then();
}

function Loading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <ActivityIndicator color={C.accent} size="large" />
      <PixelText size={10} color={C.sub}>{t('on.connecting')}</PixelText>
    </View>
  );
}

function NickForm({ onDone }: { onDone: (p: Profile) => void }) {
  const nav = useNav();
  const [nick, setNick] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const save = async () => {
    setBusy(true);
    setErr('');
    try {
      const r = await api<{ profile: Profile }>('hello', { nick });
      play('coin');
      onDone(r.profile);
    } catch (e: any) {
      setErr(tx(e.message));
      play('bad');
    }
    setBusy(false);
  };
  return (
    <FadeUp style={{ gap: 14 }}>
      <Card style={{ gap: 12 }}>
        <PixelText size={11}>{t('on.nickAsk')}</PixelText>
        <Text style={st.sub}>{t('on.nickNote')}</Text>
        <TextInput
          value={nick}
          onChangeText={(v) => setNick(latinNick(v))}
                  keyboardType="ascii-capable"
          placeholder={t('on.nickPh')}
          placeholderTextColor={C.sub}
          maxLength={16}
          autoCapitalize="none"
          autoCorrect={false}
          style={st.input}
          onSubmitEditing={save}
        />
        {!!err && <Text style={[st.sub, { color: C.bad }]}>{err}</Text>}
        <Button title={busy ? t('on.saving') : t('c.done')} onPress={save} disabled={busy || nick.trim().length < 2} />
      </Card>
      <Card style={{ gap: 10 }}>
        <Text style={st.sub}>{t('au.onlineHave')}</Text>
        <Button title={t('au.haveAccBtn')} variant="ghost" onPress={() => nav.push('/auth?mode=login')} />
      </Card>
    </FadeUp>
  );
}

function Lobby({
  me,
  kind,
  setKind,
  onGame,
  onRename,
}: {
  me: Profile;
  kind: Kind;
  setKind: (k: Kind) => void;
  onGame: (g: OnlineGame) => void;
  onRename: () => void;
}) {
  const nav = useNav();
  const [tci, setTci] = useState(3);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [top, setTop] = useState<Profile[] | null>(null);
  const tc = TIME_CONTROLS[tci].tc?.min ?? null;

  useEffect(() => {
    setTop(null);
    leaderboard(kind).then(setTop);
  }, [kind]);

  const run = async (action: string, body: Record<string, unknown>) => {
    setBusy(true);
    setErr('');
    try {
      const r = await api(action, body);
      play(r.game.status === 'active' ? 'start' : 'pop');
      onGame(r.game);
    } catch (e: any) {
      setErr(tx(e.message));
      play('bad');
    }
    setBusy(false);
  };

  const rating = kind === 'chess' ? me.chess : me.checkers;
  return (
    <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
      <FadeUp>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Pressable onPress={onRename}>
              <PixelText size={12}>{me.nick} ✎</PixelText>
            </Pressable>
            <Text style={st.sub}>
              {t('on.record', { w: me.wins, l: me.losses, d: me.draws })}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <PixelText size={18} color={C.warn}>{rating}</PixelText>
            <PixelText size={7} color={C.sub}>{rankOf(rating).toUpperCase()}</PixelText>
          </View>
        </Card>
      </FadeUp>

      <View style={st.seg}>
        {(['chess', 'checkers'] as const).map((k) => (
          <Pressable
            key={k}
            onPress={() => {
              play('select');
              setKind(k);
            }}
            style={[st.segBtn, kind === k && st.segOn]}
          >
            <Text style={[st.segTxt, kind === k && { color: C.bg }]}>{NAMES[k]}</Text>
          </Pressable>
        ))}
      </View>

      <PixelText size={10}>{t('on.timeTitle')}</PixelText>
      <View style={st.seg}>
        {TIME_CONTROLS.map((o, i) => (
          <Pressable
            key={i}
            onPress={() => {
              play('select');
              setTci(i);
            }}
            style={[st.segBtn, st.segTc, tci === i && st.segOn]}
          >
            <Text style={[st.segTxt, st.segTcTxt, tci === i && { color: C.bg }]}>{o.label}</Text>
          </Pressable>
        ))}
      </View>

      <Button title={t('on.quick')} color={C.good} disabled={busy} onPress={() => run('quick', { kind, tc })} />
      <Button title={t('on.friend')} color="#6bc5ff" disabled={busy} onPress={() => run('create', { kind, tc })} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TextInput
          value={code}
          onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
          placeholder={t('on.codePh')}
          placeholderTextColor={C.sub}
          keyboardType="number-pad"
          style={[st.input, { flex: 1, minWidth: 0 }]}
        />
        <Button title={t('on.join')} disabled={busy || code.length !== 6} onPress={() => run('join', { code })} style={{ width: 120 }} />
      </View>
      {!!err && <Text style={[st.sub, { color: C.bad, textAlign: 'center' }]}>{err}</Text>}

      <PixelText size={10} style={{ marginTop: 6 }}>{t('on.top')}</PixelText>
      <Card style={{ gap: 2, paddingVertical: 8 }}>
        {top === null && <ActivityIndicator color={C.sub} />}
        {top?.length === 0 && <Text style={st.sub}>{t('on.topEmpty')}</Text>}
        {top?.map((p, i) => (
          <Pressable key={p.id} onPress={() => (play('tap'), nav.push(p.id === me.id ? '/profile' : `/player?id=${p.id}`))} style={[st.lbRow, p.id === me.id && { backgroundColor: C.cardHi }]}>
            <PixelText size={9} color={i < 3 ? C.warn : C.sub} style={{ width: 30 }}>
              {i + 1}
            </PixelText>
            <Avatar value={p.avatar} size={26} />
            <Text style={[st.txt, { flex: 1 }]} numberOfLines={1}>
              {p.nick}
            </Text>
            <PixelText size={10} color={C.text}>{kind === 'chess' ? p.chess : p.checkers}</PixelText>
            {p.id !== me.id && <ReportButton id={p.id} nick={p.nick} />}
          </Pressable>
        ))}
      </Card>
      <Text style={st.sub}>
        {t('on.fair')}
      </Text>
    </ScrollView>
  );
}

/** ⚑ button: report a rude nickname */
function ReportButton({ id, nick }: { id: string; nick: string }) {
  const [sent, setSent] = useState(false);
  const report = async () => {
    if (sent) return;
    play('tap');
    if (!(await confirmAsk(t('on.reportTitle'), t('on.reportMsg', { nick }), t('on.reportOk')))) return;
    try {
      await reportPlayer(id);
      setSent(true);
      notify(t('on.reported'));
    } catch (e: any) {
      notify(tx(e?.message ?? 'Нет связи с сервером'));
    }
  };
  return (
    <Pressable onPress={report} hitSlop={8} style={{ paddingHorizontal: 6 }} accessibilityLabel={t('on.reportTitle')}>
      <Text style={{ color: sent ? C.sub : C.bad, fontSize: 14 }}>⚑</Text>
    </Pressable>
  );
}

function Waiting({ game, onStart, onCancel }: { game: OnlineGame; onStart: (g: OnlineGame) => void; onCancel: () => void }) {
  useEffect(() => watchGame(game.id, (g) => g.status === 'active' && (play('start'), onStart(g))), [game.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const link = inviteLink(game.code ?? '');
  const [copied, setCopied] = useState(false);
  const share = () => {
    play('tap');
    Share.share({ message: t('on.shareLink', { kind: game.kind === 'chess' ? t('on.shareChess') : t('on.shareCheckers'), code: game.code ?? '', link }) }).catch(() => {});
  };
  const copy = () => {
    play('coin');
    Clipboard.setStringAsync(link).catch(() => {});
    setCopied(true);
  };
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 }}>
      <Pet mood="happy" level={6} size={120} />
      {game.is_public ? (
        <Pulse>
          <PixelText size={13}>{t('on.searching')}</PixelText>
        </Pulse>
      ) : (
        <PopIn style={{ alignItems: 'center', gap: 10 }}>
          <PixelText size={10} color={C.sub}>{t('on.code')}</PixelText>
          <PixelText size={36} color={C.warn} style={{ letterSpacing: 6, lineHeight: 50 }}>
            {game.code}
          </PixelText>
          <Pressable onPress={copy} style={st.link}>
            <Text style={st.linkTxt} numberOfLines={1}>{link.replace('https://', '')}</Text>
            <PixelText size={8} color={copied ? C.good : C.warn}>{copied ? t('on.copied') : t('on.copy')}</PixelText>
          </Pressable>
          <Text style={[st.sub, { textAlign: 'center' }]}>{t('on.linkHint')}</Text>
        </PopIn>
      )}
      <Text style={st.sub}>
        {NAMES[game.kind]} · {game.tc_min ? t('on.tcMin', { n: game.tc_min }) + (game.tc_inc ? ` +${game.tc_inc}` : '') : t('on.noClock')}
      </Text>
      <View style={{ alignSelf: 'stretch', gap: 10 }}>
        {!game.is_public && <Button title={t('on.sendCode')} color={C.good} onPress={share} />}
        <Button title={t('c.cancel')} variant="ghost" onPress={() => cancelWaiting(game, onCancel)} />
      </View>
    </View>
  );
}

// ---------- the game itself

function OnlineGameView({ uid, initial, onExit }: { uid: string; initial: OnlineGame; onExit: () => void }) {
  const { width } = useWindowDimensions();
  const size = boardSize(width);
  const { playedFriendly, state: progress } = useProgress();
  const [g, setG] = useState(initial);
  const [pending, setPending] = useState<OnlineGame | null>(null); // optimistic copy while a move is sent
  const [players, setPlayers] = useState<Record<string, Profile>>({});
  const [sel, setSel] = useState<number | null>(null);
  const [promo, setPromo] = useState<{ from: number; to: number } | null>(null);
  const [err, setErr] = useState('');
  const [look, setLook] = useState<number | null>(null); // chess: a past position being looked at
  const [turned, setTurned] = useState(false);
  const settings = useSettings();
  const [, tick] = useState(0);
  const rewarded = useRef(false);

  const view = pending ?? g;
  const mine: Side = g.white === uid ? 'w' : 'b';
  const isChess = g.kind === 'chess';

  useEffect(() => {
    getProfiles([g.white, g.black]).then(setPlayers);
  }, [g.white, g.black]);

  // live updates; sounds for the opponent's moves
  const lastPly = useRef(initial.ply);
  useEffect(
    () =>
      watchGame(initial.id, (n) => {
        setG((old) => (!isGame(n) || n.ply < old.ply || (n.ply === old.ply && n.status === old.status && Date.parse(n.updated_at) <= Date.parse(old.updated_at)) ? old : n));
        if (n.ply > lastPly.current) {
          lastPly.current = n.ply;
          if (n.turn === mine) moveSound(n);
        }
      }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // clocks redraw + claim a win when the opponent's time is up or they went away
  useEffect(() => {
    const id = setInterval(() => {
      tick((x) => x + 1);
      if (g.status !== 'active' || g.turn === mine) return;
      const left = clockNow(g, g.turn);
      const since = Date.now() - Date.parse(g.last_move_at ?? g.updated_at);
      if ((left !== null && left <= 0) || (g.ply < 2 && since > 61_000) || (g.tc_min == null && since > 301_000)) {
        api('claim', { id: g.id })
          .then((r) => isGame(r.game) && setG(r.game))
          .catch(() => {});
      }
    }, 250);
    return () => clearInterval(id);
  }, [g, mine]);

  // result: sound and a little local XP
  useEffect(() => {
    if (g.status !== 'finished' || rewarded.current) return;
    rewarded.current = true;
    const res = g.result === 'draw' ? 'draw' : g.result === mine ? 'win' : 'loss';
    play(res === 'win' ? 'win' : res === 'loss' ? 'lose' : 'draw');
    playedFriendly(res === 'win' ? 60 : 20);
  }, [g.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // positions
  const cpos = useMemo(() => (isChess ? chess.fromFEN(view.state.fen) : null), [isChess, view.state]);
  const kpos = useMemo(() => (!isChess ? (view.state as ck.CPos) : null), [isChess, view.state]);
  const legalC = useMemo(() => (cpos ? chess.legalMoves(cpos) : []), [cpos]);
  const legalK = useMemo(() => (kpos ? ck.legalMoves(kpos) : []), [kpos]);
  const myTurn = view.status === 'active' && view.turn === mine && !pending;
  const targets =
    sel === null || !myTurn
      ? []
      : isChess
        ? legalC.filter((m) => m.from === sel).map((m) => m.to)
        : legalK.filter((m) => m.path[0] === sel).map((m) => m.path[m.path.length - 1]);
  // chess: replay the moves for notation, review and taken pieces
  const rep = useMemo(() => (isChess ? replay(view.moves) : null), [isChess, view.moves]);
  const total = rep ? rep.moves.length : 0;
  const at = rep && look !== null && look < total ? look : total;
  const live = at === total;
  const shownC = rep && !live ? rep.positions[at] : cpos;
  const lastMove = view.moves[view.moves.length - 1];
  const last: number[] = rep ? (at > 0 ? [rep.moves[at - 1].from, rep.moves[at - 1].to] : []) : !lastMove ? [] : lastMove.path;
  const mat = shownC ? material(shownC.b) : null;

  const send = async (move: any, optimisticState: any) => {
    setSel(null);
    setPending({ ...g, state: optimisticState, moves: [...g.moves, move], ply: g.ply + 1, turn: mine === 'w' ? 'b' : 'w' });
    try {
      const r = await api('move', { id: g.id, ply: g.ply, move });
      if (isGame(r.game)) {
        lastPly.current = Math.max(lastPly.current, r.game.ply);
        setG(r.game);
      }
      setErr('');
    } catch (e: any) {
      setErr(tx(e.message));
      play('bad');
    }
    setPending(null);
  };

  const press = (i: number) => {
    if (!live) return setLook(null);
    if (!myTurn || promo) return;
    if (isChess && cpos) {
      if (sel !== null && targets.includes(i)) {
        const ms = legalC.filter((m) => m.from === sel && m.to === i);
        if (ms.some((m) => m.promo)) return setPromo({ from: sel, to: i });
        return applyChess(ms[0]);
      }
      const x = cpos.b[i];
      if (x && chess.colorOf(x) === mine) {
        play('select');
        setSel(i);
      } else setSel(null);
    } else if (kpos) {
      if (sel !== null && targets.includes(i)) {
        const m = legalK.find((x) => x.path[0] === sel && x.path[x.path.length - 1] === i)!;
        const n = ck.makeMove(kpos, m);
        play(m.captured.length ? 'capture' : 'move');
        return send({ path: m.path }, n);
      }
      if (legalK.some((m) => m.path[0] === i)) {
        play('select');
        setSel(i);
      } else if (kpos.b[i] && ck.sideOf(kpos.b[i]) === mine) {
        play('bad');
      } else setSel(null);
    }
  };

  const applyChess = (m: chess.Move) => {
    const n = chess.makeMove(cpos!, m);
    play(chess.inCheck(n) ? 'check' : m.capture ? 'capture' : 'move');
    send({ from: m.from, to: m.to, promo: m.promo ?? null }, { fen: chess.toFEN(n), keys: view.state.keys });
  };

  const [review, setReview] = useState(false);
  const [drawBusy, setDrawBusy] = useState(false);
  const offer: Side | null = g.status === 'active' ? (g.state?.offer ?? null) : null;
  const offersLeft = 3 - Number(g.state?.[`offers_${mine}`] ?? 0);
  // a sound when the opponent offers a draw
  const seenOffer = useRef<Side | null>(null);
  useEffect(() => {
    if (offer && offer !== mine && seenOffer.current !== offer) play('pop');
    seenOffer.current = offer;
  }, [offer]); // eslint-disable-line react-hooks/exhaustive-deps
  const drawCall = async (action: 'draw_offer' | 'draw_answer', body: Record<string, unknown> = {}) => {
    setDrawBusy(true);
    try {
      const r = await api(action, { id: g.id, ...body });
      if (isGame(r.game)) setG(r.game);
      setErr('');
    } catch (e: any) {
      setErr(tx(e.message));
      play('bad');
    }
    setDrawBusy(false);
  };
  const offerDraw = async () => {
    if (!(await confirmAsk(t('dr.offer'), t('dr.offerMsg', { n: offersLeft }), t('dr.offerOk')))) return;
    play('tap');
    drawCall('draw_offer');
  };
  const resign = async () => {
    if (g.status !== 'active') return;
    if (!(await confirmAsk(t('b.resign'), t('ch.resignMsg'), t('b.resign')))) return;
    api('resign', { id: g.id })
      .then((r) => isGame(r.game) && setG(r.game))
      .catch((e) => setErr(tx(e.message)));
  };

  const flipped = (mine === 'b') !== turned;
  const topSide: Side = flipped ? 'w' : 'b';
  const bottomSide: Side = flipped ? 'b' : 'w';
  const who = (s: Side) => {
    const p = players[(s === 'w' ? g.white : g.black) ?? ''];
    const r = p ? (isChess ? p.chess : p.checkers) : null;
    return { name: (p?.nick ?? '…').toUpperCase() + (s === mine ? t('on.youTag') : ''), sub: r ? `${r} · ${rankOf(r)}` : '' };
  };
  const oppId = (mine === 'w' ? g.black : g.white) ?? null;
  const pieceColor = (s: Side) => (s === 'w' ? '#f6f1e3' : '#2b2b2b');
  const check = isChess && cpos && live && view.status === 'active' && chess.inCheck(cpos);
  const kingSq = shownC && chess.inCheck(shownC) ? shownC.b.indexOf(shownC.turn === 'w' ? 'K' : 'k') : null;
  const taken = (s: Side) => (!mat ? undefined : s === 'w' ? mat.byWhite : mat.byBlack.map((k) => k.toUpperCase()));
  const adv = (s: Side) => (!mat ? undefined : s === 'w' ? mat.diff : -mat.diff);

  // result
  let title = '';
  let win: boolean | null = null;
  let rated: RateResult | null = null;
  if (g.status === 'finished') {
    win = g.result === 'draw' ? null : g.result === mine;
    title = win === null ? t('b.draw') : win ? t('b.win') : t('b.loss');
    const before = mine === 'w' ? g.white_before : g.black_before;
    const delta = mine === 'w' ? g.white_delta : g.black_delta;
    if (g.rated && before != null && delta != null) rated = { before, after: Math.max(100, before + delta), delta, xp: win ? 60 : 20, levelUp: false };
  }

  return (
    <Screen>
      <TopBar
        title={t('on.titleKind', { kind: NAMES[g.kind] })}
        onBack={onExit}
        right={oppId ? <ReportButton id={oppId} nick={players[oppId]?.nick ?? ''} /> : null}
      />
      <ScrollView contentContainerStyle={{ gap: 8, paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
        <PlayerRow {...who(topSide)} color={pieceColor(topSide)} active={view.status === 'active' && view.turn === topSide} clock={clockNow(view, topSide)} taken={taken(topSide)} adv={adv(topSide)} />
        <Board
          size={size}
          flipped={flipped}
          coords={isChess}
          selected={live ? sel : null}
          targets={live ? targets : []}
          last={last}
          danger={kingSq}
          onPress={press}
          renderPiece={(i, cell) => {
            if (isChess) return shownC!.b[i] ? <ChessPiece piece={shownC!.b[i]} size={cell} /> : null;
            return kpos!.b[i] ? <CheckerPiece piece={kpos!.b[i]} size={cell} /> : null;
          }}
        />
        <PlayerRow
          {...who(bottomSide)}
          color={pieceColor(bottomSide)}
          active={view.status === 'active' && view.turn === bottomSide}
          clock={clockNow(view, bottomSide)}
          taken={taken(bottomSide)}
          adv={adv(bottomSide)}
        />
        {!live && (
          <Pressable onPress={() => setLook(null)} style={{ backgroundColor: C.warn, paddingVertical: 6 }}>
            <Text style={[st.sub, { color: C.bg, textAlign: 'center', fontWeight: '700' }]}>{t('ch.past', { n: at })}</Text>
          </Pressable>
        )}
        {!!err && <Text style={[st.sub, { color: C.bad, textAlign: 'center' }]}>{err}</Text>}
        {check && (
          <Pulse style={{ alignSelf: 'center' }}>
            <PixelText size={11} color={C.bad}>{t('b.check')}</PixelText>
          </Pulse>
        )}
        {!isChess && myTurn && legalK[0]?.captured.length > 0 && (
          <PixelText size={9} color={C.warn} style={{ textAlign: 'center' }}>
            {t('b.mustCapture')}
          </PixelText>
        )}
        {offer && offer !== mine && (
          <PopIn>
            <Card style={{ gap: 10, borderColor: C.warn }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Icon name="scales" size={26} />
                <Text style={[st.txt, { flex: 1 }]}>{t('dr.incoming', { nick: who(mine === 'w' ? 'b' : 'w').name.replace(t('on.youTag'), '') })}</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button title={t('dr.decline')} variant="ghost" disabled={drawBusy} onPress={() => drawCall('draw_answer', { accept: false })} style={{ flex: 1 }} />
                <Button title={t('dr.accept')} color={C.good} disabled={drawBusy} onPress={() => drawCall('draw_answer', { accept: true })} style={{ flex: 1 }} />
              </View>
            </Card>
          </PopIn>
        )}
        {offer === mine && <Text style={[st.sub, { textAlign: 'center', color: C.warn }]}>{t('dr.waiting')}</Text>}
        {rep && <MoveList sans={rep.sans} at={at} onPick={(n) => setLook(n >= total ? null : n)} />}
        {rep && total > 0 && <ReviewArrows at={at} total={total} onGo={(n) => setLook(n >= total ? null : n)} />}
        <ToolBar
          tools={[
            { key: 'flip', label: t('ch.flip'), glyph: '⇅', onPress: () => (play('tap'), setTurned((x) => !x)) },
            { key: 'theme', label: t('ch.theme'), icon: 'palette', onPress: () => (play('select'), setSetting('board', nextTheme(settings.board, progress.boards))) },
            ...(g.status === 'active'
              ? [
                  {
                    key: 'draw',
                    label: t('dr.short'),
                    icon: 'scales' as const,
                    onPress: offerDraw,
                    disabled: drawBusy || !!offer || g.ply < 2 || offersLeft <= 0,
                    on: offer === mine,
                  },
                  { key: 'resign', label: t('b.resign'), icon: 'flag' as const, onPress: resign },
                ]
              : []),
          ]}
        />
      </ScrollView>

      {promo && cpos && (
        <View style={st.promo}>
          <PixelText size={10}>{t('b.promote')}</PixelText>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            {['q', 'r', 'b', 'n'].map((kind) => {
              const pc = mine === 'w' ? kind.toUpperCase() : kind;
              return (
                <Pressable
                  key={kind}
                  style={st.promoBtn}
                  onPress={() => {
                    const m = legalC.find((x) => x.from === promo.from && x.to === promo.to && x.promo === pc);
                    setPromo(null);
                    if (m) applyChess(m);
                  }}
                >
                  <ChessPiece piece={pc} size={44} />
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {g.status === 'finished' && !review && (
        <ResultOverlay
          onReview={isChess && total > 0 ? () => (play('tap'), setReview(true), setLook(0)) : undefined}
          title={title}
          reason={g.reason ?? ''}
          win={win}
          rated={rated}
          againLabel={t('b.newGame')}
          onAgain={onExit}
          onMenu={onExit}
        />
      )}
    </Screen>
  );
}

function moveSound(g: OnlineGame) {
  const m = g.moves[g.moves.length - 1];
  if (!m) return;
  if (g.kind === 'chess' && chess.inCheck(chess.fromFEN(g.state.fen))) return play('check');
  play(m.capture || m.captured ? 'capture' : 'move');
}

const st = StyleSheet.create({
  sub: { color: C.sub, fontSize: 13, lineHeight: 18 },
  txt: { color: C.text, fontSize: 15 },
  input: {
    borderWidth: 3,
    borderColor: C.border,
    backgroundColor: C.bg,
    color: C.text,
    fontFamily: PIXEL,
    fontSize: 13,
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  seg: { flexDirection: 'row', borderWidth: 3, borderColor: C.border },
  segTc: { paddingHorizontal: 2, justifyContent: 'center' },
  segTcTxt: { fontSize: 7, textAlign: 'center', lineHeight: 12 },
  segBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', backgroundColor: C.card },
  segOn: { backgroundColor: C.warn },
  segTxt: { fontFamily: PIXEL, fontSize: 9, color: C.text },
  link: { alignSelf: 'stretch', alignItems: 'center', gap: 8, padding: 12, backgroundColor: C.card, borderWidth: 3, borderColor: C.border, borderStyle: 'dashed' },
  linkTxt: { color: C.text, fontSize: 14 },
  lbRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 6 },
  promo: { position: 'absolute', left: 20, right: 20, top: '35%', backgroundColor: C.card, borderWidth: 4, borderColor: C.text, padding: 16, alignItems: 'center', zIndex: 5 },
  promoBtn: { backgroundColor: '#c9d1ff', padding: 4, borderWidth: 3, borderColor: C.bg },
});
