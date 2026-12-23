import type { Muscle } from '../config/exercises';
import { FOR_MUSCLE, ROUTINES, STRETCHES, type Routine, type Stretch, type StretchId } from '../config/stretches';
import type { LocalDate } from '../data/types';
import { weekNumber } from './dates';

/** One thing to hold. A stretch with two sides is two of these. */
export interface Step { stretch: Stretch; side: 1 | 2 | null }

/** Time to get into a new position, and to change sides. */
export const READY_SECONDS = 10;
export const SWITCH_SECONDS = 6;
export const readySeconds = (step: Step): number => (step.side === 2 ? SWITCH_SECONDS : READY_SECONDS);

export const stepsOf = (ids: readonly StretchId[]): Step[] => ids.flatMap((id): Step[] => {
  const stretch = STRETCHES[id];
  return stretch.sides === 2 ? [{ stretch, side: 1 }, { stretch, side: 2 }] : [{ stretch, side: null }];
});

/** To the nearest minute, getting into position included. */
export const stretchMinutes = (ids: readonly StretchId[]): number =>
  Math.max(1, Math.round(stepsOf(ids).reduce((sum, s) => sum + s.stretch.seconds + readySeconds(s), 0) / 60));

const AFTER_COUNT = 5;

/**
 * For after a workout: one for each area trained, the most-trained first, then second choices.
 * The front of the hips always gets one, as sitting and pressing both leave it tight.
 */
export function afterWorkout(setsFor: ReadonlyMap<Muscle, number>): StretchId[] {
  const areas = [...setsFor].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([m]) => m);
  const picked: StretchId[] = ['hip-flexor'];
  for (const choice of [0, 1]) {
    for (const area of areas) {
      const id = FOR_MUSCLE[area][choice];
      if (id && !picked.includes(id) && picked.length < AFTER_COUNT) picked.push(id);
    }
  }
  // Sitting first, then kneeling, then lying down, so there is only one trip to the floor.
  const place = (id: StretchId) => (STRETCHES[id].scene === 'bench' ? 0 : ['hip-flexor', 'cat-cow', 'childs-pose'].includes(id) ? 1 : 2);
  return picked.sort((a, b) => place(a) - place(b));
}

/** What an address such as "hips" or "butterfly" stands for. */
export function routineOf(id: string): Routine | null {
  const routine = ROUTINES.find((r) => r.id === id);
  if (routine) return routine;
  const one = (STRETCHES as Record<string, Stretch | undefined>)[id];
  return one ? { id: one.id, name: one.name, about: '', stretches: [one.id] } : null;
}

/** Marks look like "2026-01-05:hips", so the same routine twice in a day counts once. */
export const stretchMark = (day: LocalDate, id: string): Record<string, LocalDate> => ({ [`${day}:${id}`]: day });

export function stretchDays(marks: Readonly<Record<string, LocalDate>>, today: LocalDate): number {
  return new Set(Object.values(marks).filter((d) => weekNumber(d) === weekNumber(today))).size;
}

export const lastStretched = (marks: Readonly<Record<string, LocalDate>>, id: string): LocalDate | null =>
  Object.entries(marks).filter(([key]) => key.slice(key.indexOf(':') + 1) === id).map(([, d]) => d).sort().at(-1) ?? null;
