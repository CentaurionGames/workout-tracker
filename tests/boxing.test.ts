import { describe, expect, it } from 'vitest';
import { COMBOS, HIT_NAME, named, said, TECHNIQUES, type Hit } from '../src/config/boxing';
import { readBackup, toBackup } from '../src/data/backup';
import { DEFAULT_SETTINGS } from '../src/data/storage';
import type { BoxingSession } from '../src/data/types';
import { boxerFrame } from '../src/figure/boxer';
import { frame, MOVES } from '../src/figure/moves';
import {
  boxingGoals, boxingTotals, buildBoxing, callEvery, DEFAULT_BOXING, LENGTHS, lengthOf, LEVELS, partAt, roundsFor, startOf, suggestedLevel, type Level,
} from '../src/logic/boxing';
import { journey } from '../src/game/journey';
import { boxingXp, totalXp } from '../src/game/xp';
import { day } from './helpers';

const levels: Level[] = [1, 2, 3];
const every = LENGTHS.flatMap((minutes) => levels.flatMap((level) => [false, true].map((seated) => ({ minutes, level, seated, gloves: 0 }))));
const bout = (id: string, over: Partial<BoxingSession> = {}): BoxingSession =>
  ({ id, minutes: 10, level: 1, seated: false, rounds: 4, done: 4, workSeconds: 240, painBefore: 0, localDate: day(0), startedAt: 1, updatedAt: 1, ...over });

describe('a boxing workout', () => {
  it.each(every)('takes about $minutes minutes at level $level, seated $seated', (choice) => {
    for (const turn of [0, 1, 7]) {
      const parts = buildBoxing(choice, turn);
      expect(Math.abs(lengthOf(parts) - choice.minutes * 60)).toBeLessThanOrEqual(75);
      const rounds = parts.filter((p) => p.kind === 'round');
      expect(rounds.reduce((s, p) => s + p.seconds, 0)).toBe(roundsFor(choice.minutes, choice.level) * LEVELS[choice.level].work);
      expect(rounds.filter((p) => p.opens)).toHaveLength(roundsFor(choice.minutes, choice.level));
      expect(rounds.filter((p) => p.closes)).toHaveLength(roundsFor(choice.minutes, choice.level));
      expect(parts.every((p) => p.seconds > 0 && Number.isInteger(p.seconds) && p.cue)).toBe(true);
      for (const p of rounds) {
        expect(p.combo!.level).toBeLessThanOrEqual(choice.level);
        expect(p.reminder).toBeTruthy();
        if (choice.seated) expect(p.combo!.standing).toBeFalsy();
        // Room for a few goes at it.
        expect(p.seconds * 1000 / callEvery(p.combo!, choice.level)).toBeGreaterThan(6);
      }
    }
  });
  it('starts with the jab for a beginner, and changes from one day to the next', () => {
    const combos = (turn: number) => buildBoxing({ ...DEFAULT_BOXING }, turn).flatMap((p) => (p.combo ? [said(p.combo.hits)] : []));
    expect(combos(0)[0]).toBe('one');
    expect(combos(0)).toEqual(combos(0));
    expect(combos(1)).not.toEqual(combos(0));
    expect(new Set(combos(0)).size).toBe(4);
  });
  it('gives time to put gloves on first', () => {
    expect(buildBoxing(DEFAULT_BOXING)[0]).toMatchObject({ kind: 'gloves', seconds: 90 });
  });
  it('knows where it is up to', () => {
    const parts = buildBoxing(DEFAULT_BOXING);
    expect(partAt(parts, 0)).toEqual({ index: 0, into: 0, left: 90_000 });
    expect(partAt(parts, 90_000)!.index).toBe(1);
    expect(partAt(parts, startOf(parts, 7) + 10)!.index).toBe(7);
    expect(partAt(parts, lengthOf(parts) * 1000)).toBeNull();
  });
  it('explains every punch it uses', () => {
    const taught = new Set(TECHNIQUES.map((t) => t.hit));
    for (const c of COMBOS) for (const h of c.hits) expect(taught.has(h) || taught.has('1b'), h).toBe(true);
    expect(named(['1', '2', '3'])).toBe('Jab, cross, lead hook');
  });
});

describe('boxing history', () => {
  it('suggests the next level once there are enough rounds, and never goes back', () => {
    expect(suggestedLevel([])).toBe(1);
    const six = Array.from({ length: 6 }, (_, i) => bout(`a${i}`));
    expect(suggestedLevel(six.slice(1))).toBe(1);
    expect(suggestedLevel(six)).toBe(2);
    expect(suggestedLevel([...six, bout('x', { level: 2, done: 24, rounds: 24 })])).toBe(3);
  });
  it('adds up rounds, minutes and milestones', () => {
    const done = [bout('a'), bout('b', { localDate: day(8), startedAt: 2, done: 7, workSeconds: 420 })];
    expect(boxingTotals(done, day(8))).toEqual({ sessions: 2, rounds: 11, minutes: 11, week: 7, daysThisWeek: 1, longest: 7 });
    const twice = [...done, bout('c', { localDate: day(8), startedAt: 3 }), bout('d', { localDate: day(9), startedAt: 4 })];
    expect(boxingTotals(twice, day(9)).daysThisWeek).toBe(2);
    expect(boxingGoals(done).slice(0, 3)).toEqual([{ goal: 1, reached: day(0) }, { goal: 10, reached: day(8) }, { goal: 25, reached: null }]);
  });
  it('goes through a backup, and backups from before still open', () => {
    const boxing = { ...DEFAULT_BOXING, minutes: 20, stance: 'southpaw' as const, voice: true, beeps: false };
    const data = { sessions: [], sets: [], adjustments: [], pushups: [], boxing: [bout('a')], settings: { ...DEFAULT_SETTINGS, boxing } };
    expect(readBackup(toBackup(data)).data).toEqual(data);
    const { boxing: _, ...file } = JSON.parse(toBackup(data));
    delete file.settings.boxing;
    const old = readBackup(JSON.stringify(file)).data;
    expect([old.boxing, old.settings.boxing]).toEqual([[], DEFAULT_BOXING]);
    expect(() => readBackup(toBackup({ ...data, boxing: [bout('a', { done: 9 })] }))).toThrow();
  });
});

describe('the moving figure', () => {
  it('keeps the same shapes all the way through every exercise', () => {
    for (const [id, m] of Object.entries(MOVES)) {
      const tones = (t: number) => frame(m, t).map((s) => s.tone).join();
      for (const t of [0.3, 0.7, 1]) expect(tones(t), id).toBe(tones(0));
      for (const t of [0, 0.5, 1]) for (const s of frame(m, t)) expect(s.d, id).not.toMatch(/NaN|Infinity/);
    }
  });
  it('and through every punch, standing or seated, with either hand in front', () => {
    for (const hit of Object.keys(HIT_NAME) as Hit[]) for (const southpaw of [false, true]) for (const seated of [false, true]) {
      const b = { hits: [hit, '2' as const], beat: 500, every: 3000, southpaw, seated };
      const tones = boxerFrame(b, 0).map((s) => s.tone).join();
      for (let ms = 0; ms < 3000; ms += 130) {
        const shapes = boxerFrame(b, ms);
        expect(shapes.map((s) => s.tone).join()).toBe(tones);
        expect(shapes.some((s) => /NaN|Infinity/.test(s.d)), hit).toBe(false);
      }
    }
  });
});

describe('boxing XP', () => {
  it('pays a little for time punching, up to a daily limit', () => {
    const one = bout('a', { workSeconds: 240 });
    expect([...boxingXp([one]).values()]).toEqual([20]);
    const more = [bout('b', { startedAt: 3, workSeconds: 600 }), one, bout('c', { startedAt: 4, workSeconds: 600 }), bout('d', { localDate: day(1), startedAt: 5, workSeconds: 60 })];
    expect(Object.fromEntries(boxingXp(more))).toEqual({ a: 20, b: 40, c: 0, d: 5 });
  });
  it('is the same seated, and never changes what lifting earned', () => {
    expect(boxingXp([bout('a', { seated: true })]).get('a')).toBe(boxingXp([bout('a')]).get('a'));
    const history = { sessions: [], sets: [], boxing: [bout('a', { workSeconds: 240 })] };
    expect(totalXp(history)).toBe(20);
    expect(journey(history).xp).toBe(20);
  });
  it('can reach a rank by itself, once', () => {
    const boxing = Array.from({ length: 40 }, (_, i) => bout(`b${i}`, { localDate: day(i), startedAt: i + 1, workSeconds: 1200 }));
    const { rewards, xp } = journey({ sessions: [], sets: [], boxing });
    expect(xp).toBe(2400);
    expect(rewards.map((r) => r.kind)).toEqual(['rank']);
  });
  it('starts with the voice off and every other sound on', () => {
    const { voice, bell, clapper, beeps } = DEFAULT_BOXING;
    expect([voice, bell, clapper, beeps]).toEqual([false, true, true, true]);
  });
});
