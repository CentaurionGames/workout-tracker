/** How the dial looks. Each finish is a set of colours in styles.css, under [data-finish="its id"]. */
export const FINISHES = ['blue'] as const;
export type FinishId = (typeof FINISHES)[number];
export const DEFAULT_FINISH: FinishId = 'blue';

/** The saved finish, or the usual one if this version of the app doesn't have it. */
export const finishOf = (id: unknown): FinishId => FINISHES.find((f) => f === id) ?? DEFAULT_FINISH;
