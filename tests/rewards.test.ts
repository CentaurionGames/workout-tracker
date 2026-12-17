import { describe, expect, it } from 'vitest';
import { contrast, faded, themeVars } from '../src/app/look';
import { MUSCLES } from '../src/config/exercises';
import { readBackup, toBackup } from '../src/data/backup';
import type { AppData } from '../src/data/storage';
import { bossFight, bossKey, journey } from '../src/game/journey';
import { muscleLevel } from '../src/game/muscles';
import { BOSSES, CRATES, FACTS, factId, THEMES } from '../src/game/secrets';
import { news, occasion, shown, surprisePair } from '../src/game/show';
import { daysBetween } from '../src/logic/dates';
import { exerciseState } from '../src/logic/progression';
import { simulate } from './simulate';
import { day, fullWorkout, Log } from './helpers';

const END = '2026-06-30';
const year = simulate(400, END);
const whole = journey(year);

describe('rewards', () => {
  it('are the same after a backup is restored, and in any order', () => {
    const back = readBackup(toBackup(year)).data;
    expect(journey(back)).toEqual(whole);
    expect(journey({ ...back, sessions: [...back.sessions].reverse(), sets: [...back.sets].reverse() })).toEqual(whole);
  });
  it('once shown, stay after history is edited or deleted', () => {
    const before = shown(whole, year.settings);
    const marks = { found: before.dates, seen: {} };
    const less = journey({ ...year, sessions: year.sessions.slice(0, 5), sets: [] });
    const after = shown(less, marks);
    expect(less.rewards.length).toBeLessThan(whole.rewards.length);
    for (const key of ['has', 'ranks', 'themes', 'finishes'] as const) expect(after[key]).toEqual(before[key]);
  });
  it('a later session only ever adds', () => {
    const list = year.sessions;
    let had = new Set<string>();
    for (let n = 5; n <= list.length; n += 12) {
      const now = new Set(journey({ ...year, sessions: list.slice(0, n) }).rewards.map((r) => r.id));
      for (const id of had) expect(now).toContain(id);
      had = now;
    }
  });
  it('two weeks off removes nothing', () => {
    const log = new Log();
    for (let i = 0; i < 9; i++) log.add(i * 2, i % 2 ? 'B' : 'A', fullWorkout(i % 2 ? 'B' : 'A'));
    const before = journey(log.history);
    log.add(40, 'B', fullWorkout('B'));
    const after = journey(log.history);
    expect(after.rewards.slice(0, before.rewards.length)).toEqual(before.rewards);
    expect(after.xp).toBeGreaterThan(before.xp);
    for (const m of MUSCLES) expect(after.points[m]).toBeGreaterThanOrEqual(before.points[m]);
  });
  it('never go long without something in the first two years', () => {
    for (const seed of [3, 7, 99]) {
      const j = journey(simulate(730, END, seed));
      const dates = [...new Set(j.rewards.filter((r) => r.kind !== 'fact').map((r) => r.date))].sort();
      const gaps = dates.slice(1).map((d, i) => daysBetween(dates[i]!, d));
      expect(Math.max(...gaps)).toBeLessThanOrEqual(56);
    }
  }, 30_000); // Making up the history is slow, not the app.
  it('are quick to work out for a long history', () => {
    const long = simulate(1500, END);
    const start = performance.now();
    journey(long);
    expect(performance.now() - start).toBeLessThan(1500);
  }, 30_000);
});

describe('one moment for each session', () => {
  it('shows one big one at most, and loses nothing', () => {
    for (const id of new Set(whole.rewards.map((r) => r.sessionId))) {
      const list = whole.rewards.filter((r) => r.sessionId === id);
      const { moment, lines } = news(list, false);
      const all = [...(moment ? [moment] : []), ...lines];
      expect(new Set(all).size).toBe(all.length);
      for (const r of list) if (!['fact', 'meet-ghost'].includes(r.kind)) expect(all).toContain(r);
      expect(lines.filter((r) => r.kind === 'fact').length).toBeLessThanOrEqual(1);
      expect(news(list, true).moment).toBeNull();
    }
  });
});

describe('the bar agrees with the step-up rules', () => {
  const at = (rows: number[][], kg = 13.5) => {
    const log = new Log().series('flat-press', kg, rows);
    const state = exerciseState(log.history, 'flat-press', day(rows.length * 2));
    return { state, fight: bossFight(state, new Set()), won: journey(log.history).rewards.filter((r) => r.kind === 'boss') };
  };
  const table = [[8, 8, 8], [9, 9, 8], [9, 9, 9], [10, 10, 10], [11, 11, 10], [12, 12, 12], [12, 12, 12], [7, 7, 6]];
  it('falls with each better session, and is won only with the step up', () => {
    const health = table.slice(0, 6).map((_, i) => at(table.slice(0, i + 1)).fight!.health);
    expect(health).toEqual([...health].sort((a, b) => b - a));
    expect(health[0]).toBe(1);
    expect(at(table.slice(0, 5)).fight!.staggered).toBe(false);
    expect(at(table.slice(0, 6)).fight!.staggered).toBe(true);
    expect(at(table.slice(0, 6)).won).toEqual([]);
    const seven = at(table.slice(0, 7));
    expect(seven.state.suggestion.kg).toBe(16);
    expect(seven.won.map((r) => r.kg)).toEqual([16]);
  });
  it('does not refill after a worse session or a step back', () => {
    const low = at([[10, 10, 10]]).fight!.health;
    expect(at([[10, 10, 10], [8, 8, 8]]).fight!.health).toBe(low);
    const log = new Log().series('flat-press', 13.5, table.slice(0, 7)).series('flat-press', 16, [[7, 7, 6]], 14);
    const state = exerciseState(log.history, 'flat-press', day(16));
    expect(state.suggestion.kg).toBe(13.5);
    const won = new Set(journey(log.history).rewards.map((r) => r.id));
    expect(bossFight(state, won)).toMatchObject({ beaten: true, health: 0 });
  });
  it('needs two in a row', () => {
    expect(at([[12, 12, 12], [12, 12, 11], [12, 12, 12]]).won).toEqual([]);
  });
  it('shows no fight when there is nothing to step up to', () => {
    const log = new Log().series('med-ball-twist', 7, [[10, 10]]);
    expect(bossFight(exerciseState(log.history, 'med-ball-twist', day(2)), new Set())).toBeNull();
  });
  it('is empty once won', () => {
    const { state, fight } = at([[8, 8, 8]]);
    expect(bossFight(state, new Set([bossKey('flat-press', fight!.boss)]))!.health).toBe(0);
  });
});

describe('levels', () => {
  it('start at 1 and cost a little more each time', () => {
    expect(muscleLevel(0)).toEqual({ level: 1, into: 0, cost: 60 });
    expect(muscleLevel(60)).toEqual({ level: 2, into: 0, cost: 70 });
    expect(muscleLevel(129).level).toBe(2);
    expect(muscleLevel(130).level).toBe(3);
  });
});

describe('content', () => {
  it('has a source for every figure, and ids used once', () => {
    // The others only repeat the owner's own total back.
    for (const f of FACTS) if (['weight', 'height'].includes(f.ladder) && f.total !== 1_000_000) expect(f.source, factId(f)).toMatch(/^https:/);
    for (const ids of [FACTS.map(factId), CRATES.map((c) => String(c.n)), THEMES.map((t) => t.id), BOSSES.map((b) => b.id)]) expect(new Set(ids).size).toBe(ids.length);
  });
  it('arrives in order', () => {
    const at = CRATES.map((c) => c.sessions);
    expect(at).toEqual([...new Set(at)].sort((a, b) => a - b));
  });
  it('special days follow the calendar', () => {
    expect(occasion('2028-02-29', undefined).leapDay).toBe(true);
    expect(occasion('2026-03-13', undefined).friday13).toBe(true);
    expect(occasion('2026-04-13', undefined).friday13).toBe(false);
    expect(occasion('2027-02-28', '2024-02-29').birthday).toBe(3);
    expect(occasion('2024-02-29', '2024-02-29').birthday).toBe(0);
  });
  it('a surprise pair only uses what has been earned', () => {
    const s = shown(whole, year.settings as AppData['settings']);
    for (let n = 0; n < 200; n++) {
      const pair = surprisePair(s, n);
      expect(s.themes.map((t) => t.id)).toContain(pair.theme);
      expect(s.finishes).toContain(pair.dialFinish);
    }
  });
});

describe('every theme can be read', () => {
  const old = THEMES.map((t) => ({ ...faded([t.id], THEMES[0]!), id: `faded ${t.id}` }));
  it.each([...THEMES, ...old].map((t, i) => [i + 1, t] as const))('theme %i', (_, t) => {
    const v = themeVars(t);
    const page = t.light ? '#FFFFFF' : '#2A3037';
    for (const [words, on] of [
      [t.text, v['--fill']!], [t.text, v['--fill-top']!], [v['--link']!, page], [v['--on-rest']!, v['--rest-top']!],
      [v['--on-rest']!, v['--rest-bottom']!], ['#FFFFFF', v['--done']!], [v['--ink']!, '#FFFFFF'], [v['--rest-words']!, page],
    ] as const) expect(contrast(words, on)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(v['--blue']!, page)).toBeGreaterThanOrEqual(3);
  });
});
