import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence, connectAuthEmulator, indexedDBLocalPersistence, initializeAuth, onAuthStateChanged,
  sendPasswordResetEmail, signInWithEmailAndPassword, signOut, type User,
} from 'firebase/auth';
import {
  collection, connectFirestoreEmulator, doc, initializeFirestore, onSnapshot, query, runTransaction, serverTimestamp,
  Timestamp, where, type DocumentData, type Firestore,
} from 'firebase/firestore';
import { FIREBASE, USE_EMULATOR } from '../config/firebase';
import type { SyncDoc } from './storage';
import { SyncError, type Remote } from './sync';
import { SCHEMA_VERSION } from './types';

/* This file is only loaded once the owner signs in, as Firebase is large. */

const app = initializeApp(FIREBASE!);
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
/*
 * Firestore's own offline copy stays off. The app already keeps every record and a list of what is
 * unsent in its own database. A second copy would have to agree with the first one, and downloading
 * the whole history each time the app opens would use up the free daily reads.
 */
const db: Firestore = initializeFirestore(app, { ignoreUndefinedProperties: true });
if (USE_EMULATOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

export const watchUser = (listener: (user: User | null) => void) => onAuthStateChanged(auth, listener);
export const signIn = (email: string, password: string) => signInWithEmailAndPassword(auth, email, password);
export const resetPassword = (email: string) => sendPasswordResetEmail(auth, email);
export const leave = () => signOut(auth);

const COLLECTIONS = ['sessions', 'sets', 'adjustments', 'pushups', 'boxing'] as const;
/**
 * The server's times are not strictly in the order that changes become visible, so each start looks
 * back a little. Seeing a record twice is harmless.
 */
const LOOK_BACK_MS = 5 * 60_000;
const TIMEOUT_MS = 30_000;

const problem = (e: unknown): SyncError => {
  if (e instanceof SyncError) return e;
  const code = (e as { code?: string }).code ?? '';
  return new SyncError(/permission-denied|unauthenticated/.test(code) ? 'not-allowed' : 'offline');
};

function checkVersion(data: DocumentData): void {
  if (data.schemaVersion > SCHEMA_VERSION) throw new SyncError('newer-version');
}

/** Takes off what was added for syncing. */
function toDoc(key: string, data: DocumentData): SyncDoc {
  checkVersion(data);
  const { editedAt, syncedAt: _s, schemaVersion: _v, deleted, ...value } = data;
  return { key, value: deleted ? null : value, editedAt };
}

/** settings/main holds every setting, and when each one was last changed. */
function settingDocs(data: DocumentData): SyncDoc[] {
  checkVersion(data);
  return Object.entries((data.editedAt ?? {}) as Record<string, number>)
    .map(([field, editedAt]) => ({ key: `settings/${field}`, value: data[field], editedAt }));
}

export function firestoreRemote(uid: string): Remote {
  const at = (key: string) => doc(db, `users/${uid}/${key}`);
  const main = at('settings/main');

  return {
    async push(docs) {
      const records = docs.filter((d) => !d.key.startsWith('settings/'));
      const settings = docs.filter((d) => d.key.startsWith('settings/'));
      const work = runTransaction(db, async (tx) => {
        const later: SyncDoc[] = [];
        const [current, currentSettings] = await Promise.all([
          Promise.all(records.map((d) => tx.get(at(d.key)))), settings.length > 0 ? tx.get(main) : null,
        ]);
        records.forEach((d, i) => {
          const now = current[i]!.data();
          const theirs = now && toDoc(d.key, now);
          if (theirs && theirs.editedAt >= d.editedAt) later.push(theirs);
          else {
            tx.set(at(d.key), {
              ...(d.value === null ? { deleted: true } : d.value as DocumentData),
              editedAt: d.editedAt, syncedAt: serverTimestamp(), schemaVersion: SCHEMA_VERSION,
            });
          }
        });
        if (settings.length > 0) {
          const now = currentSettings?.data() ?? {};
          checkVersion(now);
          const editedAt: Record<string, number> = { ...now.editedAt };
          const next: DocumentData = { ...now };
          let changed = false;
          for (const d of settings) {
            const field = d.key.slice('settings/'.length);
            if ((editedAt[field] ?? 0) >= d.editedAt) later.push({ key: d.key, value: now[field], editedAt: editedAt[field]! });
            else { next[field] = d.value; editedAt[field] = d.editedAt; changed = true; }
          }
          if (changed) tx.set(main, { ...next, editedAt, syncedAt: serverTimestamp(), schemaVersion: SCHEMA_VERSION });
        }
        return later;
      });
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        return await Promise.race([work, new Promise<never>((_, no) => {
          timer = setTimeout(() => no(new SyncError('offline')), TIMEOUT_MS);
        })]);
      } catch (e) {
        work.catch(() => {});
        throw problem(e);
      } finally {
        clearTimeout(timer);
      }
    },

    listen(since, onDocs, onError) {
      const from = Timestamp.fromMillis(Math.max(0, since - LOOK_BACK_MS));
      // Nothing counts as caught up until all of them have answered, as they share one position.
      const waiting = new Set<string>([...COLLECTIONS, 'settings']);
      let early: SyncDoc[] = [];
      let latest = since;
      let over = false;
      const fail = (e: unknown) => { if (!over) { over = true; onError(problem(e)); } };
      const take = (name: string, read: () => SyncDoc[], times: (Timestamp | undefined)[]) => {
        if (over) return;
        try {
          early.push(...read());
        } catch (e) { return fail(e); }
        for (const t of times) latest = Math.max(latest, t?.toMillis() ?? 0);
        waiting.delete(name);
        if (waiting.size > 0) return;
        const docs = early;
        early = [];
        onDocs(docs, latest);
      };
      // Asking for metadata too means hearing from the server even when it has nothing new to say.
      const options = { includeMetadataChanges: true };
      const stops = COLLECTIONS.map((name) => {
        let connected = false;
        return onSnapshot(query(collection(db, `users/${uid}/${name}`), where('syncedAt', '>=', from)), options, (snap) => {
          if (snap.metadata.fromCache) { connected = false; return; }
          // Anything skipped while disconnected would be missing from the list of changes, so take them all.
          const docs = connected ? snap.docChanges().filter((c) => c.type !== 'removed').map((c) => c.doc) : snap.docs;
          connected = true;
          take(name, () => docs.map((d) => toDoc(`${name}/${d.id}`, d.data())), docs.map((d) => d.data().syncedAt));
        }, fail);
      });
      // Settings are one small record, so there is no need to look for changes only.
      stops.push(onSnapshot(main, options, (snap) => {
        if (snap.metadata.fromCache) return;
        const data = snap.data();
        take('settings', () => (data ? settingDocs(data) : []), []);
      }, fail));
      return () => { over = true; for (const stop of stops) stop(); };
    },
  };
}
