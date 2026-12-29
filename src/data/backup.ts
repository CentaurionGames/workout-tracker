import { lookup, MUSCLES, type Exercise, type ExerciseId } from '../config/exercises';
import { catalogOf, DEFAULT_PLAN, shortName, workoutName, type Plan, type Tweak } from '../config/plan';
import { DEFAULT_BOXING, GLOVE_TIMES, LENGTHS, type BoxingChoice } from '../logic/boxing';
import { inOrder } from '../logic/sessions';
import { finishOf } from '../config/finishes';
import { DEFAULT_SETTINGS, type AppData, type Marks, type Settings } from './storage';
import { PUSHUP_STYLES, SCHEMA_VERSION, type Adjustment, type BoxingSession, type LoggedSet, type PushupSet, type Session, type SkippedExercise } from './types';

const APP = 'workout-tracker';

export const toBackup = (data: AppData, now = new Date()): string => JSON.stringify({
  app: APP, schemaVersion: SCHEMA_VERSION, exportedAt: now.toISOString(),
  sessions: data.sessions, sets: data.sets, adjustments: data.adjustments, pushups: data.pushups, boxing: data.boxing, settings: data.settings,
}, null, 1);

type Raw = Record<string, unknown>;
class BadBackup extends Error {}

const isRaw = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
function need(ok: boolean, what: string): asserts ok {
  if (!ok) throw new BadBackup(`This backup has a problem (${what}), so nothing was changed.`);
}
const num = (v: unknown, what: string, min = 0, max = Number.MAX_SAFE_INTEGER): number => {
  need(typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max, what);
  return v;
};
const oneOf = <T extends string>(v: unknown, options: readonly T[], what: string): T => {
  need(options.includes(v as T), what);
  return v as T;
};
const text = (v: unknown, what: string): string => {
  need(typeof v === 'string' && v.length > 0 && v.length < 200, what);
  return v;
};
const date = (v: unknown): string => {
  need(typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)), 'a date');
  return v;
};
const list = (v: unknown, what: string): Raw[] => {
  need(Array.isArray(v) && v.every(isRaw), what);
  return v;
};
/** Every exercise in a record must be one this backup knows about. */
type Known = (v: unknown) => ExerciseId;
const knownTo = (plan: Plan): Known => {
  const ids = Object.keys(catalogOf(plan));
  return (v) => oneOf(v, ids, 'an exercise');
};
const variant = (v: unknown) => oneOf(v, ['standard', 'slow-lower', 'further'] as const, 'a variation');
/** Keeps "not asked" (missing) and "not answered" (null) apart. */
const pain = (raw: Raw, key: 'painBefore' | 'painAfter' | 'painNextMorning'): Partial<Session> =>
  raw[key] === undefined ? {} : { [key]: raw[key] === null ? null : num(raw[key], 'a pain score', 0, 10) };

const specs = (raw: unknown, exercise: Known): Session['specs'] => {
  need(isRaw(raw), 'planned sets');
  return Object.fromEntries(Object.entries(raw).map(([id, v]) => {
    need(isRaw(v), 'planned sets');
    return [exercise(id), { sets: num(v.sets, 'planned sets', 1, 20), lo: num(v.lo, 'a rep range', 1, 99), hi: num(v.hi, 'a rep range', 1, 99) }];
  }));
};

const tweak = (raw: unknown): Tweak => {
  need(isRaw(raw), 'an exercise');
  return {
    ...(raw.sets === undefined ? {} : { sets: num(raw.sets, 'planned sets', 1, 20) }),
    ...(raw.lo === undefined ? {} : { lo: num(raw.lo, 'a rep range', 1, 99) }),
    ...(raw.hi === undefined ? {} : { hi: num(raw.hi, 'a rep range', 1, 99) }),
    ...(raw.startKg === undefined ? {} : { startKg: num(raw.startKg, 'a weight', 0, 500) }),
    ...(raw.restSeconds === undefined ? {} : { restSeconds: num(raw.restSeconds, 'a rest time', 0, 900) }),
  };
};

const customExercise = (raw: Raw): Exercise => {
  const cues = raw.cues ?? [];
  need(Array.isArray(cues) && cues.length <= 20 && cues.every((c) => typeof c === 'string' && c.length < 500), 'an exercise note');
  need(raw.videoId === undefined || (typeof raw.videoId === 'string' && /^[\w-]{11}$/.test(raw.videoId)), 'a video');
  const id = text(raw.id, 'an exercise');
  need(id.startsWith('own-'), 'an exercise');
  return {
    id, name: text(raw.name, 'an exercise name'), sets: num(raw.sets, 'planned sets', 1, 20),
    lo: num(raw.lo, 'a rep range', 1, 99), hi: num(raw.hi, 'a rep range', 1, 99), startKg: num(raw.startKg, 'a weight', 0, 500),
    restSeconds: num(raw.restSeconds, 'a rest time', 0, 900),
    ladder: oneOf(raw.ladder, ['dial', 'bodyweight-dial', 'variant', 'fixed'] as const, 'an exercise type'),
    implements: num(raw.implements, 'an exercise', 1, 2), sides: num(raw.sides, 'an exercise', 1, 2) as 1 | 2,
    muscle: oneOf(raw.muscle, MUSCLES, 'a muscle'), leg: raw.leg === true, footLoad: raw.footLoad === true,
    cues: cues as string[], ...(raw.videoId ? { videoId: raw.videoId as string } : {}),
  };
};

function plan(raw: unknown): Plan {
  if (raw === DEFAULT_PLAN) return DEFAULT_PLAN;
  need(isRaw(raw) && isRaw(raw.tweaks), 'the plan');
  const custom = list(raw.custom, 'your exercises').map(customExercise);
  const checked: Plan = {
    workouts: [], custom,
    tweaks: Object.fromEntries(Object.entries(raw.tweaks).map(([id, v]) => [id, tweak(v)])),
    days: [],
  };
  const exercise = knownTo(checked);
  need(Array.isArray(raw.days) && raw.days.length > 0, 'training days');
  checked.days = raw.days.map((d) => num(d, 'training days', 0, 6));
  checked.workouts = list(raw.workouts, 'the plan').map((w) => {
    need(Array.isArray(w.exercises), 'the plan');
    return { id: text(w.id, 'the plan'), name: text(w.name, 'a workout name'), exercises: w.exercises.map(exercise) };
  });
  need(checked.workouts.some((w) => w.exercises.length > 0), 'the plan');
  return checked;
}

function session(raw: Raw, exercise: Known): Session {
  const live = raw.live;
  const status = oneOf(raw.status, ['active', 'finished', 'ended', 'rest'] as const, 'a workout');
  need(Array.isArray(raw.exercises), 'a workout');
  return {
    id: text(raw.id, 'a workout'), workout: text(raw.workout, 'a workout'),
    ...(raw.workoutName === undefined ? {} : { workoutName: text(raw.workoutName, 'a workout name') }),
    exercises: raw.exercises.map(exercise),
    ...(raw.specs === undefined ? {} : { specs: specs(raw.specs, exercise) }), startedAt: num(raw.startedAt, 'a start time'),
    finishedAt: raw.finishedAt === null ? null : num(raw.finishedAt, 'a finish time'),
    localDate: date(raw.localDate), timeZone: text(raw.timeZone, 'a time zone'),
    ...pain(raw, 'painBefore'), ...pain(raw, 'painAfter'), ...pain(raw, 'painNextMorning'),
    skipped: list(raw.skipped, 'a skipped exercise').map((s): SkippedExercise => ({
      exerciseId: exercise(s.exerciseId), reason: oneOf(s.reason, ['pain', 'choice'] as const, 'a skipped exercise'),
      ...(s.replacedBy === undefined ? {} : { replacedBy: exercise(s.replacedBy) }),
    })),
    status,
    ...(isRaw(raw.look) ? { look: { theme: word(raw.look.theme, 'dial-blue'), finish: word(raw.look.finish, 'blue') } } : {}),
    ...(status === 'active' ? { live: {
      warmedUp: true, restEndsAt: null, restSeconds: 0,
      current: isRaw(live) && live.current ? exercise(live.current) : null,
    } } : {}),
  };
}

const loggedSet = (raw: Raw, exercise: Known): LoggedSet => ({
  sessionId: text(raw.sessionId, 'a set'), exerciseId: exercise(raw.exerciseId), n: num(raw.n, 'a set', 1, 20),
  weightKg: num(raw.weightKg, 'a weight', 0, 500), reps: num(raw.reps, 'reps', 0, 999), variant: variant(raw.variant),
  targetReps: num(raw.targetReps, 'a target', 0, 999), suggestedKg: num(raw.suggestedKg, 'a weight', 0, 500),
  localDate: date(raw.localDate), loggedAt: num(raw.loggedAt, 'a time'), updatedAt: num(raw.updatedAt, 'a time'),
});

function adjustment(raw: Raw, exercise: Known): Adjustment {
  const base = { exerciseId: exercise(raw.exerciseId), createdAt: num(raw.createdAt, 'a time'), localDate: date(raw.localDate) };
  if (oneOf(raw.kind, ['keep', 'set'] as const, 'a choice') === 'keep') return { ...base, kind: 'keep' };
  return {
    ...base, kind: 'set',
    ...(raw.weightKg === undefined ? {} : { weightKg: num(raw.weightKg, 'a weight', 0, 500) }),
    ...(raw.variant === undefined ? {} : { variant: variant(raw.variant) }),
    ...(raw.target === undefined ? {} : { target: num(raw.target, 'a target', 1, 999) }),
  };
}

const pushup = (raw: Raw): PushupSet => ({
  id: text(raw.id, 'pushups'), style: oneOf(raw.style, PUSHUP_STYLES, 'pushups'), reps: num(raw.reps, 'pushups', 1, 999),
  localDate: date(raw.localDate), loggedAt: num(raw.loggedAt, 'a time'), updatedAt: num(raw.updatedAt, 'a time'),
});

const boxed = (raw: Raw): BoxingSession => {
  const rounds = num(raw.rounds, 'a boxing workout', 1, 99);
  return {
    id: text(raw.id, 'a boxing workout'), minutes: num(raw.minutes, 'a boxing workout', 1, 120), level: num(raw.level, 'a boxing workout', 1, 3) as 1 | 2 | 3,
    seated: raw.seated === true, rounds, done: num(raw.done, 'a boxing workout', 0, rounds), workSeconds: num(raw.workSeconds, 'a boxing workout', 0, 7200),
    painBefore: raw.painBefore == null ? null : num(raw.painBefore, 'a pain score', 0, 10),
    localDate: date(raw.localDate), startedAt: num(raw.startedAt, 'a start time'), updatedAt: num(raw.updatedAt, 'a time'),
  };
};
/** Only how the next one is set up, so anything odd goes back to the usual instead of stopping the restore. */
const boxingChoice = (v: unknown): BoxingChoice => {
  const raw = isRaw(v) ? v : {};
  const usual = DEFAULT_BOXING;
  const one = <T>(x: unknown, options: readonly T[], or: T): T => (options.includes(x as T) ? x as T : or);
  return {
    minutes: one(raw.minutes, LENGTHS, usual.minutes as 10), level: one(raw.level, [1, 2, 3] as const, usual.level), seated: raw.seated === true,
    stance: one(raw.stance, ['orthodox', 'southpaw'] as const, usual.stance), voice: raw.voice === true, bell: raw.bell !== false, clapper: raw.clapper !== false, beeps: raw.beeps !== false,
    gloves: one(raw.gloves, GLOVE_TIMES, usual.gloves as 90),
  };
};

const word = (v: unknown, usual: string): string => (typeof v === 'string' && /^[a-z-]{1,40}$/.test(v) ? v : usual);
const marks = (v: unknown): Marks => {
  need(isRaw(v), 'your collection');
  return Object.fromEntries(Object.entries(v).map(([id, d]) => [id.slice(0, 120), date(d)]));
};

function settings(raw: unknown): Settings {
  need(isRaw(raw), 'settings');
  const s = { ...DEFAULT_SETTINGS, ...raw } as Settings;
  need(isRaw(s.painLimits), 'pain limits');
  need(Array.isArray(s.plateKg) && Array.isArray(s.legExtensionChecks), 'settings');
  return {
    plan: plan(s.plan),
    painLimits: {
      reduceFrom: num(s.painLimits.reduceFrom, 'pain limits', 1, 10),
      restFrom: num(s.painLimits.restFrom, 'pain limits', 1, 10),
    },
    theme: word(s.theme, 'dial-blue'), extras: s.extras === 'quiet' || s.extras === 'off' ? s.extras : 'full', surprise: s.surprise === true,
    dialSound: word(s.dialSound, 'off'), restScene: word(s.restScene, 'ring'), numberStyle: word(s.numberStyle, 'plain'),
    title: Array.isArray(s.title) ? s.title.filter((t) => typeof t === 'string').slice(0, 3).map((t) => t.slice(0, 60)) : [],
    notes: list(s.notes, 'a note').map((n) => ({ text: String(n.text ?? '').slice(0, 2000), date: date(n.date) })),
    found: marks(s.found), seen: marks(s.seen), stretched: marks(s.stretched), boxing: boxingChoice(s.boxing),
    restSound: s.restSound === true, useLegExtension: s.useLegExtension === true,
    installHintHidden: s.installHintHidden === true, dialFinish: finishOf(s.dialFinish),
    legExtensionChecks: s.legExtensionChecks.map((c) => c === true),
    plateKg: s.plateKg.map((kg) => num(kg, 'a plate', 0, 100)),
  };
}

export interface BackupPreview {
  data: AppData;
  sessions: number;
  sets: number;
  from: string | null;
  to: string | null;
}

/** Checks every record before anything is touched. Throws a message that can be shown as it is. */
export function readBackup(contents: string): BackupPreview {
  let raw: unknown;
  try {
    raw = JSON.parse(contents);
  } catch {
    throw new BadBackup("That file isn't a backup. Choose the .json file saved from this app.");
  }
  if (!isRaw(raw) || raw.app !== APP) throw new BadBackup("That file isn't a backup from this app.");
  // Version 1 had no plan and no `specs`. Leaving those out means the original plan, so nothing needs converting.
  if (num(raw.schemaVersion, 'its version', 1) > SCHEMA_VERSION) {
    throw new BadBackup('That backup is from a newer version of the app. Update the app first, then try again.');
  }
  const checked = settings(raw.settings);
  const exercise = knownTo(checked.plan);
  const sessions = list(raw.sessions, 'workouts').map((s) => session(s, exercise));
  const ids = new Set(sessions.map((s) => s.id));
  const sets = list(raw.sets, 'sets').map((s) => loggedSet(s, exercise));
  need(sets.every((s) => ids.has(s.sessionId)), 'a set without a workout');
  const days = inOrder(sessions);
  return {
    data: {
      sessions, sets, adjustments: list(raw.adjustments ?? [], 'choices').map((a) => adjustment(a, exercise)),
      // Backups from before pushups and boxing have none.
      pushups: list(raw.pushups ?? [], 'pushups').map(pushup),
      boxing: list(raw.boxing ?? [], 'boxing').map(boxed), settings: checked,
    },
    sessions: sessions.length, sets: sets.length,
    from: days[0]?.localDate ?? null, to: days.at(-1)?.localDate ?? null,
  };
}

const CSV_COLUMNS = [
  'date', 'workout', 'exercise', 'set', 'weight_kg', 'reps', 'each_side', 'variation', 'target_reps', 'suggested_kg',
  'pain_before', 'pain_after', 'pain_next_morning', 'session_status', 'session_id',
] as const;

/** One row for each set, oldest first. */
export function toCsv(data: AppData): string {
  const { plan } = data.settings;
  const catalog = catalogOf(plan);
  const rows = inOrder(data.sessions).flatMap((s) => data.sets
    .filter((x) => x.sessionId === s.id)
    .sort((a, b) => s.exercises.indexOf(a.exerciseId) - s.exercises.indexOf(b.exerciseId)
      || a.exerciseId.localeCompare(b.exerciseId) || a.n - b.n)
    .map((x) => [
      x.localDate, shortName(workoutName(s.workout, plan, s.workoutName)), lookup(catalog, x.exerciseId).name, x.n, x.weightKg, x.reps,
      lookup(catalog, x.exerciseId).sides === 2 ? 'yes' : 'no', x.variant, x.targetReps, x.suggestedKg,
      s.painBefore ?? '', s.painAfter ?? '', s.painNextMorning ?? '', s.status, s.id,
    ]));
  // Names are typed by hand, and a spreadsheet would run one that starts like a formula.
  const safe = (v: string | number) => (typeof v === 'string' && /^[=+\-@\t]/.test(v) ? `'${v}` : String(v));
  const cell = (raw: string | number) => (/[",\n]/.test(String(raw)) ? `"${safe(raw).replaceAll('"', '""')}"` : safe(raw));
  return [CSV_COLUMNS, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
