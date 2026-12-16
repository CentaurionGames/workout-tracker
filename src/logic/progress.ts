import { EXERCISES } from '../config/exercises';
import type { History, LocalDate } from '../data/types';
import { addDays, weekdayOf, weightText } from './describe';
import { weekNumber } from './dates';
import type { Entry, ExerciseState } from './progression';
import { readyEstimate, statusOf, type Status } from './ready';
import { countsAsFinished, SetIndex } from './sessions';

/** A common estimate of the most that could be lifted once. */
export const strengthEstimate = (kg: number, reps: number): number => kg * (1 + reps / 30);

const nextText = (state: ExerciseState): string => {
  const ex = EXERCISES[state.exerciseId];
  return state.next && state.next.kg !== state.kg ? weightText(ex, state.next.kg) : 'a harder version';
};

export function headline(state: ExerciseState): string {
  const text: Record<Status, string> = {
    'not-started': 'Not started yet', building: 'Building', 'nearly-ready': `Nearly ready for ${nextText(state)}`,
    'once-more': 'Once more to confirm', ready: `Ready for ${nextText(state)}`, holding: 'Holding steady',
    'lighter-next': 'Lighter session next',
  };
  return text[statusOf(state)];
}

export function estimateText(state: ExerciseState): string {
  const status = statusOf(state);
  if (status === 'not-started') return 'Your first session will show up here.';
  if (EXERCISES[state.exerciseId].ladder === 'fixed') return 'This one stays at 10, slow and controlled.';
  if (status === 'ready') return 'You earned it. Step up when you next do this one.';
  if (!state.next) return "You're at the top of the ladder.";
  const e = readyEstimate(state);
  if (e.kind === 'not-enough') return 'Not enough sessions to estimate yet';
  if (e.kind === 'steady') return 'Holding steady';
  return `About ${e.sessionsLeft} more ${e.sessionsLeft === 1 ? 'session' : 'sessions'} at your recent pace`;
}

const STATUS_ORDER: Status[] = ['ready', 'once-more', 'nearly-ready', 'building', 'lighter-next', 'holding', 'not-started'];
export const byStatus = (a: ExerciseState, b: ExerciseState): number =>
  STATUS_ORDER.indexOf(statusOf(a)) - STATUS_ORDER.indexOf(statusOf(b));

/** One value per session that still means something when the weight changes. */
export function longTerm(entries: readonly Entry[]): { measure: 'strength' | 'reps'; points: { entry: Entry; value: number }[] } {
  const weighted = entries.filter((e) => e.sets.some((s) => s.weightKg > 0));
  if (weighted.length === 0) {
    return { measure: 'reps', points: entries.map((entry) => ({ entry, value: Math.max(...entry.sets.map((s) => s.reps)) })) };
  }
  return {
    measure: 'strength',
    points: weighted.map((entry) => ({ entry, value: Math.max(...entry.sets.map((s) => strengthEstimate(s.weightKg, s.reps))) })),
  };
}

export interface Best { label: string; value: string; date: LocalDate }

export function personalBests(state: ExerciseState): Best[] {
  const ex = EXERCISES[state.exerciseId];
  const sets = state.entries.flatMap((e) => e.sets).filter((s) => s.reps > 0);
  if (sets.length === 0 || ex.ladder === 'fixed') return [];
  const bests: Best[] = [];
  // The first time counts, so later ties do not replace it.
  const top = (score: (s: (typeof sets)[number]) => number, from = sets) => from.reduce((a, b) => (score(b) > score(a) ? b : a));
  const heaviest = top((s) => s.weightKg);
  if (heaviest.weightKg > 0) {
    bests.push({ label: 'Heaviest weight', value: `${heaviest.weightKg} kg × ${heaviest.reps}`, date: heaviest.localDate });
    const strongest = top((s) => strengthEstimate(s.weightKg, s.reps));
    bests.push({
      label: 'Best strength estimate', date: strongest.localDate,
      value: `${strengthEstimate(strongest.weightKg, strongest.reps).toFixed(1)} kg`,
    });
  }
  for (const kg of [...new Set(sets.map((s) => s.weightKg))].sort((a, b) => b - a)) {
    const best = top((s) => s.reps, sets.filter((s) => s.weightKg === kg));
    bests.push({ label: `Most reps at ${weightText(ex, kg)}`, value: `${best.reps}`, date: best.localDate });
  }
  return bests;
}

/** Finished sessions in each of the last few weeks, oldest first. */
export function sessionsPerWeek(history: History, today: LocalDate, weeks = 8): { monday: LocalDate; count: number }[] {
  const index = new SetIndex(history.sets);
  const counts = new Map<number, number>();
  for (const s of history.sessions) {
    if (countsAsFinished(s, index)) counts.set(weekNumber(s.localDate), (counts.get(weekNumber(s.localDate)) ?? 0) + 1);
  }
  const monday = addDays(today, -((weekdayOf(today) + 6) % 7));
  return Array.from({ length: weeks }, (_, i) => addDays(monday, (i - weeks + 1) * 7))
    .map((m) => ({ monday: m, count: counts.get(weekNumber(m)) ?? 0 }));
}
