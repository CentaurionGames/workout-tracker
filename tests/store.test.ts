import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../src/config/exercises';
import { AppStore, historyOf } from '../src/app/store';
import type { Journal } from '../src/data/journal';
import { LocalStorage, type AppStorage, type Change } from '../src/data/storage';
import { totalXp } from '../src/game/xp';
import { SetIndex } from '../src/logic/sessions';
import { nextExercise, nextSet, setCounts, workoutOrder } from '../src/logic/workout';
import { planText, reasonText, warmUpKg } from '../src/logic/describe';
import { exerciseState } from '../src/logic/progression';
import { day, fullWorkout, Log } from './helpers';

const firstSet = { exerciseId: 'flat-press' as const, n: 1, weightKg: 13.5, reps: 8, variant: 'standard' as const, targetReps: 8, suggestedKg: 13.5 };
const active = (s: AppStore) => s.get().sessions.find((x) => x.status === 'active')!;
let names = 0;
const journal = (): Journal & { left: readonly Change[] } => ({
  left: [], read() { return [...this.left]; }, write(c) { this.left = c; },
});
const fresh = () => new LocalStorage(`test-${names++}`);

describe('saving', () => {
  it('brings back a workout exactly where it was', async () => {
    const disk = fresh();
    const a = new AppStore(disk, journal());
    await a.load();
    a.startWorkout(2, []);
    a.finishSet(active(a), firstSet);
    await a.flush();
    const b = new AppStore(disk, journal());
    await b.load();
    expect(b.get().sets).toEqual(a.get().sets);
    expect(active(b).live).toMatchObject({ current: 'flat-press', restSeconds: 90 });
  });
  it('logging the same set twice keeps one copy', async () => {
    const disk = fresh();
    const a = new AppStore(disk, journal());
    await a.load();
    a.startWorkout(0, []);
    a.finishSet(active(a), firstSet);
    a.finishSet(active(a), { ...firstSet, reps: 9 });
    await a.flush();
    const { sets } = await disk.load();
    expect(sets.map((s) => s.reps)).toEqual([9]);
  });
  it('keeps changes that fail to save, and saves them in order on the next try', async () => {
    const disk = fresh();
    let broken = true;
    const flaky: AppStorage = {
      load: () => disk.load(), onOutsideChange: () => {},
      save: (c) => (broken ? Promise.reject(new Error('full')) : disk.save(c)),
    };
    const a = new AppStore(flaky, journal());
    await a.load();
    a.startWorkout(0, []);
    a.finishSet(active(a), firstSet);
    await a.flush();
    expect(a.get().error).toBeTruthy();
    expect(a.get().sets).toHaveLength(1);
    broken = false;
    await a.flush();
    expect(a.get().error).toBeNull();
    expect((await disk.load()).sets).toHaveLength(1);
  });
  it('sends each change at once, without waiting for the one before', async () => {
    const sent: number[] = [];
    const a = new AppStore({
      load: () => fresh().load(), onOutsideChange: () => {},
      save: (c) => { sent.push(c.length); return new Promise(() => {}); },
    }, journal());
    await a.load();
    a.startWorkout(0, []);
    a.finishSet(active(a), firstSet);
    a.correctSet(a.get().sets[0]!, { weightKg: 13.5, reps: 9, variant: 'standard' });
    expect(sent).toEqual([1, 2, 1]);
  });
  it('a retry never puts an old value over a newer one', async () => {
    const disk = fresh();
    let calls = 0;
    const a = new AppStore({
      load: () => disk.load(), onOutsideChange: () => {},
      save: (c) => (++calls === 2 ? Promise.reject(new Error('lost')) : disk.save(c)),
    }, journal());
    await a.load();
    a.startWorkout(0, []);
    a.finishSet(active(a), firstSet);
    a.correctSet(a.get().sets[0]!, { weightKg: 13.5, reps: 9, variant: 'standard' });
    await a.flush();
    expect((await disk.load()).sets.map((x) => x.reps)).toEqual([9]);
  });
  it('recovers a set when the app closed before storage confirmed it', async () => {
    const disk = fresh();
    const notes = journal();
    const dying = new AppStore({
      load: () => disk.load(), onOutsideChange: () => {}, save: () => new Promise(() => {}),
    }, notes);
    await dying.load();
    dying.startWorkout(0, []);
    dying.finishSet(active(dying), firstSet);
    const reopened = new AppStore(disk, notes);
    await reopened.load();
    expect(reopened.get().sets).toEqual(dying.get().sets);
    expect(active(reopened).live).toMatchObject({ current: 'flat-press', restSeconds: 90 });
    expect(notes.left).toEqual([]);
  });
  it('undo removes the set and goes back to it', async () => {
    const a = new AppStore(fresh(), journal());
    await a.load();
    a.startWorkout(0, []);
    a.finishSet(active(a), firstSet);
    a.undoSet(active(a), a.get().sets[0]!);
    expect(a.get().sets).toEqual([]);
    expect(active(a).live).toMatchObject({ current: 'flat-press', restEndsAt: null });
  });
  it('stopping for pain keeps the sets and still pays', async () => {
    const a = new AppStore(fresh(), journal());
    await a.load();
    a.startWorkout(0, []);
    a.finishSet(active(a), firstSet);
    a.stopForPain(active(a));
    expect(a.get().sessions[0]).toMatchObject({ status: 'finished' });
    expect(a.get().sessions[0]!.live).toBeUndefined();
    expect(totalXp(historyOf(a.get()))).toBeGreaterThanOrEqual(100);
  });
});

describe('order of a workout', () => {
  const log = new Log();
  const session = log.add(0, 'A', fullWorkout('A', ['flat-press', 'curl']), {
    skipped: [{ exerciseId: 'one-arm-row', reason: 'pain', replacedBy: 'chest-row' }, { exerciseId: 'glute-bridge', reason: 'pain' }],
  });
  const index = new SetIndex(log.sets);
  it('leaves out skips and puts swaps in their place', () => {
    expect(workoutOrder(session)).toEqual(['flat-press', 'chest-row', 'lateral-raise', 'curl', 'close-grip-press', 'ab-roller']);
  });
  it('moves forward first, then back to anything missed', () => {
    expect(nextExercise(session, 'lateral-raise', index)).toBe('curl');
    expect(nextExercise(session, 'ab-roller', index)).toBe('flat-press');
    expect(nextSet(session, 'ab-roller', index)).toBeNull();
    expect(nextSet(session, 'curl', index)).toBe(1);
  });
  it('counts sets', () => {
    const plain = new Log();
    const s = plain.add(0, 'A', fullWorkout('A', ['curl']));
    expect(setCounts(s, new SetIndex(plain.sets))).toEqual({ logged: 15, planned: 17 });
  });
});

describe('wording', () => {
  const reason = (rows: number[][], kg = 13.5) =>
    reasonText(exerciseState(new Log().series('flat-press', kg, rows).history, 'flat-press', day(rows.length * 2)));
  it('explains each suggestion', () => {
    expect(reason([[12, 12, 12]])).toBe('12 reps once more, then 16 kg.');
    expect(reason([[12, 12, 12], [12, 12, 12]])).toBe("Step up from 13.5 kg. It's 19% heavier, so expect fewer reps.");
    expect(reason([[7, 7, 6]], 16)).toBe('A step lighter. Build to 14 reps before 16 kg returns.');
    expect(reason([[8, 8, 8]])).toBe('');
  });
  it('describes the plan and the warm-up', () => {
    expect(planText(EXERCISES['flat-press'], { kg: 13.5, target: 9 })).toBe('13.5 kg, 3 × 9');
    expect(planText(EXERCISES['side-leg-raise'], { kg: 0, target: 15 })).toBe('Bodyweight, 3 × 15 each side');
    expect(warmUpKg(13.5)).toBe(7);
  });
});
