import type { Marks, Settings } from '../data/storage';
import type { LocalDate } from '../data/types';
import { DEFAULT_FINISH } from '../config/finishes';
import type { Journey, Reward } from './journey';
import { BADGES, BOSSES, CRATES, FACTS, factId, RANKS, THEMES, type Boss, type Crate, type Fact, type Rank, type Theme } from './secrets';

/* Decides what is on show. Anything found once stays found, even if history is edited later. */

export interface Shown {
  /** Everything earned now or ever. */
  has: ReadonlySet<string>;
  dates: Marks;
  opened: ReadonlySet<string>;
  ranks: Rank[];
  waiting: Crate[];
  themes: Theme[];
  finishes: string[];
  /** Not looked at yet. */
  fresh: string[];
}

const KNOWN_KINDS = /^(boss|ghost|rank|crate|muscles|fact|badge|scout|ghost-met):/;

export function shown(journey: Journey, { found, seen }: Pick<Settings, 'found' | 'seen'>): Shown {
  const dates: Marks = Object.fromEntries(journey.rewards.map((r) => [r.id, r.date]));
  for (const [id, date] of Object.entries(found)) if (KNOWN_KINDS.test(id)) dates[id] ??= date;
  const has = new Set(Object.keys(dates));
  const opened = new Set(CRATES.filter((c) => has.has(`crate:${c.n}`) && seen[`crate:${c.n}`]).map((c) => `crate:${c.n}`));
  const ranks = RANKS.filter((r) => r.level === 1 || has.has(`rank:${r.level}`));
  const bossIds = [...has].filter((id) => id.startsWith('boss:'));
  const open = (unlock: string | null): boolean => {
    if (!unlock) return true;
    const [how, which] = unlock.split(':');
    if (how === 'rank') return has.has(unlock);
    if (how === 'open') return opened.has(`crate:${which}`);
    if (how === 'first') return bossIds.some((id) => id.endsWith(`:${BOSSES.find((b) => b.id === which)!.kg}`));
    return [...has].some((id) => id.startsWith('ghost:'));
  };
  return {
    has, dates, opened, ranks,
    waiting: CRATES.filter((c) => has.has(`crate:${c.n}`) && !opened.has(`crate:${c.n}`)),
    themes: THEMES.filter((t) => open(t.unlock)),
    finishes: [DEFAULT_FINISH, ...ranks.map((r) => r.id)],
    fresh: [...has].filter((id) => !seen[id]),
  };
}

/** The biggest moments first. Only these get the whole screen. */
const ORDER = ['boss', 'ghost', 'meet-ghost', 'rank', 'crate', 'muscles', 'fact', 'badge', 'scout'] as const;
const BIG: readonly string[] = ['boss', 'ghost', 'meet-ghost', 'rank', 'crate', 'muscles'];

export interface News {
  /** The one full-screen moment, if there is one. */
  moment: Reward | null;
  /** Everything else, as single lines. At most one fact: the highest. */
  lines: Reward[];
}

const size = (r: Reward): number => Number(r.id.split(':').at(-1)) || 0;

export function news(fresh: readonly Reward[], quiet: boolean): News {
  const won = fresh.some((r) => r.kind === 'ghost');
  const facts = fresh.filter((r) => r.kind === 'fact').sort((a, b) => factRank(b) - factRank(a));
  const list = fresh.filter((r) => r.kind !== 'fact' && !(won && r.kind === 'meet-ghost')).concat(facts.slice(0, 1))
    .sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || size(b) - size(a));
  const first = list[0];
  const moment = !quiet && first && BIG.includes(first.kind) ? first : null;
  return { moment, lines: moment ? list.slice(1) : list };
}

/** Weight first, then height, reps and rest. */
const factRank = (r: Reward): number => {
  const at = FACTS.findIndex((f) => factId(f) === r.id);
  return ['rest', 'reps', 'height', 'weight'].indexOf(FACTS[at]!.ladder) * 1000 + at;
};

export const bossOf = (id: string): Boss | undefined => {
  const [, exerciseId, kg] = id.split(':');
  return BOSSES.find((b) => (kg === 'next' ? b.exerciseId === exerciseId : b.kg === Number(kg)));
};
export const factOf = (id: string): Fact | undefined => FACTS.find((f) => factId(f) === id);
/** Some lines only make sense after another one. */
export const factLine = (f: Fact, has: ReadonlySet<string>): string => (f.alone && !has.has(f.alone.needs) ? f.alone.line : f.line);
export const badgeOf = (id: string) => BADGES.find((b) => `badge:${b.id}` === id);

/** Words for a title: earned from bosses, with a few everyone has. */
export function titleWords(has: ReadonlySet<string>): { first: string[]; last: string[] } {
  const beaten = BOSSES.filter((b) => [...has].some((id) => id.startsWith('boss:') && bossOf(id) === b));
  return { first: ['Steady', 'Patient', ...beaten.map((b) => b.words[0])], last: ['Lifter of Things', 'Owner of a Bench', ...beaten.map((b) => b.words[1])] };
}

/** A different pair for each workout, in a fixed order, so it is never down to luck. */
export function surprisePair(s: Shown, workout: number): { theme: string; dialFinish: string } {
  return { theme: s.themes[workout % s.themes.length]!.id, dialFinish: s.finishes[(workout * 3 + Math.floor(workout / s.finishes.length)) % s.finishes.length]! };
}

export interface Occasion { snow: boolean; leapDay: boolean; friday13: boolean; birthday: number }
/** `birthday` is how many years since the first session, on that day only. */
export function occasion(today: LocalDate, first: LocalDate | undefined): Occasion {
  const [y, m, d] = today.split('-').map(Number) as [number, number, number];
  const [fy, fm, fd] = (first ?? '9999-01-01').split('-').map(Number) as [number, number, number];
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const same = (fm === m && fd === d) || (fm === 2 && fd === 29 && !leap && m === 2 && d === 28);
  return {
    snow: m === 12 && d >= 20, leapDay: m === 2 && d === 29,
    friday13: d === 13 && new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 5, birthday: same && y > fy ? y - fy : 0,
  };
}
