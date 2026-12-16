import { useSyncExternalStore } from 'react';
import { FIREBASE } from '../config/firebase';
import { SyncEngine, type SyncStatus } from '../data/sync';
import { local, store } from './store';

/**
 * off: syncing is not set up in this copy of the app. out: signed out. starting: checking.
 * link: signed in, and waiting to hear if this device's workouts should be uploaded. on: syncing.
 */
export interface AccountState {
  phase: 'off' | 'out' | 'starting' | 'link' | 'on';
  email: string | null;
  status: SyncStatus;
}

const SIGNED_IN = 'workout-tracker:signed-in';
const remember = (yes: boolean) => {
  try {
    if (yes) localStorage.setItem(SIGNED_IN, 'yes');
    else localStorage.removeItem(SIGNED_IN);
  } catch { /* Only used to start faster. */ }
};
const wasSignedIn = () => { try { return localStorage.getItem(SIGNED_IN) === 'yes'; } catch { return false; } };

let state: AccountState = { phase: FIREBASE ? 'out' : 'off', email: null, status: { state: 'syncing', unsent: 0 } };
const listeners = new Set<() => void>();
const set = (patch: Partial<AccountState>) => {
  state = { ...state, ...patch };
  for (const l of listeners) l();
};
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
export const useAccount = (): AccountState => useSyncExternalStore(subscribe, () => state);

type Firebase = typeof import('../data/firebase');
let firebase: Promise<Firebase> | null = null;
let engine: SyncEngine | null = null;
let uid: string | null = null;

function connect(): Promise<Firebase> {
  firebase ??= import('../data/firebase').then((fb) => {
    fb.watchUser((user) => void onUser(fb, user && { uid: user.uid, email: user.email }));
    return fb;
  });
  firebase.catch(() => { firebase = null; });
  return firebase;
}

async function onUser(fb: Firebase, user: { uid: string; email: string | null } | null): Promise<void> {
  engine?.stop();
  engine = null;
  uid = user?.uid ?? null;
  remember(user !== null);
  if (!user) return set({ phase: 'out', email: null });
  set({ phase: 'starting', email: user.email });
  if (await local.account() === user.uid) return begin(fb, user.uid);
  // A device with no workouts has nothing to ask about.
  const { sessions } = await local.load();
  if (uid !== user.uid) return;
  if (sessions.length > 0) return set({ phase: 'link' });
  await local.link(user.uid);
  begin(fb, user.uid);
}

function begin(fb: Firebase, id: string): void {
  if (uid !== id) return;
  engine?.stop();
  engine = new SyncEngine(local, fb.firestoreRemote(id), (status) => set({ status }));
  set({ phase: 'on', status: { state: 'syncing', unsent: 0 } });
  void engine.start();
}

/** Adds this device's workouts to the account. Nothing on the device is removed. */
export async function upload(): Promise<void> {
  const id = uid;
  if (!id) return;
  set({ phase: 'starting' });
  await store.flush();
  await local.link(id);
  begin(await connect(), id);
}

const MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'That email address does not look right.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes, then try again.',
  'auth/network-request-failed': "Can't reach the internet. Your workouts are still saved on this device.",
  'auth/user-disabled': 'This login has been switched off in Firebase.',
  'auth/operation-not-allowed': 'Email and password sign-in is not switched on in Firebase yet.',
};
const WRONG = /invalid-credential|wrong-password|user-not-found|missing-password|invalid-login/;

/** Gives back a message to show, or null if it worked. */
async function tell(work: () => Promise<unknown>): Promise<string | null> {
  try {
    await work();
    return null;
  } catch (e) {
    const code = (e as { code?: string }).code ?? '';
    if (WRONG.test(code)) return "That email and password don't match.";
    return MESSAGES[code] ?? (navigator.onLine ? "That didn't work. Try again in a moment." : MESSAGES['auth/network-request-failed']!);
  }
}

export const signIn = (email: string, password: string) => tell(async () => (await connect()).signIn(email.trim(), password));
export const signOut = () => tell(async () => (await connect()).leave());
export const resetPassword = (email: string) => tell(async () => {
  try {
    await (await connect()).resetPassword(email.trim());
  } catch (e) {
    // Says the same thing whether or not the login exists.
    if (!/user-not-found/.test((e as { code?: string }).code ?? '')) throw e;
  }
});
export const retrySync = () => void engine?.retry();

/** Call once, after the workouts have opened. */
export function startAccount(): void {
  if (!FIREBASE) return;
  local.onSaved = () => void engine?.send();
  const wake = () => {
    if (document.visibilityState !== 'visible') return;
    if (engine) retrySync();
    else if (wasSignedIn()) connect().catch(() => {});
  };
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('online', wake);
  if (wasSignedIn()) {
    set({ phase: 'starting' });
    connect().catch(() => {}); // Offline before Firebase was ever saved. `wake` tries again.
  }
}
