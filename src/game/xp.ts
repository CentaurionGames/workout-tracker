import { EXERCISES, lookup, type Exercise, type ExerciseId } from '../config/exercises';
import { catalogOf } from '../config/plan';
import type { BoxingSession, History, LoggedSet, Session } from '../data/types';
import { weekNumber } from '../logic/dates';
import { findRung, ladderFor } from '../logic/ladder';
import { exerciseState, type Entry } from '../logic/progression';
import { countsAsFinished, exercisesDone, indexOf, inOrder, type SetIndex } from '../logic/sessions';
import { isMilestone } from './secrets';

/* Worked out from history every time, never kept as a running total, so edits and sync cannot double it. */

export const XP = {
  session: 100,
  beatLastTime: 10,
  newWeight: 50,
  milestone: 150,
  fullWeek: 100,
  sessionsInFullWeek: 3,
  kgPerXp: 40,
  perBodyweightRep: 0.15,
  perBoxingMinute: 5,
  /** So one long session or a second one the same day is never worth chasing. */
  mostBoxingPerDay: 60,
} as const;

export interface SessionXp {
  sessionId: string;
  finished: boolean;
  session: number;
  lift: number;
  beatLastTime: ExerciseId[];
  newWeights: { exerciseId: ExerciseId; kg: number }[];
  milestones: { exerciseId: ExerciseId; kg: number }[];
  fullWeek: number;
  total: number;
}

const isOverreach = (set: LoggedSet, ex: Exercise): boolean =>
  set.weightKg > set.suggestedKg && set.reps < ex.lo;

/** Lifting too heavy never pays more than the suggested weight would. */
const creditedKg = (set: LoggedSet, ex: Exercise): number => (isOverreach(set, ex) ? set.suggestedKg : set.weightKg);

/** Unrounded, so a session is rounded only once. */
export function liftXp(
  sets: readonly LoggedSet[], plateKg?: readonly number[], def = (id: ExerciseId): Exercise => lookup(EXERCISES, id),
): number {
  let kg = 0;
  let bodyweightReps = 0;
  for (const set of sets) {
    const ex = def(set.exerciseId);
    const credited = creditedKg(set, ex);
    const ladder = ladderFor(ex, plateKg);
    const reps = Math.min(set.reps, ladder[findRung(ladder, credited, set.variant)]!.hi) * ex.sides;
    if (credited > 0) kg += credited * reps * ex.implements;
    else bodyweightReps += reps;
  }
  return kg / XP.kgPerXp + bodyweightReps * XP.perBodyweightRep;
}

const sumReps = (sets: readonly LoggedSet[]) => sets.reduce((sum, s) => sum + s.reps, 0);

/** More total reps than the last full attempt, with every set at least as heavy. */
function beats(now: Entry, last: Entry | undefined, plateKg?: readonly number[]): boolean {
  if (!last || now.ex.ladder === 'fixed') return false;
  const ladder = ladderFor(now.ex, plateKg);
  // Adding a set to the plan is not the same as beating last time.
  const alike = Math.min(now.ex.sets, last.ex.sets);
  const rungs = (e: Entry) => e.sets.map((s) => findRung(ladder, creditedKg(s, e.ex), s.variant));
  return Math.min(...rungs(now)) >= Math.max(...rungs(last)) && sumReps(now.sets.slice(0, alike)) > sumReps(last.sets.slice(0, alike));
}

interface Bonuses { beat: boolean; newKg?: number; milestoneKg?: number }

function bonusesFor(history: History, id: ExerciseId): Map<string, Bonuses> {
  const bySession = new Map<string, Bonuses>();
  const earned = new Set<string>();
  let heaviest = lookup(catalogOf(history.plan), id).startKg;
  let last: Entry | undefined;
  // The date only affects the next suggestion, which is not used here.
  for (const entry of exerciseState(history, id, '1970-01-01').entries) {
    const bonus: Bonuses = { beat: beats(entry, last, history.plateKg) };
    if (entry.isAttempt) {
      const lightest = Math.min(...entry.sets.map((s) => s.weightKg));
      if (lightest > heaviest && !entry.sets.some((s) => isOverreach(s, entry.ex))) {
        heaviest = lightest;
        bonus.newKg = lightest;
      }
      if (entry.earned) {
        const { kg, variant } = entry.earned;
        const key = `${kg}_${variant}`;
        if (!earned.has(key) && isMilestone(entry.ex, kg, variant)) bonus.milestoneKg = kg;
        earned.add(key);
      }
    }
    if (entry.sets.length === entry.ex.sets) last = entry;
    bySession.set(entry.sessionId, bonus);
  }
  return bySession;
}

export function xpBySession(history: History): SessionXp[] {
  const index = indexOf(history);
  const sessions = inOrder(history.sessions).filter((s) => s.status === 'finished' || s.status === 'ended');
  const ids = new Set(sessions.flatMap(exercisesDone));
  const bonuses = new Map([...ids].map((id) => [id, bonusesFor(history, id)]));
  const lastLift = new Map<ExerciseId, number>();
  const perWeek = new Map<number, number>();

  return sessions.map((session) => {
    const finished = countsAsFinished(session, index);
    const result: SessionXp = {
      sessionId: session.id, finished, session: finished ? XP.session : 0,
      lift: sessionLift(session, index, finished, lastLift, history.plateKg),
      beatLastTime: [], newWeights: [], milestones: [], fullWeek: 0, total: 0,
    };
    for (const exerciseId of exercisesDone(session)) {
      const bonus = bonuses.get(exerciseId)?.get(session.id);
      if (bonus?.beat) result.beatLastTime.push(exerciseId);
      if (bonus?.newKg !== undefined) result.newWeights.push({ exerciseId, kg: bonus.newKg });
      if (bonus?.milestoneKg !== undefined) result.milestones.push({ exerciseId, kg: bonus.milestoneKg });
    }
    if (finished) {
      const week = weekNumber(session.localDate);
      const count = (perWeek.get(week) ?? 0) + 1;
      perWeek.set(week, count);
      if (count === XP.sessionsInFullWeek) result.fullWeek = XP.fullWeek;
    }
    result.total = result.session + result.lift + result.fullWeek
      + result.beatLastTime.length * XP.beatLastTime
      + result.newWeights.length * XP.newWeight
      + result.milestones.length * XP.milestone;
    return result;
  });
}

/** An exercise skipped for pain earns what it did the last full time, so a cut-back day costs nothing. */
function sessionLift(
  session: Session, index: SetIndex, finished: boolean,
  lastLift: Map<ExerciseId, number>, plateKg?: readonly number[],
): number {
  const done = new Map(exercisesDone(session).map((id) => [id, liftXp(index.get(session, id), plateKg, (x) => index.def(session, x))]));
  let sum = [...done.values()].reduce((a, b) => a + b, 0);
  const skippedForPain = session.skipped.filter((s) => s.reason === 'pain');
  if (finished) {
    for (const skip of skippedForPain) {
      const instead = (done.get(skip.exerciseId) ?? 0) + (skip.replacedBy ? done.get(skip.replacedBy) ?? 0 : 0);
      sum += Math.max(0, (lastLift.get(skip.exerciseId) ?? 0) - instead);
    }
  }
  const cutShort = new Set(skippedForPain.map((s) => s.exerciseId));
  for (const [id, xp] of done) {
    const full = index.get(session, id).length === index.def(session, id).sets;
    if (xp > 0 && !cutShort.has(id) && (full || !lastLift.has(id))) lastLift.set(id, xp);
  }
  return Math.round(sum);
}

const sum = (all: Iterable<number>): number => [...all].reduce((a, b) => a + b, 0);

/** A little for time spent punching, seated or standing. By workout, in the order they were done. */
export function boxingXp(done: readonly BoxingSession[] = []): Map<string, number> {
  const today = new Map<string, number>();
  return new Map([...done].sort((a, b) => a.startedAt - b.startedAt).map((b) => {
    const had = today.get(b.localDate) ?? 0;
    const xp = Math.min(Math.round((b.workSeconds / 60) * XP.perBoxingMinute), XP.mostBoxingPerDay - had);
    today.set(b.localDate, had + xp);
    return [b.id, xp];
  }));
}

export const totalXp = (history: History): number =>
  sum(xpBySession(history).map((s) => s.total)) + sum(boxingXp(history.boxing).values());

/** Everything earned before a lifting session began. */
export function xpBefore(history: History, session: Session, lifting: readonly SessionXp[]): number {
  const at = lifting.findIndex((s) => s.sessionId === session.id);
  const boxed = boxingXp(history.boxing);
  return sum(lifting.slice(0, at).map((s) => s.total)) + sum((history.boxing ?? []).filter((b) => b.startedAt < session.startedAt).map((b) => boxed.get(b.id)!));
}
