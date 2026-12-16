import type { History, LocalDate } from '../data/types';
import { weekNumber } from './dates';
import { countsAsFinished, indexOf } from './sessions';

export interface Streak {
  /** Weeks with enough sessions, not broken. */
  weeks: number;
  freezes: number;
  /** Finished sessions so far this week. */
  thisWeek: number;
}

export interface StreakWeek extends Streak { week: number; usedFreeze: boolean }

const SESSIONS_PER_WEEK = 2;
const WEEKS_PER_FREEZE = 4;
const MAX_FREEZES = 2;

/** Where the streak stood at the end of each week, up to now. */
export function streakWeeks(history: History, today: LocalDate): StreakWeek[] {
  const index = indexOf(history);
  const finished = new Map<number, number>();
  const rested = new Set<number>();
  for (const s of history.sessions) {
    const week = weekNumber(s.localDate);
    if (s.status === 'rest') rested.add(week);
    else if (countsAsFinished(s, index)) finished.set(week, (finished.get(week) ?? 0) + 1);
  }
  const current = weekNumber(today);
  const all: StreakWeek[] = [];
  let weeks = 0;
  let freezes = 0;
  let towardsFreeze = 0;
  for (let w = Math.min(current, ...finished.keys()); w <= current; w++) {
    const thisWeek = finished.get(w) ?? 0;
    let usedFreeze = false;
    if (thisWeek >= SESSIONS_PER_WEEK) {
      weeks += 1;
      towardsFreeze += 1;
      if (towardsFreeze === WEEKS_PER_FREEZE) {
        towardsFreeze = 0;
        freezes = Math.min(MAX_FREEZES, freezes + 1);
      }
    } else if (w === current || weeks === 0 || rested.has(w)) {
      // Not over yet, nothing to lose, or protected by a rest day.
    } else if (freezes > 0) {
      freezes -= 1;
      usedFreeze = true;
    } else {
      weeks = 0;
    }
    all.push({ week: w, weeks, freezes, thisWeek, usedFreeze });
  }
  return all;
}

export function streak(history: History, today: LocalDate): Streak {
  const { weeks, freezes, thisWeek } = streakWeeks(history, today).at(-1)!;
  return { weeks, freezes, thisWeek };
}
