import { describe, expect, it } from 'vitest';
import { catalogOf, DEFAULT_PLAN, exercisesFor, threeDayPlan } from '../src/config/plan';
import { isOffForPain, needsMorningCheck, painPlan, painSkips, painSwap, painSwaps, skipRestForPain } from '../src/logic/pain';
import { exerciseState } from '../src/logic/progression';
import { readyEstimate, statusOf } from '../src/logic/ready';
import { countsAsFinished, finishedToday, nextWorkout, SetIndex } from '../src/logic/sessions';
import { streak } from '../src/logic/streak';
import { day, fullWorkout, Log } from './helpers';

describe('which workout is next', () => {
  it('starts with A, alternates, and waits after a missed day', () => {
    const log = new Log();
    expect(nextWorkout(log.history)).toBe('A');
    log.add(0, 'A', fullWorkout('A'));
    expect(nextWorkout(log.history)).toBe('B');
    log.add(30, 'B', fullWorkout('B'));
    expect(nextWorkout(log.history)).toBe('A');
    expect(finishedToday(log.history, day(30))).toBe(true);
    expect(finishedToday(log.history, day(31))).toBe(false);
  });
  it('repeats a workout that was not finished', () => {
    const log = new Log();
    log.add(0, 'A', { 'flat-press': { reps: [8, 8, 8] } });
    expect(nextWorkout(log.history)).toBe('A');
  });
});

describe('finished sessions', () => {
  const finished = (log: Log) => countsAsFinished(log.sessions[0]!, new SetIndex(log.sets));
  it('needs half of the sets', () => {
    const plan = { 'flat-press': { reps: [8, 8, 8] }, 'one-arm-row': { reps: [8, 8, 8] }, curl: { reps: [10] } };
    const log = new Log();
    log.add(0, 'A', plan);
    expect(finished(log)).toBe(false); // 7 of 15
    log.sets.push({ ...log.sets.at(-1)!, n: 2 });
    expect(finished(log)).toBe(true); // 8 of 15
  });
  it('a repeated save of one set counts once, and the last write wins', () => {
    const log = new Log().series('flat-press', 13.5, [[8, 8, 8]]);
    log.sets.push({ ...log.sets[0]!, reps: 9, updatedAt: log.sets[0]!.updatedAt + 1 });
    const sets = new SetIndex(log.sets).get(log.sessions[0]!, 'flat-press');
    expect(sets.map((s) => s.reps)).toEqual([9, 8, 8]);
  });
  it('stopping for pain still counts', () => {
    const log = new Log();
    const session = log.add(0, 'A', { 'flat-press': { reps: [8, 8] } });
    expect(finished(log)).toBe(false);
    session.skipped = skipRestForPain(session, new SetIndex(log.sets));
    expect(session.skipped).toHaveLength(6);
    expect(finished(log)).toBe(true);
  });
});

describe('pain check', () => {
  it.each([[0, 'full'], [3, 'full'], [4, 'reduced'], [5, 'reduced'], [6, 'rest'], [10, 'rest']])(
    'a score of %i gives %s', (score, mode) => expect(painPlan(score, []).mode).toBe(mode));
  it.each([{ painAfter: 4 }, { painNextMorning: 4 }])('carries over %o', (scores) => {
    const log = new Log();
    log.add(0, 'A', fullWorkout('A'), scores);
    expect(painPlan(0, log.sessions)).toEqual({ mode: 'reduced', because: 'last-time' });
    log.add(2, 'B', fullWorkout('B'), { painAfter: 1 });
    expect(painPlan(0, log.sessions).mode).toBe('full');
  });
  it('turns off leg and foot-load work only', () => {
    expect(painSkips(exercisesFor('A')).map((s) => s.exerciseId)).toEqual(['one-arm-row', 'glute-bridge']);
    expect(painSkips(exercisesFor('B')).map((s) => s.exerciseId)).toEqual(['side-leg-raise']);
  });
  it('offers a different seated stand-in for each leg exercise', () => {
    const three = threeDayPlan(DEFAULT_PLAN);
    const swapsFor = (id: string) => Object.fromEntries(painSwaps(three.workouts.find((w) => w.id === id)!.exercises));
    expect(swapsFor('A')).toEqual({ 'one-arm-row': 'chest-row', 'triceps-kickback': 'close-grip-press', 'glute-bridge': 'dead-bug' });
    expect(swapsFor('B')).toEqual({ 'glute-bridge': 'ab-roller' });
    expect(swapsFor('C')).toEqual({ 'goblet-squat': 'shoulder-press', 'romanian-deadlift': 'rear-delt-fly', 'side-leg-raise': 'dead-bug', 'triceps-kickback': 'close-grip-press' });
    expect(painSwap('one-arm-row', exercisesFor('A'))).toBe('chest-row');
    expect(painSwap('one-arm-row', ['one-arm-row', 'chest-row'])).toBeNull();
  });
  it('never swaps in something that is off for pain itself', () => {
    const catalog = catalogOf(DEFAULT_PLAN);
    for (const id of Object.keys(catalog)) {
      const other = painSwap(id);
      if (other) expect(isOffForPain(catalog[other]!), `${id} → ${other}`).toBe(false);
    }
  });
  it('keeps a sore leg day about as long as the others, with every swap taken', () => {
    const three = threeDayPlan(DEFAULT_PLAN);
    const catalog = catalogOf(three);
    const soreSets = (id: string) => {
      const ids = three.workouts.find((w) => w.id === id)!.exercises;
      const swaps = painSwaps(ids);
      return ids.flatMap((x) => (isOffForPain(catalog[x]!) ? (swaps.has(x) ? [swaps.get(x)!] : []) : [x]))
        .reduce((n, x) => n + catalog[x]!.sets, 0);
    };
    expect(soreSets('C')).toBeGreaterThanOrEqual(soreSets('A') - 2);
    expect(soreSets('C')).toBeGreaterThanOrEqual(15);
  });
  it('uses limits changed by the owner', () => {
    expect(painPlan(4, [], { reduceFrom: 5, restFrom: 8, carryOverFrom: 5 }).mode).toBe('full');
  });
  it('asks about the next morning once, and not on the same day', () => {
    const log = new Log();
    const s = log.add(0, 'A', fullWorkout('A'));
    expect(needsMorningCheck(log.sessions, day(0))).toBeNull();
    expect(needsMorningCheck(log.sessions, day(1))?.id).toBe(s.id);
    s.painNextMorning = null;
    expect(needsMorningCheck(log.sessions, day(1))).toBeNull();
  });
  it('a skip for pain changes no target', () => {
    const log = new Log().series('glute-bridge', 0, [[13, 13, 13]]);
    log.add(2, 'A', fullWorkout('A', ['glute-bridge']), { skipped: [{ exerciseId: 'glute-bridge', reason: 'pain' }] });
    expect(exerciseState(log.history, 'glute-bridge', day(4)))
      .toMatchObject({ target: 14, missesInRow: 0, suggestion: { kg: 0, target: 14 } });
  });
});

describe('streak', () => {
  /** Finished sessions in each week, from week 0. */
  const weeks = (...counts: number[]) => {
    const log = new Log();
    counts.forEach((c, w) => { for (let i = 0; i < c; i++) log.add(w * 7 + i * 2, 'A', fullWorkout('A')); });
    return log;
  };
  const on = (log: Log, dayN: number) => streak(log.history, day(dayN));

  it('counts weeks with two sessions, and the current week cannot break it', () => {
    expect(on(weeks(2, 3), 14)).toMatchObject({ weeks: 2, thisWeek: 0 });
    expect(on(weeks(2, 3, 1), 20)).toMatchObject({ weeks: 2, thisWeek: 1 });
    expect(on(weeks(2, 3, 2), 20)).toMatchObject({ weeks: 3 });
    expect(on(weeks(2, 3, 1), 21)).toMatchObject({ weeks: 0 });
  });
  it('earns a freeze every four weeks and uses it automatically', () => {
    expect(on(weeks(2, 2, 2, 2), 28)).toMatchObject({ weeks: 4, freezes: 1 });
    expect(on(weeks(2, 2, 2, 2, 0, 2), 42)).toMatchObject({ weeks: 5, freezes: 0 });
    expect(on(weeks(2, 2, 2, 2, 0, 0, 2), 49)).toMatchObject({ weeks: 1, freezes: 0 });
  });
  it('saves at most two freezes', () => {
    expect(on(weeks(...Array<number>(16).fill(2)), 112)).toMatchObject({ weeks: 16, freezes: 2 });
  });
  it('a rest day protects the week without using a freeze', () => {
    const log = weeks(2, 2, 2, 2, 0, 2);
    log.add(28, 'A', {}, { status: 'rest' });
    expect(on(log, 42)).toMatchObject({ weeks: 5, freezes: 1 });
  });
  it('is zero with no history', () => {
    expect(streak(new Log().history, day(0))).toEqual({ weeks: 0, freezes: 0, thisWeek: 0 });
  });
});

describe('ready estimate', () => {
  const state = (rows: number[][]) =>
    exerciseState(new Log().series('flat-press', 13.5, rows).history, 'flat-press', day(rows.length * 2));

  it('matches the check in the brief: +2 a session, about 3 more', () => {
    const s = state([[8, 8, 8], [9, 9, 8], [9, 9, 9], [10, 10, 10], [11, 11, 10]]);
    expect(readyEstimate(s)).toEqual({ kind: 'sessions', sessionsLeft: 3, averageChange: 2 });
  });
  it('needs four attempts at this weight', () => {
    expect(readyEstimate(state([[8, 8, 8], [9, 9, 9], [10, 10, 10]]))).toEqual({ kind: 'not-enough' });
  });
  it('says steady when there is no rise', () => {
    const s = state([[10, 10, 10], [11, 11, 11], [11, 11, 11], [10, 10, 10]]);
    expect(readyEstimate(s)).toEqual({ kind: 'steady' });
    expect(statusOf(s)).toBe('holding');
  });
  it('gives each status', () => {
    expect(statusOf(state([]))).toBe('not-started');
    expect(statusOf(state([[8, 8, 8]]))).toBe('building');
    expect(statusOf(state([[11, 11, 11]]))).toBe('nearly-ready');
    expect(statusOf(state([[12, 12, 12]]))).toBe('once-more');
    expect(statusOf(state([[12, 12, 12], [12, 12, 12]]))).toBe('ready');
    expect(statusOf(state([[6, 6, 6]]))).toBe('lighter-next');
  });
});
