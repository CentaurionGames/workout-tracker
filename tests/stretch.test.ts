import { describe, expect, it } from 'vitest';
import { EXERCISES, MUSCLES } from '../src/config/exercises';
import { HOW_TO } from '../src/config/howto';
import { ALL_STRETCHES, FOR_MUSCLE, ROUTINES } from '../src/config/stretches';
import { DEFAULT_SETTINGS, keepMarks } from '../src/data/storage';
import { readBackup, toBackup } from '../src/data/backup';
import { afterWorkout, lastStretched, routineOf, stepsOf, stretchDays, stretchMark, stretchMinutes } from '../src/logic/stretch';

describe('stretches', () => {
  it('have drawings that can move: the same limbs and points at both ends', () => {
    for (const s of ALL_STRETCHES) {
      const shape = (p: typeof s.from) => p.limbs.map((l) => `${l.at.length}${l.as}${l.wide}${l.curve}`);
      expect(shape(s.to), s.id).toEqual(shape(s.from));
      expect(s.from.limbs.some((l) => l.as === 'feel'), s.id).toBe(true);
    }
  });
  it('come in short routines', () => {
    for (const r of ROUTINES) {
      expect(new Set(r.stretches).size).toBe(r.stretches.length);
      expect(stretchMinutes(r.stretches)).toBeGreaterThanOrEqual(2);
      expect(stretchMinutes(r.stretches)).toBeLessThanOrEqual(8);
    }
  });
  it('do each side in turn', () => {
    expect(stepsOf(['cat-cow', 'hip-flexor']).map((s) => [s.stretch.id, s.side])).toEqual([['cat-cow', null], ['hip-flexor', 1], ['hip-flexor', 2]]);
  });
  it('can be opened by name, one at a time or as a routine', () => {
    expect(routineOf('hips')!.stretches.length).toBeGreaterThan(3);
    expect(routineOf('butterfly')!.stretches).toEqual(['butterfly']);
    expect(routineOf('nonsense')).toBeNull();
  });
});

describe('after a workout', () => {
  it('covers what was trained, always with the hips, in at most five', () => {
    const legs = afterWorkout(new Map([['legs', 9], ['chest', 2]]));
    expect(legs).toEqual(expect.arrayContaining(['hip-flexor', 'lying-hamstring', 'figure-four', 'open-arms']));
    const all = afterWorkout(new Map(MUSCLES.map((m) => [m, 3])));
    expect(all.length).toBe(5);
    expect(new Set(all).size).toBe(5);
    expect(afterWorkout(new Map())).toEqual(['hip-flexor']);
  });
  it('has something for every area', () => {
    for (const m of MUSCLES) expect(FOR_MUSCLE[m].length).toBeGreaterThan(0);
  });
});

describe('what has been stretched', () => {
  it('counts days this week, not routines', () => {
    const marks = { ...stretchMark('2024-01-01', 'hips'), ...stretchMark('2024-01-01', 'legs'), ...stretchMark('2024-01-03', 'hips'), ...stretchMark('2023-12-31', 'hips') };
    expect(stretchDays(marks, '2024-01-04')).toBe(2);
    expect(lastStretched(marks, 'hips')).toBe('2024-01-03');
    expect(lastStretched(marks, 'quick')).toBeNull();
  });
  it('survives a backup, an older backup and an edit on another device', () => {
    const stretched = stretchMark('2024-01-01', 'hips');
    const settings = { ...DEFAULT_SETTINGS, stretched };
    const data = { sessions: [], sets: [], adjustments: [], pushups: [], boxing: [], settings };
    expect(readBackup(toBackup(data)).data.settings.stretched).toEqual(stretched);
    const { stretched: _, ...old } = settings;
    expect(readBackup(toBackup({ ...data, settings: old as typeof settings })).data.settings.stretched).toEqual({});
    expect(keepMarks(settings, DEFAULT_SETTINGS).stretched).toEqual(stretched);
  });
});

describe('how to', () => {
  it('has its own steps, feeling and warning for every exercise', () => {
    const watches = Object.keys(EXERCISES).map((id) => {
      const how = HOW_TO[id as keyof typeof HOW_TO];
      expect(how.steps.length, id).toBeGreaterThanOrEqual(3);
      expect(how.feel, id).toBeTruthy();
      return how.watch;
    });
    expect(new Set(watches).size).toBe(watches.length);
  });
  it('does the kickback one arm at a time, and leaves it out when feet are sore', () => {
    expect(EXERCISES['triceps-kickback']).toMatchObject({ sides: 2, implements: 1, footLoad: true });
  });
});
