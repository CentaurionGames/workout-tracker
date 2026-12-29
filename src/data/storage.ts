import { openDB, type IDBPDatabase, type IDBPTransaction } from 'idb';
import { DEFAULT_FINISH } from '../config/finishes';
import { DEFAULT_PLAN, type Plan } from '../config/plan';
import { DEFAULT_PAIN_LIMITS, type PainLimits } from '../logic/pain';
import { DEFAULT_BOXING, type BoxingChoice } from '../logic/boxing';
import { adjustmentId, setId, type Adjustment, type BoxingSession, type LocalDate, type LoggedSet, type PushupSet, type Session } from './types';

/** Things that have happened, and when. Only ever added to, on every device. */
export type Marks = Record<string, LocalDate>;
export interface Note { text: string; date: LocalDate }

export interface Settings {
  plan: Plan;
  painLimits: PainLimits;
  restSound: boolean;
  /** Which safety items have been ticked, in checklist order. */
  legExtensionChecks: boolean[];
  useLegExtension: boolean;
  plateKg: number[];
  installHintHidden: boolean;
  /** Read it with `finishOf`, as another device may have a newer version of the app. */
  dialFinish: string;
  theme: string;
  /** quiet: no full-screen moments. off: none of it on show, but still counted. */
  extras: 'full' | 'quiet' | 'off';
  /** Picks a different look for each workout. */
  surprise: boolean;
  dialSound: string;
  restScene: string;
  numberStyle: string;
  title: string[];
  /** Notes the owner wrote to themselves, oldest first. */
  notes: Note[];
  /** Everything earned that has been shown. It stays earned, even if history is edited. */
  found: Marks;
  /** What has been opened, met or read. */
  seen: Marks;
  /** Each routine stretched and the day, such as "2026-01-05:hips". */
  stretched: Marks;
  /** How the last boxing workout was set up. */
  boxing: BoxingChoice;
}

export const DEFAULT_SETTINGS: Settings = {
  plan: DEFAULT_PLAN, painLimits: DEFAULT_PAIN_LIMITS, restSound: false, legExtensionChecks: [],
  useLegExtension: false, plateKg: [], installHintHidden: false, dialFinish: DEFAULT_FINISH,
  theme: 'dial-blue', extras: 'full', surprise: false, dialSound: 'off', restScene: 'ring', numberStyle: 'plain', title: [], notes: [], found: {}, seen: {}, stretched: {},
  boxing: DEFAULT_BOXING,
};

/** Each setting is synced by itself, so changing one cannot undo another device's change to a different one. */
export const SYNCED_SETTINGS = ['plan', 'painLimits', 'restSound', 'legExtensionChecks', 'useLegExtension', 'plateKg', 'dialFinish',
  'theme', 'extras', 'surprise', 'dialSound', 'restScene', 'numberStyle', 'title', 'notes', 'found', 'seen', 'stretched', 'boxing'] as const;

/** These are joined together instead of the latest one winning. */
export const JOINED = ['found', 'seen', 'stretched'] as const;
/** Everything in either, with the earlier date. */
export function join(a: Marks = {}, b: Marks = {}): Marks {
  const all = { ...a };
  for (const [id, date] of Object.entries(b)) if (!all[id] || date < all[id]) all[id] = date;
  return all;
}
export const keepMarks = (now: Settings, next: Settings): Settings => ({ ...next, found: join(now.found, next.found), seen: join(now.seen, next.seen), stretched: join(now.stretched, next.stretched) });

export interface AppData {
  sessions: Session[];
  sets: LoggedSet[];
  adjustments: Adjustment[];
  pushups: PushupSet[];
  boxing: BoxingSession[];
  settings: Settings;
}

export type Change =
  | { put: 'session'; value: Session }
  | { put: 'set'; value: LoggedSet }
  | { put: 'settings'; value: Settings }
  | { put: 'adjustment'; value: Adjustment }
  | { put: 'pushup'; value: PushupSet }
  | { put: 'boxing'; value: BoxingSession }
  | { remove: 'session' | 'set' | 'adjustment' | 'pushup' | 'boxing'; id: string }
  /** Empties everything. Used just before restoring a backup, in the same save. */
  | { clear: 'all' };

/** Everything the app's screens need from storage. */
export interface AppStorage {
  load(): Promise<AppData>;
  /** All of the changes are saved, or none are. */
  save(changes: readonly Change[]): Promise<void>;
  /** Called when another tab, or another device, has changed something. */
  onOutsideChange(listener: () => void): void;
}

/** One record on its way to or from the account. */
export interface SyncDoc {
  /** Such as "sessions/abc" or "settings/plan". */
  key: string;
  /** null once deleted. */
  value: unknown;
  /** When the owner made the change. The latest change wins. */
  editedAt: number;
}

/** Only goes up when the database's own shape changes, unlike SCHEMA_VERSION. 2 added the stores for syncing, 3 pushups, 4 boxing. */
const DB_VERSION = 4;

const STORES = { session: 'sessions', set: 'sets', settings: 'settings', adjustment: 'adjustments', pushup: 'pushups', boxing: 'boxing' } as const;
const DATA = Object.values(STORES);
/**
 * outbox: keys of records the account does not have yet.
 * versions: when each record was last edited.
 * meta: the account this device belongs to, and how far it has caught up.
 */
const SYNC = ['outbox', 'versions', 'meta'] as const;
const ALL = [...DATA, ...SYNC];

type Tx = IDBPTransaction<unknown, string[], 'readwrite'>;
const same = (a: unknown, b: unknown): boolean => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
/** Firestore gives fields back in a different order. */
function sorted(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sorted);
  if (v === null || typeof v !== 'object') return v;
  return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, sorted(x)]));
}
const splitKey = (key: string): [store: string, id: string] => {
  const at = key.indexOf('/');
  return [key.slice(0, at), key.slice(at + 1)];
};

export class LocalStorage implements AppStorage {
  private db: Promise<IDBPDatabase> | null = null;
  private readonly channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('workout-tracker');
  private readonly listeners: (() => void)[] = [];
  /** Called after a save on this device, so that it can be sent on. */
  onSaved: (() => void) | null = null;

  constructor(private readonly name = 'workout-tracker') {}

  private open(): Promise<IDBPDatabase> {
    this.db ??= openDB(this.name, DB_VERSION, {
      upgrade(db, from, _to, tx) {
        if (from < 1) for (const store of DATA.filter((s) => s !== 'pushups' && s !== 'boxing')) db.createObjectStore(store);
        if (from < 2) for (const store of SYNC) db.createObjectStore(store);
        if (from < 3) db.createObjectStore('pushups');
        if (from < 4) db.createObjectStore('boxing');
        // The old version ignored any boxing the account already had, so look through everything once more.
        if (from >= 2 && from < 4) void tx.objectStore('meta').delete('cursor');
      },
      blocking: () => this.close(),
      terminated: () => { this.db = null; },
    });
    this.db.catch(() => { this.db = null; });
    return this.db;
  }

  private close(): void {
    void this.db?.then((db) => db.close());
    this.db = null;
  }

  /** iPhones can drop the database connection in the background, so try once more with a new one. */
  private async attempt<T>(work: (db: IDBPDatabase) => Promise<T>): Promise<T> {
    try {
      return await work(await this.open());
    } catch {
      this.db = null;
      return work(await this.open());
    }
  }

  load(): Promise<AppData> {
    return this.attempt(async (db) => {
      const tx = db.transaction(DATA);
      const [sessions, sets, adjustments, pushups, boxing, settings] = await Promise.all([
        tx.objectStore('sessions').getAll(), tx.objectStore('sets').getAll(),
        tx.objectStore('adjustments').getAll(), tx.objectStore('pushups').getAll(), tx.objectStore('boxing').getAll(),
        tx.objectStore('settings').get('main'),
      ]);
      return { sessions, sets, adjustments, pushups, boxing, settings: { ...DEFAULT_SETTINGS, ...settings } };
    });
  }

  /** Not tried again here, as an old change could then land on top of a newer one. */
  async save(changes: readonly Change[]): Promise<void> {
    try {
      const db = await this.open();
      const tx = db.transaction(ALL, 'readwrite') as unknown as Tx;
      // These are asked for before anything is written, so they give the values from before.
      const account = tx.objectStore('meta').get('account');
      const settingsBefore = tx.objectStore('settings').get('main');
      const cleared = changes.some((c) => 'clear' in c)
        ? DATA.filter((s) => s !== 'settings').map(async (s) => (await tx.objectStore(s).getAllKeys()).map((id) => `${s}/${String(id)}`)) : [];
      const touched = new Set<string>();
      let settings: Settings | null = null;
      for (const c of changes) {
        if ('clear' in c) {
          for (const store of DATA) void tx.objectStore(store).clear();
          settings = DEFAULT_SETTINGS;
        } else if ('remove' in c) {
          void tx.objectStore(STORES[c.remove]).delete(c.id);
          touched.add(`${STORES[c.remove]}/${c.id}`);
        } else {
          void tx.objectStore(STORES[c.put]).put(c.value, keyOf(c));
          if (c.put === 'settings') settings = c.value;
          else touched.add(`${STORES[c.put]}/${keyOf(c)}`);
        }
      }
      if (await account) {
        for (const key of (await Promise.all(cleared)).flat()) touched.add(key);
        if (settings) {
          const before = { ...DEFAULT_SETTINGS, ...(await settingsBefore) } as Settings;
          for (const f of SYNCED_SETTINGS) if (!same(before[f], settings[f])) touched.add(`settings/${f}`);
        }
        const now = Date.now();
        await Promise.all([...touched].map(async (key) => {
          // Always later than the version it replaces, even if another device's clock is ahead.
          const last = ((await tx.objectStore('versions').get(key)) as number | undefined) ?? 0;
          void tx.objectStore('versions').put(Math.max(now, last + 1), key);
          void tx.objectStore('outbox').put(1, key);
        }));
      }
      tx.commit();
      await tx.done;
    } catch (error) {
      this.db = null;
      throw error;
    }
    this.channel?.postMessage('changed');
    this.onSaved?.();
  }

  onOutsideChange(listener: () => void): void {
    this.listeners.push(listener);
    this.channel?.addEventListener('message', listener);
  }

  /* From here on: what syncing needs. */

  /** The account this device is joined to, kept after signing out so that nothing is missed. */
  account(): Promise<string | null> {
    return this.attempt(async (db) => ((await db.get('meta', 'account')) as string | undefined) ?? null);
  }

  cursor(): Promise<number> {
    return this.attempt(async (db) => ((await db.get('meta', 'cursor')) as number | undefined) ?? 0);
  }

  unsent(): Promise<number> {
    return this.attempt((db) => db.count('outbox'));
  }

  /**
   * Joins this device to an account and lists everything on it to be uploaded. These count as very
   * old, so they fill gaps in the account but never replace something already there.
   */
  link(uid: string): Promise<void> {
    return this.attempt(async (db) => {
      const tx = db.transaction(ALL, 'readwrite') as unknown as Tx;
      const keys = (await Promise.all(DATA.filter((s) => s !== 'settings').map(async (s) =>
        (await tx.objectStore(s).getAllKeys()).map((id) => `${s}/${String(id)}`)))).flat();
      const settings = { ...DEFAULT_SETTINGS, ...(await tx.objectStore('settings').get('main')) } as Settings;
      for (const f of SYNCED_SETTINGS) if (!same(settings[f], DEFAULT_SETTINGS[f])) keys.push(`settings/${f}`);
      for (const store of SYNC) void tx.objectStore(store).clear();
      for (const key of keys) {
        void tx.objectStore('outbox').put(1, key);
        void tx.objectStore('versions').put(1, key);
      }
      void tx.objectStore('meta').put(uid, 'account');
      await tx.done;
    });
  }

  /** The next records to upload. */
  toSend(limit: number): Promise<SyncDoc[]> {
    return this.attempt(async (db) => {
      const tx = db.transaction(ALL);
      const keys = (await tx.objectStore('outbox').getAllKeys(undefined, limit)) as string[];
      const settings = { ...DEFAULT_SETTINGS, ...(await tx.objectStore('settings').get('main')) };
      return Promise.all(keys.map(async (key) => {
        const [store, id] = splitKey(key);
        const value = store === 'settings' ? settings[id as keyof Settings] : await tx.objectStore(store as 'sets').get(id);
        return { key, value: value ?? null, editedAt: ((await tx.objectStore('versions').get(key)) as number | undefined) ?? 1 };
      }));
    });
  }

  /** Crosses off what the account now has, unless it has changed again since. */
  sent(docs: readonly SyncDoc[]): Promise<void> {
    return this.attempt(async (db) => {
      const tx = db.transaction(['outbox', 'versions'], 'readwrite');
      await Promise.all(docs.map(async ({ key, editedAt }) => {
        const version = ((await tx.objectStore('versions').get(key)) as number | undefined) ?? 1;
        if (version === editedAt) void tx.objectStore('outbox').delete(key);
      }));
      await tx.done;
    });
  }

  /** Takes in changes from the account. Anything edited more recently on this device is left alone. */
  async receive(docs: readonly SyncDoc[], cursor = 0): Promise<void> {
    const changed = await this.attempt(async (db) => {
      const tx = db.transaction(ALL, 'readwrite') as unknown as Tx;
      let any = false;
      const settings = { ...DEFAULT_SETTINGS, ...(await tx.objectStore('settings').get('main')) } as Record<string, unknown>;
      let settingsChanged = false;
      await Promise.all(docs.map(async ({ key, value, editedAt }) => {
        const version = ((await tx.objectStore('versions').get(key)) as number | undefined) ?? 0;
        const [store, id] = splitKey(key);
        if (store === 'settings' && JOINED.some((f) => f === id)) {
          const joined = join(settings[id] as Marks, (value ?? {}) as Marks);
          if (!same(settings[id], joined)) { settings[id] = joined; settingsChanged = true; }
          // The account is missing something this device has, so send the joined one back.
          if (!same(value ?? {}, joined)) {
            void tx.objectStore('versions').put(Math.max(version, editedAt + 1), key);
            void tx.objectStore('outbox').put(1, key);
          } else if (editedAt >= version) {
            void tx.objectStore('versions').put(editedAt, key);
            void tx.objectStore('outbox').delete(key);
          }
          return;
        }
        if (editedAt < version) return;
        if (store === 'settings') {
          if (!same(settings[id], value)) { settings[id] = value; settingsChanged = true; }
        } else {
          const objects = tx.objectStore(store as 'sets');
          if (!same((await objects.get(id)) ?? null, value)) {
            any = true;
            if (value === null) void objects.delete(id);
            else void objects.put(value, id);
          }
        }
        void tx.objectStore('versions').put(editedAt, key);
        void tx.objectStore('outbox').delete(key);
      }));
      if (settingsChanged) void tx.objectStore('settings').put(settings, 'main');
      const last = ((await tx.objectStore('meta').get('cursor')) as number | undefined) ?? 0;
      if (cursor > last) void tx.objectStore('meta').put(cursor, 'cursor');
      await tx.done;
      return any || settingsChanged;
    });
    if (!changed) return;
    this.channel?.postMessage('changed');
    for (const listener of this.listeners) listener();
  }
}

function keyOf(change: Extract<Change, { put: string }>): string {
  switch (change.put) {
    case 'session': return change.value.id;
    case 'set': return setId(change.value);
    case 'settings': return 'main';
    case 'adjustment': return adjustmentId(change.value);
    case 'pushup': case 'boxing': return change.value.id;
  }
}
