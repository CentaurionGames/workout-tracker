import type { Exercise, ExerciseId } from '../config/exercises';
import { DEFAULT_PLAN, type Plan, type PlannedWorkout, type Tweak } from '../config/plan';

/* Each change gives back a new plan, so the old one can be put back with Undo. */

const change = (plan: Plan, id: string, edit: (w: PlannedWorkout) => PlannedWorkout): Plan =>
  ({ ...plan, workouts: plan.workouts.map((w) => (w.id === id ? edit(w) : w)) });

function swapped<T>(items: readonly T[], at: number, by: number): T[] {
  const next = [...items];
  const to = at + by;
  if (at < 0 || to < 0 || to >= next.length) return next;
  [next[at], next[to]] = [next[to]!, next[at]!];
  return next;
}

export const renameWorkout = (plan: Plan, id: string, name: string): Plan => change(plan, id, (w) => ({ ...w, name }));
export const moveWorkout = (plan: Plan, id: string, by: number): Plan =>
  ({ ...plan, workouts: swapped(plan.workouts, plan.workouts.findIndex((w) => w.id === id), by) });
export const removeWorkout = (plan: Plan, id: string): Plan => ({ ...plan, workouts: plan.workouts.filter((w) => w.id !== id) });

/** Named with the next free letter. The id is new each time, so it never picks up a removed workout's sessions. */
export function addWorkout(plan: Plan, id: string): Plan {
  const taken = new Set(plan.workouts.map((w) => w.name));
  const letter = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find((l) => !taken.has(`Workout ${l}`));
  return { ...plan, workouts: [...plan.workouts, { id, name: letter ? `Workout ${letter}` : 'New workout', exercises: [] }] };
}

export const addExercise = (plan: Plan, workout: string, id: ExerciseId): Plan =>
  change(plan, workout, (w) => (w.exercises.includes(id) ? w : { ...w, exercises: [...w.exercises, id] }));
export const removeExercise = (plan: Plan, workout: string, id: ExerciseId): Plan =>
  change(plan, workout, (w) => ({ ...w, exercises: w.exercises.filter((x) => x !== id) }));
export const moveExercise = (plan: Plan, workout: string, id: ExerciseId, by: number): Plan =>
  change(plan, workout, (w) => ({ ...w, exercises: swapped(w.exercises, w.exercises.indexOf(id), by) }));

/** For the exercises that come with the app. */
export const tweakExercise = (plan: Plan, id: ExerciseId, tweak: Tweak): Plan =>
  ({ ...plan, tweaks: { ...plan.tweaks, [id]: { ...plan.tweaks[id], ...tweak } } });

/** Adds one of the owner's own exercises, or saves changes to it. */
export const saveCustom = (plan: Plan, ex: Exercise): Plan => ({
  ...plan,
  custom: plan.custom.some((c) => c.id === ex.id) ? plan.custom.map((c) => (c.id === ex.id ? ex : c)) : [...plan.custom, ex],
});
export const deleteCustom = (plan: Plan, id: ExerciseId): Plan => ({
  ...plan,
  custom: plan.custom.filter((c) => c.id !== id),
  workouts: plan.workouts.map((w) => ({ ...w, exercises: w.exercises.filter((x) => x !== id) })),
});

/** The plan the app came with. The owner's own exercises stay in the list to add again. */
export const originalPlan = (plan: Plan): Plan => ({ ...DEFAULT_PLAN, custom: plan.custom });

/** There must always be something to do next. */
export const isUsable = (plan: Plan): boolean => plan.workouts.some((w) => w.exercises.length > 0);

/** The video id from any kind of YouTube link, or from the id itself. */
export function youtubeId(text: string): string | null {
  const found = text.trim().match(/^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))?([\w-]{11})(?:[?&#/].*)?$/);
  return found?.[1] ?? null;
}
