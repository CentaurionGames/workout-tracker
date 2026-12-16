import { EXERCISES, lookup, type BuiltInId as ExerciseId, type Variant } from '../src/config/exercises';
import { exercisesFor } from '../src/config/plan';
import type { Adjustment, History, LoggedSet, Session } from '../src/data/types';

/** 2024-01-01 was a Monday. */
export function day(n: number): string {
  return new Date(Date.UTC(2024, 0, 1 + n)).toISOString().slice(0, 10);
}
const at = (n: number) => Date.UTC(2024, 0, 1 + n, 8);

type SetSpec = { kg?: number; reps: number[]; variant?: Variant; suggestedKg?: number; kgs?: number[] };
type Plan = Partial<Record<ExerciseId, SetSpec>>;

/** Builds made-up history one session at a time. */
export class Log {
  sessions: Session[] = [];
  sets: LoggedSet[] = [];
  adjustments: Adjustment[] = [];

  add(dayN: number, workout: string, plan: Plan, extra: Partial<Session> = {}): Session {
    const id = `s${this.sessions.length + 1}`;
    const session: Session = {
      id, workout, exercises: exercisesFor(workout), startedAt: at(dayN), finishedAt: at(dayN) + 1,
      localDate: day(dayN), timeZone: 'UTC', skipped: [], status: 'finished', ...extra,
    };
    this.sessions.push(session);
    for (const [key, spec] of Object.entries(plan)) {
      const exerciseId = key as ExerciseId;
      spec.reps.forEach((reps, i) => {
        const weightKg = spec.kgs?.[i] ?? spec.kg ?? EXERCISES[exerciseId].startKg;
        this.sets.push({
          sessionId: id, exerciseId, n: i + 1, reps, weightKg, variant: spec.variant ?? 'standard',
          targetReps: EXERCISES[exerciseId].lo, suggestedKg: spec.suggestedKg ?? weightKg,
          localDate: day(dayN), loggedAt: at(dayN), updatedAt: at(dayN),
        });
      });
    }
    return session;
  }

  /** The same exercise every second day. */
  series(id: ExerciseId, kg: number, rows: number[][], from = 0, variant: Variant = 'standard'): this {
    rows.forEach((reps, i) => this.add(from + i * 2, 'A', { [id]: { kg, reps, variant } }, { exercises: [id] }));
    return this;
  }

  get history(): History {
    return { sessions: this.sessions, sets: this.sets, adjustments: this.adjustments };
  }
}

/** Every planned set at the lowest reps and starting weight. */
export function fullWorkout(workout: string, leave: string[] = []): Plan {
  return Object.fromEntries(exercisesFor(workout).filter((id) => !leave.includes(id)).map((id) => {
    const ex = lookup(EXERCISES, id);
    return [id, { reps: Array.from({ length: ex.sets }, () => ex.lo) }];
  }));
}
