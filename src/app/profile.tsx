import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { FadeUp, PopIn } from '../components/anim';
import { Avatar } from '../components/Avatar';
import { GameList } from '../components/GameList';
import { Icon } from '../components/Icon';
import { Button, Card, PixelText, Screen, TopBar } from '../components/ui';
import { changePassword, ensureAccount, saveProfile, signOut, useAccount } from '../lib/account';
import { AVATAR_COLORS, AVATAR_ICONS, DEFAULT_AVATAR, parseAvatar } from '../lib/avatars';
import { badges } from '../lib/badges';
import { usePuzzleStore } from '../lib/chess/puzzleStore';
import { confirmAsk } from '../lib/confirm';
import { t, tx } from '../lib/i18n';
import { useNav } from '../lib/nav';
import { playerCard, PlayerCard } from '../lib/online/client';
import { rankOf, useProgress } from '../lib/progress';
import { play } from '../lib/sound';
import { C } from '../lib/theme';

export default function ProfileScreen() {
  const nav = useNav();
  const acc = useAccount();
  const { state, level, streak, brainScore } = useProgress();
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
  });
  const got = list.filter((b) => b.have >= b.need).length;
  const shown = list.find((b) => b.id === badge);

  const stats: [string, string | number, string?][] = [
    [t('pf.level'), level],
    [t('pf.streak'), streak],
    [t('pf.brain'), brainScore],
    [t('b.chess'), state.ratings.chess, rankOf(state.ratings.chess)],
    [t('b.checkers'), state.ratings.checkers, rankOf(state.ratings.checkers)],
    [t('b.puzzles'), state.ratings.puzzles],
  ];
  if (p) {
    stats.push([t('pf.onlineChess'), p.chess], [t('pf.onlineCheckers'), p.checkers], [t('pf.record'), `${p.wins}/${p.losses}/${p.draws}`]);
  }

  return (
    <Screen>
      <TopBar title={t('pf.title')} onBack={nav.back} />
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <FadeUp>
          <Card style={st.head}>
            <Pressable onPress={() => (play('tap'), setEdit((e) => !e))} accessibilityLabel={t('pf.edit')}>
              <Avatar value={p?.avatar} size={84} ring={C.warn} />
            </Pressable>
            <View style={{ flex: 1, gap: 6 }}>
              <PixelText size={13}>{p?.nick ?? t('pf.noNick')}</PixelText>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={[st.dot, { backgroundColor: acc.email ? C.good : C.warn }]} />
                <Text style={st.small} numberOfLines={1}>{acc.email ? t('au.signedIn') : t('au.guest')}</Text>
              </View>
              <PixelText size={8} color={C.warn}>
                LV {level} · {t('pf.badgesGot', { n: got, all: list.length })}
              </PixelText>
              <Pressable onPress={() => (play('tap'), setEdit((e) => !e))} style={st.editBtn} hitSlop={6}>
                <Text style={[st.small, { color: C.text, fontWeight: '700' }]}>✎ {edit ? t('c.cancel') : t('pf.edit')}</Text>
              </Pressable>
            </View>
          </Card>
        </FadeUp>

        {edit && <EditProfile onDone={() => setEdit(false)} />}
        {acc.ready && !acc.email && <AccountCard recovery={false} />}

        <View style={st.grid}>
          {stats.map(([label, value, sub]) => (
            <View key={label} style={st.stat}>
              <PixelText size={13} color={C.warn}>{value}</PixelText>
              <Text style={st.statLabel} numberOfLines={1}>{label}</Text>
              {!!sub && <Text style={st.statSub} numberOfLines={1}>{sub}</Text>}
            </View>
          ))}
        </View>

        <PixelText size={10}>{t('pf.badges')}</PixelText>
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
        {shown && (
          <PopIn>
            <Card style={{ gap: 4 }}>
              <PixelText size={10} color={shown.have >= shown.need ? C.good : C.text}>{t(shown.title)}</PixelText>
              <Text style={st.sub}>
                {t(shown.desc)} · {shown.have}/{shown.need}
              </Text>
            </Card>
          </PopIn>
        )}

        {card && (
          <>
            <PixelText size={10}>{t('pf.games')}</PixelText>
            <Card>
              <GameList card={card} onOpen={(id) => nav.push(`/player?id=${id}`)} />
            </Card>
          </>
        )}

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
    </Screen>
  );
}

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
          onChangeText={setNick}
          placeholder={t('on.nickPh')}
          placeholderTextColor={C.sub}
          maxLength={16}
          autoCapitalize="none"
          autoCorrect={false}
          style={st.input}
        />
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
  head: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  pen: { position: 'absolute', right: -6, bottom: -6, backgroundColor: C.card, borderWidth: 2, borderColor: C.border, padding: 3 },
  txt: { color: C.text, fontSize: 15 },
  sub: { color: C.sub, fontSize: 13, lineHeight: 19 },
  small: { color: C.sub, fontSize: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stat: { width: '31.5%', flexGrow: 1, alignItems: 'center', gap: 4, paddingVertical: 10, backgroundColor: C.card, borderWidth: 3, borderColor: C.border },
  statLabel: { color: C.sub, fontSize: 11 },
  statSub: { color: C.sub, fontSize: 10, opacity: 0.8 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  badge: { width: '22%', flexGrow: 1, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 3, borderColor: C.border, overflow: 'hidden' },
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
