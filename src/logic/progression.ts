import { lookup, type Exercise, type ExerciseId } from '../config/exercises';
import { catalogOf } from '../config/plan';
import type { Adjustment, History, LocalDate, LoggedSet } from '../data/types';
import { daysBetween } from './dates';
import { findRung, ladderFor, type Rung } from './ladder';
import { exercisesDone, indexOf, inOrder } from './sessions';

/*
 * Works out each exercise's state by replaying its history in order. Nothing here is stored,
 * so editing or deleting an old set corrects everything after it.
 */

export type Reason =
  | 'first-time' // never done
  | 'build' // same weight, working up the reps
  | 'confirm' // top of the range once, do it again
  | 'step-up' // ready for the next rung
  | 'too-heavy' // the last attempt was below the range
  | 'lighter-session' // three misses, one easier session
  | 'time-off'
  | 'owner' // the owner's own choice
  | 'hold'; // nothing harder to move to

export interface Suggestion {
  kg: number;
  variant: Rung['variant'];
  target: number;
  reason: Reason;
  /** Set for time off. */
  daysOff?: number;
  /** Set on a step up of 15% or more. */
  bigJumpPercent?: number;
}

export type Outcome = 'too-heavy' | 'top' | 'hit' | 'missed' | 'lighter-session' | 'unfinished';

export interface Entry {
  sessionId: string;
  localDate: LocalDate;
  sets: LoggedSet[];
  /** The exercise as it was planned that day. */
  ex: Exercise;
  suggestion: Suggestion;
  outcome: Outcome;
  /** The weight this entry was judged at. */
  kg: number;
  variant: Rung['variant'];
  /** Every planned set was logged, and it was not a planned lighter session. */
  isAttempt: boolean;
  /** Set when this attempt earned the next rung. */
  earned?: { kg: number; variant: Rung['variant'] };
}

export interface ExerciseState {
  exerciseId: ExerciseId;
  /** The exercise as it is now. */
  ex: Exercise;
  /** Current weight and variation. */
  kg: number;
  variant: Rung['variant'];
  /** Reps wanted on every set at the current weight. */
  target: number;
  /** Reps needed on every set, twice in a row, to move up. */
  top: number;
  topsInRow: number;
  missesInRow: number;
  /** What comes after the current weight, if anything. */
  next: { kg: number; variant: Rung['variant'] } | null;
  suggestion: Suggestion;
  entries: Entry[];
  /** Attempts since the current weight began, oldest first. */
  run: Entry[];
}

const BIG_JUMP = 0.15;
const MISSES_BEFORE_LIGHTER = 3;
const EXTRA_REPS_AFTER_TOO_HEAVY = 2;

const stepsForTimeOff = (days: number): number => (days >= 28 ? 2 : days >= 14 ? 1 : 0);

class Replay {
  private ladder: Rung[];
  private at: number;
  private target: number;
  private tops = 0;
  private misses = 0;
  /** Set only until the next attempt, to explain the lighter weight. */
  private steppedDown = false;
  /** Rungs that were too heavy. They need extra reps on the rung below before they return. */
  private readonly tooHeavy = new Set<number>();
  private lastDone: LocalDate | null = null;
  /** Kept until a full attempt, so one unfinished easy day does not cancel the easier return. */
  private timeOff = { steps: 0, days: 0 };
  private choice: Adjustment | null = null;
  /** Time off already known about when the choice was made. */
  private choiceSteps = 0;
  readonly entries: Entry[] = [];
  private run: Entry[] = [];

  constructor(private ex: Exercise, private readonly plateKg?: readonly number[]) {
    this.ladder = ladderFor(ex, plateKg);
    this.at = findRung(this.ladder, ex.startKg);
    this.target = ex.lo;
  }

  private rung(i = this.at): Rung { return this.ladder[i]!; }

  private top(i = this.at): number { 
    return this.rung(i).hi + (this.tooHeavy.has(i + 1) ? EXTRA_REPS_AFTER_TOO_HEAVY : 0);
  }

  /** Moves to a new number of sets or rep range from here on, keeping the weight. */
  follow(ex: Exercise): void {
    const { sets, lo, hi } = this.ex;
    this.ex = ex;
    if (ex.lo === lo && ex.hi === hi && ex.sets === sets) return;
    this.ladder = ladderFor(ex, this.plateKg);
    this.run = []; // Totals before and after cannot be compared.
    if (ex.lo === lo && ex.hi === hi) return;
    this.tops = 0;
    this.misses = 0;
    this.target = this.entries.some((e) => e.isAttempt) ? Math.min(this.top(), Math.max(ex.lo, this.target)) : ex.lo;
  }

  choose(choice: Adjustment): void {
    this.noteTimeOff(choice.localDate);
    this.choice = choice;
    this.choiceSteps = this.timeOff.steps;
  }

  private noteTimeOff(today: LocalDate): void {
    if (!this.lastDone || this.ex.ladder === 'fixed') return;
    const days = daysBetween(this.lastDone, today);
    const steps = stepsForTimeOff(days);
    if (steps > this.timeOff.steps) this.timeOff = { steps, days };
  }

  private suggestAt(today: LocalDate): { index: number; suggestion: Suggestion } {
    const make = (index: number, target: number, reason: Reason, extra: Partial<Suggestion> = {}) => {
      const { kg, variant } = this.rung(index);
      return { index, suggestion: { kg, variant, target, reason, ...extra } };
    };
    const hasNext = this.at + 1 < this.ladder.length;
    this.noteTimeOff(today);
    // A choice made before a long break does not cancel the easier return.
    const choice = this.choiceSteps >= this.timeOff.steps ? this.choice : null;

    if (choice?.kind === 'set') {
      const { weightKg, variant, target } = choice;
      const index = weightKg === undefined && variant === undefined
        ? this.at
        : findRung(this.ladder, weightKg ?? this.rung().kg, variant);
      const wanted = target ?? (index === this.at ? this.target : this.rung(index).lo);
      return make(index, Math.min(this.top(index), Math.max(this.rung(index).lo, wanted)), 'owner');
    }
    if (choice?.kind === 'keep') return make(this.at, this.target, 'owner');
    if (this.ex.ladder === 'fixed') return make(this.at, this.ex.hi, 'hold');
    if (this.timeOff.steps > 0) {
      const index = Math.max(0, this.at - this.timeOff.steps);
      return make(index, this.rung(index).lo, 'time-off', { daysOff: this.timeOff.days });
    }
    if (this.misses >= MISSES_BEFORE_LIGHTER && this.at > 0) {
      return make(this.at - 1, this.target, 'lighter-session');
    }
    if (this.tops >= 2 && hasNext) {
      const from = this.rung().kg;
      const rise = from > 0 ? (this.rung(this.at + 1).kg - from) / from : 0;
      return make(this.at + 1, this.rung(this.at + 1).lo, 'step-up',
        rise >= BIG_JUMP ? { bigJumpPercent: Math.round(rise * 100) } : {});
    }
    if (this.entries.length === 0) return make(this.at, this.target, 'first-time');
    if (this.steppedDown) return make(this.at, this.target, 'too-heavy');
    if (this.tops >= 2) return make(this.at, this.target, 'hold');
    return make(this.at, this.target, this.tops === 1 ? 'confirm' : 'build');
  }

  private moveTo(index: number): void {
    if (index === this.at) return;
    this.at = index;
    this.target = this.rung().lo;
    this.tops = 0;
    this.misses = 0;
    this.run = [];
  }

  log(sessionId: string, localDate: LocalDate, sets: LoggedSet[]): void {
    if (sets.length === 0) return;
    const { index: suggestedIndex, suggestion } = this.suggestAt(localDate);
    const rungs = sets.map((s) => findRung(this.ladder, s.weightKg, s.variant));
    const judged = mostUsed(rungs);
    const entry: Entry = {
      sessionId, localDate, sets, ex: this.ex, suggestion, outcome: 'unfinished',
      kg: this.rung(judged).kg, variant: this.rung(judged).variant, isAttempt: false,
    };
    this.lastDone = localDate;
    this.entries.push(entry);
    if (sets.length < this.ex.sets) return;

    const hadTimeOff = this.timeOff.steps > 0;
    this.choice = null;
    this.choiceSteps = 0;
    this.timeOff = { steps: 0, days: 0 };
    this.steppedDown = false;

    if (suggestion.reason === 'lighter-session' && judged === suggestedIndex) {
      entry.outcome = 'lighter-session';
      this.misses = 0;
      return;
    }
    entry.isAttempt = true;
    if (this.ex.ladder === 'fixed') {
      entry.outcome = sets.every((s) => s.reps >= this.ex.hi) ? 'top' : 'missed';
      this.run.push(entry);
      return;
    }

    // Whatever was lifted becomes the current weight.
    const before = this.at;
    this.moveTo(judged);
    if (judged === suggestedIndex && (suggestion.reason === 'owner' || hadTimeOff)) this.target = suggestion.target;
    else if (hadTimeOff && judged === before) this.target = this.rung().lo;
    if (hadTimeOff) this.misses = 0;
    this.run.push(entry);
    this.judge(entry, sets, rungs);
  }

  private judge(entry: Entry, sets: LoggedSet[], rungs: number[]): void {
    const { lo } = this.rung();
    const top = this.top();

    // 1. Too heavy. The first set is judged at its own weight, as the rest may have been lightened.
    const firstTooHeavy = sets[0]!.reps < lo;
    const belowRange = sets.filter((s, i) => rungs[i] === this.at && s.reps < lo).length;
    if (firstTooHeavy || belowRange >= 2) {
      entry.outcome = 'too-heavy';
      const heavy = firstTooHeavy ? rungs[0]! : this.at;
      if (heavy > 0) {
        this.tooHeavy.add(heavy);
        this.moveTo(heavy - 1);
      }
      this.target = this.rung().lo;
      this.tops = 0;
      this.misses = 0;
      this.steppedDown = true;
      return;
    }
    this.tooHeavy.delete(this.at); // The weight that was once too heavy has now been managed.

    // Sets done heavier than the judged weight are at least this good. Lighter ones cannot meet the target.
    const reps = sets.map((s, i) => {
      if (rungs[i]! > this.at) return Math.max(s.reps, lo);
      if (rungs[i]! < this.at) return Math.min(s.reps, this.target - 1);
      return s.reps;
    });
    const lowest = Math.min(...reps);

    if (lowest >= top) { // 2. Top of the range.
      entry.outcome = 'top';
      this.tops += 1;
      this.misses = 0;
      this.target = top;
      const next = this.ladder[this.at + 1];
      if (this.tops >= 2 && next) entry.earned = { kg: next.kg, variant: next.variant };
      return;
    }
    this.tops = 0;
    if (lowest >= this.target) { // 3. Target hit.
      entry.outcome = 'hit';
      this.misses = 0;
      this.target = Math.min(lowest + 1, top);
      return;
    }
    entry.outcome = 'missed'; // 4. Target missed.
    this.misses += 1;
  }

  state(today: LocalDate): ExerciseState {
    const next = this.ladder[this.at + 1];
    const { kg, variant } = this.rung();
    return {
      exerciseId: this.ex.id, ex: this.ex, kg, variant,
      target: this.target, top: this.top(), topsInRow: this.tops, missesInRow: this.misses,
      next: next ? { kg: next.kg, variant: next.variant } : null,
      suggestion: this.suggestAt(today).suggestion,
      entries: this.entries, run: this.run,
    };
  }
}

/** The rung used for most sets. A tie goes to the easier one. */
function mostUsed(rungs: number[]): number {
  const count = (r: number) => rungs.filter((x) => x === r).length;
  return rungs.reduce((best, r) =>
    count(r) > count(best) || (count(r) === count(best) && r < best) ? r : best);
}

/** A workout still under way is left out, so its suggestions do not change halfway through. */
export function exerciseState(history: History, exerciseId: ExerciseId, today: LocalDate): ExerciseState {
  const index = indexOf(history);
  const now = lookup(catalogOf(history.plan), exerciseId);
  const replay = new Replay(now, history.plateKg);
  const choices = (history.adjustments ?? [])
    .filter((a) => a.exerciseId === exerciseId)
    .sort((a, b) => a.createdAt - b.createdAt);
  let used = 0;
  for (const session of inOrder(history.sessions)) {
    if (session.status === 'active' || !exercisesDone(session).includes(exerciseId)) continue;
    while (used < choices.length && choices[used]!.createdAt <= session.startedAt) replay.choose(choices[used++]!);
    const sets = index.get(session, exerciseId);
    if (sets.length === 0) continue;
    replay.follow(index.def(session, exerciseId));
    replay.log(session.id, session.localDate, sets);
  }
  while (used < choices.length) replay.choose(choices[used++]!);
  replay.follow(now);
  return replay.state(today);
}
