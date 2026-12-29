export type BuiltInId =
  | 'flat-press' | 'one-arm-row' | 'glute-bridge' | 'lateral-raise' | 'curl' | 'ab-roller'
  | 'incline-press' | 'chest-row' | 'side-leg-raise' | 'shoulder-press' | 'triceps-extension'
  | 'med-ball-twist' | 'leg-extension' | 'leg-curl'
  | 'goblet-squat' | 'romanian-deadlift' | 'rear-delt-fly' | 'dead-bug'
  | 'triceps-kickback' | 'close-grip-press' | 'floor-press';

/** One that comes with the app, or one the owner has added. */
export type ExerciseId = BuiltInId | (string & {});

export const MUSCLES = ['chest', 'back', 'shoulders', 'arms', 'legs', 'core'] as const;
export type Muscle = (typeof MUSCLES)[number];

/** `standard`, or a harder way of doing the same exercise. */
export type Variant = 'standard' | 'slow-lower' | 'further';

/**
 * How an exercise gets harder:
 * dial: dumbbell settings. bodyweight-dial: no weight, then 5 kg and up.
 * variant: no weight, then a harder variation if there is one. plates: the owner's own plates. fixed: never.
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
  /** The main area it trains. */
  muscle: Muscle;
  leg: boolean;
  footLoad: boolean;
  /** For the owner's own exercises. The rest are in howto.ts. */
  cues?: readonly string[];
  videoId?: string;
}

export type Catalog = Readonly<Record<string, Exercise>>;

type Row = Partial<Exercise> &
  Pick<Exercise, 'id' | 'name' | 'sets' | 'lo' | 'hi' | 'startKg' | 'restSeconds' | 'muscle'>;

const define = (row: Row): Exercise => ({
  ladder: 'dial', implements: 2, sides: 1, leg: false, footLoad: false, ...row,
});

const ROWS: Exercise[] = [
  define({ id: 'flat-press', name: 'Flat press', muscle: 'chest', sets: 3, lo: 8, hi: 12, startKg: 13.5, restSeconds: 90 }),
  define({ id: 'one-arm-row', name: 'One-arm row', muscle: 'back', sets: 3, lo: 8, hi: 12, startKg: 9.5, restSeconds: 75, implements: 1, sides: 2, footLoad: true }),
  define({ id: 'glute-bridge', name: 'Glute bridge', muscle: 'legs', sets: 3, lo: 12, hi: 15, startKg: 0, restSeconds: 60, ladder: 'bodyweight-dial', implements: 1, leg: true }),
  define({ id: 'lateral-raise', name: 'Seated lateral raise', muscle: 'shoulders', sets: 2, lo: 12, hi: 20, startKg: 5, restSeconds: 60 }),
  define({ id: 'curl', name: 'Seated curl', muscle: 'arms', sets: 2, lo: 10, hi: 15, startKg: 8, restSeconds: 60 }),
  define({ id: 'ab-roller', name: 'Ab roller', muscle: 'core', sets: 2, lo: 6, hi: 10, startKg: 0, restSeconds: 75, ladder: 'variant', harderVariant: 'further' }),
  define({ id: 'incline-press', name: 'Incline press', muscle: 'chest', sets: 3, lo: 8, hi: 12, startKg: 11.5, restSeconds: 90 }),
  define({ id: 'chest-row', name: 'Chest-supported row', muscle: 'back', sets: 3, lo: 8, hi: 12, startKg: 9.5, restSeconds: 75 }),
  define({ id: 'side-leg-raise', name: 'Side-lying leg raise', muscle: 'legs', sets: 3, lo: 12, hi: 15, startKg: 0, restSeconds: 60, ladder: 'variant', harderVariant: 'slow-lower', sides: 2, leg: true }),
  define({ id: 'shoulder-press', name: 'Seated shoulder press', muscle: 'shoulders', sets: 2, lo: 8, hi: 12, startKg: 8, restSeconds: 75 }),
  define({ id: 'triceps-extension', name: 'Overhead triceps', muscle: 'arms', sets: 2, lo: 10, hi: 15, startKg: 9.5, restSeconds: 60, implements: 1 }),
  define({ id: 'med-ball-twist', name: 'Medicine ball twist', muscle: 'core', sets: 2, lo: 10, hi: 10, startKg: 7, restSeconds: 60, ladder: 'fixed', implements: 1, sides: 2 }),
  // Added for the three-day plan.
  define({ id: 'goblet-squat', name: 'Goblet box squat', muscle: 'legs', sets: 3, lo: 8, hi: 12, startKg: 0, restSeconds: 90, ladder: 'bodyweight-dial', implements: 1, leg: true, footLoad: true }),
  define({ id: 'romanian-deadlift', name: 'Romanian deadlift', muscle: 'legs', sets: 3, lo: 8, hi: 12, startKg: 8, restSeconds: 90, leg: true, footLoad: true }),
  define({ id: 'rear-delt-fly', name: 'Rear-delt fly', muscle: 'shoulders', sets: 2, lo: 12, hi: 20, startKg: 3.5, restSeconds: 60 }),
  define({ id: 'dead-bug', name: 'Dead bug', muscle: 'core', sets: 2, lo: 8, hi: 12, startKg: 0, restSeconds: 60, ladder: 'variant', harderVariant: 'slow-lower', sides: 2 }),
  // Other ways to train triceps, without the deep stretch of the overhead one.
  define({ id: 'triceps-kickback', name: 'Standing kickback', muscle: 'arms', sets: 2, lo: 10, hi: 15, startKg: 3.5, restSeconds: 60, implements: 1, sides: 2, footLoad: true }),
  define({ id: 'close-grip-press', name: 'Close-grip press', muscle: 'arms', sets: 2, lo: 8, hi: 12, startKg: 8, restSeconds: 75 }),
  define({ id: 'floor-press', name: 'Close-grip floor press', muscle: 'arms', sets: 2, lo: 8, hi: 12, startKg: 8, restSeconds: 75 }),
  // On the bench's leg attachment. Off until the safety items are ticked. Plates go up in big steps, so the rep ranges are wide.
  define({ id: 'leg-extension', name: 'Leg extension', muscle: 'legs', sets: 3, lo: 10, hi: 20, startKg: 0, restSeconds: 75, ladder: 'plates', implements: 1, leg: true }),
  define({ id: 'leg-curl', name: 'Lying leg curl', muscle: 'legs', sets: 3, lo: 10, hi: 20, startKg: 0, restSeconds: 75, ladder: 'plates', implements: 1, leg: true }),
];

export const EXERCISES = Object.fromEntries(ROWS.map((e) => [e.id, e])) as Record<BuiltInId, Exercise>;

/** No longer offered. Kept so that past sessions still read properly. */
export const RETIRED: readonly ExerciseId[] = ['triceps-extension'];

/** Done on the bench's leg attachment, which has its own switch and safety checks. */
export const LEG_ATTACHMENT: readonly ExerciseId[] = ['leg-extension', 'leg-curl'];

/** Exercises that can stand in for each other on any day, gentlest on the elbows first. */
const TRICEPS: readonly ExerciseId[] = ['triceps-kickback', 'close-grip-press', 'floor-press'];

/** What an exercise can be swapped for: never one already in the workout. */
export const swapOptions = (id: ExerciseId, workout: readonly ExerciseId[]): ExerciseId[] =>
  TRICEPS.includes(id) || RETIRED.includes(id) ? TRICEPS.filter((x) => x !== id && !workout.includes(x)) : [];

/** Only reached if data is damaged. Keeps the sets readable instead of failing. */
const MISSING: Exercise = define({ id: 'missing', name: 'Removed exercise', sets: 20, lo: 1, hi: 99, startKg: 0, restSeconds: 60, muscle: 'core', ladder: 'fixed' });

export const lookup = (catalog: Catalog, id: ExerciseId): Exercise => catalog[id] ?? { ...MISSING, id };

/** All of these have to be true before the leg attachment goes into a workout. */
export const LEG_EXTENSION_CHECKLIST: readonly string[] = [
  "A physio or doctor has OK'd loading below the knee",
  'The bench does not tip',
  'The roller rests on the shins, above the ankles',
];
