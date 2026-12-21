import { MUSCLES, type Exercise, type Muscle } from '../config/exercises';
import type { History, Session } from '../data/types';
import { strengthEstimate } from '../logic/progress';
import type { Entry } from '../logic/progression';
import { exercisesDone } from '../logic/sessions';

const MAIN = 10;
const HELPER = 5;
const HELPERS: Readonly<Record<string, readonly Muscle[]>> = {
  'flat-press': ['arms', 'shoulders'], 'incline-press': ['shoulders', 'arms'], 'one-arm-row': ['arms'], 'chest-row': ['arms'],
  'shoulder-press': ['arms'], 'glute-bridge': ['core'],
  'goblet-squat': ['core'], 'romanian-deadlift': ['back', 'core'], 'rear-delt-fly': ['back'],
  'close-grip-press': ['chest'], 'floor-press': ['chest'],
};

export type Points = Record<Muscle, number>;
export const noPoints = (): Points => Object.fromEntries(MUSCLES.map((m) => [m, 0])) as Points;

const best = (e: Entry) => Math.max(...e.sets.map((s) => strengthEstimate(s.weightKg, s.reps)));

/** How much stronger this entry is than the first one, from 1 to 3. Never applied to the past, so points only go up. */
export function growth(entry: Entry, entries: readonly Entry[]): number {
  const first = entries.find((e) => e.sets.some((s) => s.weightKg > 0));
  if (entry.kg > 0 && first) return Math.min(3, Math.max(1, best(entry) / best(first)));
  return entry.variant === 'standard' ? 1 : 1.25;
}

export function addPoints(points: Points, ex: Exercise, sets: number, by: number): void {
  points[ex.muscle] += MAIN * sets * by;
  for (const m of HELPERS[ex.id] ?? []) points[m] += HELPER * sets * by;
}

export interface MuscleLevel { level: number; into: number; cost: number }
export function muscleLevel(points: number): MuscleLevel {
  let level = 1;
  let into = points;
  const cost = () => 60 + 10 * (level - 1);
  while (into >= cost()) { into -= cost(); level += 1; }
  return { level, into, cost: cost() };
}

/** Legs are resting when the last workout that had leg work left all of it out for pain. */
export function legsResting(history: History, legs: (id: string) => boolean): boolean {
  const last = history.sessions.reduce<Session | null>((a, s) =>
    (s.status !== 'rest' && exercisesDone(s).some(legs) && (!a || s.startedAt > a.startedAt) ? s : a), null);
  return last !== null && last.exercises.filter(legs).every((id) => last.skipped.some((k) => k.exerciseId === id && k.reason === 'pain'));
}
