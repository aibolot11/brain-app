// Sign in / create an account / reset the password — one simple screen.
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { FadeUp } from '../components/anim';
import { Avatar } from '../components/Avatar';
import { Icon } from '../components/Icon';
import { Button, Card, PixelText, Screen, TopBar } from '../components/ui';
import { ensureAccount, lastEmail, latinNick, register, requestReset, resetWithCode, saveProfile, signIn, useAccount } from '../lib/account';
import { DEFAULT_AVATAR } from '../lib/avatars';
import { t, tx } from '../lib/i18n';
import { useNav } from '../lib/nav';
import { privacyLink } from '../lib/online/client';
import { play } from '../lib/sound';
import { C, PIXEL } from '../lib/theme';

type Mode = 'register' | 'login' | 'reset';

export default function AuthScreen() {
  const nav = useNav();
  const acc = useAccount();
  const [mode, setMode] = useState<Mode>(nav.params.mode === 'login' ? 'login' : nav.params.mode === 'reset' ? 'reset' : 'register');
  const [nick, setNick] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [show, setShow] = useState(false);
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    lastEmail().then((e) => e && setEmail((cur) => cur || e));
  }, []);

  const needNick = mode === 'register' && !acc.profile;
  const mailOk = /^\S+@\S+\.\S+$/.test(email.trim());
  const passOk = pass.length >= 8;

  const go = (m: Mode) => {
    play('select');
    setMode(m);
    setErr('');
    setMsg('');
    setSent(false);
    setCode('');
  };

  const run = async (f: () => Promise<void>) => {
    setBusy(true);
    setErr('');
    setMsg('');
    try {
      await f();
    } catch (e: any) {
      play('bad');
      setErr(tx(e?.message ?? 'Нет связи с сервером'));
    }
    setBusy(false);
  };

  const done = () => {
    play('win');
    nav.back();
  };

  const submit = () =>
    run(async () => {
      if (mode === 'register') {
        if (needNick) {
          await ensureAccount();
          await saveProfile({ nick: nick.trim(), avatar: DEFAULT_AVATAR });
        }
        await register(email, pass);
      } else {
        await signIn(email, pass);
      }
      done();
    });

  const canSubmit =
    !busy && mailOk && (mode === 'register' ? passOk && (!needNick || nick.trim().length >= 2) : pass.length > 0);

  const title = mode === 'register' ? t('au.regTitle') : mode === 'login' ? t('au.loginTitle') : t('pf.resetTitle');
  const lead = mode === 'register' ? t('au.regLead') : mode === 'login' ? t('au.loginLead') : sent ? t('pf.resetSent', { email }) : t('pf.resetNote');

  const passField = (placeholder: string, isNew: boolean) => (
    <View style={st.passRow}>
      <TextInput
        value={pass}
        onChangeText={setPass}
        placeholder={placeholder}
        placeholderTextColor={C.sub}
        secureTextEntry={!show}
        autoCapitalize="none"
        autoCorrect={false}
        textContentType={isNew ? 'newPassword' : 'password'}
        autoComplete={isNew ? 'new-password' : 'current-password'}
        style={[st.input, { flex: 1, minWidth: 0, borderWidth: 0 }]}
        onSubmitEditing={() => canSubmit && mode !== 'reset' && submit()}
        returnKeyType="go"
      />
      <Pressable onPress={() => (play('tap'), setShow((s) => !s))} hitSlop={8} style={st.eye} accessibilityLabel={show ? t('au.hide') : t('au.show')}>
        <View style={{ opacity: show ? 1 : 0.45 }}>
          <Icon name="eye" size={22} />
        </View>
      </Pressable>
    </View>
  );

  return (
    <Screen>
      <TopBar title={mode === 'reset' ? t('pf.resetTitle') : t('pf.account')} onBack={nav.back} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <FadeUp style={{ alignItems: 'center', gap: 10, paddingTop: 6 }}>
            <Avatar value={acc.profile?.avatar ?? DEFAULT_AVATAR} size={72} ring={C.warn} />
            <PixelText size={14} style={{ textAlign: 'center' }}>{title}</PixelText>
            <Text style={[st.sub, { textAlign: 'center' }]}>{lead}</Text>
          </FadeUp>

          {mode !== 'reset' && (
            <View style={st.seg}>
              {(['register', 'login'] as const).map((m) => (
                <Pressable key={m} onPress={() => go(m)} style={[st.segBtn, mode === m && st.segOn]}>
                  <Text style={[st.segTxt, mode === m && { color: C.bg }]}>{m === 'register' ? t('pf.register') : t('pf.login')}</Text>
                </Pressable>
              ))}
            </View>
          )}

          {mode === 'register' && (
            <Card style={{ gap: 8 }}>
              {[t('au.perk1'), t('au.perk2'), t('au.perk3')].map((s) => (
                <View key={s} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <Icon name="check" size={16} />
                  <Text style={[st.sub, { flex: 1, color: C.text }]}>{s}</Text>
                </View>
              ))}
            </Card>
          )}

          <Card style={{ gap: 10 }}>
            {needNick && (
              <>
                <Text style={st.label}>{t('au.nick')}</Text>
                <TextInput
                  value={nick}
                  onChangeText={(v) => setNick(latinNick(v))}
                  keyboardType="ascii-capable"
                  placeholder={t('on.nickPh')}
                  placeholderTextColor={C.sub}
                  maxLength={16}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="nickname"
                  style={st.input}
                />
                <Text style={{ color: C.sub, fontSize: 12 }}>{t('au.nickHint')}</Text>
              </>
            )}
            <Text style={st.label}>Email</Text>
            <TextInput
              value={email}
              onChangeText={(v) => setEmail(v.replace(/\s/g, ''))}
              editable={!(mode === 'reset' && sent)}
              placeholder="email@example.com"
              placeholderTextColor={C.sub}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType={mode === 'login' ? 'username' : 'emailAddress'}
              autoComplete="email"
              style={[st.input, mode === 'reset' && sent && { opacity: 0.6 }]}
            />

            {mode !== 'reset' && (
              <>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <Text style={st.label}>{t('pf.password')}</Text>
                  {mode === 'login' && (
                    <Pressable onPress={() => go('reset')} hitSlop={8}>
                      <Text style={[st.small, { color: C.accent, textDecorationLine: 'underline' }]}>{t('pf.forgot')}</Text>
                    </Pressable>
                  )}
                </View>
                {passField(mode === 'register' ? t('au.passNew') : t('pf.password'), mode === 'register')}
                {mode === 'register' && (
                  <Text style={[st.small, { color: passOk ? C.good : C.sub }]}>
                    {passOk ? '✓ ' : ''}
                    {t('pf.passNote')}
                  </Text>
                )}
              </>
            )}

            {mode === 'reset' && sent && (
              <>
                <Text style={st.label}>{t('pf.code')}</Text>
                <TextInput
                  value={code}
                  onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 10))}
                  placeholder="123456"
                  placeholderTextColor={C.sub}
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  autoComplete="one-time-code"
                  style={[st.input, { letterSpacing: 6, fontSize: 22, textAlign: 'center' }]}
                />
                <Text style={st.label}>{t('pf.newPassword')}</Text>
                {passField(t('au.passNew'), true)}
              </>
            )}

            {!!err && <Text style={[st.sub, { color: C.bad }]}>{err}</Text>}
            {!!msg && <Text style={[st.sub, { color: C.good }]}>{msg}</Text>}

            {mode === 'reset' ? (
              sent ? (
                <Button
                  title={busy ? t('on.saving') : t('pf.resetSave')}
                  color={C.good}
                  disabled={busy || code.length < 6 || !passOk}
                  onPress={() => run(async () => (await resetWithCode(email, code, pass), done()))}
                />
              ) : (
                <Button
                  title={busy ? t('on.saving') : t('pf.sendCode')}
                  color={C.good}
                  disabled={busy || !mailOk}
                  onPress={() => run(async () => (await requestReset(email), play('coin'), setSent(true)))}
                />
              )
            ) : (
              <Button
                title={busy ? t('on.saving') : mode === 'register' ? t('pf.registerBtn') : t('pf.loginBtn')}
                color={C.good}
                disabled={!canSubmit}
                onPress={submit}
              />
            )}

            {mode === 'reset' && sent && (
              <Pressable onPress={() => run(async () => (await requestReset(email), setMsg(t('pf.resent'))))} disabled={busy} hitSlop={6}>
                <Text style={[st.sub, { textAlign: 'center', textDecorationLine: 'underline' }]}>{t('pf.resend')}</Text>
              </Pressable>
            )}
          </Card>

          {mode === 'register' && (
            <Pressable onPress={() => Linking.openURL(privacyLink())} hitSlop={6}>
              <Text style={[st.small, { textAlign: 'center' }]}>
                {t('pf.agree')} <Text style={{ textDecorationLine: 'underline', color: C.text }}>{t('set.privacy')}</Text>
              </Text>
            </Pressable>
          )}

          <Pressable onPress={() => go(mode === 'register' ? 'login' : mode === 'login' ? 'register' : 'login')} hitSlop={8} style={st.switch}>
            <Text style={st.sub}>
              {mode === 'register' ? t('au.haveAcc') : mode === 'login' ? t('au.noAcc') : ''}{' '}
              <Text style={{ color: C.warn, fontWeight: '700' }}>
                {mode === 'register' ? t('pf.loginBtn') : mode === 'login' ? t('pf.registerBtn') : `‹ ${t('pf.backToLogin')}`}
              </Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const st = StyleSheet.create({
  sub: { color: C.sub, fontSize: 14, lineHeight: 20 },
  small: { color: C.sub, fontSize: 12, lineHeight: 17 },
  label: { color: C.text, fontSize: 13, fontWeight: '700' },
  input: { color: C.text, fontSize: 17, paddingHorizontal: 12, paddingVertical: 13, borderWidth: 3, borderColor: C.border, backgroundColor: C.bg },
  passRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 3, borderColor: C.border, backgroundColor: C.bg },
  eye: { paddingHorizontal: 12, paddingVertical: 10 },
  seg: { flexDirection: 'row', borderWidth: 3, borderColor: C.border },
  segBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', backgroundColor: C.card },
  segOn: { backgroundColor: C.warn },
  segTxt: { fontFamily: PIXEL, fontSize: 9, color: C.text },
  switch: { alignItems: 'center', paddingVertical: 8 },
});
