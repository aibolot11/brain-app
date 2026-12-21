// The player's account: guest (anonymous) or registered with e-mail + password, the online profile,
// and the cloud save of progress for registered players.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { api, ensureUser, getProfile, Profile, sb } from './online/client';

export type Account = {
  ready: boolean;
  uid: string | null;
  email: string | null;
  profile: Profile | null;
  syncedAt: number | null;
};

let acc: Account = { ready: false, uid: null, email: null, profile: null, syncedAt: null };
const listeners = new Set<() => void>();
const set = (p: Partial<Account>) => {
  acc = { ...acc, ...p };
  listeners.forEach((l) => l());
};
export const getAccount = () => acc;

/** The e-mail used last on this device: filled in on the sign-in screen */
const LAST = 'brainup:lastEmail';
export const lastEmail = () => AsyncStorage.getItem(LAST).catch(() => null);
const rememberEmail = (e: string) => AsyncStorage.setItem(LAST, e.trim().toLowerCase()).catch(() => {});
export const useAccount = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    () => acc,
    () => acc,
  );

/** Reads the current session and profile (does not create a guest) */
export async function refreshAccount() {
  try {
    const { data } = await sb.auth.getSession();
    const u = data.session?.user ?? null;
    const profile = u ? await getProfile(u.id) : null;
    set({ ready: true, uid: u?.id ?? null, email: u?.email || null, profile });
  } catch {
    set({ ready: true });
  }
}

/** Makes sure there is a (guest) user, then reloads */
export async function ensureAccount() {
  await ensureUser();
  await refreshAccount();
}

/** Nicks are Latin letters, digits, space, _ and - only (everyone in every country can read and type them) */
export const NICK_OK = /^[A-Za-z0-9_\- ]{2,16}$/;
export const latinNick = (s: string) => s.replace(/[^A-Za-z0-9_\- ]/g, '');

export async function saveProfile(p: { nick?: string; avatar?: string }) {
  await ensureUser();
  // an old (non-Latin) nick may stay as it is while only the avatar changes
  if (acc.profile && p.nick === acc.profile.nick) p = { avatar: p.avatar };
  const r = acc.profile ? await api<{ profile: Profile }>('profile', p) : await api<{ profile: Profile }>('hello', { nick: p.nick, avatar: p.avatar });
  set({ profile: r.profile });
  return r.profile;
}

/** Guest → real account. Progress is uploaded right after. */
export async function register(email: string, password: string) {
  await ensureUser();
  const mail = email.trim().toLowerCase();
  await api('register', { email: mail, password });
  // The guest's old session is no longer valid once it has an e-mail: sign in to the same user again
  // (a plain refreshSession() fails with "refresh token not found" and silently drops the player to a new guest)
  let { error } = await sb.auth.signInWithPassword({ email: mail, password });
  if (error) {
    await new Promise((r) => setTimeout(r, 1200));
    ({ error } = await sb.auth.signInWithPassword({ email: mail, password }));
  }
  rememberEmail(mail);
  if (error) throw new Error('Аккаунт создан. Войди с email и паролем');
  await refreshAccount();
}

/**
 * Signs in to an existing account. An empty guest profile (no games) left behind is deleted.
 * Returns the cloud progress of that account, if any.
 */
export async function signIn(email: string, password: string) {
  const { data } = await sb.auth.getSession();
  const guest = data.session && !data.session.user.email ? data.session.user.id : null;
  if (guest && acc.profile && acc.profile.chess_games + acc.profile.checkers_games === 0) {
    await api('delete_me').catch(() => {});
  }
  const { error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error) throw new Error(/invalid/i.test(error.message) ? 'Неверный email или пароль' : 'Нет связи с сервером');
  rememberEmail(email);
  await refreshAccount();
}

const authError = (m: string) =>
  /rate|security purposes|seconds/i.test(m)
    ? 'Слишком часто, подожди минуту'
    : /expired|invalid|otp|token/i.test(m)
      ? 'Неверный или устаревший код'
      : /smtp|sending|mail/i.test(m)
        ? 'Не удалось отправить письмо'
        : /password/i.test(m)
          ? 'Пароль: от 8 до 72 символов'
          : 'Нет связи с сервером';

/** Step 1 of a password reset: a 6-digit code is sent to the e-mail */
export async function requestReset(email: string) {
  const { error } = await sb.auth.resetPasswordForEmail(email.trim().toLowerCase());
  if (error) throw new Error(authError(error.message));
}

/** Step 2: the code from the letter signs in, then the new password is set */
export async function resetWithCode(email: string, code: string, password: string) {
  if (password.length < 8 || password.length > 72) throw new Error('Пароль: от 8 до 72 символов');
  const { data } = await sb.auth.getSession();
  const guest = data.session && !data.session.user.email;
  if (guest && acc.profile && acc.profile.chess_games + acc.profile.checkers_games === 0) await api('delete_me').catch(() => {});
  const { error } = await sb.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: 'recovery' });
  if (error) throw new Error(authError(error.message));
  const { error: e2 } = await sb.auth.updateUser({ password });
  if (e2) throw new Error(authError(e2.message));
  await refreshAccount();
}

/** Signs in with the tokens from a reset-password link (the player then sets a new password) */
export function startRecovery(access_token: string, refresh_token: string) {
  sb.auth
    .setSession({ access_token, refresh_token })
    .then(() => refreshAccount())
    .catch(() => {});
}

/** For a signed-in player */
export async function changePassword(password: string) {
  if (password.length < 8 || password.length > 72) throw new Error('Пароль: от 8 до 72 символов');
  const { error } = await sb.auth.updateUser({ password });
  if (error) throw new Error(authError(error.message));
}

export async function signOut() {
  await sb.auth.signOut().catch(() => {});
  set({ uid: null, email: null, profile: null, syncedAt: null });
}

export async function loadCloud(): Promise<any | null> {
  const r = await api<{ data: any }>('load_progress');
  return r.data;
}

export async function saveCloud(data: unknown) {
  if (!acc.email) return;
  await api('save_progress', { data });
  set({ syncedAt: Date.now() });
}

export const markSynced = () => set({ syncedAt: Date.now() });

refreshAccount();
sb.auth.onAuthStateChange((event) => {
  // never call Supabase inside this callback directly (it can lock up): do it on the next tick
  if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') setTimeout(refreshAccount, 0);
});
