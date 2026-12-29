import 'fake-indexeddb/auto';
import { openDB } from 'idb';
import { describe, expect, it, vi } from 'vitest';
import { deviceName } from '../src/app/device';
import { AppStore, everything, historyOf } from '../src/app/store';
import { DEFAULT_PLAN } from '../src/config/plan';
import { LocalStorage, type SyncDoc } from '../src/data/storage';
import { SyncEngine, SyncError, type Remote, type SyncStatus } from '../src/data/sync';
import { totalXp } from '../src/game/xp';
import { simulate } from './simulate';
import { day } from './helpers';

/** An account in memory that follows the same rules as the Firestore one. */
class Account {
  docs = new Map<string, SyncDoc & { syncedAt: number }>();
  online = true;
  /** Saves the records but loses the reply. */
  loseReplies = 0;
  pushes = 0;
  private clock = 1;
  private watching = new Set<(docs: SyncDoc[], upTo: number) => void>();

  remote(): Remote {
    return {
      push: async (docs) => {
        await Promise.resolve();
        if (!this.online) throw new SyncError('offline');
        this.pushes++;
        const later: SyncDoc[] = [];
        const fresh: SyncDoc[] = [];
        for (const d of docs) {
          const now = this.docs.get(d.key);
          if (now && now.editedAt >= d.editedAt) { later.push({ key: now.key, value: now.value, editedAt: now.editedAt }); continue; }
          const copy = JSON.parse(JSON.stringify(d)) as SyncDoc;
          this.docs.set(d.key, { ...copy, syncedAt: ++this.clock });
          fresh.push(copy);
        }
        for (const w of this.watching) w(fresh, this.clock);
        if (this.loseReplies > 0) { this.loseReplies--; throw new SyncError('offline'); }
        return later;
      },
      listen: (since, onDocs) => {
        if (this.online) onDocs([...this.docs.values()].filter((d) => d.syncedAt >= since), this.clock);
        const w = (docs: SyncDoc[], upTo: number) => { if (this.online) onDocs(docs, upTo); };
        this.watching.add(w);
        return () => this.watching.delete(w);
      },
    };
  }
}

let n = 0;
async function device(account: Account, join = true, name = `sync-${n++}`) {
  const local = new LocalStorage(name);
  const store = new AppStore(local, { read: () => [], write: () => {} });
  await store.load();
  let engine: SyncEngine | null = null;
  let status: SyncStatus | null = null;
  const connect = async () => {
    if (!(await local.account())) await local.link('me');
    engine = new SyncEngine(local, account.remote(), (s) => { status = s; });
    local.onSaved = () => void engine!.send();
    await engine.start();
  };
  if (join) await connect();
  return { name, local, store, connect, retry: () => engine!.retry(), stop: () => engine?.stop(), status: () => status };
}
type Device = Awaited<ReturnType<typeof device>>;
const settled = (...devices: Device[]) => vi.waitFor(() => { for (const d of devices) expect(d.status()).toEqual({ state: 'synced', unsent: 0 }); }, 5000);
const sets = (d: Device) => d.store.get().sets.map((s) => `${s.exerciseId}:${s.n}:${s.reps}`).sort();
const log = (d: Device, setN: number, reps: number) => d.store.finishSet(d.store.get().sessions.find((s) => s.status === 'active')!, {
  exerciseId: 'flat-press', n: setN, weightKg: 13.5, reps, variant: 'standard', targetReps: 8, suggestedKg: 13.5,
});

describe('sync', () => {
  it('shows a set on the other device', async () => {
    const account = new Account();
    const [phone, mac] = [await device(account), await device(account)];
    phone.store.startWorkout(0, []);
    log(phone, 1, 9);
    await vi.waitFor(() => expect(sets(mac)).toEqual(['flat-press:1:9']));
    await settled(phone, mac);
  });

  it('shows pushups on the other device, and a removed set goes from both', async () => {
    const account = new Account();
    const [phone, mac] = [await device(account), await device(account)];
    const p = phone.store.logPushups('floor', 15);
    await vi.waitFor(() => expect(mac.store.get().pushups.map((x) => x.reps)).toEqual([15]));
    mac.store.edit('Removed', [{ remove: 'pushup', id: p.id }]);
    await vi.waitFor(() => expect(phone.store.get().pushups).toEqual([]));
    await settled(phone, mac);
  });

  it('shows boxing on the other device, saved round by round', async () => {
    const account = new Account();
    const [phone, mac] = [await device(account), await device(account)];
    const bout = { id: 'b1', minutes: 10, level: 1 as const, seated: false, rounds: 4, workSeconds: 60, painBefore: 1, localDate: day(0), startedAt: 1 };
    phone.store.saveBoxing({ ...bout, done: 1 });
    phone.store.saveBoxing({ ...bout, done: 2, workSeconds: 120 });
    await vi.waitFor(() => expect(mac.store.get().boxing.map((b) => b.done)).toEqual([2]));
    mac.store.edit('Removed', [{ remove: 'boxing', id: 'b1' }]);
    await vi.waitFor(() => expect(phone.store.get().boxing).toEqual([]));
    mac.store.takeBack();
    await vi.waitFor(() => expect(phone.store.get().boxing).toHaveLength(1));
    await settled(phone, mac);
  });

  it('looks through the account again after the update that added boxing', async () => {
    const old = await openDB('before-boxing', 3, { upgrade(db) { for (const s of ['sessions', 'sets', 'settings', 'adjustments', 'pushups', 'outbox', 'versions', 'meta']) db.createObjectStore(s); } });
    await old.put('meta', 'me', 'account');
    await old.put('meta', 99, 'cursor');
    await old.put('sessions', { id: 'kept' }, 'kept');
    old.close();
    const local = new LocalStorage('before-boxing');
    expect(await local.cursor()).toBe(0);
    expect(await local.account()).toBe('me');
    expect((await local.load()).sessions).toHaveLength(1);
  });

  it('keeps a whole offline workout, through a force close, and sends it later', async () => {
    const account = new Account();
    const [phone, mac] = [await device(account), await device(account)];
    account.online = false;
    phone.store.startWorkout(0, []);
    for (const i of [1, 2, 3]) log(phone, i, 8 + i);
    await phone.store.flush();
    await vi.waitFor(() => expect(phone.status()).toMatchObject({ state: 'offline', unsent: 4 }));
    phone.stop();
    const again = await device(account, true, phone.name);
    expect(sets(again)).toHaveLength(3);
    expect(sets(mac)).toEqual([]);
    account.online = true;
    await again.retry();
    await vi.waitFor(() => expect(sets(mac)).toEqual(sets(again)));
    await settled(again);
  });

  it('does not make a duplicate when the reply is lost', async () => {
    const account = new Account();
    const phone = await device(account);
    account.loseReplies = 1;
    phone.store.startWorkout(0, []);
    log(phone, 1, 9);
    await phone.store.flush();
    await phone.retry();
    await vi.waitFor(() => expect([...account.docs.keys()].filter((k) => k.startsWith('sets/'))).toHaveLength(1));
    await settled(phone);
    expect(sets(phone)).toEqual(['flat-press:1:9']);
  });

  it('keeps the latest edit, whichever device sends first', async () => {
    const account = new Account();
    const [phone, mac] = [await device(account), await device(account)];
    phone.store.startWorkout(0, []);
    log(phone, 1, 9);
    await vi.waitFor(() => expect(sets(mac)).toHaveLength(1));
    account.online = false;
    phone.store.correctSet(phone.store.get().sets[0]!, { weightKg: 13.5, reps: 10, variant: 'standard' });
    await new Promise((r) => setTimeout(r, 10));
    mac.store.correctSet(mac.store.get().sets[0]!, { weightKg: 13.5, reps: 11, variant: 'standard' });
    await Promise.all([phone.store.flush(), mac.store.flush()]);
    await new Promise((r) => setTimeout(r, 20));
    account.online = true;
    await mac.retry();
    await phone.retry(); // The older edit arrives last, and must not win.
    await vi.waitFor(() => { expect(sets(phone)).toEqual(['flat-press:1:11']); expect(sets(mac)).toEqual(['flat-press:1:11']); });
  });

  it('accepts an edit from a device whose clock is behind', async () => {
    const account = new Account();
    const [phone, mac] = [await device(account), await device(account)];
    phone.store.startWorkout(0, []);
    log(phone, 1, 9);
    await vi.waitFor(() => expect(sets(mac)).toHaveLength(1));
    const now = Date.now();
    const clock = vi.spyOn(Date, 'now').mockReturnValue(now - 600_000);
    mac.store.correctSet(mac.store.get().sets[0]!, { weightKg: 13.5, reps: 12, variant: 'standard' });
    await mac.store.flush();
    await vi.waitFor(() => expect(sets(phone)).toEqual(['flat-press:1:12']));
    clock.mockRestore();
  });

  it('deletes everywhere, and undo brings it back everywhere', async () => {
    const account = new Account();
    const [phone, mac] = [await device(account), await device(account)];
    phone.store.startWorkout(0, []);
    log(phone, 1, 9);
    await vi.waitFor(() => expect(sets(mac)).toHaveLength(1));
    const { id } = phone.store.get().sessions[0]!;
    phone.store.edit('Deleted', phone.store.sessionRemoval(id));
    await vi.waitFor(() => { expect(sets(mac)).toEqual([]); expect(mac.store.get().sessions).toEqual([]); });
    phone.store.takeBack();
    await vi.waitFor(() => { expect(sets(mac)).toHaveLength(1); expect(mac.store.get().sessions).toHaveLength(1); });
  });

  it('keeps different settings changed on two devices at once', async () => {
    const account = new Account();
    const [phone, mac] = [await device(account), await device(account)];
    account.online = false;
    phone.store.saveSettings({ restSound: true, installHintHidden: true });
    const plan = { ...DEFAULT_PLAN, days: [2, 4] };
    mac.store.saveSettings({ plan });
    await Promise.all([phone.store.flush(), mac.store.flush()]);
    account.online = true;
    await Promise.all([phone.retry(), mac.retry()]);
    await vi.waitFor(() => {
      for (const d of [phone, mac]) expect(d.store.get().settings).toMatchObject({ restSound: true, plan });
    });
    expect(mac.store.get().settings.installHintHidden).toBe(false);
  });

  it('joins what was earned on two devices, whichever sends first, and never loses any', async () => {
    const account = new Account();
    const [phone, mac] = [await device(account), await device(account)];
    await settled(phone, mac);
    account.online = false;
    phone.store.mark('found', { a: '2026-01-02', both: '2026-01-05' });
    await new Promise((r) => setTimeout(r, 5));
    mac.store.mark('found', { b: '2026-01-03', both: '2026-01-04' });
    await vi.waitFor(() => expect(mac.status()?.state).toBe('offline'));
    account.online = true;
    await mac.retry();
    await phone.retry();
    const all = { a: '2026-01-02', b: '2026-01-03', both: '2026-01-04' };
    await vi.waitFor(() => { for (const d of [phone, mac]) expect(d.store.get().settings.found).toEqual(all); }, 5000);
    await settled(phone, mac);
    expect(account.docs.get('settings/found')!.value).toEqual(all);
  });
  it('keeps what was earned when a setting is undone', async () => {
    const { store } = await device(new Account(), false);
    store.edit('Plan changed', [{ put: 'settings', value: { ...store.get().settings, restSound: true } }]);
    store.mark('found', { a: '2026-01-02' });
    store.takeBack();
    expect(store.get().settings).toMatchObject({ restSound: false, found: { a: '2026-01-02' } });
  });
  it('uploads what was logged before signing in, and joins both devices together', async () => {
    const account = new Account();
    const data = simulate(60, day(60));
    const [phone, mac] = [await device(account, false), await device(account, false)];
    phone.store.edit('Restored', everything(data));
    mac.store.startWorkout(0, []);
    log(mac, 1, 9);
    await Promise.all([phone.store.flush(), mac.store.flush()]);
    expect(await phone.local.unsent()).toBe(0);
    await phone.connect();
    await mac.connect();
    await settled(phone, mac);
    await vi.waitFor(() => expect(phone.store.get().sets).toHaveLength(data.sets.length + 1));
    expect(mac.store.get().sets).toHaveLength(data.sets.length + 1);
    expect(totalXp(historyOf(mac.store.get()))).toBeCloseTo(totalXp(historyOf(phone.store.get())), 6);
  }, 20_000);

  it('never lets a device joining with old settings replace the account', async () => {
    const account = new Account();
    const phone = await device(account);
    phone.store.saveSettings({ restSound: true, plateKg: [5] });
    await phone.store.flush();
    await settled(phone);
    const old = await device(account, false);
    old.store.saveSettings({ plateKg: [1.25] });
    await old.store.flush();
    await old.connect();
    await vi.waitFor(() => expect(old.store.get().settings).toMatchObject({ restSound: true, plateKg: [5] }));
    expect(phone.store.get().settings.plateKg).toEqual([5]);
  });

  it('restoring a backup replaces the workouts on every device', async () => {
    const account = new Account();
    const [phone, mac] = [await device(account), await device(account)];
    phone.store.startWorkout(0, []);
    log(phone, 1, 9);
    await vi.waitFor(() => expect(sets(mac)).toHaveLength(1));
    const data = simulate(14, day(14));
    phone.store.edit('Restored', everything(data));
    await vi.waitFor(() => {
      expect(mac.store.get().sessions.map((s) => s.id).sort()).toEqual(data.sessions.map((s) => s.id).sort());
      expect(mac.store.get().sets).toHaveLength(data.sets.length);
    });
  });

  it('stops sending when there is nothing new', async () => {
    const account = new Account();
    const [phone, mac] = [await device(account), await device(account)];
    phone.store.startWorkout(0, []);
    await vi.waitFor(() => expect(mac.store.get().sessions).toHaveLength(1));
    await settled(phone, mac);
    const { pushes } = account;
    await new Promise((r) => setTimeout(r, 50));
    expect(account.pushes).toBe(pushes);
  });

  it('keeps recording while signed out, and catches up after', async () => {
    const account = new Account();
    const phone = await device(account);
    phone.stop();
    phone.store.startWorkout(0, []);
    await phone.store.flush();
    expect(await phone.local.unsent()).toBe(1);
    await phone.connect();
    await settled(phone);
    expect(account.docs.size).toBe(1);
  });
});

describe('one workout, two devices', () => {
  it('can be moved from one to the other', async () => {
    const account = new Account();
    const [phone, mac] = [await device(account), await device(account)];
    const started = phone.store.startWorkout(0, []);
    expect(started.device).toBeDefined();
    await vi.waitFor(() => expect(mac.store.get().sessions).toHaveLength(1));
    mac.store.continueHere(mac.store.get().sessions[0]!);
    log(mac, 1, 9);
    await vi.waitFor(() => expect(sets(phone)).toEqual(['flat-press:1:9']));
    mac.store.endWorkout(mac.store.get().sessions[0]!, 'ended', 0);
    await vi.waitFor(() => expect(phone.store.get().sessions[0]!.status).toBe('ended'));
    expect(phone.store.get().sessions[0]!.device).toBeUndefined();
  });
  it.each([
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X)', 5, 'iPhone'], ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0, 'Mac'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5, 'iPad'], ['Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 10, 'Windows PC'],
  ])('names %s', (agent, touch, name) => expect(deviceName(agent, touch)).toBe(name));
});

describe('updating', () => {
  it('keeps workouts saved by the version before syncing', async () => {
    const old = await openDB('before-sync', 1, {
      upgrade(db) { for (const s of ['sessions', 'sets', 'settings', 'adjustments']) db.createObjectStore(s); },
    });
    const data = simulate(14, day(14));
    const tx = old.transaction('sessions', 'readwrite');
    for (const s of data.sessions) void tx.store.put(s, s.id);
    await tx.done;
    old.close();
    const now = await new LocalStorage('before-sync').load();
    expect(now.sessions).toHaveLength(data.sessions.length);
  });
});
