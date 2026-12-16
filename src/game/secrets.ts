/*
 * SPOILERS. Owner: please close this file. It holds surprises the app will show you in time.
 */
import { EXERCISES, type ExerciseId, type Variant } from '../config/exercises';

const GUARDED_KG = [6, 7, 9.5, 13.5, 16, 18.5, 24];

/** Whether earning this step for the first time pays the milestone bonus. */
export function isMilestone(id: ExerciseId, kg: number, variant: Variant): boolean {
  const ex = EXERCISES[id];
  switch (ex.ladder) {
    case 'dial': return variant === 'standard' && kg > ex.startKg && GUARDED_KG.includes(kg);
    case 'bodyweight-dial': return kg === 5;
    case 'variant': return variant !== 'standard';
    default: return false;
  }
}
