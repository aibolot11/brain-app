// Home tab (design H): the pet with a hint, today's plan with ticks, "your move" online, puzzle of the day.
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAccount } from '../../lib/account';
import { dailyResult, usePuzzleStore } from '../../lib/chess/puzzleStore';
import { CATEGORIES, gameById } from '../../lib/games';
import { t } from '../../lib/i18n';
import { useNav } from '../../lib/nav';
import { activeGame, getProfiles, OnlineGame } from '../../lib/online/client';
import { CHESTS, dayKey, GIFT, useProgress, XP_PER_LEVEL } from '../../lib/progress';
import { seasonId, useFestive } from '../../lib/season';
import { YANDEX } from '../../lib/platform';
import { play } from '../../lib/sound';
import { C } from '../../lib/theme';
import { useWide } from '../../lib/useWide';
import { FadeUp, PopIn } from '../anim';
import { Garland } from '../Winter';
import { Icon, IconName } from '../Icon';
import { GemCount } from '../GemCount';
import { Pet, petName } from '../Pet';
import { PixelText, ProgressBar } from '../ui';

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export function HomeTab({ focused }: { focused: boolean }) {
  const nav = useNav();
  const { wide } = useWide();
  const acc = useAccount();
  const { streak, level, levelProgress, todayWorkout, workoutDoneToday, markWorkoutDone, state, petMood, claimGift, openChest } = useProgress();
  const ny = useFestive();
  const season = seasonId();
  const giftReady = ny && state.gift !== season;
  const due = CHESTS.filter(([d]) => d <= streak && d > state.chest);
  const savedToday = state.frozeOn === dayKey();
  const pz = usePuzzleStore();
  const daily = dailyResult(pz);
  const [game, setGame] = useState<{ g: OnlineGame; nick: string } | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((x) => x + 1), 20_000);
    return () => clearInterval(id);
  }, []);

  // which of today's exercises are already played today
  const since = startOfToday();
  const done = useMemo(() => new Set(state.plays.filter((p) => p.t >= since).map((p) => p.g as string)), [state.plays, since]);
  const plan = todayWorkout.map((id) => ({ id, done: done.has(id) || workoutDoneToday }));
  const left = plan.filter((p) => !p.done).length;
  const next = plan.find((p) => !p.done);

  useEffect(() => {
    if (!left && !workoutDoneToday) markWorkoutDone();
  }, [left, workoutDoneToday, markWorkoutDone]);

  // an unfinished online game
  useEffect(() => {
    if (!focused || !acc.uid) return setGame(null);
    let live = true;
    activeGame(acc.uid)
      .then(async (g) => {
        if (!g || g.status !== 'active') return live && setGame(null);
        const opp = g.white === acc.uid ? g.black : g.white;
        const ps = await getProfiles([opp]).catch(() => ({}) as Record<string, { nick: string }>);
        if (live) setGame({ g, nick: (opp && ps[opp]?.nick) || '…' });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [focused, acc.uid, tick]);

  const myTurn = game && (game.g.white === acc.uid ? 'w' : 'b') === game.g.turn;
  const go = (path: string) => nav.push(path);

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 20 }}>
      <View style={st.top}>
        <View style={st.pill}>
          <Icon name="fire" size={14} />
          <PixelText size={9} color={C.warn}>{streak}</PixelText>
          {state.freezes > 0 && (
            <>
              <Icon name="snowflake" size={12} />
              <PixelText size={8} color="#8fd3ff">{state.freezes}</PixelText>
            </>
          )}
        </View>
        <Pressable onPress={() => (play('tap'), go('/pets'))} style={st.pill} hitSlop={6} accessibilityLabel={t('pets.title')}>
          <GemCount n={state.gems} size={9} />
        </Pressable>
        <View style={{ flex: 1 }} />
        <View style={st.pill}>
          <PixelText size={9} color={C.warn}>LV {level}</PixelText>
        </View>
        <Pressable onPress={() => go('/settings')} style={st.pill} hitSlop={6} accessibilityLabel={t('home.settings')}>
          <Icon name="gear" size={16} />
        </Pressable>
      </View>

      {ny && <Garland />}

      {savedToday && (
        <View style={[st.row, { borderColor: '#8fd3ff' }]}>
          <Icon name="snowflake" size={26} />
          <Text style={[st.title, { flex: 1, fontSize: 13 }]}>{t('fz.saved', { n: state.freezes })}</Text>
        </View>
      )}

      {giftReady && (
        <PopIn>
          <Pressable
            onPress={() => {
              play('levelup');
              claimGift(season, GIFT.item, GIFT.gems);
            }}
            style={({ pressed }) => [st.row, { borderColor: '#ff6b6b', backgroundColor: '#3a2140' }, pressed && { opacity: 0.85 }]}
          >
            <Icon name="gift" size={34} />
            <View style={{ flex: 1, gap: 3 }}>
              <PixelText size={9} color="#ffb3c0">{t('ny.gift')}</PixelText>
              <Text style={st.small}>{t('ny.giftSub', { n: GIFT.gems })}</Text>
            </View>
            <View style={[st.playBtn, { backgroundColor: '#e8413b', borderBottomColor: '#8c1d1d' }]}>
              <PixelText size={8} color="#fff">{t('ny.open')}</PixelText>
            </View>
          </Pressable>
        </PopIn>
      )}

      {due.length > 0 && (
        <PopIn>
          <Pressable
            onPress={() => (play('levelup'), openChest())}
            style={({ pressed }) => [st.row, { borderColor: C.warn, backgroundColor: '#3a3320' }, pressed && { opacity: 0.85 }]}
          >
            <Icon name="trophy" size={34} />
            <View style={{ flex: 1, gap: 3 }}>
              <PixelText size={9} color={C.warn}>{t('chest.title', { n: due[due.length - 1][0] })}</PixelText>
              <Text style={st.small}>{t('chest.sub', { n: due.reduce((a, [, g]) => a + g, 0) })}</Text>
            </View>
            <View style={st.playBtn}>
              <PixelText size={8} color="#fff">{t('ny.open')}</PixelText>
            </View>
          </Pressable>
        </PopIn>
      )}

      <View style={wide ? st.cols : { gap: 12 }}>
      <View style={wide ? st.col : { gap: 12 }}>
      <FadeUp>
        <Pet compact size={wide ? 150 : 92} mood={petMood} level={level} say={left ? t('hm.left', { n: left }) : t('hm.allDone')}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <PixelText size={10}>{petName(state.pet).toUpperCase()}</PixelText>
            <Pressable onPress={() => (play('tap'), go('/pets'))} hitSlop={8}>
              <PixelText size={7} color={C.warn}>{t('pets.more')}</PixelText>
            </Pressable>
          </View>
          <ProgressBar value={levelProgress} color={C.good} height={8} />
          <Text style={st.small}>{t('home.toLevel', { xp: Math.round((1 - levelProgress) * XP_PER_LEVEL), level: level + 1 })}</Text>
        </Pet>
      </FadeUp>

      <FadeUp delay={80} style={{ gap: 8 }}>
        <View style={st.sect}>
          <PixelText size={9} color={C.sub}>{t('hm.plan')}</PixelText>
          <PixelText size={9} color={left ? C.sub : C.good}>
            {plan.length - left} / {plan.length}
          </PixelText>
        </View>
        <View style={st.card}>
          {plan.map((p, i) => {
            const g = gameById(p.id);
            if (!g) return null;
            const isNext = next?.id === p.id;
            return (
              <Pressable
                key={p.id}
                onPress={() => (play('tap'), go(`/game/${p.id}`))}
                style={({ pressed }) => [st.task, wide && { paddingVertical: 34 }, isNext && { backgroundColor: C.cardHi }, i === plan.length - 1 && { borderBottomWidth: 0 }, pressed && { opacity: 0.8 }]}
              >
                <View style={[st.tick, p.done && st.tickOn]}>{p.done && <Text style={st.tickTxt}>✓</Text>}</View>
                <Icon name={g.icon} size={24} />
                <View style={{ flex: 1 }}>
                  <Text style={[st.title, p.done && { color: C.sub }]}>{g.title}</Text>
                  <Text style={st.small}>{CATEGORIES[g.category].name}</Text>
                </View>
                {isNext && (
                  <View style={st.playBtn}>
                    <PixelText size={8} color="#fff">{t('hm.play')}</PixelText>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </FadeUp>
      </View>

      <FadeUp delay={140} style={wide ? st.col : { gap: 12 }}>
        {game && (
          <Row
            icon="swords"
            color={myTurn ? C.good : C.border}
            label={myTurn ? t('hm.yourTurn') : t('hm.theirTurn')}
            labelColor={myTurn ? C.good : C.sub}
            title={t('hm.vs', { game: game.g.kind === 'chess' ? t('b.chess') : t('b.checkers'), nick: game.nick })}
            right="›"
            onPress={() => go(`/online/${game.g.kind}`)}
          />
        )}
        <Row
          icon="target"
          title={t('hm.daily')}
          sub={daily === 'won' ? t('hm.dailyWon') : daily === 'lost' ? t('hm.dailyLost') : t('hm.dailySub')}
          right={daily ? (daily === 'won' ? '✓' : '·') : t('hm.solve')}
          rightColor={daily === 'won' ? C.good : C.warn}
          onPress={() => go('/chess?mode=daily')}
        />

        <View style={st.sect}>
          <PixelText size={9} color={C.sub}>{t('tab.games').toUpperCase()}</PixelText>
        </View>
        <View style={[st.quick, wide && { flexWrap: 'wrap', gap: 12 }]}>
          {(
            [
              ['crown', t('b.chess'), '/chess'],
              ['disc', t('b.checkers'), '/checkers'],
              ...(YANDEX
                ? [
                    ['target', t('b.puzzles'), '/chess?mode=puzzles'],
                    ['brain', t('home.iq'), '/iq'],
                  ]
                : [
                    ['swords', t('home.online'), '/online/chess'],
                    ['star', t('home.friends'), '/friends'],
                  ]),
            ] as [IconName, string, string][]
          ).map(([icon, label, path]) => (
            <Pressable key={path} onPress={() => (play('tap'), go(path))} style={({ pressed }) => [st.qItem, wide && st.qBig, pressed && { backgroundColor: C.cardHi }]}>
              <Icon name={icon} size={wide ? 52 : 26} />
              <Text style={[st.qTxt, wide && { fontSize: 15, fontWeight: '700' }]} numberOfLines={1}>
                {label.startsWith('IQ') ? 'IQ' + label.slice(2).toLowerCase() : label.charAt(0) + label.slice(1).toLowerCase()}
              </Text>
            </Pressable>
          ))}
        </View>
      </FadeUp>
      </View>
    </ScrollView>
  );
}

function Row({
  icon,
  title,
  sub,
  label,
  labelColor,
  right,
  rightColor = C.warn,
  color = C.border,
  onPress,
}: {
  icon: IconName;
  title: string;
  sub?: string;
  label?: string;
  labelColor?: string;
  right?: string;
  rightColor?: string;
  color?: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={() => (play('tap'), onPress())} style={({ pressed }) => [st.row, { borderColor: color }, pressed && { backgroundColor: C.cardHi }]}>
      <Icon name={icon} size={26} />
      <View style={{ flex: 1, gap: 2 }}>
        {!!label && <PixelText size={8} color={labelColor}>{label}</PixelText>}
        <Text style={st.title}>{title}</Text>
        {!!sub && <Text style={st.small}>{sub}</Text>}
      </View>
      {!!right && <PixelText size={9} color={rightColor}>{right}</PixelText>}
    </Pressable>
  );
}

const st = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 2, borderColor: C.border, backgroundColor: C.card, paddingHorizontal: 9, paddingVertical: 7, minHeight: 34 },
  small: { color: C.sub, fontSize: 12 },
  sect: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 2 },
  card: { backgroundColor: C.card, borderWidth: 3, borderColor: C.border },
  task: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 11, borderBottomWidth: 2, borderBottomColor: C.border },
  tick: { width: 26, height: 26, borderWidth: 3, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  tickOn: { backgroundColor: C.good, borderColor: C.good },
  tickTxt: { color: C.bg, fontSize: 14, fontWeight: '900', lineHeight: 16 },
  title: { color: C.text, fontSize: 15, fontWeight: '700' },
  playBtn: { backgroundColor: C.accent, paddingHorizontal: 9, paddingVertical: 8, borderBottomWidth: 3, borderBottomColor: C.accentDark },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderWidth: 3, padding: 12 },
  quick: { flexDirection: 'row', gap: 8 },
  qItem: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 10, backgroundColor: C.card, borderWidth: 3, borderColor: C.border },
  qBig: { flexGrow: 1, flexShrink: 0, flexBasis: '45%', justifyContent: 'center', gap: 16, height: 196 },
  cols: { flexDirection: 'row', gap: 20 },
  col: { flex: 1, minWidth: 0, gap: 12 },
  qTxt: { color: C.text, fontSize: 11 },
});
