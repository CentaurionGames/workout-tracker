import { describe, expect, it } from 'vitest';
import { EXERCISES, lookup, type BuiltInId as ExerciseId } from '../src/config/exercises';
import { exercisesFor } from '../src/config/plan';
import { PLATE_LOADS, platesFor } from '../src/config/weights';
import { exerciseState } from '../src/logic/progression';
import { day, Log } from './helpers';

const next = (log: Log, id: ExerciseId = 'flat-press', today = log.sessions.length * 2) =>
  exerciseState(log.history, id, day(today)).suggestion;

const FIXTURE: [kg: number, reps: number[], expected: object][] = [
  [13.5, [8, 8, 8], { kg: 13.5, target: 9 }],
  [13.5, [9, 9, 8], { kg: 13.5, target: 9 }],
  [13.5, [9, 9, 9], { kg: 13.5, target: 10 }],
  [13.5, [10, 10, 10], { kg: 13.5, target: 11 }],
  [13.5, [11, 11, 10], { kg: 13.5, target: 11 }],
  [13.5, [12, 12, 12], { kg: 13.5, target: 12, reason: 'confirm' }],
  [13.5, [12, 12, 12], { kg: 16, target: 8, reason: 'step-up', bigJumpPercent: 19 }],
  [16, [7, 7, 6], { kg: 13.5, target: 8, reason: 'too-heavy' }],
];

const fixture = (length = FIXTURE.length) => {
  const log = new Log();
  FIXTURE.slice(0, length).forEach(([kg, reps]) => log.series('flat-press', kg, [reps], log.sessions.length * 2));
  return log;
};

describe('the flat press example from the brief', () => {
  it('starts at the starting weight', () => {
    expect(next(new Log())).toMatchObject({ kg: 13.5, target: 8, reason: 'first-time' });
  });
  it.each(FIXTURE.map((row, i) => [i + 1, row[2]] as const))('after attempt %i', (n, expected) => {
    expect(next(fixture(n))).toMatchObject(expected);
  });
  it('needs 14s, twice in a row, before 16 kg returns', () => {
    const log = fixture();
    expect(exerciseState(log.history, 'flat-press', day(16)).top).toBe(14);
    log.series('flat-press', 13.5, [[12, 12, 12], [13, 13, 13]], 16);
    expect(next(log)).toMatchObject({ kg: 13.5, target: 14 });
    log.series('flat-press', 13.5, [[14, 14, 14]], 20);
    expect(next(log)).toMatchObject({ kg: 13.5, reason: 'confirm' });
    log.series('flat-press', 13.5, [[14, 14, 14]], 22);
    expect(next(log)).toMatchObject({ kg: 16, target: 8 });
  });
  it('corrects everything after an edited set', () => {
    const log = fixture(7);
    log.sets.find((s) => s.sessionId === 's7' && s.n === 3)!.reps = 11;
    expect(next(log)).toMatchObject({ kg: 13.5, target: 12, reason: 'build' });
  });
});

describe('overload rules', () => {
  it('allows one later set below the range', () => {
    expect(next(new Log().series('flat-press', 13.5, [[8, 8, 7]]))).toMatchObject({ kg: 13.5, target: 8 });
    expect(next(new Log().series('flat-press', 13.5, [[8, 7, 7]]))).toMatchObject({ kg: 11.5, reason: 'too-heavy' });
    expect(next(new Log().series('flat-press', 13.5, [[7, 8, 8]]))).toMatchObject({ kg: 11.5, reason: 'too-heavy' });
  });
  it('a missed attempt resets the count at the top', () => {
    const log = new Log().series('flat-press', 13.5, [[12, 12, 12], [12, 12, 11], [12, 12, 12]]);
    expect(next(log)).toMatchObject({ kg: 13.5, reason: 'confirm' });
  });
  it('gives one lighter session after three misses, then goes back', () => {
    const log = new Log().series('flat-press', 13.5, [[9, 9, 9], [9, 9, 9], [9, 9, 9], [9, 9, 9]]);
    expect(next(log)).toMatchObject({ kg: 11.5, target: 10, reason: 'lighter-session' });
    log.series('flat-press', 11.5, [[12, 12, 12]], 8);
    expect(next(log)).toMatchObject({ kg: 13.5, target: 10, reason: 'build' });
    const state = exerciseState(log.history, 'flat-press', day(10));
    expect(state.entries.at(-1)!.isAttempt).toBe(false);
    expect(state.run).toHaveLength(4);
  });
  it('an unfinished exercise changes nothing', () => {
    const log = new Log().series('flat-press', 13.5, [[12, 12, 12], [5], [12, 12, 12]]);
    expect(next(log)).toMatchObject({ kg: 16 });
  });
  it('a different logged weight becomes the current one', () => {
    expect(next(new Log().series('flat-press', 11.5, [[10, 10, 10]]))).toMatchObject({ kg: 11.5, target: 11 });
  });
  it('steps down from a first set that was too heavy, even if the rest were lightened', () => {
    const log = new Log();
    log.add(0, 'A', { 'flat-press': { kgs: [16, 13.5, 13.5], reps: [6, 10, 10] } });
    expect(next(log)).toMatchObject({ kg: 13.5, target: 8, reason: 'too-heavy' });
  });
  it('one lightened set cannot meet the target', () => {
    const log = new Log().series('flat-press', 13.5, [[12, 12, 12]]);
    log.add(2, 'A', { 'flat-press': { kgs: [13.5, 13.5, 11.5], reps: [12, 12, 12] } });
    expect(next(log)).toMatchObject({ kg: 13.5, target: 12, reason: 'build' });
  });
  it('never goes below the lightest setting', () => {
    expect(next(new Log().series('curl', 2.5, [[5, 5]]), 'curl')).toMatchObject({ kg: 2.5, target: 10 });
  });
  it('ignores a workout that is still under way', () => {
    const log = new Log().series('flat-press', 13.5, [[8, 8, 8], [12, 12, 12]]);
    log.sessions[1]!.status = 'active';
    expect(next(log)).toMatchObject({ target: 9 });
  });
});

describe('time off', () => {
  const log = () => new Log().series('flat-press', 13.5, [[10, 10, 10]]);
  it.each([[13, 13.5, 11], [14, 11.5, 8], [27, 11.5, 8], [28, 10.5, 8], [200, 10.5, 8]])(
    'after %i days suggests %d kg for %i', (days, kg, target) => {
      expect(next(log(), 'flat-press', days)).toMatchObject({ kg, target });
    });
  it('stays easier until a full attempt is done', () => {
    const l = log().series('flat-press', 11.5, [[8]], 20);
    expect(next(l, 'flat-press', 22)).toMatchObject({ kg: 11.5, reason: 'time-off' });
    l.series('flat-press', 11.5, [[9, 9, 9]], 22);
    expect(next(l, 'flat-press', 24)).toMatchObject({ kg: 11.5, target: 10, reason: 'build' });
  });
  it('overrides a choice made before the break, but not one made after it', () => {
    const l = log();
    const keep = (n: number) => [{
      kind: 'keep' as const, exerciseId: 'flat-press' as const, localDate: day(n), createdAt: Date.UTC(2024, 0, 1 + n, 12),
    }];
    l.adjustments = keep(1);
    expect(next(l, 'flat-press', 20)).toMatchObject({ kg: 11.5, reason: 'time-off' });
    l.adjustments = keep(20);
    expect(next(l, 'flat-press', 20)).toMatchObject({ kg: 13.5, target: 11, reason: 'owner' });
  });
});

describe('owner choices', () => {
  const when = { exerciseId: 'flat-press' as const, localDate: day(3), createdAt: Date.UTC(2024, 0, 4, 12) };
  const ready = () => new Log().series('flat-press', 13.5, [[12, 12, 12], [12, 12, 12]]);
  it('can decline a step up, and is offered it again', () => {
    const log = ready();
    log.adjustments = [{ ...when, kind: 'keep' }];
    expect(next(log)).toMatchObject({ kg: 13.5, target: 12, reason: 'owner' });
    log.series('flat-press', 13.5, [[12, 12, 12]], 4);
    expect(next(log)).toMatchObject({ kg: 16, reason: 'step-up' });
  });
  it('can edit the next target, which is then used to judge the attempt', () => {
    const log = new Log().series('flat-press', 13.5, [[8, 8, 8], [9, 9, 9]]);
    log.adjustments = [{ ...when, kind: 'set', target: 8 }];
    expect(next(log)).toMatchObject({ kg: 13.5, target: 8 });
    log.series('flat-press', 13.5, [[8, 8, 8]], 4);
    expect(next(log)).toMatchObject({ target: 9, reason: 'build' });
  });
});

describe('special cases', () => {
  it('at 24 kg goes to 20 reps, then lowers slowly, then holds', () => {
    const log = new Log().series('flat-press', 24, [[12, 12, 12], [12, 12, 12]]);
    expect(next(log)).toMatchObject({ kg: 24, target: 13 });
    log.series('flat-press', 24, [[20, 20, 20], [20, 20, 20]], 4);
    expect(next(log)).toMatchObject({ kg: 24, variant: 'slow-lower', target: 8 });
    log.series('flat-press', 24, [[20, 20, 20], [20, 20, 20]], 8, 'slow-lower');
    expect(next(log)).toMatchObject({ kg: 24, variant: 'slow-lower', reason: 'hold' });
  });
  it('glute bridge goes from bodyweight to 5 kg, then 6', () => {
    const log = new Log().series('glute-bridge', 0, [[15, 15, 15], [15, 15, 15]]);
    expect(next(log, 'glute-bridge')).toMatchObject({ kg: 5, target: 12 });
    log.series('glute-bridge', 5, [[15, 15, 15], [15, 15, 15]], 4);
    expect(next(log, 'glute-bridge')).toMatchObject({ kg: 6, target: 12 });
  });
  it.each([['side-leg-raise', [15, 15, 15], 'slow-lower', 12], ['ab-roller', [10, 10], 'further', 6]] as const)(
    '%s moves to a harder variation', (id, reps, variant, target) => {
      const log = new Log().series(id, 0, [[...reps], [...reps]]);
      expect(next(log, id)).toMatchObject({ kg: 0, variant, target });
    });
  it('the medicine ball twist never progresses', () => {
    const log = new Log().series('med-ball-twist', 7, [[10, 10], [10, 10], [10, 10]]);
    expect(next(log, 'med-ball-twist', 60)).toMatchObject({ kg: 7, target: 10, reason: 'hold' });
  });
  it('leg extension uses the plates the owner has', () => {
    const log = new Log().series('leg-extension', 0, [[20, 20, 20], [20, 20, 20]]);
    expect(next(log, 'leg-extension')).toMatchObject({ kg: 5, target: 10 });
    expect(exerciseState({ ...log.history, plateKg: [5, 2.5] }, 'leg-extension', day(4)).suggestion)
      .toMatchObject({ kg: 2.5, target: 10 });
  });
});

describe('the plan', () => {
  it('has about 16 sets in each workout', () => {
    const sets = (w: string) => exercisesFor(w).reduce((n, id) => n + lookup(EXERCISES, id).sets, 0);
    expect([sets('A'), sets('B')]).toEqual([17, 15]);
  });
  it('knows every load the plates can make, and which ones to put on', () => {
    expect(PLATE_LOADS).toEqual([5, 10, 15, 20, 25, 30]);
    expect(PLATE_LOADS.map((kg) => platesFor(kg))).toEqual([[5], [10], [10, 5], [10, 10], [10, 10, 5], [10, 10, 5, 5]]);
    expect(platesFor(12)).toBeNull();
  });
});
