import { useSyncExternalStore } from 'react';
import { lookup, RETIRED, type Exercise, type ExerciseId } from '../config/exercises';
import { catalogOf, exercisesFor, inPlan, usesLegAttachment, withLegAttachment, withNewTriceps, workoutName } from '../config/plan';
import { browserJournal, type Journal } from '../data/journal';
import { DEFAULT_SETTINGS, join, keepMarks, LocalStorage, type Marks, type AppData, type AppStorage, type Change, type Settings } from '../data/storage';
import { adjustmentId, setId, type Adjustment, type BoxingSession, type History, type LoggedSet, type PushupSet, type PushupStyle, type Session, type SkippedExercise } from '../data/types';
import { localDate } from '../logic/dates';
import { painSwaps, skipRestForPain } from '../logic/pain';
import { THIS_DEVICE } from './device';
import { indexOf, nextWorkout, SetIndex } from '../logic/sessions';
import { nextExercise } from '../logic/workout';

export interface AppState extends AppData {
  ready: boolean;
  /** Set when something could not be saved. The changes are kept and tried again. */
  error: string | null;
  /** The last edit or delete, while it can still be taken back. */
  undo: { text: string; changes: Change[] } | null;
}

export { localDate };

export const newId = (): string =>
  `${Date.now().toString(36)}${crypto.getRandomValues(new Uint32Array(2)).reduce((s, n) => s + n.toString(36), '')}`;

export class AppStore {
  private state: AppState = {
    ready: false, error: null, undo: null, sessions: [], sets: [], adjustments: [], pushups: [], boxing: [], settings: DEFAULT_SETTINGS,
  };
  private listeners = new Set<() => void>();
  /** Sent to storage but not confirmed, oldest first. */
  private pending: { changes: Change[]; saved: boolean }[] = [];

  /** Goes up with each change here, to notice one made while loading. */
  private revision = 0;
  /** Something changed outside while this tab was still saving. */
  private behind = false;

  constructor(private readonly storage: AppStorage, private readonly journal: Journal) {
    storage.onOutsideChange(() => this.catchUp());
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

  private catchUp(): void {
    this.behind = this.pending.length > 0;
    if (!this.behind) void this.load();
  }

  async load(): Promise<void> {
    const { revision } = this;
    try {
      const left = this.state.ready ? [] : this.journal.read();
      if (left.length > 0) {
        await this.storage.save(left);
        this.journal.write([]);
      }
      const data = await this.storage.load();
      if (revision !== this.revision) this.catchUp();
      else {
        this.set({ ...data, ready: true, error: null });
        this.bringUpToDate();
      }
    } catch {
      this.set({ error: "Your saved workouts couldn't be opened. Close the app fully and open it again." });
    }
  }

  /** Moves saved choices over to how they work now. Another device doing the same ends up with the same thing. */
  private bringUpToDate(): void {
    const { settings } = this.state;
    let { plan } = settings;
    // The kickbacks-only plan can be put together by hand later, so that one is only replaced once.
    if (!settings.seen['plan:triceps'] || inPlan(plan, RETIRED)) plan = withNewTriceps(plan);
    // Leg extension used to be swapped in as each workout began. Now it is in the plan like any other.
    if (settings.useLegExtension && !usesLegAttachment(plan)) plan = withLegAttachment(plan, false);
    if (plan === settings.plan && !settings.useLegExtension) return;
    this.saveSettings({ plan, useLegExtension: false, seen: join(settings.seen, { 'plan:triceps': localDate() }) });
  }

  /** Updates the screen at once, then saves. */
  private apply(wanted: Change[]): void {
    // Undoing or editing a setting must not take back something earned in the meantime. A restored backup starts afresh.
    const fresh = wanted.some((c) => 'clear' in c);
    const changes = wanted.map((c): Change => (!fresh && 'put' in c && c.put === 'settings' ? { ...c, value: keepMarks(this.state.settings, c.value) } : c));
    let { sessions, sets, settings, adjustments, pushups, boxing } = this.state;
    for (const c of changes) {
      if ('clear' in c) {
        [sessions, sets, adjustments, pushups, boxing, settings] = [[], [], [], [], [], DEFAULT_SETTINGS];
      } else if ('remove' in c) {
        if (c.remove === 'adjustment') adjustments = adjustments.filter((a) => adjustmentId(a) !== c.id);
        else if (c.remove === 'pushup') pushups = pushups.filter((p) => p.id !== c.id);
        else if (c.remove === 'boxing') boxing = boxing.filter((b) => b.id !== c.id);
        else if (c.remove === 'session') sessions = sessions.filter((s) => s.id !== c.id);
        else sets = sets.filter((s) => setId(s) !== c.id);
      } else if (c.put === 'session') sessions = [...sessions.filter((s) => s.id !== c.value.id), c.value];
      else if (c.put === 'set') sets = [...sets.filter((s) => setId(s) !== setId(c.value)), c.value];
      else if (c.put === 'adjustment') adjustments = [...adjustments.filter((a) => adjustmentId(a) !== adjustmentId(c.value)), c.value];
      else if (c.put === 'pushup') pushups = [...pushups.filter((p) => p.id !== c.value.id), c.value];
      else if (c.put === 'boxing') boxing = [...boxing.filter((b) => b.id !== c.value.id), c.value];
      else settings = c.value;
    }
    const entry = { changes, saved: false };
    this.pending.push(entry);
    this.revision++;
    this.writeJournal();
    this.set({ sessions, sets, settings, adjustments, pushups, boxing, undo: null });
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
      if (this.behind) this.catchUp();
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

  /** For changes to history: the same as any other change, but it can be taken back. */
  edit(text: string, changes: Change[]): void {
    const undo = { text, changes: inverse(this.state, changes) };
    this.apply(changes);
    this.set({ undo });
  }

  takeBack = (): void => {
    if (this.state.undo) this.apply(this.state.undo.changes);
  };
  forgetUndo = (): void => {
    if (this.state.undo) this.set({ undo: null });
  };

  startWorkout(painBefore: number, skipped: SkippedExercise[], instead: ReadonlyMap<ExerciseId, ExerciseId> = new Map()): Session {
    const history = historyOf(this.state);
    const workout = nextWorkout(history);
    const { plan } = this.state.settings;
    const exercises = exercisesFor(workout, plan).map((id) => instead.get(id) ?? id);
    // Swaps can be chosen later, so their numbers are kept as well.
    const used = [...exercises, ...painSwaps(exercises).values()];
    const specs = Object.fromEntries([...new Set(used)].map((id) => {
      const { sets, lo, hi } = lookup(catalogOf(plan), id);
      return [id, { sets, lo, hi }];
    }));
    const session: Session = {
      id: newId(), workout, workoutName: workoutName(workout, plan), exercises, specs,
      startedAt: Date.now(), finishedAt: null, localDate: localDate(),
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, painBefore, skipped, status: 'active', device: THIS_DEVICE,
      look: { theme: this.state.settings.theme, finish: this.state.settings.dialFinish },
    };
    session.live = {
      warmedUp: false, restEndsAt: null, restSeconds: 0, current: nextExercise(session, null, new SetIndex([], catalogOf(plan))),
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

  deleteSession(id: string): void {
    this.apply(this.sessionRemoval(id));
  }

  sessionRemoval(id: string): Change[] {
    return [
      { remove: 'session', id },
      ...this.state.sets.filter((s) => s.sessionId === id).map((s) => ({ remove: 'set' as const, id: setId(s) })),
    ];
  }

  /** Saves a set and moves on: rests, then the next set or exercise. */
  finishSet(session: Session, set: Omit<LoggedSet, 'sessionId' | 'localDate' | 'loggedAt' | 'updatedAt'>): void {
    const now = Date.now();
    const value: LoggedSet = { ...set, sessionId: session.id, localDate: session.localDate, loggedAt: now, updatedAt: now };
    const current = nextExercise(session, set.exerciseId, new SetIndex([...this.state.sets, value], this.catalog()));
    const { restSeconds } = lookup(this.catalog(), set.exerciseId);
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
    const { live: _, device: _d, ...rest } = session;
    this.apply([{ put: 'session', value: { ...rest, status, painAfter, finishedAt: Date.now() } }]);
  }

  /** Moves a workout under way on another device to this one. */
  continueHere(session: Session): void {
    this.apply([{ put: 'session', value: { ...session, device: THIS_DEVICE } }]);
  }

  /** Stops at once. What was not done counts as skipped for pain, so stopping costs nothing. */
  stopForPain(session: Session): void {
    const skipped = skipRestForPain(session, indexOf(historyOf(this.state)));
    const any = this.state.sets.some((s) => s.sessionId === session.id);
    this.endWorkout({ ...session, skipped }, any ? 'finished' : 'ended', null);
  }

  /** A set of pushups, done any time and kept apart from the workouts. It can be taken back. */
  logPushups(style: PushupStyle, reps: number, today = localDate()): PushupSet {
    const now = Date.now();
    const value: PushupSet = { id: newId(), style, reps, localDate: today, loggedAt: now, updatedAt: now };
    this.edit(`${reps} ${reps === 1 ? 'pushup' : 'pushups'} logged`, [{ put: 'pushup', value }]);
    return value;
  }

  /** Saved after each round under the same id, so stopping early keeps what was done. */
  saveBoxing(session: Omit<BoxingSession, 'updatedAt'>): void {
    this.apply([{ put: 'boxing', value: { ...session, updatedAt: Date.now() } }]);
  }

  private catalog() { return catalogOf(this.state.settings.plan); }

  /** Notes that something has been earned or looked at. Does nothing if it already was. */
  mark(field: 'found' | 'seen' | 'stretched', marks: Marks): void {
    const now = this.state.settings[field];
    if (Object.keys(marks).some((id) => !now[id])) {
      const { undo } = this.state;
      this.saveSettings({ [field]: join(now, marks) });
      // Not something the owner did, so the last real change can still be taken back.
      if (undo) this.set({ undo });
    }
  }

  saveSettings(patch: Partial<Settings>): void {
    this.apply([{ put: 'settings', value: { ...this.state.settings, ...patch } }]);
  }
}

/** The changes that would put things back as they are now. */
function inverse(now: AppData, changes: readonly Change[]): Change[] {
  if (changes.some((c) => 'clear' in c)) return everything(now);
  return changes.flatMap((c): Change[] => {
    if ('clear' in c) return [];
    const kind = 'remove' in c ? c.remove : c.put;
    if (kind === 'settings') return [{ put: 'settings', value: now.settings }];
    if (kind === 'session') {
      const id = 'remove' in c ? c.id : (c.value as Session).id;
      const value = now.sessions.find((s) => s.id === id);
      return [value ? { put: 'session', value } : { remove: 'session', id }];
    }
    if (kind === 'pushup') {
      const id = 'remove' in c ? c.id : (c.value as PushupSet).id;
      const value = now.pushups.find((p) => p.id === id);
      return [value ? { put: 'pushup', value } : { remove: 'pushup', id }];
    }
    if (kind === 'boxing') {
      const id = 'remove' in c ? c.id : (c.value as BoxingSession).id;
      const value = now.boxing.find((b) => b.id === id);
      return [value ? { put: 'boxing', value } : { remove: 'boxing', id }];
    }
    if (kind === 'set') {
      const id = 'remove' in c ? c.id : setId(c.value as LoggedSet);
      const value = now.sets.find((s) => setId(s) === id);
      return [value ? { put: 'set', value } : { remove: 'set', id }];
    }
    const id = 'remove' in c ? c.id : adjustmentId(c.value as Adjustment);
    const value = now.adjustments.find((a) => adjustmentId(a) === id);
    return [value ? { put: 'adjustment', value } : { remove: 'adjustment', id }];
  });
}

/** Replaces all data with this, in one save. */
export const everything = (data: AppData): Change[] => [
  { clear: 'all' },
  ...data.sessions.map((value) => ({ put: 'session' as const, value })),
  ...data.sets.map((value) => ({ put: 'set' as const, value })),
  ...data.adjustments.map((value) => ({ put: 'adjustment' as const, value })),
  ...data.pushups.map((value) => ({ put: 'pushup' as const, value })),
  ...data.boxing.map((value) => ({ put: 'boxing' as const, value })),
  { put: 'settings', value: data.settings },
];

export const historyOf = (s: AppData): History =>
  ({ sessions: s.sessions, sets: s.sets, adjustments: s.adjustments, plateKg: s.settings.plateKg, plan: s.settings.plan, boxing: s.boxing });

export const local = new LocalStorage();
export const store = new AppStore(local, browserJournal);

/** Looks up any exercise as it is now. */
export function useExercise(): (id: ExerciseId) => Exercise {
  const catalog = catalogOf(useApp().settings.plan);
  return (id) => lookup(catalog, id);
}

export const useApp = (): AppState => useSyncExternalStore(store.subscribe, store.get);
