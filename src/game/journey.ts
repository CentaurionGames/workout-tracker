import { lookup, MUSCLES, type Exercise, type ExerciseId } from '../config/exercises';
import { catalogOf } from '../config/plan';
import { DIAL_KG } from '../config/weights';
import type { History, LocalDate, LoggedSet, Session } from '../data/types';
import { daysBetween, weekNumber } from '../logic/dates';
import { addDays, weekdayOf } from '../logic/describe';
import { longTerm } from '../logic/progress';
import { exerciseState, type Entry, type ExerciseState } from '../logic/progression';
import { countsAsFinished, exercisesDone, indexOf, inOrder } from '../logic/sessions';
import { streakWeeks } from '../logic/streak';
import { levelFor } from './levels';
import { addPoints, growth, muscleLevel, noPoints, type Points } from './muscles';
import { BADGES, bossAt, CRATES, FACTS, factId, RANKS, scoutAt, type Boss, type FactLadder } from './secrets';
import { boxingXp, xpBySession } from './xp';

/* Everything earned, worked out from history like XP is. Only what has been shown is ever stored. */

export type Kind = 'boss' | 'ghost' | 'rank' | 'crate' | 'muscles' | 'fact' | 'badge' | 'scout' | 'meet-ghost';

export interface Reward { id: string; kind: Kind; sessionId: string; date: LocalDate; exerciseId?: ExerciseId; kg?: number }

export type Totals = Record<FactLadder, number>;
export const noTotals = (): Totals => ({ weight: 0, height: 0, reps: 0, rest: 0 });
const METRES_PER_REP = 0.4;

export interface Ghost { year: number; exerciseId: ExerciseId; best: number; measure: 'strength' | 'reps'; date: LocalDate; now: number; won: boolean }

export interface Journey {
  rewards: Reward[];
  totals: Totals;
  points: Points;
  xp: number;
  /** Finished sessions. */
  sessions: number;
  /** The day of the first one. */
  began: LocalDate | undefined;
  ghost: Ghost | null;
}

export const bossKey = (exerciseId: ExerciseId, boss: Boss): string => `boss:${exerciseId}:${boss.kg ?? 'next'}`;

/** Time spent resting: the gap between sets, but never more than the rest that was planned. */
function restIn(sets: readonly LoggedSet[], ex: (id: ExerciseId) => Exercise): { hours: number; full: boolean } {
  const order = [...sets].sort((a, b) => a.loggedAt - b.loggedAt || a.n - b.n);
  let seconds = 0;
  let full = order.length >= 6;
  order.slice(1).forEach((s, i) => {
    const planned = ex(order[i]!.exerciseId).restSeconds;
    const gap = (s.loggedAt - order[i]!.loggedAt) / 1000;
    seconds += Math.min(gap, planned);
    // Doing the set takes a couple of seconds a rep, and is not rest.
    if (gap - s.reps * 2 < planned) full = false;
  });
  return { hours: seconds / 3600, full };
}

export const kgLifted = (sets: readonly LoggedSet[], ex: (id: ExerciseId) => Exercise): number =>
  sets.reduce((sum, s) => sum + s.weightKg * s.reps * ex(s.exerciseId).implements * ex(s.exerciseId).sides, 0);

const GHOST_DAYS = 365;

export function journey(history: History): Journey {
  const index = indexOf(history);
  const catalog = catalogOf(history.plan);
  const sessions = inOrder(history.sessions).filter((s) => s.status !== 'active');
  const ids = [...new Set(sessions.flatMap(exercisesDone))];
  // The date only affects the next suggestion, which is not used here.
  const entriesOf = new Map(ids.map((id) => [id, exerciseState(history, id, '1970-01-01').entries]));
  const at = new Map<string, Map<ExerciseId, { entry: Entry; i: number }>>();
  for (const [id, entries] of entriesOf) {
    entries.forEach((entry, i) => {
      const here = at.get(entry.sessionId) ?? new Map();
      at.set(entry.sessionId, here.set(id, { entry, i }));
    });
  }
  const xpOf = new Map(xpBySession(history).map((x) => [x.sessionId, x]));
  const weeks = sessions.length > 0 ? streakWeeks(history, sessions.at(-1)!.localDate) : [];

  const longStreak = weeks.find((w) => w.weeks >= 12)?.week;
  const firstFreeze = weeks.find((w) => w.usedFreeze)?.week;
  let lastWeek = -1;
  let soFar = 0;

  const rewards: Reward[] = [];
  const had = new Set<string>();
  const totals = noTotals();
  const points = noPoints();
  let xp = 0;
  let finished = 0;
  let previous: Session | null = null;
  let mondays = 0;
  let lastMonday: LocalDate | null = null;
  const workouts = new Set<string>();
  const dial = new Set<number>();
  const beaten = new Map<string, number>();
  const heaviest = new Map<ExerciseId, number>();
  const tooHeavy = new Set<string>();
  const ghosts = new Map<number, Ghost>();
  const first = sessions.find((s) => countsAsFinished(s, index));

  const reach = (sessionId: string, date: LocalDate) => {
    for (const r of RANKS) {
      const id = `rank:${r.level}`;
      if (r.level <= 1 || r.level > levelFor(xp).level || had.has(id)) continue;
      had.add(id);
      rewards.push({ id, kind: 'rank', sessionId, date });
    }
  };
  // Boxing only adds XP, so it is slotted in between the lifting by time.
  const boxed = boxingXp(history.boxing);
  const bouts = [...(history.boxing ?? [])].sort((a, b) => a.startedAt - b.startedAt);
  const boxUpTo = (time: number) => {
    while (bouts.length > 0 && bouts[0]!.startedAt < time) {
      const b = bouts.shift()!;
      xp += boxed.get(b.id)!;
      reach(b.id, b.localDate);
    }
  };

  for (const session of sessions) {
    boxUpTo(session.startedAt);
    const give = (id: string, kind: Kind, more: Partial<Reward> = {}) => {
      if (had.has(id)) return;
      had.add(id);
      rewards.push({ id, kind, sessionId: session.id, date: session.localDate, ...more });
    };
    const badge = (id: string) => give(`badge:${id}`, 'badge');
    if (session.status === 'rest') { badge('wise-call'); continue; }

    const def = (id: ExerciseId) => index.def(session, id);
    const done = exercisesDone(session);
    const sets = done.flatMap((id) => index.get(session, id));
    const counts = countsAsFinished(session, index);
    const gained = xpOf.get(session.id);

    for (const [id, { entry, i }] of at.get(session.id) ?? []) {
      const entries = entriesOf.get(id)!;
      addPoints(points, entry.ex, entry.sets.length, growth(entry, entries));
      for (const s of entry.sets) if (s.weightKg === s.suggestedKg) dial.add(s.weightKg);
      const start = lookup(catalog, id).startKg;
      if (entry.isAttempt && entry.kg > (heaviest.get(id) ?? start)) {
        heaviest.set(id, entry.kg);
        if (entry.kg > 0 && entry.ex.ladder !== 'fixed') badge('click-up');
        if (scoutAt(entry.ex, entry.kg)) give(`scout:${id}:${entry.kg}`, 'scout', { exerciseId: id, kg: entry.kg });
      }
      if (entry.outcome === 'too-heavy') tooHeavy.add(`${id}:${Math.max(...entry.sets.map((s) => s.weightKg))}`);
      if (!entry.earned) continue;
      if (tooHeavy.has(`${id}:${entry.kg}`) && entry.kg > 0) badge('round-trip');
      const boss = bossAt(entry.ex, entry.earned.kg, entry.earned.variant);
      if (!boss || had.has(bossKey(id, boss))) continue;
      give(bossKey(id, boss), 'boss', { exerciseId: id, kg: entry.earned.kg });
      beaten.set(boss.id, (beaten.get(boss.id) ?? 0) + 1);
      const attempts = entries.slice(0, i + 1).filter((e) => e.isAttempt && e.kg === entry.kg && e.variant === entry.variant).length;
      if (attempts >= 10) badge('long-way');
      if (attempts === 2) badge('one-hit');
    }

    totals.weight += kgLifted(sets, def);
    const reps = sets.reduce((sum, s) => sum + s.reps * def(s.exerciseId).sides, 0);
    totals.reps += reps;
    totals.height += reps * METRES_PER_REP;
    const rest = restIn(sets, (id) => lookup(catalog, id));
    totals.rest += rest.hours;
    for (const f of FACTS) if (totals[f.ladder] >= f.total) give(factId(f), 'fact');
    xp += gained?.total ?? 0;
    reach(session.id, session.localDate);
    const lowest = Math.min(...MUSCLES.map((m) => muscleLevel(points[m]).level));
    for (const level of [10, 25]) if (lowest >= level) give(`muscles:${level}`, 'muscles');

    if (!counts) continue;
    finished += 1;
    workouts.add(session.workout);
    for (const c of CRATES) if (finished >= c.sessions) give(`crate:${c.n}`, 'crate');

    if (weekdayOf(session.localDate) === 1 && session.localDate !== lastMonday) {
      mondays = lastMonday && daysBetween(lastMonday, session.localDate) === 7 ? mondays + 1 : 1;
      lastMonday = session.localDate;
    }
    badge('first-plate');
    if (gained?.fullWeek) badge('full-week');
    if (workouts.size >= 2) badge('both-sides');
    if (mondays >= 4) badge('mondays');
    if (finished >= 10) badge('ten-down');
    const wins = [...beaten.values()];
    if (wins.reduce((a, b) => a + b, 0) >= 3) badge('giant-slayer');
    if (wins.some((n) => n >= 3)) badge('the-set');
    const week = weekNumber(session.localDate);
    // This week only counts once it has had its second session.
    soFar = week === lastWeek ? soFar + 1 : 1;
    lastWeek = week;
    if (longStreak !== undefined && (longStreak < week || (longStreak === week && soFar >= 2))) badge('quarter-year');
    if (DIAL_KG.every((kg) => kg < 5 || kg > 18.5 || dial.has(kg))) badge('whole-dial');
    if (session.skipped.some((s) => s.reason === 'pain')) badge('plan-b');
    if (previous && daysBetween(previous.localDate, session.localDate) >= 14) badge('welcome-back');
    if (firstFreeze !== undefined && firstFreeze < week) badge('ice-cold');
    const full = done.every((id) => session.skipped.some((s) => s.exerciseId === id) || index.get(session, id).length === def(id).sets);
    if (full && done.every((id) => new Set(index.get(session, id).map((s) => s.reps)).size <= 1)) badge('symmetry');
    const total = String(Math.round(kgLifted(sets, def)));
    if (total.length >= 3 && total === [...total].reverse().join('')) badge('palindrome');
    if (rest.full) badge('deep-breath');
    if (BADGES.every((b) => !b.goal || had.has(`badge:${b.id}`))) badge('full-house');
    previous = session;

    if (!first) continue;
    const year = Math.floor(daysBetween(first.localDate, session.localDate) / GHOST_DAYS);
    if (year >= 1 && !ghosts.has(year)) {
      const ghost = findGhost(year, entriesOf, session.localDate);
      if (ghost) { ghosts.set(year, ghost); give(`ghost-met:${year}`, 'meet-ghost', { exerciseId: ghost.exerciseId }); }
    }
    for (const g of ghosts.values()) {
      const now = scoreIn(entriesOf.get(g.exerciseId)!, g.measure, '0000', session.localDate)?.latest;
      if (now !== undefined && !g.won) g.now = now;
      if (g.won || g.now < g.best) continue;
      g.won = true;
      give(`ghost:${g.year}`, 'ghost', { exerciseId: g.exerciseId });
    }
  }
  boxUpTo(Infinity);
  return { rewards, totals, points, xp, sessions: finished, began: first?.localDate, ghost: [...ghosts.values()].at(-1) ?? null };
}

function scoreIn(entries: readonly Entry[], measure: Ghost['measure'], from: LocalDate, to: LocalDate) {
  const long = longTerm(entries);
  if (long.measure !== measure) return null;
  const values = long.points.filter((p) => p.entry.localDate >= from && p.entry.localDate <= to).map((p) => p.value);
  return values.length > 0 ? { best: Math.max(...values), latest: values.at(-1)! } : null;
}

/** The most improved exercise, against the owner's best in the same week a year or more earlier. */
function findGhost(year: number, entriesOf: ReadonlyMap<ExerciseId, Entry[]>, today: LocalDate): Ghost | null {
  const then = addDays(today, -GHOST_DAYS);
  let found: Ghost | null = null;
  for (const [exerciseId, entries] of entriesOf) {
    if (entries.length === 0 || entries[0]!.ex.ladder === 'fixed') continue;
    const { measure } = longTerm(entries);
    const now = scoreIn(entries, measure, '0000', today);
    const before = scoreIn(entries, measure, addDays(then, -7), addDays(then, 7)) ?? scoreIn(entries, measure, '0000', addDays(then, 7));
    if (!now || !before) continue;
    if (!found || now.latest / before.best > found.now / found.best) {
      found = { year, exerciseId, measure, best: before.best, now: now.latest, date: then, won: false };
    }
  }
  return found;
}

/* ---------- The boss on an exercise right now ---------- */

export interface BossFight {
  boss: Boss;
  key: string;
  /** 1 when fresh, 0.1 when staggered. Never refills. */
  health: number;
  staggered: boolean;
  beaten: boolean;
  /** The same face has been beaten on another exercise. */
  rematch: boolean;
}

export function bossFight(state: ExerciseState, beatenKeys: ReadonlySet<string>): BossFight | null {
  if (!state.next) return null;
  const boss = bossAt(state.ex, state.next.kg, state.next.variant);
  if (!boss) return null;
  const key = bossKey(state.exerciseId, boss);
  const here = state.entries.filter((e) => e.isAttempt && e.kg === state.kg && e.variant === state.variant);
  const staggered = here.some((e) => e.outcome === 'top');
  const damage = Math.max(0, ...here.map((e) => {
    const { lo } = e.ex;
    const total = e.sets.reduce((sum, s) => sum + s.reps, 0);
    return (total - lo * e.sets.length) / Math.max(1, (state.top - lo) * e.sets.length);
  }));
  const beaten = beatenKeys.has(key);
  return {
    boss, key, staggered, beaten, health: beaten ? 0 : staggered ? 0.1 : Math.max(0.1, 1 - damage),
    rematch: boss.kg !== undefined && [...beatenKeys].some((k) => k !== key && k.startsWith('boss:') && k.endsWith(`:${boss.kg}`)),
  };
}
