import { openDB, type IDBPDatabase } from 'idb';
import { DEFAULT_PLAN, type Plan } from '../config/plan';
import { DEFAULT_PAIN_LIMITS, type PainLimits } from '../logic/pain';
import { adjustmentId, setId, type Adjustment, type LoggedSet, type Session } from './types';

export interface Settings {
  plan: Plan;
  painLimits: PainLimits;
  restSound: boolean;
  /** Which safety items have been ticked, in checklist order. */
  legExtensionChecks: boolean[];
  useLegExtension: boolean;
  plateKg: number[];
  installHintHidden: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  plan: DEFAULT_PLAN, painLimits: DEFAULT_PAIN_LIMITS, restSound: false, legExtensionChecks: [],
  useLegExtension: false, plateKg: [], installHintHidden: false,
};

export interface AppData {
  sessions: Session[];
  sets: LoggedSet[];
  adjustments: Adjustment[];
  settings: Settings;
}

export type Change =
  | { put: 'session'; value: Session }
  | { put: 'set'; value: LoggedSet }
  | { put: 'settings'; value: Settings }
  | { put: 'adjustment'; value: Adjustment }
  | { remove: 'session' | 'set' | 'adjustment'; id: string }
  /** Empties everything. Used just before restoring a backup, in the same save. */
  | { clear: 'all' };

/** Everything the app needs from storage. The synced version will follow the same shape. */
export interface AppStorage {
  load(): Promise<AppData>;
  /** All of the changes are saved, or none are. */
  save(changes: readonly Change[]): Promise<void>;
  /** Called when another tab has saved something. */
  onOutsideChange(listener: () => void): void;
}

/** Only goes up when the database's own shape changes, unlike SCHEMA_VERSION. */
const DB_VERSION = 1;

const STORES = { session: 'sessions', set: 'sets', settings: 'settings', adjustment: 'adjustments' } as const;
const ALL = Object.values(STORES);

export class LocalStorage implements AppStorage {
  private db: Promise<IDBPDatabase> | null = null;
  private readonly channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('workout-tracker');

  constructor(private readonly name = 'workout-tracker') {}

  private open(): Promise<IDBPDatabase> {
    this.db ??= openDB(this.name, DB_VERSION, {
      upgrade(db) {
        for (const store of ALL) db.createObjectStore(store);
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
      const tx = db.transaction(ALL);
      const [sessions, sets, adjustments, settings] = await Promise.all([
        tx.objectStore('sessions').getAll(), tx.objectStore('sets').getAll(),
        tx.objectStore('adjustments').getAll(), tx.objectStore('settings').get('main'),
      ]);
      return { sessions, sets, adjustments, settings: { ...DEFAULT_SETTINGS, ...settings } };
    });
  }

  /** Not tried again here, as an old change could then land on top of a newer one. */
  async save(changes: readonly Change[]): Promise<void> {
    try {
      const db = await this.open();
      const tx = db.transaction(ALL, 'readwrite');
      for (const c of changes) {
        if ('clear' in c) for (const store of ALL) void tx.objectStore(store).clear();
        else if ('remove' in c) void tx.objectStore(STORES[c.remove]).delete(c.id);
        else void tx.objectStore(STORES[c.put]).put(c.value, keyOf(c));
      }
      tx.commit();
      await tx.done;
    } catch (error) {
      this.db = null;
      throw error;
    }
    this.channel?.postMessage('changed');
  }

  onOutsideChange(listener: () => void): void {
    this.channel?.addEventListener('message', listener);
  }
}

function keyOf(change: Extract<Change, { put: string }>): string {
  switch (change.put) {
    case 'session': return change.value.id;
    case 'set': return setId(change.value);
    case 'settings': return 'main';
    case 'adjustment': return adjustmentId(change.value);
  }
}
