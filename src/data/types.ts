import type { Exercise, ExerciseId, Variant } from '../config/exercises';
import type { Plan } from '../config/plan';

/** 2 added the editable plan. Sessions without `specs` used the original one. */
export const SCHEMA_VERSION = 2;

/** A calendar day where the owner was, as YYYY-MM-DD. */
export type LocalDate = string;

export interface SkippedExercise {
  exerciseId: ExerciseId;
  reason: 'pain' | 'choice';
  /** Set when another exercise was done instead. */
  replacedBy?: ExerciseId;
}

/**
 * active: under way. finished: the owner tapped Finish.
 * ended: stopped early. rest: a logged rest day, with no sets.
 */
export type SessionStatus = 'active' | 'finished' | 'ended' | 'rest';

export interface Session {
  id: string;
  /** Which workout in the plan. */
  workout: string;
  /** Its name that day, in case it is later removed. */
  workoutName?: string;
  /** What was planned, in order, including anything skipped. */
  exercises: ExerciseId[];
  /** The sets and reps planned that day, so changing the plan later cannot rewrite the past. */
  specs?: Record<string, Spec>;
  /** Milliseconds since 1970. */
  startedAt: number;
  finishedAt: number | null;
  localDate: LocalDate;
  timeZone: string;
  painBefore?: number | null;
  painAfter?: number | null;
  /** Missing: not asked yet. null: asked, not answered. */
  painNextMorning?: number | null;
  skipped: SkippedExercise[];
  status: SessionStatus;
  /** The colours in use that day. */
  look?: { theme: string; finish: string };
  /** Where the workout is up to. Only while it is active. */
  live?: LiveState;
  /** The device it is being done on. Only while it is active. */
  device?: { id: string; name: string };
}

export type Spec = Pick<Exercise, 'sets' | 'lo' | 'hi'>;

export interface LiveState {
  warmedUp: boolean;
  /** null once every set is logged. */
  current: ExerciseId | null;
  /** The end time, not a count, so it is right after the phone locks. */
  restEndsAt: number | null;
  restSeconds: number;
}

export interface LoggedSet {
  sessionId: string;
  exerciseId: ExerciseId;
  /** 1 for the first set. */
  n: number;
  /** Per dumbbell. 0 means bodyweight. */
  weightKg: number;
  /** Per side for "each side" exercises. */
  reps: number;
  variant: Variant;
  targetReps: number;
  suggestedKg: number;
  localDate: LocalDate;
  loggedAt: number;
  updatedAt: number;
}

/**
 * A choice the owner made about their next session of an exercise.
 * It lasts until the next full attempt.
 * keep: stay at the current weight (declines a step up, or a lighter session).
 * set: use these numbers instead.
 */
export type Adjustment = { exerciseId: ExerciseId; createdAt: number; localDate: LocalDate } & (
  | { kind: 'keep' }
  | { kind: 'set'; weightKg?: number; variant?: Variant; target?: number }
);

export interface History {
  sessions: readonly Session[];
  sets: readonly LoggedSet[];
  adjustments?: readonly Adjustment[];
  plan?: Plan;
  /** Leg extension plate loads the owner has, in kg. */
  plateKg?: readonly number[];
  boxing?: readonly BoxingSession[];
}

export const adjustmentId = (a: Adjustment): string => `${a.exerciseId}_${a.createdAt}`;

/** Fixed ids, so saving the same set twice can never make a duplicate. */
export const setId = (s: Pick<LoggedSet, 'sessionId' | 'exerciseId' | 'n'>): string =>
  `${s.sessionId}_${s.exerciseId}_${s.n}`;

/** Kneeling pushups, from easiest to hardest. None of them need the toes. */
export const PUSHUP_STYLES = ['bench', 'floor', 'slow', 'close', 'pause'] as const;
export type PushupStyle = (typeof PUSHUP_STYLES)[number];

/** One set of pushups, logged whenever the owner feels like it. Apart from the workouts. */
export interface PushupSet {
  id: string;
  style: PushupStyle;
  reps: number;
  localDate: LocalDate;
  loggedAt: number;
  updatedAt: number;
}

/** One boxing workout on the bag. Apart from the lifting, like pushups. */
export interface BoxingSession {
  id: string;
  /** The length that was picked. */
  minutes: number;
  level: 1 | 2 | 3;
  seated: boolean;
  /** Rounds planned, then rounds finished. */
  rounds: number;
  done: number;
  /** Time spent punching. */
  workSeconds: number;
  painBefore: number | null;
  localDate: LocalDate;
  startedAt: number;
  updatedAt: number;
}
