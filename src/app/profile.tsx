import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { FadeUp, PopIn } from '../components/anim';
import { Avatar } from '../components/Avatar';
import { GameList } from '../components/GameList';
import { Icon } from '../components/Icon';
import { Button, Card, PixelText, Screen, TopBar } from '../components/ui';
import { changePassword, ensureAccount, register, requestReset, resetWithCode, saveProfile, signIn, signOut, useAccount } from '../lib/account';
import { AVATAR_COLORS, AVATAR_ICONS, DEFAULT_AVATAR, parseAvatar } from '../lib/avatars';
import { badges } from '../lib/badges';
import { usePuzzleStore } from '../lib/chess/puzzleStore';
import { confirmAsk } from '../lib/confirm';
import { t, tx } from '../lib/i18n';
import { useNav } from '../lib/nav';
import { playerCard, PlayerCard, privacyLink } from '../lib/online/client';
import { rankOf, useProgress } from '../lib/progress';
import { play } from '../lib/sound';
import { C, PIXEL } from '../lib/theme';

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
              <View style={st.pen}>
                <Icon name="gear" size={14} />
              </View>
            </Pressable>
            <View style={{ flex: 1, gap: 6 }}>
              <PixelText size={13}>{p?.nick ?? t('pf.noNick')}</PixelText>
              <Text style={st.sub} numberOfLines={2}>
                {acc.email ?? t('pf.guest')}
              </Text>
              <PixelText size={8} color={C.warn}>
                LV {level} · {t('pf.badgesGot', { n: got, all: list.length })}
              </PixelText>
            </View>
          </Card>
        </FadeUp>

        {edit && <EditProfile onDone={() => setEdit(false)} />}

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
        <AccountCard />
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

function AccountCard() {
  const acc = useAccount();
  const [mode, setMode] = useState<'register' | 'login' | 'reset'>('register');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const run = async (f: () => Promise<void>, ok?: string) => {
    setBusy(true);
    setErr('');
    setMsg('');
    try {
      await f();
      if (ok) setMsg(ok);
    } catch (e: any) {
      play('bad');
      setErr(tx(e?.message ?? 'Нет связи с сервером'));
    }
    setBusy(false);
  };

  if (!acc.ready) return <ActivityIndicator color={C.sub} />;

  if (acc.email) {
    const logout = async () => {
      if (!(await confirmAsk(t('pf.logout'), t('pf.logoutMsg'), t('pf.logout')))) return;
      play('tap');
      await signOut();
    };
    return (
      <Card style={{ gap: 10 }}>
        <PixelText size={10}>{t('pf.account')}</PixelText>
        <Text style={st.txt}>{acc.email}</Text>
        <Text style={st.sub}>{acc.syncedAt ? t('pf.synced', { time: new Date(acc.syncedAt).toLocaleTimeString().slice(0, 5) }) : t('pf.syncOn')}</Text>
        <TextInput
          value={pass}
          onChangeText={setPass}
          placeholder={t('pf.newPassword')}
          placeholderTextColor={C.sub}
          secureTextEntry
          autoCapitalize="none"
          textContentType="newPassword"
          autoComplete="new-password"
          style={st.input}
        />
        {!!err && <Text style={[st.sub, { color: C.bad }]}>{err}</Text>}
        {!!msg && <Text style={[st.sub, { color: C.good }]}>{msg}</Text>}
        {pass.length > 0 && (
          <Button
            title={busy ? t('on.saving') : t('pf.changePass')}
            disabled={busy || pass.length < 8}
            onPress={() => run(async () => (await changePassword(pass), setPass(''), play('coin')), t('pf.passChanged'))}
          />
        )}
        <Button title={t('pf.logout')} onPress={logout} />
      </Card>
    );
  }

  if (mode === 'reset') {
    return (
      <Card style={{ gap: 10 }}>
        <PixelText size={10}>{t('pf.resetTitle')}</PixelText>
        <Text style={st.sub}>{sent ? t('pf.resetSent', { email }) : t('pf.resetNote')}</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          editable={!sent}
          placeholder="email@example.com"
          placeholderTextColor={C.sub}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
          style={[st.input, sent && { opacity: 0.6 }]}
        />
        {sent && (
          <>
            <TextInput
              value={code}
              onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 10))}
              placeholder={t('pf.code')}
              placeholderTextColor={C.sub}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="one-time-code"
              style={[st.input, { letterSpacing: 4, fontSize: 20 }]}
            />
            <TextInput
              value={pass}
              onChangeText={setPass}
              placeholder={t('pf.newPassword')}
              placeholderTextColor={C.sub}
              secureTextEntry
              autoCapitalize="none"
              textContentType="newPassword"
              autoComplete="new-password"
              style={st.input}
            />
          </>
        )}
        {!!err && <Text style={[st.sub, { color: C.bad }]}>{err}</Text>}
        {sent ? (
          <Button
            title={busy ? t('on.saving') : t('pf.resetSave')}
            color={C.good}
            disabled={busy || code.length < 6 || pass.length < 8}
            onPress={() => run(async () => (await resetWithCode(email, code, pass), play('win'), setPass(''), setCode(''), setSent(false), setMode('login')))}
          />
        ) : (
          <Button
            title={busy ? t('on.saving') : t('pf.sendCode')}
            color={C.good}
            disabled={busy || !email.includes('@')}
            onPress={() => run(async () => (await requestReset(email), play('coin'), setSent(true)))}
          />
        )}
        {sent && (
          <Pressable onPress={() => run(() => requestReset(email), t('pf.resent'))} disabled={busy} hitSlop={6}>
            <Text style={[st.sub, { textAlign: 'center', textDecorationLine: 'underline' }]}>{t('pf.resend')}</Text>
          </Pressable>
        )}
        {!!msg && <Text style={[st.sub, { color: C.good, textAlign: 'center' }]}>{msg}</Text>}
        <Pressable onPress={() => (setMode('login'), setSent(false), setErr(''))} hitSlop={6}>
          <Text style={[st.sub, { textAlign: 'center' }]}>‹ {t('pf.backToLogin')}</Text>
        </Pressable>
      </Card>
    );
  }

  const submit = async () => {
    setBusy(true);
    setErr('');
    try {
      if (mode === 'register') await register(email, pass);
      else await signIn(email, pass);
      play('win');
      setPass('');
    } catch (e: any) {
      play('bad');
      setErr(tx(e?.message ?? 'Нет связи с сервером'));
    }
    setBusy(false);
  };
  return (
    <Card style={{ gap: 10 }}>
      <PixelText size={10}>{t('pf.account')}</PixelText>
      <Text style={st.sub}>{t('pf.guestNote')}</Text>
      <View style={st.seg}>
        {(['register', 'login'] as const).map((m) => (
          <Pressable key={m} onPress={() => (play('select'), setMode(m), setErr(''))} style={[st.segBtn, mode === m && st.segOn]}>
            <Text style={[st.segTxt, mode === m && { color: C.bg }]}>{m === 'register' ? t('pf.register') : t('pf.login')}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="email@example.com"
        placeholderTextColor={C.sub}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        textContentType="emailAddress"
        autoComplete="email"
        style={st.input}
      />
      <TextInput
        value={pass}
        onChangeText={setPass}
        placeholder={t('pf.password')}
        placeholderTextColor={C.sub}
        secureTextEntry
        autoCapitalize="none"
        textContentType={mode === 'register' ? 'newPassword' : 'password'}
        autoComplete={mode === 'register' ? 'new-password' : 'password'}
        style={st.input}
        onSubmitEditing={submit}
      />
      {mode === 'register' && <Text style={st.small}>{t('pf.passNote')}</Text>}
      {mode === 'register' && (
        <Pressable onPress={() => Linking.openURL(privacyLink())} hitSlop={6}>
          <Text style={st.small}>
            {t('pf.agree')} <Text style={{ textDecorationLine: 'underline', color: C.text }}>{t('set.privacy')}</Text>
          </Text>
        </Pressable>
      )}
      {!!err && <Text style={[st.sub, { color: C.bad }]}>{err}</Text>}
      <Button
        title={busy ? t('on.saving') : mode === 'register' ? t('pf.registerBtn') : t('pf.loginBtn')}
        color={C.good}
        disabled={busy || !email.includes('@') || pass.length < (mode === 'register' ? 8 : 1)}
        onPress={submit}
      />
      {mode === 'login' && (
        <Pressable onPress={() => (play('tap'), setMode('reset'), setErr(''))} hitSlop={6}>
          <Text style={[st.sub, { textAlign: 'center', textDecorationLine: 'underline' }]}>{t('pf.forgot')}</Text>
        </Pressable>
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
  seg: { flexDirection: 'row', borderWidth: 3, borderColor: C.border },
  segBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', backgroundColor: C.card },
  segOn: { backgroundColor: C.warn },
  segTxt: { fontFamily: PIXEL, fontSize: 8, color: C.text },
});
