import { describe, expect, it } from 'vitest';
import { levelCost, levelFor, xpForLevel } from '../src/game/levels';
import { liftXp, totalXp, xpBySession } from '../src/game/xp';
import { day, fullWorkout, Log } from './helpers';

const legSkips = [
  { exerciseId: 'one-arm-row' as const, reason: 'pain' as const },
  { exerciseId: 'glute-bridge' as const, reason: 'pain' as const },
];
const last = (log: Log) => xpBySession(log.history).at(-1)!;

describe('levels', () => {
  it.each([[1, 0], [2, 350], [5, 1880], [10, 6030], [20, 20330], [30, 42630], [100, 422730]])(
    'level %i needs %i XP', (level, xp) => {
      expect(xpForLevel(level)).toBe(xp);
      expect(levelFor(xp).level).toBe(level);
      if (xp) expect(levelFor(xp - 1).level).toBe(level - 1);
    });
  it('has costs that add up to the totals', () => {
    for (let l = 1; l < 120; l++) expect(xpForLevel(l + 1) - xpForLevel(l)).toBe(levelCost(l));
  });
  it('puts 1,840 XP at level 4 with 40 to go', () => {
    expect(levelFor(1840)).toMatchObject({ level: 4, toNext: 40 });
  });
});

describe('session XP', () => {
  it('is about 50 lift XP at the starting weights', () => {
    const log = new Log();
    log.add(0, 'A', fullWorkout('A'));
    log.add(2, 'B', fullWorkout('B'));
    for (const s of xpBySession(log.history)) {
      expect(s).toMatchObject({ session: 100, newWeights: [], milestones: [], beatLastTime: [] });
      expect(s.lift).toBeGreaterThan(40);
      expect(s.lift).toBeLessThan(60);
    }
  });
  it('counts both dumbbells and both sides', () => {
    const log = new Log();
    log.add(0, 'A', { 'one-arm-row': { kg: 10.5, reps: [10] }, 'flat-press': { kg: 16, reps: [10] }, 'glute-bridge': { reps: [12] } });
    expect(liftXp(log.sets)).toBeCloseTo((10.5 * 10 * 2 + 16 * 10 * 2) / 40 + 12 * 0.15);
  });
  it('pays nothing for reps past the range, or past 20 at 24 kg', () => {
    const xp = (kg: number, reps: number) => liftXp(new Log().series('flat-press', kg, [[reps]]).sets);
    expect(xp(13.5, 30)).toBe(xp(13.5, 12));
    expect(xp(24, 30)).toBe(xp(24, 20));
    expect(xp(24, 20)).toBeGreaterThan(xp(24, 12));
  });
  it('a too-heavy set pays what the suggested weight would', () => {
    const xp = (kg: number) => {
      const log = new Log();
      log.add(0, 'A', { 'flat-press': { kg, suggestedKg: 13.5, reps: [7, 7, 7] } });
      return xpBySession(log.history)[0]!;
    };
    expect(xp(20.5)).toEqual(xp(13.5));
  });
  it('a third session in a week pays once', () => {
    const log = new Log();
    for (const d of [0, 2, 4, 5, 7]) log.add(d, 'A', fullWorkout('A'));
    expect(xpBySession(log.history).map((s) => s.fullWeek)).toEqual([0, 0, 100, 0, 0]);
  });
  it('pays for beating last time only at the same weight or heavier', () => {
    const beat = (kg: number, reps: number[]) => {
      const log = new Log().series('flat-press', 13.5, [[8, 8, 8]]).series('flat-press', kg, [reps], 2);
      return last(log).beatLastTime.length;
    };
    expect(beat(13.5, [9, 8, 8])).toBe(1);
    expect(beat(13.5, [8, 8, 8])).toBe(0);
    expect(beat(16, [9, 8, 8])).toBe(1);
    expect(beat(11.5, [12, 12, 12])).toBe(0);
  });
  it('pays each step-up bonus once, even after dropping down and returning', () => {
    const top = [[12, 12, 12], [12, 12, 12]];
    const log = new Log()
      .series('flat-press', 13.5, top).series('flat-press', 16, [[8, 8, 8]], 4)
      .series('flat-press', 13.5, top, 6).series('flat-press', 16, [[9, 9, 9]], 10);
    const xp = xpBySession(log.history);
    expect(xp.map((s) => s.newWeights.length)).toEqual([0, 0, 1, 0, 0, 0]);
    expect(xp.map((s) => s.milestones.length)).toEqual([0, 1, 0, 0, 0, 0]);
  });
});

describe('pain never costs XP', () => {
  it('a cut-back session earns 100 plus the same lift XP as the last full one', () => {
    const log = new Log();
    log.add(0, 'A', fullWorkout('A'));
    log.add(4, 'A', fullWorkout('A', ['one-arm-row', 'glute-bridge']), { painBefore: 5, skipped: legSkips });
    const [full, cut] = xpBySession(log.history);
    expect(cut).toMatchObject({ finished: true, session: 100, lift: full!.lift });
  });
  it('a swap is not paid twice', () => {
    const log = new Log();
    log.add(0, 'A', fullWorkout('A'));
    log.add(4, 'A', { ...fullWorkout('A', ['one-arm-row', 'glute-bridge']), 'chest-row': { reps: [8, 8, 8] } },
      { skipped: [{ ...legSkips[0]!, replacedBy: 'chest-row' }, legSkips[1]!] });
    const [full, cut] = xpBySession(log.history);
    expect(cut!.lift).toBe(full!.lift); // Both rows move the same total at 9.5 kg.
  });
});

describe('history is the only source', () => {
  const build = () => {
    const log = new Log();
    for (let i = 0; i < 30; i++) log.add(Math.floor(i / 3) * 7 + (i % 3) * 2, i % 2 ? 'B' : 'A', fullWorkout(i % 2 ? 'B' : 'A'));
    return log;
  };
  it('gives the same XP whatever order the records arrive in, with repeats', () => {
    const { sessions, sets } = build().history;
    const shuffled = { sessions: [...sessions].reverse(), sets: [...sets, ...sets].reverse() };
    expect(totalXp(shuffled)).toBe(totalXp({ sessions, sets }));
    expect(totalXp(JSON.parse(JSON.stringify({ sessions, sets })))).toBe(totalXp({ sessions, sets }));
  });
  it('time off removes nothing', () => {
    const log = build();
    const before = totalXp(log.history);
    log.add(400, 'A', fullWorkout('A'));
    expect(totalXp(log.history)).toBeGreaterThan(before);
  });
  it('editing an old set corrects the XP', () => {
    const log = new Log().series('flat-press', 13.5, [[8, 8, 8], [9, 9, 9]]);
    const before = totalXp(log.history);
    log.sets.find((s) => s.sessionId === 's2')!.reps = 6;
    expect(totalXp(log.history)).toBeLessThan(before);
    expect(day(0)).toBe('2024-01-01');
  });
});
