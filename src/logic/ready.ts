import { EXERCISES } from '../config/exercises';
import type { Entry, ExerciseState } from './progression';

export type ReadyEstimate =
  | { kind: 'sessions'; sessionsLeft: number; averageChange: number }
  | { kind: 'not-enough' }
  | { kind: 'steady' };

const MIN_ATTEMPTS = 4;
const CHANGES_AVERAGED = 4;

export const totalReps = (entry: Entry): number => entry.sets.reduce((sum, s) => sum + s.reps, 0);

/** Sessions until the next step, at the recent pace. Only for the current weight. */
export function readyEstimate(state: Pick<ExerciseState, 'run' | 'top' | 'next'>): ReadyEstimate {
  if (!state.next) return { kind: 'steady' };
  if (state.run.length < MIN_ATTEMPTS) return { kind: 'not-enough' };
  const totals = state.run.map(totalReps).slice(-(CHANGES_AVERAGED + 1));
  const averageChange = (totals.at(-1)! - totals[0]!) / (totals.length - 1);
  if (averageChange <= 0) return { kind: 'steady' };
  // Extra reps on one set do not make up for a short one.
  const short = state.run.at(-1)!.sets.reduce((sum, s) => sum + Math.max(0, state.top - s.reps), 0);
  return { kind: 'sessions', sessionsLeft: Math.ceil(short / averageChange) + 1, averageChange };
}

export type Status =
  | 'not-started' | 'building' | 'nearly-ready' | 'once-more' | 'ready' | 'holding' | 'lighter-next';

export function statusOf(state: ExerciseState): Status {
  if (state.entries.length === 0) return 'not-started';
  if (EXERCISES[state.exerciseId].ladder === 'fixed') return 'holding';
  const { reason } = state.suggestion;
  if (reason === 'time-off' || reason === 'lighter-session' || reason === 'too-heavy') return 'lighter-next';
  if (!state.next) return 'holding';
  if (state.topsInRow >= 2) return 'ready';
  if (state.topsInRow === 1) return 'once-more';
  const estimate = readyEstimate(state);
  if (estimate.kind === 'steady') return 'holding';
  if (state.target >= state.top) return 'nearly-ready';
  return 'building';
}
