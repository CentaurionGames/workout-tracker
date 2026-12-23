import type { LocalDate } from '../data/types';

const DAY_MS = 86_400_000;

/** Whole days since 1970. Uses UTC only as a calendar, so clock changes cannot shift it. */
export function dayNumber(date: LocalDate): number {
  return Math.round(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
}

export const daysBetween = (from: LocalDate, to: LocalDate): number => dayNumber(to) - dayNumber(from);

/** A new day starts at 4 in the morning, so a workout after midnight counts for the evening it belongs to. */
export const DAY_STARTS = 4;

export const isLateNight = (now = new Date()): boolean => now.getHours() < DAY_STARTS;

/** The day something done now counts for. Steps back by calendar day, not by hours, so clock changes cannot shift it. */
export function localDate(now = new Date()): LocalDate {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (isLateNight(now) ? 1 : 0), 12);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Counts weeks from Monday to Sunday. 1 January 1970 was a Thursday. */
export const weekNumber = (date: LocalDate): number => Math.floor((dayNumber(date) + 3) / 7);
