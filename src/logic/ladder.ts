import type { Exercise, Variant } from '../config/exercises';
import { DIAL_KG, PLATE_LOADS } from '../config/weights';

/** One level of difficulty. */
export interface Rung {
  kg: number;
  variant: Variant;
  lo: number;
  /** Reps wanted on every set before moving up. */
  hi: number;
}

/** Once the dumbbells run out, aim for this many reps. */
const HEAVIEST_REP_CAP = 20;

/** Everything from easiest to hardest. */
export function ladderFor(ex: Exercise, plateKg: readonly number[] = []): Rung[] {
  const rung = (kg: number, variant: Variant = 'standard', hi = ex.hi): Rung => ({ kg, variant, lo: ex.lo, hi });
  const dial = (from: number): Rung[] => {
    const max = DIAL_KG.at(-1)!;
    const cap = Math.max(ex.hi, HEAVIEST_REP_CAP);
    return [
      ...DIAL_KG.filter((kg) => kg >= from && kg < max).map((kg) => rung(kg)),
      rung(max, 'standard', cap),
      rung(max, 'slow-lower', cap),
    ];
  };
  switch (ex.ladder) {
    case 'dial': return dial(0);
    case 'bodyweight-dial': return [rung(0), ...dial(5)];
    case 'variant': return ex.harderVariant ? [rung(0), rung(0, ex.harderVariant)] : [rung(0)];
    case 'plates': {
      const plates = [...new Set(plateKg.length > 0 ? plateKg : PLATE_LOADS)].filter((kg) => kg > 0).sort((a, b) => a - b);
      return [rung(0), ...plates.map((kg) => rung(kg))];
    }
    case 'fixed': return [rung(ex.startKg)];
  }
}

/** The matching rung, or the nearest weight if the dial list has been corrected since. */
export function findRung(ladder: readonly Rung[], kg: number, variant: Variant = 'standard'): number {
  let best = 0;
  let bestGap = Infinity;
  ladder.forEach((r, i) => {
    const gap = Math.abs(r.kg - kg) + (r.variant === variant ? 0 : 0.001);
    if (gap < bestGap) [best, bestGap] = [i, gap];
  });
  return best;
}
