// The player's account: guest (anonymous) or registered with e-mail + password, the online profile,
// and the cloud save of progress for registered players.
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

export async function saveProfile(p: { nick?: string; avatar?: string }) {
  await ensureUser();
  const r = acc.profile ? await api<{ profile: Profile }>('profile', p) : await api<{ profile: Profile }>('hello', { nick: p.nick, avatar: p.avatar });
  set({ profile: r.profile });
  return r.profile;
}

/** Guest → real account. Progress is uploaded right after. */
export async function register(email: string, password: string) {
  await ensureUser();
  await api('register', { email, password });
  await sb.auth.refreshSession();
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
  await refreshAccount();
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
