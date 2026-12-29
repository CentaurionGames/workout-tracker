import 'fake-indexeddb/auto';
import { openDB } from 'idb';
import { describe, expect, it } from 'vitest';
import { AppStore } from '../src/app/store';
import { EXERCISES } from '../src/config/exercises';
import { SETUP } from '../src/config/howto';
import { readBackup, toBackup } from '../src/data/backup';
import { DEFAULT_SETTINGS, LocalStorage } from '../src/data/storage';
import type { PushupSet, PushupStyle } from '../src/data/types';
import { gearText } from '../src/logic/describe';
import {
  bestSet, harderStyle, lastStyle, milestones, nextGoal, nextMilestone, pushupNote, recentWeeks, weekTarget, weekTotal,
} from '../src/logic/pushups';
import { day } from './helpers';

let n = 0;
/** A set on day `d` (day 0 is Monday 1 January 2024). */
const set = (d: number, reps: number, style: PushupStyle = 'bench'): PushupSet => {
  const at = Date.UTC(2024, 0, 1 + d, 8) + n++;
  return { id: `p${n}`, style, reps, localDate: day(d), loggedAt: at, updatedAt: at };
};
const opened = async (name: string) => {
  const store = new AppStore(new LocalStorage(name), { read: () => [], write: () => {} });
  await store.load();
  return store;
};

describe('pushup goals', () => {
  it('aims one past the best set for the version in use', () => {
    expect(nextGoal([], 'bench')).toBe('Log your first set');
    const sets = [set(0, 8), set(0, 12), set(1, 5, 'floor')];
    expect(bestSet(sets, 'bench')).toBe(12);
    expect(nextGoal(sets, 'bench')).toBe('Best set 12. Try for 13');
    expect(nextGoal(sets, 'slow')).toBe('First set of slow lowering');
    expect(lastStyle(sets)).toBe('floor');
    expect(lastStyle([])).toBe('bench');
  });

  it('suggests the next version once a best set reaches 20, until it is tried', () => {
    expect(harderStyle([set(0, 19)], 'bench')).toBeNull();
    expect(harderStyle([set(0, 20)], 'bench')).toBe('floor');
    expect(harderStyle([set(0, 20), set(1, 6, 'floor')], 'bench')).toBeNull();
    expect(harderStyle([set(0, 30, 'pause')], 'pause')).toBeNull();
  });

  it('lifts the weekly target after a week that reaches it, and never lowers it', () => {
    expect(weekTarget([], day(0))).toBe(30);
    // Week 1: 30 reached, so 35. Week 2: 20, missed, stays 35. Week 4: nothing, still 35.
    const sets = [set(0, 15), set(2, 15), set(7, 20)];
    expect(weekTarget(sets, day(7))).toBe(35);
    expect(weekTarget(sets, day(14))).toBe(35);
    expect(weekTarget(sets, day(28))).toBe(35);
    // A big week sets the next target near what was done.
    expect(weekTarget([set(0, 50), set(1, 50)], day(7))).toBe(90);
    expect(weekTotal(sets, day(3))).toBe(30);
  });

  it('shows recent weeks with each target, oldest first', () => {
    const weeks = recentWeeks([set(0, 15), set(2, 15), set(9, 40)], day(10), 3);
    expect(weeks.map((w) => [w.monday, w.total, w.target])).toEqual([
      ['2023-12-25', 0, 30], [day(0), 30, 30], [day(7), 40, 35],
    ]);
  });

  it('dates each milestone the day it was first reached', () => {
    const sets = [set(0, 10), set(1, 25), set(8, 50), set(9, 30)];
    const reached = Object.fromEntries(milestones(sets).filter((m) => m.reached).map((m) => [m.id, m.reached]));
    expect(reached).toEqual({
      'set-10': day(0), 'set-15': day(1), 'set-20': day(1), 'set-25': day(1), 'set-30': day(8), 'set-40': day(8), 'set-50': day(8),
      'week-50': day(8), 'all-100': day(9),
    });
    expect(nextMilestone(sets)).toMatchObject({ id: 'week-100', have: 80, goal: 100 });
    expect(nextMilestone([])).toMatchObject({ have: 0 });
  });

  it('warns about a big day before training, or on top of a workout', () => {
    const days = [1, 3, 5];
    // Day 1 is a Tuesday, so tomorrow is a Wednesday.
    expect(pushupNote([set(1, 20)], day(1), days, false)).toBeNull();
    expect(pushupNote([set(1, 20), set(1, 10)], day(1), days, false)).toMatch(/Training tomorrow/);
    expect(pushupNote([set(2, 40)], day(2), days, false)).toBeNull();
    expect(pushupNote([], day(2), days, true)).toMatch(/light set is plenty/);
  });
});

describe('pushups in storage', () => {
  it('are saved, kept apart from workouts, and can be undone', async () => {
    const store = await opened('pushups-save');
    store.logPushups('floor', 12, day(0));
    store.logPushups('floor', 9, day(0));
    store.takeBack();
    await store.flush();
    const again = await opened('pushups-save');
    expect(again.get().pushups.map((p) => [p.style, p.reps])).toEqual([['floor', 12]]);
    expect(again.get().sessions).toEqual([]);
  });

  it('are kept in a backup, and an older backup without them still restores', () => {
    const data = { sessions: [], sets: [], adjustments: [], pushups: [set(0, 14, 'close')], boxing: [], settings: DEFAULT_SETTINGS };
    expect(readBackup(toBackup(data)).data.pushups).toEqual(data.pushups);
    const old = JSON.parse(toBackup(data));
    delete old.pushups;
    expect(readBackup(JSON.stringify(old)).data.pushups).toEqual([]);
    old.pushups = [{ ...data.pushups[0], style: 'toes' }];
    expect(() => readBackup(JSON.stringify(old))).toThrow();
  });

  it('adds a place for them to a database from the version before', async () => {
    const before = await openDB('pushups-upgrade', 2, {
      upgrade(db) { for (const s of ['sessions', 'sets', 'settings', 'adjustments', 'outbox', 'versions', 'meta']) db.createObjectStore(s); },
    });
    await before.put('sessions', { id: 'kept' }, 'kept');
    before.close();
    const store = await opened('pushups-upgrade');
    expect(store.get().sessions).toEqual([{ id: 'kept' }]);
    store.logPushups('bench', 10, day(0));
    await store.flush();
    expect((await opened('pushups-upgrade')).get().pushups).toHaveLength(1);
  });
});

describe('getting ready during the rest', () => {
  it('says which weight to pick up', () => {
    expect(gearText(EXERCISES['incline-press'], 11.5)).toBe('Two dumbbells at 11.5 kg');
    expect(gearText(EXERCISES['triceps-extension'], 9.5)).toBe('One dumbbell at 9.5 kg');
    expect(gearText(EXERCISES['glute-bridge'], 5)).toBe('One dumbbell at 5 kg, across your hips');
    expect(gearText(EXERCISES['glute-bridge'], 0)).toBe('No weight');
    expect(gearText(EXERCISES['med-ball-twist'], 7)).toBe('The 7 kg ball');
    expect(gearText(EXERCISES['leg-extension'], 5)).toBe('5 kg of plates');
    expect(gearText(EXERCISES['leg-extension'], 25)).toBe('25 kg of plates, two 10s and a 5');
  });
  it('has a setup line for every exercise that comes with the app', () => {
    for (const id of Object.keys(EXERCISES)) expect(SETUP[id as keyof typeof SETUP]).toBeTruthy();
  });
});
