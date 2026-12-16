import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { AppStore, everything, historyOf } from '../src/app/store';
import { readBackup, toBackup, toCsv } from '../src/data/backup';
import { LocalStorage } from '../src/data/storage';
import { xpBySession } from '../src/game/xp';
import { headline, longTerm, personalBests, sessionsPerWeek } from '../src/logic/progress';
import { exerciseState } from '../src/logic/progression';
import { streak } from '../src/logic/streak';
import { day, Log } from './helpers';
import { simulate } from './simulate';

const END = '2024-12-31';
const year = simulate(365, END);
const opened = async (name: string) => {
  const store = new AppStore(new LocalStorage(name), { read: () => [], write: () => {} });
  await store.load();
  return store;
};

describe('backup', () => {
  it('restored into an empty app gives identical history, XP and streak', async () => {
    const store = await opened('restore');
    store.edit('Restored', everything(readBackup(toBackup(year)).data));
    await store.flush();
    const again = await opened('restore');
    const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : 1);
    expect([...again.get().sessions].sort(byId)).toEqual([...year.sessions].sort(byId));
    expect(again.get().sets).toHaveLength(year.sets.length);
    expect(xpBySession(historyOf(again.get()))).toEqual(xpBySession(year));
    expect(streak(historyOf(again.get()), END)).toEqual(streak(year, END));
  });
  it('restoring can be undone', async () => {
    const store = await opened('undo-restore');
    store.edit('Restored', everything(year));
    store.edit('Restored', everything(simulate(30, END, 3)));
    store.takeBack();
    await store.flush();
    expect((await opened('undo-restore')).get().sets).toHaveLength(year.sets.length);
  });
  it.each([
    ['not json', 'hello'],
    ['another app', '{"app":"other"}'],
    ['a newer version', toBackup(year).replace('"schemaVersion": 1', '"schemaVersion": 99')],
    ['bad reps', toBackup(year).replace(/"reps": \d+/, '"reps": "lots"')],
    ['an unknown exercise', toBackup(year).replace('"exerciseId": "flat-press"', '"exerciseId": "nope"')],
    ['a set with no session', toBackup({ ...year, sessions: year.sessions.slice(1) })],
  ])('refuses %s', (_, contents) => {
    expect(() => readBackup(contents)).toThrow(/backup/i);
  });
});

describe('spreadsheet', () => {
  it('has a heading and one row for each set', () => {
    const lines = toCsv(year).trim().split('\r\n');
    expect(lines).toHaveLength(year.sets.length + 1);
    expect(lines[1]).toMatch(/^2024-01-\d\d,A,Flat press,1,13\.5,\d+,no,standard,8,13\.5,/);
  });
});

describe('changing history', () => {
  it('deletes a session with its sets, and undo brings everything back', async () => {
    const store = await opened('delete');
    store.edit('Restored', everything(year));
    const before = xpBySession(historyOf(store.get()));
    const id = year.sessions[5]!.id;
    store.edit('Deleted', store.sessionRemoval(id));
    expect(store.get().sets.some((s) => s.sessionId === id)).toBe(false);
    expect(store.get().undo?.text).toBe('Deleted');
    store.takeBack();
    expect(store.get().undo).toBeNull();
    expect(xpBySession(historyOf(store.get()))).toEqual(before);
  });
});

describe('progress', () => {
  const log = new Log().series('flat-press', 13.5, [[12, 12, 12], [12, 12, 12]]).series('flat-press', 16, [[8, 9, 8]], 4);
  const state = exerciseState(log.history, 'flat-press', day(6));
  it('keeps a strength estimate that still works when the weight changes', () => {
    const { measure, points } = longTerm(state.entries);
    expect(measure).toBe('strength');
    expect(points.map((p) => p.value)).toEqual([18.9, 18.9, 20.8].map((v) => expect.closeTo(v, 5)));
  });
  it('uses reps for bodyweight exercises', () => {
    const s = exerciseState(new Log().series('ab-roller', 0, [[6, 7], [8, 7]]).history, 'ab-roller', day(4));
    expect(longTerm(s.entries).points.map((p) => p.value)).toEqual([7, 8]);
  });
  it('finds personal bests', () => {
    expect(personalBests(state)).toEqual([
      { label: 'Heaviest weight', value: '16 kg × 8', date: day(4) },
      { label: 'Best strength estimate', value: '20.8 kg', date: day(4) },
      { label: 'Most reps at 16 kg', value: '9', date: day(4) },
      { label: 'Most reps at 13.5 kg', value: '12', date: day(0) },
    ]);
  });
  it('writes the headline', () => {
    const at = (rows: number[][]) => headline(exerciseState(new Log().series('flat-press', 13.5, rows).history, 'flat-press', day(9)));
    expect(at([[12, 12, 12], [12, 12, 12]])).toBe('Ready for 16 kg');
    expect(at([[11, 11, 11]])).toBe('Nearly ready for 16 kg');
  });
  it('counts sessions each week up to this one', () => {
    const weeks = sessionsPerWeek(year, END);
    expect(weeks).toHaveLength(8);
    expect(weeks.at(-1)!.monday).toBe('2024-12-30');
    expect(weeks.every((w) => w.count <= 3)).toBe(true);
  });
});

it('stays quick after five years of training', () => {
  const long = simulate(365 * 5, END);
  const began = performance.now();
  xpBySession(long);
  expect(performance.now() - began).toBeLessThan(250);
}, 60_000);
