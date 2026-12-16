import { EXERCISES, lookup, type Catalog, type Exercise, type ExerciseId } from '../config/exercises';
import type { LocalDate, Session, SkippedExercise } from '../data/types';
import { exercisesDone, inOrder, type SetIndex } from './sessions';

/** A cautious starting point, not medical advice. The owner can change these in Settings. */
export interface PainLimits {
  /** From this score, leg and foot-load work is off. */
  reduceFrom: number;
  /** From this score, rest. */
  restFrom: number;
  /** From this score after a workout or the next morning, the next one starts with legs off. */
  carryOverFrom: number;
}

export const DEFAULT_PAIN_LIMITS: PainLimits = { reduceFrom: 4, restFrom: 6, carryOverFrom: 4 };

export type PainPlan = {
  mode: 'full' | 'reduced' | 'rest';
  /** Why legs are off: today's score, or how the last workout left things. */
  because?: 'today' | 'last-time';
};

export function painPlan(
  scoreBefore: number, sessions: readonly Session[], limits: PainLimits = DEFAULT_PAIN_LIMITS,
): PainPlan {
  if (scoreBefore >= limits.restFrom) return { mode: 'rest', because: 'today' };
  if (scoreBefore >= limits.reduceFrom) return { mode: 'reduced', because: 'today' };
  const last = inOrder(sessions).filter((s) => s.status === 'finished' || s.status === 'ended').at(-1);
  const worst = Math.max(last?.painAfter ?? 0, last?.painNextMorning ?? 0);
  return worst >= limits.carryOverFrom ? { mode: 'reduced', because: 'last-time' } : { mode: 'full' };
}

export const isOffForPain = (ex: Exercise): boolean => ex.leg || ex.footLoad;

/** What can be done instead of an exercise that is off for pain, unless it is already in the workout. */
export const painSwap = (id: ExerciseId, workout: readonly ExerciseId[] = []): ExerciseId | null =>
  (id === 'one-arm-row' && !workout.includes('chest-row') ? 'chest-row' : null);

export const painSkips = (exercises: readonly ExerciseId[], catalog: Catalog = EXERCISES): SkippedExercise[] =>
  exercises.filter((id) => isOffForPain(lookup(catalog, id))).map((exerciseId) => ({ exerciseId, reason: 'pain' }));

/** For stopping because of pain: everything not completed is marked as skipped, so it costs nothing. */
export function skipRestForPain(session: Session, index: SetIndex): SkippedExercise[] {
  const already = new Set(session.skipped.map((s) => s.exerciseId));
  const rest = exercisesDone(session).filter((id) =>
    !already.has(id) && index.get(session, id).length < index.def(session, id).sets);
  return [...session.skipped, ...rest.map((exerciseId) => ({ exerciseId, reason: 'pain' as const }))];
}

/** The last workout, if it was before today and the next-morning question has not been asked. */
export function needsMorningCheck(sessions: readonly Session[], today: LocalDate): Session | null {
  const last = inOrder(sessions).filter((s) => s.status === 'finished' || s.status === 'ended').at(-1);
  return last && last.localDate < today && last.painNextMorning === undefined ? last : null;
}
