import type { LocalStorage, SyncDoc } from './storage';

export type SyncProblem = 'not-allowed' | 'newer-version' | 'offline';

export class SyncError extends Error {
  constructor(readonly problem: SyncProblem) { super(problem); }
}

/** The account's copy. Firestore in the app, and a stand-in for the tests. */
export interface Remote {
  /** Saves each record unless the account already has a later one. Gives back any that were later. */
  push(docs: readonly SyncDoc[]): Promise<SyncDoc[]>;
  /** Sends every change the account received after `since`, then keeps going. `upTo` is the latest of them. */
  listen(since: number, onDocs: (docs: SyncDoc[], upTo: number) => void, onError: (e: SyncError) => void): () => void;
}

export interface SyncStatus {
  state: 'syncing' | 'synced' | 'offline' | 'not-allowed' | 'newer-version';
  /** Changes the account does not have yet. */
  unsent: number;
}

const BATCH = 100;
const RETRY_MS = [3_000, 10_000, 30_000, 60_000];

/**
 * Keeps this device and the account the same. The device's own copy always comes first: a change is
 * saved here, listed in the outbox in the same step, and crossed off only once the account has it.
 */
export class SyncEngine {
  private stopListening: (() => void) | null = null;
  private stopped = false;
  private sending = false;
  private again = false;
  private caughtUp = false;
  private failures = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private receiving: Promise<void> = Promise.resolve();

  constructor(
    private readonly local: LocalStorage, private readonly remote: Remote, private readonly report: (s: SyncStatus) => void,
  ) {}

  async start(): Promise<void> {
    await this.listen();
    await this.send();
  }

  stop(): void {
    this.stopped = true;
    this.stopListening?.();
    clearTimeout(this.timer);
  }

  /** Tries again now, such as when the connection returns. */
  retry = async (): Promise<void> => {
    if (!this.stopListening) await this.listen();
    await this.send();
  };

  private async listen(): Promise<void> {
    const since = await this.local.cursor();
    if (this.stopped || this.stopListening) return;
    this.stopListening = this.remote.listen(since, (docs, upTo) => {
      // One at a time, and in order.
      this.receiving = this.receiving.then(() => (this.stopped ? undefined : this.local.receive(docs, upTo)))
        .then(() => { this.caughtUp = true; return this.settle(); }, () => this.fail(new SyncError('offline')));
    }, (e) => {
      this.stopListening?.();
      this.stopListening = null;
      this.fail(e);
    });
  }

  send = async (): Promise<void> => {
    if (this.stopped) return;
    if (this.sending) { this.again = true; return; }
    this.sending = true;
    clearTimeout(this.timer);
    try {
      do {
        this.again = false;
        if (globalThis.navigator?.onLine === false) throw new SyncError('offline');
        for (let docs = await this.local.toSend(BATCH); docs.length > 0 && !this.stopped; docs = await this.local.toSend(BATCH)) {
          this.report({ state: 'syncing', unsent: await this.local.unsent() });
          const later = await this.remote.push(docs);
          if (later.length > 0) await this.local.receive(later);
          await this.local.sent(docs);
        }
      } while (this.again && !this.stopped);
      this.failures = 0;
      this.sending = false;
      await this.settle();
    } catch (e) {
      this.sending = false;
      this.fail(e instanceof SyncError ? e : new SyncError('offline'));
    }
  };

  private async settle(): Promise<void> {
    if (this.stopped || this.sending || !this.stopListening) return;
    const unsent = await this.local.unsent();
    this.report({ state: this.caughtUp && unsent === 0 ? 'synced' : 'syncing', unsent });
  }

  private fail(e: SyncError): void {
    if (this.stopped) return;
    void this.local.unsent().catch(() => 0).then((unsent) => {
      if (!this.stopped) this.report({ state: e.problem, unsent });
    });
    // The others need the owner to do something, so trying again by itself would not help.
    if (e.problem !== 'offline') return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.retry(), RETRY_MS[Math.min(this.failures++, RETRY_MS.length - 1)]);
  }
}
