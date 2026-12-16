/** XP needed to go from this level to the next. */
export const levelCost = (level: number): number => 350 + 80 * (level - 1);

/** Total XP needed to reach a level. */
export function xpForLevel(level: number): number {
  const n = level - 1;
  return 40 * n * n + 310 * n;
}

export interface LevelProgress {
  level: number;
  /** XP earned since this level began. */
  into: number;
  toNext: number;
}

export function levelFor(xp: number): LevelProgress {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level += 1;
  return { level, into: xp - xpForLevel(level), toNext: xpForLevel(level + 1) - xp };
}
