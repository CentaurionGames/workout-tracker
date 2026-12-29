import { EXERCISES, LEG_ATTACHMENT, RETIRED, type Catalog, type Exercise, type ExerciseId } from './exercises';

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
    { id: 'A', name: 'Workout A', exercises: ['flat-press', 'one-arm-row', 'glute-bridge', 'lateral-raise', 'curl', 'close-grip-press', 'ab-roller'] },
    { id: 'B', name: 'Workout B', exercises: ['incline-press', 'chest-row', 'side-leg-raise', 'shoulder-press', 'triceps-kickback', 'med-ball-twist'] },
  ],
  days: [1, 3, 5],
  tweaks: {},
  custom: [],
};

/** Three workouts in turn, so on three days a week each comes round once, and the heavy leg work with it. */
export const THREE_DAY_WORKOUTS: readonly PlannedWorkout[] = [
  { id: 'A', name: 'Upper Strength', exercises: ['flat-press', 'one-arm-row', 'glute-bridge', 'lateral-raise', 'curl', 'triceps-kickback', 'ab-roller'] },
  { id: 'B', name: 'Shoulders & Core', exercises: ['incline-press', 'chest-row', 'glute-bridge', 'shoulder-press', 'rear-delt-fly', 'curl', 'dead-bug'] },
  { id: 'C', name: 'Leg Day', exercises: ['goblet-squat', 'romanian-deadlift', 'incline-press', 'chest-row', 'side-leg-raise', 'lateral-raise', 'curl', 'close-grip-press'] },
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

export const exercisesFor = (workoutId: string, plan: Plan = DEFAULT_PLAN): ExerciseId[] =>
  plan.workouts.find((w) => w.id === workoutId)?.exercises ?? [];

export const inPlan = (plan: Plan, ids: readonly ExerciseId[]): boolean => plan.workouts.some((w) => w.exercises.some((id) => ids.includes(id)));
export const usesLegAttachment = (plan: Plan): boolean => inPlan(plan, LEG_ATTACHMENT);
const withExercises = (plan: Plan, change: (w: PlannedWorkout, i: number) => ExerciseId[]): Plan =>
  ({ ...plan, workouts: plan.workouts.map((w, i) => ({ ...w, exercises: [...new Set(change(w, i))] })) });

/** Takes the leg attachment out, with the side-lying leg raise back in its place. */
export const withoutLegAttachment = (plan: Plan): Plan => (!usesLegAttachment(plan) ? plan
  : withExercises(plan, (w) => w.exercises.flatMap((id) => (id === 'leg-extension' ? ['side-leg-raise'] : id === 'leg-curl' ? [] : [id]))));

/**
 * Puts the leg attachment in, instead of the side-lying leg raise. A plan without that one gets it
 * after the last leg exercise of the workout with the most leg work.
 */
export function withLegAttachment(plan: Plan, curls: boolean): Plan {
  const add: ExerciseId[] = curls ? ['leg-extension', 'leg-curl'] : ['leg-extension'];
  const clean = withoutLegAttachment(plan);
  if (inPlan(clean, ['side-leg-raise'])) return withExercises(clean, (w) => w.exercises.flatMap((id) => (id === 'side-leg-raise' ? add : [id])));
  const catalog = catalogOf(clean);
  const legs = (w: PlannedWorkout) => w.exercises.filter((id) => catalog[id]?.leg).length;
  const used = clean.workouts.filter((w) => w.exercises.length > 0);
  const main = used.find((w) => legs(w) === Math.max(...used.map(legs)));
  return withExercises(clean, (w) => {
    const at = w.exercises.findLastIndex((id) => catalog[id]?.leg) + 1;
    return w === main ? [...w.exercises.slice(0, at), ...add, ...w.exercises.slice(at)] : w.exercises;
  });
}

/** Plans that came with the app before, workout by workout, and the ones that took over from them. */
const REPLACED: readonly { was: string; now: readonly PlannedWorkout[] }[] = [
  { was: 'flat-press,one-arm-row,glute-bridge,lateral-raise,curl,ab-roller;incline-press,chest-row,side-leg-raise,shoulder-press,triceps-extension,med-ball-twist', now: DEFAULT_PLAN.workouts },
  { was: 'flat-press,one-arm-row,glute-bridge,lateral-raise,curl,triceps-extension,ab-roller;incline-press,chest-row,glute-bridge,shoulder-press,rear-delt-fly,triceps-extension,curl,dead-bug;goblet-squat,romanian-deadlift,incline-press,chest-row,side-leg-raise,lateral-raise,curl,triceps-extension', now: THREE_DAY_WORKOUTS },
  { was: 'flat-press,one-arm-row,glute-bridge,lateral-raise,curl,triceps-kickback,ab-roller;incline-press,chest-row,glute-bridge,shoulder-press,rear-delt-fly,curl,dead-bug;goblet-squat,romanian-deadlift,incline-press,chest-row,side-leg-raise,lateral-raise,curl,triceps-kickback', now: THREE_DAY_WORKOUTS },
];

/**
 * A saved plan with kickbacks and close-grip presses taking turns in place of the overhead triceps exercise.
 * The same plan comes back when there is nothing to change. Names, days and changes to exercises are kept.
 */
export function withNewTriceps(plan: Plan): Plan {
  const now = plan.workouts.map((w) => w.exercises.join()).join(';');
  const known = REPLACED.find((r) => r.was === now)?.now;
  if (known) return withExercises(plan, (_, i) => known[i]!.exercises);
  const old = plan.workouts.filter((w) => w.exercises.some((id) => RETIRED.includes(id)));
  if (old.length === 0) return plan;
  return withExercises(plan, (w) => {
    const turn = old.indexOf(w);
    const pair: ExerciseId[] = turn % 2 === 0 ? ['triceps-kickback', 'close-grip-press'] : ['close-grip-press', 'triceps-kickback'];
    // With only one place for them, both go there.
    const free = pair.filter((id) => !w.exercises.includes(id)).slice(0, old.length === 1 ? 2 : 1);
    return w.exercises.flatMap((id) => (RETIRED.includes(id) ? free : [id]));
  });
}

/** Its name now, or the name it had if it has since been removed. */
export const workoutName = (id: string, plan: Plan = DEFAULT_PLAN, was?: string): string =>
  plan.workouts.find((w) => w.id === id)?.name ?? was ?? `Workout ${id}`;

/** "B" for "Workout B". Other names stay whole. */
export const shortName = (name: string): string => name.replace(/^Workout (?=\S)/, '');
