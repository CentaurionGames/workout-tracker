import { RANKS } from '../game/secrets';

/** How the dial looks. Each finish is a set of colours in looks.css, under [data-finish="its id"]. */
export const DEFAULT_FINISH = 'blue';

/** The saved finish, or the usual one if this version of the app doesn't have it. */
export const finishOf = (id: unknown): string => RANKS.find((r) => r.id === id)?.id ?? DEFAULT_FINISH;
