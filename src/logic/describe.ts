import type { Exercise, Variant } from '../config/exercises';
import { DEFAULT_PLAN } from '../config/plan';
import { DIAL_KG, platesFor } from '../config/weights';
import { dayNumber } from './dates';
import type { ExerciseState, Suggestion } from './progression';
import type { LocalDate } from '../data/types';

export const VARIANT_CUE: Record<Variant, string> = {
  standard: '',
  'slow-lower': 'Lower for 3 seconds on every rep.',
  further: 'Roll slightly further, only as far as your lower back stays flat.',
};

export const weightText = (ex: Exercise, kg: number): string =>
  kg === 0 ? (ex.ladder === 'plates' ? 'no added weight' : 'bodyweight') : `${kg} kg`;

/** "11.5 kg, 3 × 9" or "Bodyweight, 3 × 15 each side". */
export function planText(ex: Exercise, s: Pick<Suggestion, 'kg' | 'target'>): string {
  const reps = `${ex.sets} × ${s.target}`;
  return s.kg > 0 ? `${s.kg} kg, ${reps}` : `${ex.ladder === 'plates' ? 'No plates' : 'Bodyweight'}, ${reps}${ex.sides === 2 ? ' each side' : ''}`;
}

/** "a 10 and a 5" for 15 kg. Empty for a single plate, or when the plates can't make it. */
export function platesText(kg: number): string {
  const plates = platesFor(kg) ?? [];
  if (plates.length < 2) return '';
  return [...new Set(plates)].map((p) => (plates.filter((x) => x === p).length === 2 ? `two ${p}s` : `a ${p}`)).join(' and ');
}

export function unitText(ex: Exercise, kg: number): string {
  if (kg === 0) return 'weight only';
  if (ex.ladder === 'fixed') return ex.id === 'med-ball-twist' ? 'kg ball' : 'kg';
  if (ex.ladder === 'plates') { const plates = platesText(kg); return `kg on${plates && `, ${plates}`}`; }
  if (ex.id === 'glute-bridge') return 'kg, across your hips';
  return ex.implements === 1 ? 'kg, one dumbbell' : 'kg each';
}

/** Why today's numbers are what they are. Empty when there is nothing to explain. */
export function reasonText(state: ExerciseState): string {
  const { ex, suggestion: s } = state;
  const current = weightText(ex, state.kg);
  const next = state.next && (state.next.variant === state.variant || state.next.kg !== state.kg)
    ? weightText(ex, state.next.kg) : 'a harder version';
  switch (s.reason) {
    case 'first-time': return 'A starting point. Change it if it feels wrong.';
    case 'confirm': return state.next ? `${state.top} reps once more, then ${next}.` : '';
    case 'step-up':
      if (s.variant !== state.variant) return 'You earned a harder version.';
      return `Step up from ${current}.` + (s.bigJumpPercent ? ` It's ${s.bigJumpPercent}% heavier, so expect fewer reps.` : '');
    case 'too-heavy':
      return state.next && state.top > ex.hi ? `A step lighter. Build to ${state.top} reps before ${next} returns.` : 'A step lighter for now.';
    case 'lighter-session': return `One lighter session, then back to ${current}.`;
    case 'time-off': return `It's been ${s.daysOff} days, so this is an easier return.`;
    case 'hold': return ex.ladder === 'fixed' ? `Hold at ${ex.hi}, slow and controlled.` : 'Top of the ladder. Keep it strong.';
    case 'build': case 'owner': return '';
  }
}

/** A rough length, to the nearest 5 minutes: the warm-up, then each set with its rest. */
export function minutesFor(exercises: readonly Exercise[]): number {
  const seconds = exercises.reduce((sum, ex) => sum + ex.sets * ((ex.sides === 2 ? 112 : 75) + ex.restSeconds), 0);
  return Math.round((5 + seconds / 60) / 5) * 5;
}

/** The closest dial setting to half of a weight. */
export const warmUpKg = (kg: number): number =>
  DIAL_KG.reduce((best, w) => (Math.abs(w - kg / 2) < Math.abs(best - kg / 2) ? w : best));

const asUtc = (d: LocalDate) => new Date(`${d}T00:00:00Z`);
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const weekdayOf = (d: LocalDate): number => asUtc(d).getUTCDay();
export const weekdayName = (d: LocalDate): string => WEEKDAYS[weekdayOf(d)]!;
export const longDate = (d: LocalDate): string =>
  `${weekdayName(d)} ${asUtc(d).getUTCDate()} ${asUtc(d).toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' })}`;

export const plural = (n: number, one: string): string => `${n.toLocaleString('en-GB')} ${one}${n === 1 ? '' : 's'}`;

/** "18 Jan", with the year when it is not this one. */
export const shortDate = (d: LocalDate, today?: LocalDate): string =>
  `${asUtc(d).getUTCDate()} ${asUtc(d).toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' })}`
  + (today && today.slice(0, 4) !== d.slice(0, 4) ? ` ${d.slice(0, 4)}` : '');
export const monthName = (d: LocalDate): string =>
  asUtc(d).toLocaleString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export const addDays = (d: LocalDate, n: number): LocalDate =>
  new Date((dayNumber(d) + n) * 86_400_000).toISOString().slice(0, 10);

/** The next training day after a date. */
export function nextPlannedDay(after: LocalDate, days: readonly number[] = DEFAULT_PLAN.days): LocalDate {
  if (days.length === 0) return addDays(after, 1);
  let d = addDays(after, 1);
  while (!days.includes(weekdayOf(d))) d = addDays(d, 1);
  return d;
}

/** The weight to pick up, such as "Two dumbbells at 11.5 kg" or "No weight". */
export function gearText(ex: Exercise, kg: number): string {
  if (kg === 0) return ex.ladder === 'plates' ? 'No added weight' : 'No weight';
  if (ex.ladder === 'plates') return `${kg} kg of plates${platesText(kg) && `, ${platesText(kg)}`}`;
  if (ex.ladder === 'fixed') return ex.id === 'med-ball-twist' ? `The ${kg} kg ball` : `${kg} kg`;
  if (ex.implements === 2) return `Two dumbbells at ${kg} kg`;
  return ex.id === 'glute-bridge' ? `One dumbbell at ${kg} kg, across your hips` : `One dumbbell at ${kg} kg`;
}
