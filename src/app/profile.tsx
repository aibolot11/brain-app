import { useWide } from '../lib/useWide';
import { Two } from '../components/Two';
import type React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { FadeUp, PopIn } from '../components/anim';
import { Avatar } from '../components/Avatar';
import { GameList } from '../components/GameList';
import { Icon, IconName } from '../components/Icon';
import { petName } from '../components/Pet';
import { Button, Card, PixelText, Screen, TopBar } from '../components/ui';
import { changePassword, ensureAccount, latinNick, saveProfile, signOut, useAccount } from '../lib/account';
import { AVATAR_COLORS, AVATAR_ICONS, DEFAULT_AVATAR, parseAvatar } from '../lib/avatars';
import { badges } from '../lib/badges';
import { usePuzzleStore } from '../lib/chess/puzzleStore';
import { confirmAsk } from '../lib/confirm';
import { t, tx } from '../lib/i18n';
import { useNav } from '../lib/nav';
import { playerCard, PlayerCard } from '../lib/online/client';
import { rankOf, useProgress, XP_PER_LEVEL } from '../lib/progress';
import { play } from '../lib/sound';
import { YANDEX } from '../lib/platform';
import { C, PIXEL } from '../lib/theme';

export default function ProfileScreen({ embedded }: { embedded?: boolean } = {}) {
  const nav = useNav();
  const acc = useAccount();
  const { state, level, levelProgress, streak, brainScore } = useProgress();
  const [tab, setTab] = useState<'ratings' | 'badges' | 'games'>('ratings');
  const pz = usePuzzleStore();
  const [edit, setEdit] = useState(false);
  const [iqDone, setIqDone] = useState(false);
  const [card, setCard] = useState<PlayerCard | null>(null);
  const [badge, setBadge] = useState<string | null>(null);
  const p = acc.profile;

  useEffect(() => {
    AsyncStorage.getItem('brainup:iq')
      .then((r) => setIqDone(!!r && JSON.parse(r).length > 0))
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (!p) return setCard(null);
    playerCard(p.id).then(setCard).catch(() => {});
  }, [p?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = badges({
    plays: state.plays.length,
    streak,
    level,
    brain: brainScore,
    workoutDays: state.workoutDays.length,
    chessWins: state.board.chess.w,
    checkersWins: state.board.checkers.w,
    puzzlesSolved: state.board.puzzles.w,
    puzzleRating: state.ratings.puzzles,
    rushBest: pz.rushBest,
    onlineWins: p?.wins ?? 0,
    iq: iqDone,
    account: !!acc.email,
  }).filter((b) => !(YANDEX && ['online', 'online10', 'account'].includes(b.id)));
  const got = list.filter((b) => b.have >= b.need).length;
  const shown = list.find((b) => b.id === badge);

  const rank = rankOf(Math.max(state.ratings.chess, p?.chess ?? 0));
  const xpIn = Math.round(levelProgress * XP_PER_LEVEL);
  const ratings: [IconName, string, number, string?][] = [
    ...(p
      ? ([
          ['swords', t('pf.onlineChess'), p.chess, t('on.record', { w: p.wins, l: p.losses, d: p.draws })],
          ['disc', t('pf.onlineCheckers'), p.checkers],
        ] as [IconName, string, number, string?][])
      : []),
    ['crown', t('pf.botChess'), state.ratings.chess, rankOf(state.ratings.chess)],
    ['disc', t('pf.botCheckers'), state.ratings.checkers, rankOf(state.ratings.checkers)],
    ['puzzle', t('b.puzzles'), state.ratings.puzzles],
  ];

  const both = useWide().wide && YANDEX; // room for the ratings and the badges at once
  const Wrap = embedded ? EmbeddedWrap : FullWrap;
  return (
    <Wrap>
      <TopBar
        title={t('pf.title')}
        onBack={nav.back}
        noBack={embedded}
        right={
          YANDEX ? undefined : (
          <Pressable onPress={() => (play('tap'), setEdit((e) => !e))} style={st.topBtn} accessibilityLabel={t('pf.edit')} hitSlop={6}>
            <Text style={{ color: C.text, fontSize: 16 }}>{edit ? '✕' : '✎'}</Text>
          </Pressable>
          )
        }
      />
      <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Two
          gap={12}
          left={
            <>
        <FadeUp style={{ gap: 10 }}>
          <View style={st.sky}>
            {STARS.map(([x, y], i) => (
              <View key={i} style={[st.star, { left: `${x}%`, top: `${y}%` }]} />
            ))}
            <View style={st.hill}>
              {Array.from({ length: 20 }, (_, i) => (
                <View key={i} style={{ flex: 1, backgroundColor: i % 2 ? '#3ddc97' : '#1c7a50' }} />
              ))}
            </View>
          </View>
          <Pressable disabled={YANDEX} onPress={() => (play('tap'), setEdit((e) => !e))} style={st.heroAv} accessibilityLabel={t('pf.edit')}>
            <Avatar value={p?.avatar} size={104} ring={C.warn} />
          </Pressable>
          <View style={{ alignItems: 'center', gap: 8 }}>
            <PixelText size={18}>{YANDEX ? petName(state.pet).toUpperCase() : (p?.nick ?? t('pf.noNick'))}</PixelText>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={st.chip}>
                <PixelText size={7} color={C.warn}>{rank.toUpperCase()}</PixelText>
              </View>
              {!YANDEX && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <View style={[st.dot, { backgroundColor: acc.email ? C.good : C.warn }]} />
                  <Text style={st.small}>{acc.email ? t('pf.cloud') : t('pf.device')}</Text>
                </View>
              )}
            </View>
          </View>
        </FadeUp>

        {edit && <EditProfile onDone={() => setEdit(false)} />}

        <Card style={{ gap: 7 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <PixelText size={10} color={C.warn}>LV {level}</PixelText>
            <Text style={st.small}>{t('pf.toNext', { xp: xpIn, all: XP_PER_LEVEL, lv: level + 1 })}</Text>
          </View>
          <View style={st.xpBar}>
            <View style={[st.xpFill, { width: `${Math.max(3, levelProgress * 100)}%` }]} />
          </View>
        </Card>

        <View style={st.three}>
          {(
            [
              ['fire', streak, t('pf.streakShort'), C.warn],
              ['brain', brainScore, t('pf.brainShort'), C.warn],
              ['medal', `${got}/${list.length}`, t('pf.badgesShort'), C.warn],
            ] as [IconName, string | number, string, string][]
          ).map(([icon, v, label, color]) => (
            <View key={label} style={st.tile}>
              <Icon name={icon} size={26} />
              <PixelText size={13} color={color}>{v}</PixelText>
              <Text style={st.tileLabel} numberOfLines={1}>{label}</Text>
            </View>
          ))}
        </View>

        {!YANDEX && acc.ready && !acc.email && <AccountCard recovery={false} />}
            </>
          }
          right={
            <>
        {!both && <View style={st.tabs}>
          {(YANDEX ? (['ratings', 'badges'] as const) : (['ratings', 'badges', 'games'] as const)).map((k) => (
            <Pressable key={k} onPress={() => (play('select'), setTab(k))} style={[st.tab, tab === k && st.tabOn]}>
              <Text style={[st.tabTxt, tab === k && { color: C.bg }]}>{t(`pf.tab_${k}`)}</Text>
            </Pressable>
          ))}
        </View>}

        {(both || tab === 'ratings') && (
          <Card style={{ paddingVertical: 2 }}>
            {ratings.map(([icon, name, value, sub], i) => (
              <View key={name} style={[st.rl, i === ratings.length - 1 && { borderBottomWidth: 0 }]}>
                <Icon name={icon} size={24} />
                <View style={{ flex: 1 }}>
                  <Text style={st.txt}>{name}</Text>
                  {!!sub && <Text style={st.small}>{sub}</Text>}
                </View>
                <PixelText size={12} color={C.warn}>{value}</PixelText>
              </View>
            ))}
          </Card>
        )}

        {(both || tab === 'badges') && (
          <>
            <View style={st.badges}>
              {list.map((b) => {
                const on = b.have >= b.need;
                return (
                  <Pressable key={b.id} onPress={() => (play('select'), setBadge(b.id === badge ? null : b.id))} style={[st.badge, badge === b.id && { borderColor: C.warn }]}>
                    <View style={{ opacity: on ? 1 : 0.25 }}>
                      <Icon name={b.icon} size={26} />
                    </View>
                    {!on && b.need > 1 && <View style={[st.badgeBar, { width: `${(b.have / b.need) * 100}%` }]} />}
                  </Pressable>
                );
              })}
            </View>
            {shown ? (
              <PopIn>
                <Card style={{ gap: 4 }}>
                  <PixelText size={10} color={shown.have >= shown.need ? C.good : C.text}>{t(shown.title)}</PixelText>
                  <Text style={st.sub}>
                    {t(shown.desc)} · {shown.have}/{shown.need}
                  </Text>
                </Card>
              </PopIn>
            ) : (
              <Text style={[st.small, { textAlign: 'center' }]}>{t('pf.badgeTap')}</Text>
            )}
          </>
        )}

        {tab === 'games' && (
          <Card>
            {card ? <GameList card={card} onOpen={(id) => nav.push(`/player?id=${id}`)} /> : <Text style={st.sub}>{t('pf.noGames')}</Text>}
          </Card>
        )}
            </>
          }
        />

        {nav.params.recovery === '1' && acc.email && (
          <Card style={{ borderColor: C.warn, gap: 4 }}>
            <PixelText size={10} color={C.warn}>{t('pf.resetTitle')}</PixelText>
            <Text style={st.sub}>{t('pf.recoveryNote')}</Text>
          </Card>
        )}
        {nav.params.recovery === 'expired' && (
          <Card style={{ borderColor: C.bad }}>
            <Text style={[st.sub, { color: C.bad }]}>{t('pf.linkExpired')}</Text>
          </Card>
        )}
        {!!acc.email && <AccountCard recovery={nav.params.recovery === '1'} />}
      </ScrollView>
    </Wrap>
  );
}

const FullWrap = ({ children }: { children: React.ReactNode }) => <Screen wide>{children}</Screen>;
const EmbeddedWrap = ({ children }: { children: React.ReactNode }) => <View style={{ flex: 1, paddingTop: 4 }}>{children}</View>;

// fixed "random" stars for the sky
const STARS: [number, number][] = Array.from({ length: 24 }, (_, i) => [((i * 37 + 11) % 97) + 1, ((i * 53 + 7) % 64) + 4]);

function EditProfile({ onDone }: { onDone: () => void }) {
  const acc = useAccount();
  const cur = parseAvatar(acc.profile?.avatar ?? DEFAULT_AVATAR);
  const [icon, setIcon] = useState<string>(cur.icon);
  const [color, setColor] = useState(cur.color);
  const [nick, setNick] = useState(acc.profile?.nick ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const save = async () => {
    setBusy(true);
    setErr('');
    try {
      await ensureAccount();
      await saveProfile({ nick: nick.trim(), avatar: `${icon}.${color}` });
      play('coin');
      onDone();
    } catch (e: any) {
      play('bad');
      setErr(tx(e?.message ?? 'Нет связи с сервером'));
    }
    setBusy(false);
  };
  return (
    <PopIn>
      <Card style={{ gap: 12 }}>
        <View style={{ alignItems: 'center' }}>
          <Avatar value={`${icon}.${color}`} size={64} ring={C.warn} />
        </View>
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
        />
        <Text style={{ color: C.sub, fontSize: 12 }}>{t('au.nickHint')}</Text>
        <View style={st.icons}>
          {AVATAR_ICONS.map((name) => (
            <Pressable key={name} onPress={() => (play('select'), setIcon(name))} style={[st.iconBtn, icon === name && { borderColor: C.warn, backgroundColor: C.cardHi }]}>
              <Icon name={name} size={24} />
            </Pressable>
          ))}
        </View>
        <View style={st.colors}>
          {AVATAR_COLORS.map((c, i) => (
            <Pressable key={c} onPress={() => (play('select'), setColor(i))} style={[st.color, { backgroundColor: c }, color === i && { borderColor: C.text }]} />
          ))}
        </View>
        {!!err && <Text style={[st.sub, { color: C.bad }]}>{err}</Text>}
        <Button title={busy ? t('on.saving') : t('pf.save')} color={C.good} disabled={busy || nick.trim().length < 2} onPress={save} />
      </Card>
    </PopIn>
  );
}

/** Guest: a big, clear invitation. Signed in: e-mail, cloud status, password, logout. */
function AccountCard({ recovery }: { recovery: boolean }) {
  const nav = useNav();
  const acc = useAccount();
  const [open, setOpen] = useState(recovery);
  const [pass, setPass] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  if (!acc.ready) return <ActivityIndicator color={C.sub} />;

  if (!acc.email) {
    return (
      <Card style={st.guestCard}>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Icon name="lock" size={26} />
          <PixelText size={11} color={C.warn} style={{ flex: 1 }}>{t('au.saveTitle')}</PixelText>
        </View>
        <Text style={st.sub}>{t('pf.guestNote')}</Text>
        <Button title={t('pf.registerBtn')} color={C.good} onPress={() => nav.push('/auth?mode=register')} />
        <Button title={t('au.haveAccBtn')} variant="ghost" onPress={() => nav.push('/auth?mode=login')} />
      </Card>
    );
  }

  const logout = async () => {
    if (!(await confirmAsk(t('pf.logout'), t('pf.logoutMsg'), t('pf.logout')))) return;
    play('tap');
    await signOut();
  };
  const savePass = async () => {
    setBusy(true);
    setErr('');
    setMsg('');
    try {
      await changePassword(pass);
      play('coin');
      setPass('');
      setOpen(false);
      setMsg(t('pf.passChanged'));
    } catch (e: any) {
      play('bad');
      setErr(tx(e?.message ?? 'Нет связи с сервером'));
    }
    setBusy(false);
  };
  return (
    <Card style={{ gap: 10 }}>
      <PixelText size={10}>{t('pf.account')}</PixelText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={[st.dot, { backgroundColor: C.good }]} />
        <Text style={[st.txt, { flex: 1 }]} numberOfLines={1}>{acc.email}</Text>
      </View>
      <Text style={st.small}>{acc.syncedAt ? t('pf.synced', { time: new Date(acc.syncedAt).toLocaleTimeString().slice(0, 5) }) : t('pf.syncOn')}</Text>
      {!!msg && <Text style={[st.sub, { color: C.good }]}>{msg}</Text>}
      {open ? (
        <>
          <View style={st.passRow}>
            <TextInput
              value={pass}
              onChangeText={setPass}
              placeholder={t('pf.newPassword')}
              placeholderTextColor={C.sub}
              secureTextEntry={!show}
              autoCapitalize="none"
              textContentType="newPassword"
              autoComplete="new-password"
              autoFocus={recovery}
              style={[st.input, { flex: 1, minWidth: 0, borderWidth: 0 }]}
            />
            <Pressable onPress={() => setShow((v) => !v)} hitSlop={8} style={{ paddingHorizontal: 12 }}>
              <View style={{ opacity: show ? 1 : 0.45 }}>
                <Icon name="eye" size={22} />
              </View>
            </Pressable>
          </View>
          <Text style={[st.small, { color: pass.length >= 8 ? C.good : C.sub }]}>{pass.length >= 8 ? '✓ ' : ''}{t('pf.passNote')}</Text>
          {!!err && <Text style={[st.sub, { color: C.bad }]}>{err}</Text>}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title={t('c.cancel')} variant="ghost" onPress={() => (setOpen(false), setPass(''), setErr(''))} style={{ flex: 1 }} />
            <Button title={busy ? t('on.saving') : t('pf.save')} color={C.good} disabled={busy || pass.length < 8} onPress={savePass} style={{ flex: 1 }} />
          </View>
        </>
      ) : (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button title={t('pf.changePass')} variant="ghost" onPress={() => (setOpen(true), setMsg(''))} style={{ flex: 1 }} />
          <Button title={t('pf.logout')} variant="ghost" color={C.bad} onPress={logout} style={{ flex: 1 }} />
        </View>
      )}
    </Card>
  );
}

const st = StyleSheet.create({
  topBtn: { width: 40, height: 40, borderWidth: 3, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  sky: { height: 118, borderWidth: 3, borderColor: C.border, backgroundColor: '#33287a', overflow: 'hidden' },
  star: { position: 'absolute', width: 3, height: 3, backgroundColor: '#fff', opacity: 0.85 },
  hill: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 20, flexDirection: 'row' },
  heroAv: { alignSelf: 'center', marginTop: -72 },
  chip: { borderWidth: 2, borderColor: C.warn, paddingHorizontal: 7, paddingVertical: 3 },
  xpBar: { height: 14, borderWidth: 2, borderColor: C.border, backgroundColor: C.bg },
  xpFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: C.good },
  three: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 10, backgroundColor: C.card, borderWidth: 3, borderColor: C.border },
  tileLabel: { color: C.sub, fontSize: 11 },
  tabs: { flexDirection: 'row', borderWidth: 3, borderColor: C.border },
  tab: { flex: 1, paddingVertical: 11, alignItems: 'center', backgroundColor: C.card },
  tabOn: { backgroundColor: C.warn },
  tabTxt: { fontFamily: PIXEL, fontSize: 8, color: C.text },
  rl: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderBottomWidth: 2, borderBottomColor: C.border, borderStyle: 'dashed' },
  txt: { color: C.text, fontSize: 15 },
  sub: { color: C.sub, fontSize: 13, lineHeight: 19 },
  small: { color: C.sub, fontSize: 12 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  badge: { width: '22%', maxWidth: '23.5%', flexGrow: 1, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 3, borderColor: C.border, overflow: 'hidden' },
  badgeBar: { position: 'absolute', left: 0, bottom: 0, height: 4, backgroundColor: C.good },
  input: { color: C.text, fontSize: 16, paddingHorizontal: 12, paddingVertical: 12, borderWidth: 3, borderColor: C.border, backgroundColor: C.bg },
  icons: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  iconBtn: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: C.border, backgroundColor: C.bg },
  colors: { flexDirection: 'row', gap: 8, justifyContent: 'center', flexWrap: 'wrap' },
  color: { width: 32, height: 32, borderWidth: 3, borderColor: C.bg },
  guestCard: { gap: 10, borderColor: C.warn },
  dot: { width: 10, height: 10 },
  passRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 3, borderColor: C.border, backgroundColor: C.bg },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderWidth: 2, borderColor: C.border, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: C.bg },
});
