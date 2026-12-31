import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { AppStore, historyOf } from '../src/app/store';
import { swapOptions } from '../src/config/exercises';
import { catalogOf, DEFAULT_PLAN, exercisesFor, splitPlan, threeDayPlan, usesLegAttachment, usesSplitPlan, usesThreeDayPlan, withLegAttachment, withNewTriceps, withoutLegAttachment, workoutName, type Plan } from '../src/config/plan';
import { readBackup, toBackup, toCsv } from '../src/data/backup';
import { DEFAULT_SETTINGS, LocalStorage } from '../src/data/storage';
import { totalXp, xpBySession } from '../src/game/xp';
import { minutesFor, nextPlannedDay } from '../src/logic/describe';
import { addExercise, addWorkout, deleteCustom, isUsable, moveExercise, moveWorkout, originalPlan, removeExercise, removeWorkout, renameWorkout, saveCustom, tweakExercise, youtubeId } from '../src/logic/editPlan';
import { exerciseState } from '../src/logic/progression';
import { isOffForPain, painSwaps } from '../src/logic/pain';
import { nextWorkout } from '../src/logic/sessions';
import { streak } from '../src/logic/streak';
import { day, fullWorkout, Log } from './helpers';
import { simulate } from './simulate';

const own = { id: 'own-1', name: '=Face pull, light', sets: 3, lo: 12, hi: 15, startKg: 5, restSeconds: 60, ladder: 'dial' as const, implements: 2, sides: 1 as const, muscle: 'shoulders' as const, leg: false, footLoad: false, cues: ['Slow'] };

describe('editing the plan', () => {
  it('leaves past XP, sessions and streak alone', () => {
    const data = simulate(200, day(200));
    const before = { sessions: data.sessions, sets: data.sets, adjustments: data.adjustments };
    let plan: Plan = DEFAULT_PLAN;
    for (const id of Object.keys(catalogOf())) plan = tweakExercise(plan, id, { sets: 5, lo: 3, hi: 6, restSeconds: 30 });
    plan = { ...removeWorkout(addExercise(plan, 'B', 'curl'), 'A'), days: [2, 4] };
    const after = { ...before, plan };
    expect(xpBySession(after)).toEqual(xpBySession(before));
    expect(totalXp(after)).toBe(totalXp(before));
    expect(streak(after, day(200))).toEqual(streak(before, day(200)));
  });
  it('keeps the weight and moves the target into a new rep range', () => {
    const h = new Log().series('flat-press', 16, [[8, 8, 8], [9, 9, 9]]).history;
    const old = exerciseState(h, 'flat-press', day(4));
    const now = exerciseState({ ...h, plan: tweakExercise(DEFAULT_PLAN, 'flat-press', { lo: 12, hi: 15 }) }, 'flat-press', day(4));
    expect(now.kg).toBe(old.kg);
    expect(now.target).toBe(12);
    expect(now.run).toEqual([]);
    expect(now.entries).toHaveLength(2);
  });
  it('a change to another exercise alters nothing', () => {
    const h = new Log().series('flat-press', 16, [[8, 8, 8], [9, 9, 9]]).history;
    const plan = tweakExercise(DEFAULT_PLAN, 'curl', { sets: 5 });
    expect(exerciseState({ ...h, plan }, 'flat-press', day(4))).toEqual(exerciseState(h, 'flat-press', day(4)));
  });
  it('goes round however many workouts there are, skipping empty and removed ones', () => {
    const log = new Log();
    log.add(0, 'A', fullWorkout('A'));
    log.add(2, 'B', fullWorkout('B'));
    let plan = addWorkout(DEFAULT_PLAN, 'w-c');
    expect(plan.workouts[2]!.name).toBe('Workout C');
    expect(nextWorkout({ ...log.history, plan })).toBe('A');
    plan = addExercise(plan, 'w-c', 'curl');
    expect(nextWorkout({ ...log.history, plan })).toBe('w-c');
    expect(nextWorkout({ ...log.history, plan: removeWorkout(plan, 'B') })).toBe('w-c');
    expect(nextWorkout({ ...log.history, plan: moveWorkout(plan, 'w-c', -1) })).toBe('A');
  });
  it('uses the chosen days', () => {
    expect(nextPlannedDay(day(0), [2, 6])).toBe(day(1));
    expect(nextPlannedDay(day(1), [2, 6])).toBe(day(5));
  });
  it('always leaves something to train', () => {
    const one = removeWorkout(DEFAULT_PLAN, 'A');
    expect(isUsable(one)).toBe(true);
    expect(isUsable(removeWorkout(one, 'B'))).toBe(false);
  });
  it('moves, removes and deletes exercises, and can go back', () => {
    expect(exercisesFor('A', moveExercise(DEFAULT_PLAN, 'A', 'flat-press', -1))).toEqual(exercisesFor('A'));
    expect(exercisesFor('A', moveExercise(DEFAULT_PLAN, 'A', 'flat-press', 1))[1]).toBe('flat-press');
    const plan = addExercise(saveCustom(removeExercise(DEFAULT_PLAN, 'A', 'curl'), own), 'A', own.id);
    expect(exercisesFor('A', plan)).toContain(own.id);
    expect(exercisesFor('A', deleteCustom(plan, own.id))).not.toContain(own.id);
    expect(originalPlan(plan)).toEqual({ ...DEFAULT_PLAN, custom: [own] });
  });
  it.each([
    ['https://www.youtube.com/watch?v=abcDEF_1-23', 'abcDEF_1-23'], ['https://youtu.be/abcDEF_1-23?si=x', 'abcDEF_1-23'],
    ['https://m.youtube.com/watch?app=desktop&v=abcDEF_1-23&t=3', 'abcDEF_1-23'], ['youtube.com/shorts/abcDEF_1-23', 'abcDEF_1-23'],
    ['https://example.com/abcDEF_1-23', null], ['hello', null],
  ])('reads the video from %s', (link, id) => expect(youtubeId(link)).toBe(id));
});

describe('an edited plan in use', () => {
  it('starts with a swapped exercise in place of the planned one', async () => {
    const store = new AppStore(new LocalStorage('swap-test'), { read: () => [], write: () => {} });
    await store.load();
    store.saveSettings({ plan: threeDayPlan(DEFAULT_PLAN) });
    const s = store.startWorkout(0, [], new Map([['triceps-kickback', 'floor-press']]));
    expect(s.exercises).toEqual(['flat-press', 'one-arm-row', 'glute-bridge', 'lateral-raise', 'curl', 'floor-press', 'ab-roller']);
    expect(s.specs?.['floor-press']).toEqual({ sets: 2, lo: 8, hi: 12 });
  });
  it('keeps each session as planned that day, through a backup', async () => {
    const store = new AppStore(new LocalStorage('plan-test'), { read: () => [], write: () => {} });
    await store.load();
    const plan = tweakExercise(addExercise(saveCustom(DEFAULT_PLAN, own), 'A', own.id), 'curl', { sets: 4 });
    store.saveSettings({ plan });
    store.startWorkout(0, []);
    const s = store.get().sessions[0]!;
    expect(s.exercises).toContain(own.id);
    expect(s.specs?.curl?.sets).toBe(4);
    store.finishSet(s, { exerciseId: own.id, n: 1, weightKg: 5, reps: 12, variant: 'standard', targetReps: 12, suggestedKg: 5 });
    const { sessions, sets, adjustments, pushups, boxing, settings } = store.get();
    const data = { sessions, sets, adjustments, pushups, boxing, settings };
    const back = readBackup(toBackup(data)).data;
    // A backup drops any rest timer that was running, and which device it was on.
    expect(back.sessions).toEqual(sessions.map(({ device: _, ...x }) => ({ ...x, live: { ...x.live, restEndsAt: null, restSeconds: 0 } })));
    expect(back.settings.plan).toEqual(plan);
    expect(toCsv(data)).toContain(`"'=Face pull, light"`);
    // XP arrives once the workout has ended.
    const ended = sessions.map((x) => ({ ...x, status: 'finished' as const }));
    expect(totalXp({ ...historyOf(store.get()), sessions: ended })).toBeGreaterThan(0);
  });
  it('reads a backup made before plans could be edited', () => {
    const data = simulate(30, day(30));
    const raw = JSON.parse(toBackup(data));
    raw.schemaVersion = 1;
    delete raw.settings.plan;
    expect(readBackup(JSON.stringify(raw)).data.settings.plan).toEqual(DEFAULT_PLAN);
  });
  it('refuses a plan naming an unknown exercise', () => {
    const plan = addExercise(DEFAULT_PLAN, 'A', 'nope');
    expect(() => readBackup(toBackup({ sessions: [], sets: [], adjustments: [], pushups: [], boxing: [], settings: { ...DEFAULT_SETTINGS, plan } }))).toThrow();
  });
});

describe('the three-day plan', () => {
  const three = threeDayPlan({ ...tweakExercise(saveCustom(DEFAULT_PLAN, own), 'curl', { sets: 4 }), days: [1, 3, 5, 6] });

  it('keeps the days, changes to exercises and own exercises', () => {
    expect(three.days).toEqual([1, 3, 5, 6]);
    expect(three.tweaks.curl).toEqual({ sets: 4 });
    expect(three.custom).toEqual([own]);
    expect(usesThreeDayPlan(three)).toBe(true);
    expect(usesThreeDayPlan(DEFAULT_PLAN)).toBe(false);
    expect(usesThreeDayPlan(renameWorkout(three, 'C', 'Legs'))).toBe(false);
  });
  it('names only exercises that come with the app, and survives a backup', () => {
    const catalog = catalogOf(DEFAULT_PLAN);
    for (const w of three.workouts) for (const id of w.exercises) expect(catalog[id], id).toBeDefined();
    const back = readBackup(toBackup({ sessions: [], sets: [], adjustments: [], pushups: [], boxing: [], settings: { ...DEFAULT_SETTINGS, plan: three } })).data;
    expect(back.settings.plan).toEqual(three);
  });
  it('goes round A, B, C and keeps the past', () => {
    const log = new Log();
    log.add(0, 'A', fullWorkout('A'));
    const h = { ...log.history, plan: three };
    expect(nextWorkout(h)).toBe('B');
    log.add(2, 'B', fullWorkout('B'));
    expect(nextWorkout({ ...log.history, plan: three })).toBe('C');
    log.add(4, 'C', { curl: { reps: [10, 10] } }, { exercises: ['curl'] });
    expect(nextWorkout({ ...log.history, plan: three })).toBe('A');
    expect(xpBySession({ ...log.history, plan: three })).toEqual(xpBySession(log.history));
  });
  it('has heavy leg work in one workout only, arms in all three, and triceps in two', () => {
    const catalog = catalogOf(three);
    const heavy = three.workouts.filter((w) => w.exercises.some((id) => catalog[id]!.leg && catalog[id]!.footLoad));
    expect(heavy.map((w) => w.id)).toEqual(['C']);
    for (const w of three.workouts) expect(w.exercises).toContain('curl');
    const days = (id: string) => three.workouts.filter((w) => w.exercises.includes(id)).map((w) => w.id);
    expect([days('triceps-kickback'), days('close-grip-press'), days('triceps-extension')]).toEqual([['A'], ['C'], []]);
  });
  it('offers other triceps exercises, but none already in the workout', () => {
    expect(swapOptions('triceps-extension', ['curl', 'triceps-extension'])).toEqual(['triceps-kickback', 'close-grip-press', 'floor-press']);
    expect(swapOptions('triceps-kickback', ['triceps-kickback', 'floor-press'])).toEqual(['close-grip-press']);
    expect(swapOptions('curl', ['curl'])).toEqual([]);
  });
});

describe('the even split', () => {
  const split = splitPlan({ ...saveCustom(DEFAULT_PLAN, own), days: [1, 4, 6] });
  const catalog = catalogOf(split);

  it('keeps the days and own exercises, and is left alone on opening', () => {
    expect(split).toMatchObject({ days: [1, 4, 6], custom: [own] });
    expect(usesSplitPlan(split)).toBe(true);
    expect(usesSplitPlan(threeDayPlan(split))).toBe(false);
    expect(withNewTriceps(split)).toBe(split);
  });
  it('trains each upper-body area and the core in two workouts, and legs in one', () => {
    const count = (test: (id: string) => boolean) => split.workouts.filter((w) => w.exercises.some(test)).length;
    for (const m of ['chest', 'back', 'shoulders', 'core']) expect(count((id) => catalog[id]!.muscle === m), m).toBe(2);
    expect(count((id) => id === 'curl')).toBe(2);
    expect(count((id) => id === 'close-grip-press' || id === 'triceps-kickback')).toBe(2);
    expect(count((id) => catalog[id]!.leg)).toBe(1);
  });
  it('has workouts of about the same length, with the leg attachment or without', () => {
    const minutes = (p: Plan) => p.workouts.map((w) => minutesFor(w.exercises.map((id) => catalog[id]!)));
    expect(minutes(split)).toEqual([40, 40, 45]);
    expect(minutes(withLegAttachment(split, false))).toEqual([40, 45, 45]);
  });
  it('gives the glute bridge\'s place to the leg attachment, whichever is set up first', () => {
    const on = withLegAttachment(split, false);
    expect(exercisesFor('split-2', on)).toEqual(['goblet-squat', 'one-arm-row', 'romanian-deadlift', 'leg-extension', 'curl']);
    expect(splitPlan(withLegAttachment(threeDayPlan(split), false))).toEqual(on);
    expect(usesSplitPlan(on)).toBe(true);
    expect(withoutLegAttachment(on)).toEqual(split);
  });
  it('has both ab exercises in two workouts', () => {
    expect(split.workouts.filter((w) => w.exercises.includes('dead-bug') && w.exercises.includes('ab-roller')).map((w) => w.id)).toEqual(['split-1', 'split-3']);
  });
  it('has something seated for everything that is off on a sore day', () => {
    for (const w of split.workouts) {
      const swaps = painSwaps(w.exercises);
      for (const id of w.exercises) if (isOffForPain(catalog[id]!)) expect(swaps.has(id), id).toBe(true);
    }
  });
  it('starts from its first workout, and leaves the names of past sessions alone', () => {
    const log = new Log();
    log.add(0, 'B', fullWorkout('B'));
    expect(nextWorkout({ ...log.history, plan: split })).toBe('split-1');
    log.add(2, 'split-1', { curl: { reps: [10, 10] } }, { exercises: ['curl'] });
    expect(nextWorkout({ ...log.history, plan: split })).toBe('split-2');
    expect(workoutName('B', split, 'Shoulders & Core')).toBe('Shoulders & Core');
  });
});

describe('a plan saved before', () => {
  const saved = (...lists: string[]): Plan => ({
    ...DEFAULT_PLAN, days: [2, 4, 6], tweaks: { curl: { sets: 4 } }, custom: [own],
    workouts: lists.map((l, i) => ({ id: `w${i}`, name: `Mine ${i}`, exercises: l.split(' ') })),
  });
  const lists = (p: Plan) => p.workouts.map((w) => w.exercises);

  it('gets the new three-day workouts from either older version, and keeps everything else', () => {
    for (const [a, b, c] of [['triceps-extension', 'triceps-extension curl', 'triceps-extension'], ['triceps-kickback', 'curl', 'triceps-kickback']] as const) {
      const old = saved(`flat-press one-arm-row glute-bridge lateral-raise curl ${a} ab-roller`, `incline-press chest-row glute-bridge shoulder-press rear-delt-fly ${b} dead-bug`,
        `goblet-squat romanian-deadlift incline-press chest-row side-leg-raise lateral-raise curl ${c}`);
      const now = withNewTriceps(old);
      expect(lists(now)).toEqual(lists(threeDayPlan(DEFAULT_PLAN)));
      expect(now).toMatchObject({ days: old.days, tweaks: old.tweaks, custom: old.custom });
      expect(now.workouts.map((w) => w.name)).toEqual(['Mine 0', 'Mine 1', 'Mine 2']);
      expect(withNewTriceps(now)).toBe(now);
    }
  });
  it('takes turns in a plan of the owner\'s own, and never doubles up', () => {
    expect(lists(withNewTriceps(saved('curl triceps-extension', 'triceps-extension', 'dead-bug', 'triceps-extension triceps-kickback'))))
      .toEqual([['curl', 'triceps-kickback'], ['close-grip-press'], ['dead-bug'], ['close-grip-press', 'triceps-kickback']]);
    expect(lists(withNewTriceps(saved('curl triceps-extension', 'dead-bug')))).toEqual([['curl', 'triceps-kickback', 'close-grip-press'], ['dead-bug']]);
    const other = saved('curl', 'floor-press');
    expect(withNewTriceps(other)).toBe(other);
  });
  it('is brought up to date on opening, once, without touching a workout under way', async () => {
    const open = async () => {
      const store = new AppStore(new LocalStorage('old-plan'), { read: () => [], write: () => {} });
      await store.load();
      return store;
    };
    const first = await open();
    const old = saved('curl triceps-extension', 'side-leg-raise');
    first.saveSettings({ plan: old, useLegExtension: true });
    const session = first.startWorkout(0, []);
    expect(session.exercises).toEqual(['curl', 'triceps-extension']);
    await first.flush();
    await new Promise((r) => setTimeout(r, 50));

    const second = await open();
    expect(lists(second.get().settings.plan)).toEqual([['curl', 'triceps-kickback', 'close-grip-press'], ['leg-extension']]);
    expect(second.get().settings.useLegExtension).toBe(false);
    expect(second.get().sessions[0]!.exercises).toEqual(session.exercises);
    // Taking it out again by hand is left alone.
    second.saveSettings({ plan: withoutLegAttachment(second.get().settings.plan) });
    await new Promise((r) => setTimeout(r, 50));
    expect(usesLegAttachment((await open()).get().settings.plan)).toBe(false);
  });
  it('leaves a kickbacks-only plan put together later alone', async () => {
    const store = new AppStore(new LocalStorage('kickbacks'), { read: () => [], write: () => {} });
    await store.load();
    const plan = saved('flat-press one-arm-row glute-bridge lateral-raise curl triceps-kickback ab-roller', 'incline-press chest-row glute-bridge shoulder-press rear-delt-fly curl dead-bug',
      'goblet-squat romanian-deadlift incline-press chest-row side-leg-raise lateral-raise curl triceps-kickback');
    store.saveSettings({ plan });
    await new Promise((r) => setTimeout(r, 50));
    await store.load();
    expect(exercisesFor('w2', store.get().settings.plan)).toContain('close-grip-press');
    store.saveSettings({ plan });
    await new Promise((r) => setTimeout(r, 50));
    await store.load();
    expect(store.get().settings.plan).toEqual(plan);
  });
});

describe('the leg attachment', () => {
  const three = threeDayPlan(DEFAULT_PLAN);
  it('takes the place of the side-lying leg raise, and gives it back', () => {
    const on = withLegAttachment(three, true);
    expect(exercisesFor('C', on)).toEqual(['goblet-squat', 'romanian-deadlift', 'incline-press', 'chest-row', 'leg-extension', 'leg-curl', 'lateral-raise', 'curl', 'close-grip-press']);
    expect(exercisesFor('C', withLegAttachment(on, false))).not.toContain('leg-curl');
    expect(withoutLegAttachment(on)).toEqual(three);
    expect(withoutLegAttachment(three)).toBe(three);
  });
  it('joins the main leg day when there is no leg raise to replace', () => {
    const plan = { ...three, workouts: [{ id: 'x', name: 'X', exercises: ['curl'] }, { id: 'y', name: 'Y', exercises: ['goblet-squat', 'glute-bridge', 'curl'] }] };
    expect(exercisesFor('y', withLegAttachment(plan, true))).toEqual(['goblet-squat', 'glute-bridge', 'leg-extension', 'leg-curl', 'curl']);
    expect(exercisesFor('x', withLegAttachment(plan, true))).toEqual(['curl']);
  });
});
