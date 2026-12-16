import { EXERCISES } from '../config/exercises';
import { inOrder } from '../logic/sessions';
import { DEFAULT_SETTINGS, type AppData, type Settings } from './storage';
import { SCHEMA_VERSION, type Adjustment, type LoggedSet, type Session, type SkippedExercise } from './types';

const APP = 'workout-tracker';

export const toBackup = (data: AppData, now = new Date()): string => JSON.stringify({
  app: APP, schemaVersion: SCHEMA_VERSION, exportedAt: now.toISOString(),
  sessions: data.sessions, sets: data.sets, adjustments: data.adjustments, settings: data.settings,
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
const exercise = (v: unknown) => oneOf(v, Object.keys(EXERCISES) as (keyof typeof EXERCISES)[], 'an exercise');
const variant = (v: unknown) => oneOf(v, ['standard', 'slow-lower', 'further'] as const, 'a variation');
/** Keeps "not asked" (missing) and "not answered" (null) apart. */
const pain = (raw: Raw, key: 'painBefore' | 'painAfter' | 'painNextMorning'): Partial<Session> =>
  raw[key] === undefined ? {} : { [key]: raw[key] === null ? null : num(raw[key], 'a pain score', 0, 10) };

function session(raw: Raw): Session {
  const live = raw.live;
  const status = oneOf(raw.status, ['active', 'finished', 'ended', 'rest'] as const, 'a workout');
  need(Array.isArray(raw.exercises), 'a workout');
  return {
    id: text(raw.id, 'a workout'), workout: oneOf(raw.workout, ['A', 'B'] as const, 'a workout'),
    exercises: raw.exercises.map(exercise), startedAt: num(raw.startedAt, 'a start time'),
    finishedAt: raw.finishedAt === null ? null : num(raw.finishedAt, 'a finish time'),
    localDate: date(raw.localDate), timeZone: text(raw.timeZone, 'a time zone'),
    ...pain(raw, 'painBefore'), ...pain(raw, 'painAfter'), ...pain(raw, 'painNextMorning'),
    skipped: list(raw.skipped, 'a skipped exercise').map((s): SkippedExercise => ({
      exerciseId: exercise(s.exerciseId), reason: oneOf(s.reason, ['pain', 'choice'] as const, 'a skipped exercise'),
      ...(s.replacedBy === undefined ? {} : { replacedBy: exercise(s.replacedBy) }),
    })),
    status,
    ...(status === 'active' ? { live: {
      warmedUp: true, restEndsAt: null, restSeconds: 0,
      current: isRaw(live) && live.current ? exercise(live.current) : null,
    } } : {}),
  };
}

const loggedSet = (raw: Raw): LoggedSet => ({
  sessionId: text(raw.sessionId, 'a set'), exerciseId: exercise(raw.exerciseId), n: num(raw.n, 'a set', 1, 20),
  weightKg: num(raw.weightKg, 'a weight', 0, 500), reps: num(raw.reps, 'reps', 0, 999), variant: variant(raw.variant),
  targetReps: num(raw.targetReps, 'a target', 0, 999), suggestedKg: num(raw.suggestedKg, 'a weight', 0, 500),
  localDate: date(raw.localDate), loggedAt: num(raw.loggedAt, 'a time'), updatedAt: num(raw.updatedAt, 'a time'),
});

function adjustment(raw: Raw): Adjustment {
  const base = { exerciseId: exercise(raw.exerciseId), createdAt: num(raw.createdAt, 'a time'), localDate: date(raw.localDate) };
  if (oneOf(raw.kind, ['keep', 'set'] as const, 'a choice') === 'keep') return { ...base, kind: 'keep' };
  return {
    ...base, kind: 'set',
    ...(raw.weightKg === undefined ? {} : { weightKg: num(raw.weightKg, 'a weight', 0, 500) }),
    ...(raw.variant === undefined ? {} : { variant: variant(raw.variant) }),
    ...(raw.target === undefined ? {} : { target: num(raw.target, 'a target', 1, 999) }),
  };
}

function settings(raw: unknown): Settings {
  need(isRaw(raw), 'settings');
  const s = { ...DEFAULT_SETTINGS, ...raw } as Settings;
  need(isRaw(s.painLimits), 'pain limits');
  need(Array.isArray(s.plateKg) && Array.isArray(s.legExtensionChecks), 'settings');
  return {
    painLimits: {
      reduceFrom: num(s.painLimits.reduceFrom, 'pain limits', 1, 10),
      restFrom: num(s.painLimits.restFrom, 'pain limits', 1, 10),
      carryOverFrom: num(s.painLimits.carryOverFrom, 'pain limits', 1, 10),
    },
    restSound: s.restSound === true, useLegExtension: s.useLegExtension === true,
    installHintHidden: s.installHintHidden === true,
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
  // Older versions will be brought up to date here, once there are any.
  if (num(raw.schemaVersion, 'its version', 1) > SCHEMA_VERSION) {
    throw new BadBackup('That backup is from a newer version of the app. Update the app first, then try again.');
  }
  const sessions = list(raw.sessions, 'workouts').map(session);
  const ids = new Set(sessions.map((s) => s.id));
  const sets = list(raw.sets, 'sets').map(loggedSet);
  need(sets.every((s) => ids.has(s.sessionId)), 'a set without a workout');
  const days = inOrder(sessions);
  return {
    data: { sessions, sets, adjustments: list(raw.adjustments ?? [], 'choices').map(adjustment), settings: settings(raw.settings) },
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
  const rows = inOrder(data.sessions).flatMap((s) => data.sets
    .filter((x) => x.sessionId === s.id)
    .sort((a, b) => s.exercises.indexOf(a.exerciseId) - s.exercises.indexOf(b.exerciseId)
      || a.exerciseId.localeCompare(b.exerciseId) || a.n - b.n)
    .map((x) => [
      x.localDate, s.workout, EXERCISES[x.exerciseId].name, x.n, x.weightKg, x.reps,
      EXERCISES[x.exerciseId].sides === 2 ? 'yes' : 'no', x.variant, x.targetReps, x.suggestedKg,
      s.painBefore ?? '', s.painAfter ?? '', s.painNextMorning ?? '', s.status, s.id,
    ]));
  const cell = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v));
  return [CSV_COLUMNS, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
