import { EXERCISES, lookup, type Catalog, type Exercise, type ExerciseId } from '../config/exercises';
import { catalogOf, DEFAULT_PLAN } from '../config/plan';
import { setId, type History, type LoggedSet, type Session } from '../data/types';
import type { LocalDate } from '../data/types';

export const inOrder = (sessions: readonly Session[]): Session[] =>
  [...sessions].sort((a, b) => a.startedAt - b.startedAt || (a.id < b.id ? -1 : 1));

/** Sets grouped by session then exercise, in set order. A repeated set keeps its latest version. */
export class SetIndex {
  private groups = new Map<string, LoggedSet[]>();

  constructor(sets: readonly LoggedSet[], private readonly catalog: Catalog = EXERCISES) {
    const latest = new Map<string, LoggedSet>();
    for (const s of sets) {
      const seen = latest.get(setId(s));
      if (!seen || s.updatedAt >= seen.updatedAt) latest.set(setId(s), s);
    }
    for (const s of latest.values()) {
      const key = `${s.sessionId}_${s.exerciseId}`;
      const group = this.groups.get(key);
      if (group) group.push(s);
      else this.groups.set(key, [s]);
    }
    for (const group of this.groups.values()) group.sort((a, b) => a.n - b.n);
  }

  /** The exercise as it was planned that day. */
  def(session: Session, id: ExerciseId): Exercise {
    const { sets, lo, hi } = session.specs?.[id] ?? lookup(EXERCISES, id);
    return { ...lookup(this.catalog, id), sets, lo, hi };
  }

  /** Planned sets only: anything past the planned number is ignored. */
  get(session: Session, exerciseId: ExerciseId): LoggedSet[] {
    const planned = this.def(session, exerciseId).sets;
    return (this.groups.get(`${session.id}_${exerciseId}`) ?? []).filter((s) => s.n >= 1 && s.n <= planned);
  }
}

/** Everything done in a session: the plan, plus any exercise swapped in. */
export function exercisesDone(session: Session): ExerciseId[] {
  const swaps = session.skipped.flatMap((s) => (s.replacedBy ? [s.replacedBy] : []));
  return [...new Set([...session.exercises, ...swaps])];
}

/** The owner tapped Finish, and at least half of the sets that were not skipped are logged. */
export function countsAsFinished(session: Session, index: SetIndex): boolean {
  if (session.status !== 'finished') return false;
  const skipped = new Set(session.skipped.map((s) => s.exerciseId));
  let planned = 0;
  let logged = 0;
  for (const id of exercisesDone(session)) {
    const done = index.get(session, id).length;
    if (skipped.has(id)) {
      // Sets done before an exercise was cut short still show that a workout happened.
      planned += done;
    } else {
      planned += index.def(session, id).sets;
    }
    logged += done;
  }
  return logged > 0 && logged * 2 >= planned;
}

const indexes = new WeakMap<readonly LoggedSet[], { size: number; catalog: Catalog; index: SetIndex }>();
/** Asked for once per exercise on every screen, so the last one for each list of sets is kept. */
export function indexOf(history: History): SetIndex {
  const catalog = catalogOf(history.plan);
  const kept = indexes.get(history.sets);
  if (kept?.size === history.sets.length && kept.catalog === catalog) return kept.index;
  const index = new SetIndex(history.sets, catalog);
  indexes.set(history.sets, { size: history.sets.length, catalog, index });
  return index;
}

/** The one after the last finished workout, whatever the date. Starts with the first, then goes round. */
export function nextWorkout(history: History): string {
  const index = indexOf(history);
  const turn = (history.plan ?? DEFAULT_PLAN).workouts.filter((w) => w.exercises.length > 0).map((w) => w.id);
  // A workout that has since been removed has no place in the order, so look further back.
  const last = inOrder(history.sessions).findLast((s) => turn.includes(s.workout) && countsAsFinished(s, index));
  return turn[last ? (turn.indexOf(last.workout) + 1) % turn.length : 0] ?? 'A';
}

export function finishedToday(history: History, today: LocalDate): boolean {
  const index = indexOf(history);
  return history.sessions.some((s) => s.localDate === today && countsAsFinished(s, index));
}
