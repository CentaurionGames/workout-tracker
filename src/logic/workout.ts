import { EXERCISES, type ExerciseId } from '../config/exercises';
import type { Session } from '../data/types';
import { exercisesDone, type SetIndex } from './sessions';

/** What to do, in order, with skipped exercises left out and swaps in their place. */
export function workoutOrder(session: Pick<Session, 'exercises' | 'skipped'>): ExerciseId[] {
  return session.exercises.flatMap((id) => {
    const skip = session.skipped.find((s) => s.exerciseId === id);
    if (!skip) return [id];
    return skip.replacedBy ? [skip.replacedBy] : [];
  });
}

/** The first set not logged yet, or null when the exercise is complete. */
export function nextSet(sessionId: string, id: ExerciseId, index: SetIndex): number | null {
  const done = new Set(index.get(sessionId, id).map((s) => s.n));
  for (let n = 1; n <= EXERCISES[id].sets; n++) if (!done.has(n)) return n;
  return null;
}

/** The same exercise if it has sets left, then the ones after it, then any left earlier on. */
export function nextExercise(session: Session, from: ExerciseId | null, index: SetIndex): ExerciseId | null {
  const order = workoutOrder(session);
  const start = from ? Math.max(0, order.indexOf(from)) : 0;
  return [...order.slice(start), ...order.slice(0, start)]
    .find((id) => nextSet(session.id, id, index) !== null) ?? null;
}

/** Sets logged and planned, with skipped exercises counted the same way as `countsAsFinished`. */
export function setCounts(session: Session, index: SetIndex): { logged: number; planned: number } {
  const order = new Set(workoutOrder(session));
  let logged = 0;
  let planned = 0;
  for (const id of exercisesDone(session)) {
    const done = index.get(session.id, id).length;
    logged += done;
    planned += order.has(id) ? EXERCISES[id].sets : done;
  }
  return { logged, planned };
}
