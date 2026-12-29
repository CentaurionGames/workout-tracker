/** Every setting on the adjustable dumbbells, in kg per dumbbell. Checked against the real dial. */
export const DIAL_KG: readonly number[] = [
  2.5, 3.5, 5, 6, 7, 8, 9.5, 10.5, 11.5, 13.5, 16, 18.5, 20.5, 23, 24,
];

/** The plates for the leg attachment, in kg. */
export const PLATES_KG: readonly number[] = [10, 10, 5, 5];

/** Every load the plates can make. */
export const PLATE_LOADS: readonly number[] = [...new Set(PLATES_KG.reduce<number[]>((all, kg) => [...all, ...all.map((x) => x + kg)], [0]))]
  .filter((kg) => kg > 0).sort((a, b) => a - b);

/** The plates to put on for a load, heaviest first. Null when these plates can't make it. */
export function platesFor(kg: number, plates: readonly number[] = PLATES_KG): number[] | null {
  if (kg === 0) return [];
  for (const [i, plate] of plates.entries()) {
    const rest = plate <= kg ? platesFor(kg - plate, plates.slice(i + 1)) : null;
    if (rest) return [plate, ...rest];
  }
  return null;
}
