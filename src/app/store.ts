import { useSyncExternalStore } from 'react';
import { EXERCISES, exercisesFor, type ExerciseId } from '../config/exercises';
import { browserJournal, type Journal } from '../data/journal';
import { DEFAULT_SETTINGS, LocalStorage, type AppData, type AppStorage, type Change, type Settings } from '../data/storage';
import { setId, type History, type LocalDate, type LoggedSet, type Session, type SkippedExercise } from '../data/types';
import { skipRestForPain } from '../logic/pain';
import { nextWorkout, SetIndex } from '../logic/sessions';
import { nextExercise } from '../logic/workout';

export interface AppState extends AppData {
  ready: boolean;
  /** Set when something could not be saved. The changes are kept and tried again. */
  error: string | null;
}

export function localDate(now = new Date()): LocalDate {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const newId = (): string =>
  `${Date.now().toString(36)}${crypto.getRandomValues(new Uint32Array(2)).reduce((s, n) => s + n.toString(36), '')}`;

export class AppStore {
  private state: AppState = {
    ready: false, error: null, sessions: [], sets: [], adjustments: [], settings: DEFAULT_SETTINGS,
  };
  private listeners = new Set<() => void>();
  /** Sent to storage but not confirmed, oldest first. */
  private pending: { changes: Change[]; saved: boolean }[] = [];

  constructor(private readonly storage: AppStorage, private readonly journal: Journal) {
    storage.onOutsideChange(() => { if (this.pending.length === 0) void this.load(); });
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  get = (): AppState => this.state;

  private set(patch: Partial<AppState>): void {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l();
  }

  async load(): Promise<void> {
    try {
      const left = this.state.ready ? [] : this.journal.read();
      if (left.length > 0) {
        await this.storage.save(left);
        this.journal.write([]);
      }
      const data = await this.storage.load();
      if (this.pending.length === 0) this.set({ ...data, ready: true, error: null });
    } catch {
      this.set({ error: "Your saved workouts couldn't be opened. Close the app fully and open it again." });
    }
  }

  /** Updates the screen at once, then saves. */
  private apply(changes: Change[]): void {
    let { sessions, sets, settings } = this.state;
    for (const c of changes) {
      if ('remove' in c) {
        if (c.remove === 'session') sessions = sessions.filter((s) => s.id !== c.id);
        else sets = sets.filter((s) => setId(s) !== c.id);
      } else if (c.put === 'session') sessions = [...sessions.filter((s) => s.id !== c.value.id), c.value];
      else if (c.put === 'set') sets = [...sets.filter((s) => setId(s) !== setId(c.value)), c.value];
      else settings = c.value;
    }
    const entry = { changes, saved: false };
    this.pending.push(entry);
    this.writeJournal();
    this.set({ sessions, sets, settings });
    void this.send(changes, [entry]);
  }

  /**
   * Each change goes to storage at once. Waiting for the one before it would leave a moment
   * where closing the app could lose a set. Storage applies them in the order they were sent.
   */
  private async send(changes: Change[], entries: { saved: boolean }[], retry = true): Promise<void> {
    try {
      await this.storage.save(changes);
      for (const e of entries) e.saved = true;
      // A saved change stays listed behind a failed one, so that trying again keeps the order.
      while (this.pending[0]?.saved) this.pending.shift();
      this.writeJournal();
      if (this.pending.length === 0 && this.state.error) this.set({ error: null });
    } catch {
      // iPhones can drop the database connection in the background, so try once with a new one.
      if (retry) return this.flush();
      this.set({ error: 'Your last change is not saved yet. Keep the app open and tap Try again.' });
    }
  }

  private writeJournal(): void {
    this.journal.write(this.pending.flatMap((e) => e.changes));
  }

  /** Sends anything not confirmed again. Safe to repeat, as every record has a fixed id. */
  flush = async (): Promise<void> => {
    if (this.pending.length === 0) return;
    const entries = [...this.pending];
    await this.send(entries.flatMap((e) => e.changes), entries, false);
  };

  startWorkout(painBefore: number, skipped: SkippedExercise[]): Session {
    const history = historyOf(this.state);
    const workout = nextWorkout(history);
    const session: Session = {
      id: newId(), workout, exercises: exercisesFor(workout, this.state.settings.useLegExtension),
      startedAt: Date.now(), finishedAt: null, localDate: localDate(),
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, painBefore, skipped, status: 'active',
    };
    session.live = {
      warmedUp: false, restEndsAt: null, restSeconds: 0, current: nextExercise(session, null, new SetIndex([])),
    };
    this.apply([{ put: 'session', value: session }]);
    return session;
  }

  logRestDay(painBefore: number): Session {
    const now = Date.now();
    const session: Session = {
      id: newId(), workout: nextWorkout(historyOf(this.state)), exercises: [], startedAt: now, finishedAt: now,
      localDate: localDate(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      painBefore, skipped: [], status: 'rest',
    };
    this.apply([{ put: 'session', value: session }]);
    return session;
  }

  updateSession(id: string, patch: Partial<Session>): void {
    const session = this.state.sessions.find((s) => s.id === id);
    if (session) this.apply([{ put: 'session', value: { ...session, ...patch } }]);
  }

  /** For a workout started by accident, or a rest day logged by accident. */
  deleteSession(id: string): void {
    this.apply([
      { remove: 'session', id },
      ...this.state.sets.filter((s) => s.sessionId === id).map((s) => ({ remove: 'set' as const, id: setId(s) })),
    ]);
  }

  /** Saves a set and moves on: rests, then the next set or exercise. */
  finishSet(session: Session, set: Omit<LoggedSet, 'sessionId' | 'localDate' | 'loggedAt' | 'updatedAt'>): void {
    const now = Date.now();
    const value: LoggedSet = { ...set, sessionId: session.id, localDate: session.localDate, loggedAt: now, updatedAt: now };
    const current = nextExercise(session, set.exerciseId, new SetIndex([...this.state.sets, value]));
    const restSeconds = EXERCISES[set.exerciseId].restSeconds;
    this.apply([
      { put: 'set', value },
      { put: 'session', value: { ...session, live: {
        warmedUp: true, current, restSeconds, restEndsAt: current ? now + restSeconds * 1000 : null,
      } } },
    ]);
  }

  correctSet(set: LoggedSet, patch: Pick<LoggedSet, 'weightKg' | 'reps' | 'variant'>): void {
    this.apply([{ put: 'set', value: { ...set, ...patch, updatedAt: Date.now() } }]);
  }

  undoSet(session: Session, set: LoggedSet): void {
    this.apply([
      { remove: 'set', id: setId(set) },
      { put: 'session', value: { ...session, live: {
        warmedUp: true, current: set.exerciseId, restEndsAt: null, restSeconds: 0,
      } } },
    ]);
  }

  endWorkout(session: Session, status: 'finished' | 'ended', painAfter: number | null): void {
    const { live: _, ...rest } = session;
    this.apply([{ put: 'session', value: { ...rest, status, painAfter, finishedAt: Date.now() } }]);
  }

  /** Stops at once. What was not done counts as skipped for pain, so stopping costs nothing. */
  stopForPain(session: Session): void {
    const skipped = skipRestForPain(session, new SetIndex(this.state.sets));
    const any = this.state.sets.some((s) => s.sessionId === session.id);
    this.endWorkout({ ...session, skipped }, any ? 'finished' : 'ended', null);
  }

  saveSettings(patch: Partial<Settings>): void {
    this.apply([{ put: 'settings', value: { ...this.state.settings, ...patch } }]);
  }
}

export const historyOf = (s: AppData): History =>
  ({ sessions: s.sessions, sets: s.sets, adjustments: s.adjustments, plateKg: s.settings.plateKg });

export const store = new AppStore(new LocalStorage(), browserJournal);
export const useApp = (): AppState => useSyncExternalStore(store.subscribe, store.get);

export type { ExerciseId };
