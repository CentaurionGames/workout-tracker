import { EXERCISES, type Catalog, type Exercise, type ExerciseId } from './exercises';

export interface PlannedWorkout {
  id: string;
  name: string;
  exercises: ExerciseId[];
}

/** The parts of an exercise that can be changed. */
export type Tweak = Partial<Pick<Exercise, 'sets' | 'lo' | 'hi' | 'startKg' | 'restSeconds'>>;

/** What to train and when. The owner can change all of it in Settings. */
export interface Plan {
  workouts: PlannedWorkout[];
  /** Training days, with 0 for Sunday. */
  days: number[];
  /** Changes to the exercises that come with the app. */
  tweaks: Record<string, Tweak>;
  /** The owner's own exercises. */
  custom: Exercise[];
}

export const DEFAULT_PLAN: Plan = {
  workouts: [
    { id: 'A', name: 'Workout A', exercises: ['flat-press', 'one-arm-row', 'glute-bridge', 'lateral-raise', 'curl', 'ab-roller'] },
    { id: 'B', name: 'Workout B', exercises: ['incline-press', 'chest-row', 'side-leg-raise', 'shoulder-press', 'triceps-extension', 'med-ball-twist'] },
  ],
  days: [1, 3, 5],
  tweaks: {},
  custom: [],
};

/** Three workouts in turn, so on three days a week each comes round once, and the heavy leg work with it. */
export const THREE_DAY_WORKOUTS: readonly PlannedWorkout[] = [
  { id: 'A', name: 'Upper Strength', exercises: ['flat-press', 'one-arm-row', 'glute-bridge', 'lateral-raise', 'curl', 'triceps-extension', 'ab-roller'] },
  { id: 'B', name: 'Shoulders & Core', exercises: ['incline-press', 'chest-row', 'glute-bridge', 'shoulder-press', 'rear-delt-fly', 'triceps-extension', 'curl', 'dead-bug'] },
  { id: 'C', name: 'Leg Day', exercises: ['goblet-squat', 'romanian-deadlift', 'incline-press', 'chest-row', 'side-leg-raise', 'lateral-raise', 'curl', 'triceps-extension'] },
];

/** The owner's days, changes to exercises and own exercises are kept. */
export const threeDayPlan = (plan: Plan): Plan => ({ ...plan, workouts: THREE_DAY_WORKOUTS.map((w) => ({ ...w, exercises: [...w.exercises] })) });

/** True when the workouts are exactly the three-day ones. */
export const usesThreeDayPlan = (plan: Plan): boolean =>
  plan.workouts.length === THREE_DAY_WORKOUTS.length && THREE_DAY_WORKOUTS.every((w, i) => {
    const x = plan.workouts[i]!;
    return x.id === w.id && x.name === w.name && x.exercises.join() === w.exercises.join();
  });

/** The weekly streak needs two sessions, so a plan has at least two days. */
export const MIN_DAYS = 2;

const catalogs = new WeakMap<Plan, Catalog>();

/** Every exercise as it is now, including any the owner has added or changed. */
export function catalogOf(plan: Plan = DEFAULT_PLAN): Catalog {
  let catalog = catalogs.get(plan);
  if (!catalog) {
    const builtIn = Object.values(EXERCISES).map((ex) => ({ ...ex, ...plan.tweaks[ex.id] }));
    catalog = Object.fromEntries([...builtIn, ...plan.custom].map((ex) => [ex.id, ex]));
    catalogs.set(plan, catalog);
  }
  return catalog;
}

/** The exercises in a workout, with leg extension in place of the leg raise when it is switched on. */
export function exercisesFor(workoutId: string, useLegExtension = false, plan: Plan = DEFAULT_PLAN): ExerciseId[] {
  return (plan.workouts.find((w) => w.id === workoutId)?.exercises ?? []).map((id) =>
    useLegExtension && id === 'side-leg-raise' ? 'leg-extension' : id);
}

/** Its name now, or the name it had if it has since been removed. */
export const workoutName = (id: string, plan: Plan = DEFAULT_PLAN, was?: string): string =>
  plan.workouts.find((w) => w.id === id)?.name ?? was ?? `Workout ${id}`;

/** "B" for "Workout B". Other names stay whole. */
export const shortName = (name: string): string => name.replace(/^Workout (?=\S)/, '');
