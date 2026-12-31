import { COMBOS, COOL_DOWN, REMINDERS, WARM_UP, type Combo } from '../config/boxing';
import type { BoxingSession, LocalDate } from '../data/types';
import { weekNumber } from './dates';

export const LENGTHS = [10, 15, 20, 30] as const;
export type Level = 1 | 2 | 3;
export const LEVELS: Record<Level, { name: string; about: string; work: number; rest: number }> = {
  1: { name: 'First rounds', about: '1 minute on, 1 minute off. Straight punches.', work: 60, rest: 60 },
  2: { name: 'Finding a rhythm', about: '90 seconds on, 1 minute off. Hooks join in.', work: 90, rest: 60 },
  3: { name: 'Full rounds', about: '2 minutes on, 1 minute off. Every punch.', work: 120, rest: 60 },
};

export interface BoxingChoice {
  minutes: number;
  level: Level;
  /** On the bench, for days when standing costs too much. */
  seated: boolean;
  stance: 'orthodox' | 'southpaw';
  /** Each sound has its own switch. The voice calls the punches. */
  voice: boolean;
  bell: boolean;
  /** A clap with ten seconds to go. */
  clapper: boolean;
  /** Counting down to a round, and when the punches change. */
  beeps: boolean;
  /** Seconds to get the gloves on before it starts by itself. */
  gloves: number;
}
export const DEFAULT_BOXING: BoxingChoice = { minutes: 10, level: 1, seated: false, stance: 'orthodox', voice: false, bell: true, clapper: true, beeps: true, gloves: 90 };
export const GLOVE_TIMES = [30, 60, 90, 120, 180] as const;

export interface Part {
  kind: 'gloves' | 'warm-up' | 'round' | 'rest' | 'cool-down';
  seconds: number;
  name: string;
  cue: string;
  /** A second line, for rounds. */
  reminder?: string;
  combo?: Combo;
  /** From 1. Two parts can share a round. */
  round?: number;
  /** The first and last part of a round, where the bell goes. */
  opens?: boolean;
  closes?: boolean;
}

const COOL = 60;
const warmUpFor = (minutes: number) => (minutes <= 10 ? 120 : 180);
/** How many rounds fit. The warm-up and cool-down stretch to fill what is left. */
export function roundsFor(minutes: number, level: Level): number {
  const { work, rest } = LEVELS[level];
  return Math.max(2, Math.round((minutes * 60 - warmUpFor(minutes) - COOL + rest) / (work + rest)));
}

/** The combos for each round: the basics first, then a different handful each time, easiest first. */
function pick(count: number, level: Level, seated: boolean, turn: number): Combo[] {
  const open = COMBOS.filter((c) => c.level <= level && !(seated && c.standing));
  const basics = open.slice(0, 2);
  const fresh = open.slice(2);
  // Later levels lean on what is new to them, with some of the older ones kept in.
  const main = [...fresh.filter((c) => c.level === level), ...fresh.filter((c) => c.level < level)];
  const start = level === 1 ? turn : turn * 2;
  const some = Array.from({ length: Math.min(count - 1, main.length) }, (_, i) => main[(start + i) % main.length]!);
  const order = [basics[level === 1 ? 0 : 1]!, ...some.sort((a, b) => COMBOS.indexOf(a) - COMBOS.indexOf(b))];
  return Array.from({ length: count }, (_, i) => order[i % order.length]!);
}

/** Everything that happens, in order. The same choices and turn always give the same workout. */
export function buildBoxing({ minutes, level, seated, gloves }: Pick<BoxingChoice, 'minutes' | 'level' | 'seated' | 'gloves'>, turn = 0): Part[] {
  const { work, rest } = LEVELS[level];
  const rounds = roundsFor(minutes, level);
  const halves = level === 1 ? 1 : 2;
  const reminders = REMINDERS.filter((x) => !(seated && x.includes('feet')));
  const combos = pick(rounds * halves, level, seated, turn);
  const used = warmUpFor(minutes) + COOL + rounds * work + (rounds - 1) * rest;
  const spare = Math.max(0, minutes * 60 - used);
  const warm = warmUpFor(minutes) + Math.floor(spare / 2);
  const cool = COOL + Math.ceil(spare / 2);
  const split = (kind: Part['kind'], all: readonly { name: string; cue: string }[], total: number): Part[] =>
    all.map((x, i) => ({ ...x, kind, seconds: Math.floor(total / all.length) + (i < total % all.length ? 1 : 0) }));

  const parts: Part[] = [];
  if (gloves > 0) parts.push({ kind: 'gloves', seconds: gloves, name: 'Gloves on', cue: 'It starts by itself.' });
  parts.push(...split('warm-up', WARM_UP.map((w) => ({ ...w })), warm));
  for (let r = 1; r <= rounds; r++) {
    parts.push({ kind: 'rest', seconds: r === 1 ? 10 : rest, name: r === 1 ? 'Get ready' : 'Rest', cue: r === 1 ? 'Step up to the bag. Hands to your cheeks.' : 'Arms down. Slow breaths.', round: r });
    for (let h = 0; h < halves; h++) {
      const combo = combos[(r - 1) * halves + h]!;
      parts.push({
        kind: 'round', seconds: work / halves, name: `Round ${r}`, cue: combo.cue, combo, round: r,
        reminder: reminders[(r + turn) % reminders.length]!,
        ...(h === 0 ? { opens: true } : {}), ...(h === halves - 1 ? { closes: true } : {}),
      });
    }
  }
  // The ten seconds to get ready come out of the cool-down.
  parts.push(...split('cool-down', COOL_DOWN, Math.max(45, cool - 10)));
  return parts;
}

export const lengthOf = (parts: readonly Part[]): number => parts.reduce((s, p) => s + p.seconds, 0);

/** Where a workout has got to after so many milliseconds. Null once it is over. */
export function partAt(parts: readonly Part[], ms: number): { index: number; into: number; left: number } | null {
  let from = 0;
  for (const [index, p] of parts.entries()) {
    const long = p.seconds * 1000;
    if (ms < from + long) return { index, into: Math.max(0, ms - from), left: from + long - ms };
    from += long;
  }
  return null;
}
export const startOf = (parts: readonly Part[], index: number): number => lengthOf(parts.slice(0, index)) * 1000;

/** Milliseconds for each punch, and from one call to the next. Slower at the start. */
export const beatOf = (level: Level): number => ({ 1: 620, 2: 520, 3: 440 })[level];
export const callEvery = (combo: Combo, level: Level): number => combo.hits.length * beatOf(level) + ({ 1: 2900, 2: 2300, 3: 1900 })[level];

/** Rounds finished at or above a level before the next one is suggested. Never locked. */
const READY = 24;
export function suggestedLevel(done: readonly BoxingSession[]): Level {
  const at = (level: Level) => done.filter((b) => b.level >= level).reduce((n, b) => n + b.done, 0);
  return at(2) >= READY ? 3 : at(1) >= READY ? 2 : 1;
}

/** Days of boxing to aim for each week. */
export const BOXING_DAYS = 2;

export interface BoxingTotals { sessions: number; rounds: number; minutes: number; week: number; daysThisWeek: number; longest: number }
export function boxingTotals(done: readonly BoxingSession[], today: LocalDate): BoxingTotals {
  const thisWeek = done.filter((b) => weekNumber(b.localDate) === weekNumber(today));
  return {
    sessions: done.length, rounds: done.reduce((n, b) => n + b.done, 0),
    minutes: Math.round(done.reduce((n, b) => n + b.workSeconds, 0) / 60),
    week: thisWeek.reduce((n, b) => n + b.done, 0), daysThisWeek: new Set(thisWeek.map((b) => b.localDate)).size,
    longest: Math.max(0, ...done.map((b) => b.done)),
  };
}

const ROUND_GOALS = [1, 10, 25, 50, 100, 250, 500, 1000] as const;
export interface BoxingGoal { goal: number; reached: LocalDate | null }
/** When each total was reached. */
export function boxingGoals(done: readonly BoxingSession[]): BoxingGoal[] {
  const sorted = [...done].sort((a, b) => a.startedAt - b.startedAt);
  return ROUND_GOALS.map((goal) => {
    let sum = 0;
    return { goal, reached: sorted.find((b) => (sum += b.done) >= goal)?.localDate ?? null };
  });
}
