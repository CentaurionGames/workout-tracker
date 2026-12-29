import { EXERCISES, lookup } from '../src/config/exercises';
import { exercisesFor } from '../src/config/plan';
import { DEFAULT_SETTINGS, type AppData } from '../src/data/storage';
import type { LoggedSet, Session } from '../src/data/types';
import { addDays, weekdayOf } from '../src/logic/describe';
import { painPlan, painSkips } from '../src/logic/pain';
import { exerciseState } from '../src/logic/progression';
import { nextWorkout } from '../src/logic/sessions';

/** Made-up training that follows the app's advice, with misses, sore days and a holiday. Always the same for the same inputs. */
export function simulate(days: number, lastDay: string, seed = 7): AppData {
  let s = seed;
  const random = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  const sessions: Session[] = [];
  const sets: LoggedSet[] = [];
  for (let d = days - 1; d >= 0; d--) {
    const today = addDays(lastDay, -d);
    const away = d > 120 && d < 140;
    if (![1, 3, 5].includes(weekdayOf(today)) || away || random() < 0.08) continue;
    const at = Date.parse(`${today}T07:00:00Z`);
    const id = `sim${sessions.length}`;
    const workout = nextWorkout({ sessions, sets });
    const painBefore = random() < 0.08 ? 5 : random() < 0.03 ? 7 : Math.floor(random() * 4);
    const base = { id, workout, startedAt: at, finishedAt: at + 45 * 60_000, localDate: today, timeZone: 'UTC', painBefore };
    const plan = painPlan(painBefore);
    if (plan === 'rest') {
      sessions.push({ ...base, exercises: [], skipped: [], status: 'rest' });
      continue;
    }
    const exercises = exercisesFor(workout);
    const skipped = plan === 'reduced' ? painSkips(exercises) : [];
    let clock = at + 6 * 60_000;
    const before = { sessions, sets: [...sets] };
    for (const exerciseId of exercises) {
      if (skipped.some((k) => k.exerciseId === exerciseId)) continue;
      const { kg, variant, target } = exerciseState(before, exerciseId, today).suggestion;
      for (let n = 1; n <= lookup(EXERCISES, exerciseId).sets; n++) {
        const reps = Math.max(1, target - (random() < 0.16 ? 1 : 0) + (random() < 0.05 ? 1 : 0));
        clock += 120_000 + Math.floor((n * 37) % 40) * 1000;
        sets.push({ sessionId: id, exerciseId, n, weightKg: kg, reps, variant, targetReps: target, suggestedKg: kg, localDate: today, loggedAt: clock, updatedAt: clock });
      }
    }
    sessions.push({ ...base, exercises, skipped, status: 'finished', painAfter: Math.min(10, painBefore + (random() < 0.1 ? 2 : 0)), painNextMorning: Math.floor(random() * 3) });
  }
  return { sessions, sets, adjustments: [], pushups: [], boxing: [], settings: DEFAULT_SETTINGS };
}
