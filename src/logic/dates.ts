import type { LocalDate } from '../data/types';

const DAY_MS = 86_400_000;

/** Whole days since 1970. Uses UTC only as a calendar, so clock changes cannot shift it. */
export function dayNumber(date: LocalDate): number {
  return Math.round(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
}

export const daysBetween = (from: LocalDate, to: LocalDate): number => dayNumber(to) - dayNumber(from);

/** Counts weeks from Monday to Sunday. 1 January 1970 was a Thursday. */
export const weekNumber = (date: LocalDate): number => Math.floor((dayNumber(date) + 3) / 7);
