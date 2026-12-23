import { PUSHUP_STYLES, type LocalDate, type PushupSet, type PushupStyle } from '../data/types';
import { addDays, weekdayOf } from './describe';
import { weekNumber } from './dates';

export interface StyleInfo { name: string; how: string }

/** All kneeling, so none of them need the toes or the plank stance. */
export const PUSHUP_STYLE: Record<PushupStyle, StyleInfo> = {
  bench: { name: 'Hands on the bench', how: 'Push the bench against a wall so it can\'t slide. Kneel facing it, hands on the edge, and lower your chest to the bench with your body straight from knees to head.' },
  floor: { name: 'Hands on the floor', how: 'Kneel on something soft with your hands on the floor, a little wider than your shoulders. Lower until your chest is just above the floor, elbows about 45° out.' },
  slow: { name: 'Slow lowering', how: 'Hands on the floor, a little wider than your shoulders. Count 3 seconds on the way down, then push up at your usual speed.' },
  close: { name: 'Hands close together', how: 'Hands on the floor under your chest, a few centimetres apart. Keep your elbows close to your sides, so your triceps do the work.' },
  pause: { name: 'Pause at the bottom', how: 'Hands on the floor, a little wider than your shoulders. Stop just above the floor, hold for a second without resting, then push up.' },
};

/** For the versions done on the floor. The bench one says how to start by itself. */
export const GETTING_DOWN = 'Start on hands and knees, then walk your hands forward until your hips are in line. Let your shins rest, or cross your ankles in the air.';

/** A best set this good means the next version is worth a try. */
export const READY_FOR_HARDER = 20;
export const FIRST_WEEK_TARGET = 30;

const byTime = (sets: readonly PushupSet[]) => [...sets].sort((a, b) => a.loggedAt - b.loggedAt || (a.id < b.id ? -1 : 1));
const sum = (sets: readonly PushupSet[]) => sets.reduce((n, s) => n + s.reps, 0);
const up5 = (n: number) => Math.ceil(n / 5) * 5;
const down5 = (n: number) => Math.floor(n / 5) * 5;

export const bestSet = (sets: readonly PushupSet[], style: PushupStyle): number =>
  Math.max(0, ...sets.filter((s) => s.style === style).map((s) => s.reps));

/** The version used last, so the next set starts there. */
export const lastStyle = (sets: readonly PushupSet[]): PushupStyle => byTime(sets).at(-1)?.style ?? 'bench';

/** The next version up, once the current one is easy. Null while it isn't, or there is none. */
export function harderStyle(sets: readonly PushupSet[], style: PushupStyle): PushupStyle | null {
  const next = PUSHUP_STYLES[PUSHUP_STYLES.indexOf(style) + 1];
  if (!next || bestSet(sets, style) < READY_FOR_HARDER) return null;
  // Already moved up, so there is nothing to suggest.
  return bestSet(sets, next) > 0 ? null : next;
}

/**
 * Each week's target, worked out from history. Reaching it lifts the next one by about a tenth,
 * or to nearly what was done if that is more. Missing it leaves it where it is: never lower.
 */
export function weekTarget(sets: readonly PushupSet[], today: LocalDate): number {
  const totals = new Map<number, number>();
  for (const s of sets) totals.set(weekNumber(s.localDate), (totals.get(weekNumber(s.localDate)) ?? 0) + s.reps);
  const now = weekNumber(today);
  let target = FIRST_WEEK_TARGET;
  for (const week of [...totals.keys()].filter((w) => w < now).sort((a, b) => a - b)) {
    const total = totals.get(week)!;
    if (total >= target) target = Math.max(up5(target * 1.1), down5(total * 0.9));
  }
  return target;
}

export const dayTotal = (sets: readonly PushupSet[], day: LocalDate): number => sum(sets.filter((s) => s.localDate === day));
export const weekTotal = (sets: readonly PushupSet[], day: LocalDate): number =>
  sum(sets.filter((s) => weekNumber(s.localDate) === weekNumber(day)));

/** The Monday of a date's week. */
export const mondayOf = (day: LocalDate): LocalDate => addDays(day, -((weekdayOf(day) + 6) % 7));

/** Totals for the last few weeks, oldest first, with each week's target. */
export function recentWeeks(sets: readonly PushupSet[], today: LocalDate, count = 8): { monday: LocalDate; total: number; target: number }[] {
  return Array.from({ length: count }, (_, i) => {
    const monday = addDays(mondayOf(today), -7 * (count - 1 - i));
    return { monday, total: weekTotal(sets, monday), target: weekTarget(sets, monday) };
  });
}

export interface Milestone {
  id: string;
  text: string;
  /** How far along, out of `goal`. */
  have: number;
  goal: number;
  /** When it was first reached. */
  reached: LocalDate | null;
}

const SET_GOALS = [10, 15, 20, 25, 30, 40, 50];
const WEEK_GOALS = [50, 100, 150, 200, 300];
const ALL_GOALS = [100, 250, 500, 1000, 2500, 5000, 10000];

/** Every milestone, with the date each was first reached, by replaying history. */
export function milestones(sets: readonly PushupSet[]): Milestone[] {
  const list: Milestone[] = [
    ...SET_GOALS.map((goal) => ({ id: `set-${goal}`, text: `${goal} in one set`, have: 0, goal, reached: null })),
    ...WEEK_GOALS.map((goal) => ({ id: `week-${goal}`, text: `${goal} in one week`, have: 0, goal, reached: null })),
    ...ALL_GOALS.map((goal) => ({ id: `all-${goal}`, text: `${goal.toLocaleString('en-GB')} all together`, have: 0, goal, reached: null })),
  ];
  const weeks = new Map<number, number>();
  let all = 0;
  let best = 0;
  let bestWeek = 0;
  for (const s of byTime(sets)) {
    const week = weekNumber(s.localDate);
    weeks.set(week, (weeks.get(week) ?? 0) + s.reps);
    all += s.reps;
    best = Math.max(best, s.reps);
    bestWeek = Math.max(bestWeek, weeks.get(week)!);
    for (const m of list) {
      m.have = m.id.startsWith('set') ? best : m.id.startsWith('week') ? bestWeek : all;
      if (!m.reached && m.have >= m.goal) m.reached = s.localDate;
    }
  }
  for (const m of list) m.have = Math.min(m.have, m.goal);
  return list;
}

/** The closest milestone not reached yet, by how much is left. */
export function nextMilestone(sets: readonly PushupSet[]): Milestone | null {
  const open = milestones(sets).filter((m) => !m.reached);
  return open.sort((a, b) => (1 - a.have / a.goal) - (1 - b.have / b.goal))[0] ?? null;
}

/** The one thing to aim for next time. */
export function nextGoal(sets: readonly PushupSet[], style: PushupStyle): string {
  const best = bestSet(sets, style);
  if (best === 0) return sets.length === 0 ? 'Log your first set' : `First set of ${PUSHUP_STYLE[style].name.toLowerCase()}`;
  return `Best set ${best}. Try for ${best + 1}`;
}

/**
 * Pushups work the same muscles as the presses in every workout, so a big day just before a
 * training day, or on top of one, gets a word of warning. It never stops anything.
 */
export function pushupNote(sets: readonly PushupSet[], today: LocalDate, trainingDays: readonly number[], trainedToday: boolean): string | null {
  const done = dayTotal(sets, today);
  if (trainedToday) return 'You pressed in your workout today, so a light set is plenty.';
  if (done >= 30 && trainingDays.includes(weekdayOf(addDays(today, 1)))) return 'Training tomorrow, so keep the rest of today light.';
  return null;
}
