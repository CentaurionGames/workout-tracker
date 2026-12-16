export type ExerciseId =
  | 'flat-press' | 'one-arm-row' | 'glute-bridge' | 'lateral-raise' | 'curl' | 'ab-roller'
  | 'incline-press' | 'chest-row' | 'side-leg-raise' | 'shoulder-press' | 'triceps-extension'
  | 'med-ball-twist' | 'leg-extension';

export type WorkoutId = 'A' | 'B';

/** `standard`, or a harder way of doing the same exercise. */
export type Variant = 'standard' | 'slow-lower' | 'further';

/**
 * How an exercise gets harder:
 * dial: dumbbell settings. bodyweight-dial: no weight, then 5 kg and up.
 * variant: no weight, then a harder variation. plates: the owner's own plates. fixed: never.
 */
export type LadderKind = 'dial' | 'bodyweight-dial' | 'variant' | 'plates' | 'fixed';

export interface Exercise {
  id: ExerciseId;
  name: string;
  sets: number;
  /** Lowest and highest reps wanted on each set. */
  lo: number;
  hi: number;
  startKg: number;
  restSeconds: number;
  ladder: LadderKind;
  harderVariant?: Variant;
  /** Dumbbells (or balls) moved on each rep. */
  implements: number;
  /** 2 when one log entry covers both sides. */
  sides: 1 | 2;
  leg: boolean;
  footLoad: boolean;
}

type Row = Partial<Exercise> &
  Pick<Exercise, 'id' | 'name' | 'sets' | 'lo' | 'hi' | 'startKg' | 'restSeconds'>;

const define = (row: Row): Exercise => ({
  ladder: 'dial', implements: 2, sides: 1, leg: false, footLoad: false, ...row,
});

const ROWS: Exercise[] = [
  define({ id: 'flat-press', name: 'Flat press', sets: 3, lo: 8, hi: 12, startKg: 13.5, restSeconds: 90 }),
  define({ id: 'one-arm-row', name: 'One-arm row', sets: 3, lo: 8, hi: 12, startKg: 9.5, restSeconds: 75, implements: 1, sides: 2, footLoad: true }),
  define({ id: 'glute-bridge', name: 'Glute bridge', sets: 3, lo: 12, hi: 15, startKg: 0, restSeconds: 60, ladder: 'bodyweight-dial', implements: 1, leg: true }),
  define({ id: 'lateral-raise', name: 'Seated lateral raise', sets: 2, lo: 12, hi: 20, startKg: 5, restSeconds: 60 }),
  define({ id: 'curl', name: 'Seated curl', sets: 2, lo: 10, hi: 15, startKg: 8, restSeconds: 60 }),
  define({ id: 'ab-roller', name: 'Ab roller', sets: 2, lo: 6, hi: 10, startKg: 0, restSeconds: 75, ladder: 'variant', harderVariant: 'further' }),
  define({ id: 'incline-press', name: 'Incline press', sets: 3, lo: 8, hi: 12, startKg: 11.5, restSeconds: 90 }),
  define({ id: 'chest-row', name: 'Chest-supported row', sets: 3, lo: 8, hi: 12, startKg: 9.5, restSeconds: 75 }),
  define({ id: 'side-leg-raise', name: 'Side-lying leg raise', sets: 3, lo: 12, hi: 15, startKg: 0, restSeconds: 60, ladder: 'variant', harderVariant: 'slow-lower', sides: 2, leg: true }),
  define({ id: 'shoulder-press', name: 'Seated shoulder press', sets: 2, lo: 8, hi: 12, startKg: 8, restSeconds: 75 }),
  define({ id: 'triceps-extension', name: 'Overhead triceps', sets: 2, lo: 10, hi: 15, startKg: 9.5, restSeconds: 60, implements: 1 }),
  define({ id: 'med-ball-twist', name: 'Medicine ball twist', sets: 2, lo: 10, hi: 10, startKg: 7, restSeconds: 60, ladder: 'fixed', implements: 1, sides: 2 }),
  // Off by default. Settings only allows it once every safety item is ticked.
  define({ id: 'leg-extension', name: 'Leg extension', sets: 2, lo: 10, hi: 15, startKg: 0, restSeconds: 60, ladder: 'plates', implements: 1, leg: true }),
];

export const EXERCISES = Object.fromEntries(ROWS.map((e) => [e.id, e])) as Record<ExerciseId, Exercise>;

export const WORKOUTS: Record<WorkoutId, readonly ExerciseId[]> = {
  A: ['flat-press', 'one-arm-row', 'glute-bridge', 'lateral-raise', 'curl', 'ab-roller'],
  B: ['incline-press', 'chest-row', 'side-leg-raise', 'shoulder-press', 'triceps-extension', 'med-ball-twist'],
};

export const LEG_EXTENSION_CHECKLIST: readonly string[] = [
  "A clinician has OK'd loading below the knee",
  'The bench does not tip',
  'The roller rests on the shins, above the ankles',
  '2 sets of 10 with no added weight felt fine that evening and the next morning, for two weeks',
];

export function exercisesFor(workout: WorkoutId, useLegExtension = false): ExerciseId[] {
  return WORKOUTS[workout].map((id) =>
    useLegExtension && id === 'side-leg-raise' ? 'leg-extension' : id);
}
