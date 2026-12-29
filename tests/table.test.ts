import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { finishOf } from '../src/config/finishes';
import { readBackup, toBackup } from '../src/data/backup';
import { DEFAULT_SETTINGS, LocalStorage } from '../src/data/storage';
import { nextTimeText, readReps, stateAfter } from '../src/logic/table';
import { day, Log } from './helpers';

const rows = [[8, 8, 8], [9, 9, 8], [9, 9, 9], [12, 12, 12], [12, 12, 12]];
const texts = (log: Log, today = 10) =>
  log.sessions.map((s) => nextTimeText(stateAfter(log.history, s, s.exercises[0]!, day(today))));

describe('next time in the history table', () => {
  it('says what came after each session, not what comes next now', () => {
    expect(texts(new Log().series('flat-press', 13.5, rows)))
      .toEqual(['Go for 9 reps', '9 reps again', 'Go for 10 reps', '12 reps once more', '16 kg, 8 reps']);
  });
  it('gives the weight when the next session is lighter', () => {
    expect(texts(new Log().series('flat-press', 13.5, [[7, 7, 6]]))).toEqual(['11.5 kg, 8 reps']);
  });
  it('says when an exercise without weights gets harder', () => {
    expect(texts(new Log().series('ab-roller', 0, [[10, 10], [10, 10]])).at(-1)).toBe('Harder version, 6 reps');
  });
  it('holds the ball twist', () => {
    expect(texts(new Log().series('med-ball-twist', 7, [[10, 10]]))).toEqual(['Hold at 10']);
  });
  it('uses a choice made for next time only after the latest session', () => {
    const log = new Log().series('flat-press', 13.5, [[8, 8, 8], [9, 9, 9]]);
    log.adjustments.push({ exerciseId: 'flat-press', createdAt: Date.UTC(2024, 0, 5), localDate: day(4), kind: 'set', weightKg: 10.5, target: 8 });
    expect(texts(log, 4)).toEqual(['Go for 9 reps', '10.5 kg, 8 reps']);
  });
  it('allows for time off only after the latest session', () => {
    expect(texts(new Log().series('flat-press', 13.5, [[8, 8, 8], [9, 9, 9]]), 20)).toEqual(['Go for 9 reps', '11.5 kg, 8 reps']);
  });
});

describe('reps typed in the table', () => {
  it.each([['12', 12], [' 8 ', 8], ['0', 0], ['', null], ['-1', undefined], ['8.5', undefined], ['100', undefined], ['ten', undefined]])(
    '%j', (typed, expected) => expect(readReps(typed)).toBe(expected));
});

describe('dial finish', () => {
  it('falls back to the usual one when this version does not have the saved one', () => {
    expect(finishOf('not-here-yet')).toBe('blue');
    expect(finishOf(undefined)).toBe('blue');
  });
  it('is filled in for data and backups saved before it existed', async () => {
    const { dialFinish: _, ...old } = DEFAULT_SETTINGS;
    const storage = new LocalStorage('before-finishes');
    await storage.save([{ put: 'settings', value: { ...old, restSound: true } as typeof DEFAULT_SETTINGS }]);
    expect((await storage.load()).settings).toEqual({ ...DEFAULT_SETTINGS, restSound: true });
    const file = JSON.parse(toBackup({ sessions: [], sets: [], adjustments: [], pushups: [], boxing: [], settings: DEFAULT_SETTINGS }));
    for (const f of ['dialFinish', 'theme', 'found', 'seen', 'notes', 'extras', 'title']) delete file.settings[f];
    expect(readBackup(JSON.stringify(file)).data.settings).toEqual(DEFAULT_SETTINGS);
  });
});
