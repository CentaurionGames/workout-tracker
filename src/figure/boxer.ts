import { HAND, type Hit } from '../config/boxing';
import { add, body, dir, ease, FLOOR, mixPose, round, SEAT, solve, taper, type Pose, type Shape, type Tone } from './rig';

/* A boxer side on, facing the bag. In an orthodox stance the lead hand is the far one. */

/** A free-standing bag: it rocks on its weighted base when it is hit. */
const BASE: readonly [number, number] = [188, FLOOR - 6];
const LEAD_GUARD = { at: [123, 45] as const, bend: -1 as const };
const REAR_GUARD = { at: [113, 41] as const, bend: -1 as const };
type Upper = Pick<Pose, 'hip' | 'lean' | 'nod' | 'turn'> & { lead?: Pose['near']; rear?: Pose['near'] };

const GUARD: Upper = { hip: [94, 97], lean: 6, nod: 4, turn: 2 };
/** How the body is at the end of each one, for the lead hand. `turn` above 0 brings the lead shoulder forward. */
const POSES: Record<Hit, Upper> = {
  1: { hip: [97, 98], lean: 11, nod: 0, turn: 8, lead: { at: [163, 45], bend: -1 } },
  2: { hip: [98, 98], lean: 14, nod: -2, turn: -9, rear: { at: [164, 46], bend: -1 } },
  // Hooks come round with the elbow up and the arm turned towards the viewer.
  3: { hip: [104, 99], lean: 16, nod: -4, turn: 9, lead: { at: [161, 52], bend: 1, short: 0.82 } },
  4: { hip: [104, 99], lean: 17, nod: -5, turn: -9, rear: { at: [164, 52], bend: 1, short: 0.84 } },
  5: { hip: [104, 98], lean: 11, nod: -4, turn: 9, lead: { at: [158, 53], bend: -1 } },
  6: { hip: [104, 98], lean: 13, nod: -4, turn: -9, rear: { at: [160, 53], bend: -1 } },
  '1b': { hip: [96, 102], lean: 25, nod: -17, turn: 8, lead: { at: [163, 82], bend: -1 } },
  '2b': { hip: [97, 102], lean: 26, nod: -18, turn: -9, rear: { at: [164, 83], bend: -1 } },
  '3b': { hip: [103, 102], lean: 21, nod: -14, turn: 9, lead: { at: [160, 82], bend: -1, short: 0.9 } },
  '4b': { hip: [103, 102], lean: 22, nod: -14, turn: -9, rear: { at: [163, 82], bend: -1, short: 0.9 } },
  slip: { hip: [94, 98], lean: 17, nod: 12, turn: -14 },
  roll: { hip: [97, 114], lean: 20, nod: -8, turn: 0 },
};

function pose(u: Upper, southpaw: boolean, seated: boolean): Pose {
  const down = seated ? 27 : 0;
  const move = (l: Pose['near']): Pose['near'] => (l.at ? { ...l, at: [l.at[0], l.at[1] + down] } : l);
  const shift: [number, number] = [u.hip[0] - GUARD.hip[0], u.hip[1] - GUARD.hip[1]];
  const guard = (l: Pose['near']) => {
    // The guard goes with the head.
    const top = dir(u.lean, 46);
    const was = dir(GUARD.lean, 46);
    return { ...l, at: add(l.at!, [shift[0] + top[0] - was[0], shift[1] + top[1] - was[1]]) };
  };
  const lead = move(u.lead ?? guard(LEAD_GUARD));
  const rear = move(u.rear ?? guard(REAR_GUARD));
  const hip: [number, number] = seated ? [94, SEAT - 10] : [u.hip[0], u.hip[1]];
  const legs = seated ? [{ at: [134, 163] as const }, { at: [124, 163] as const }] as const : [{ at: [113, 163] as const }, { at: [70, 163] as const }] as const;
  return {
    hip, lean: u.lean, nod: u.nod ?? 0, turn: (u.turn ?? 0) * (southpaw ? 1 : -1),
    near: southpaw ? lead : rear, far: southpaw ? rear : lead,
    nearLeg: southpaw ? legs[0] : legs[1], farLeg: southpaw ? legs[1] : legs[0],
  };
}

/** Out fast, back a little slower. */
const reachOf = (t: number) => (t < 0.38 ? ease(t / 0.38) : t < 0.48 ? 1 : 1 - ease((t - 0.48) / 0.52));

export type Drill = 'shoulders' | 'arms' | 'turn' | 'shake' | 'breathe' | 'air';
/** A `drill` is a warm-up or cool-down move, away from the bag. 'air' is punching with no bag. */
export interface Boxing { hits: readonly Hit[]; beat: number; every: number; southpaw?: boolean; seated?: boolean; drill?: Drill }

const HANGING = { up: 184, low: 172 };
/** Standing (or sitting) easy, with one slow movement that goes round and round. */
function drillPose(drill: Drill, ms: number, rest: Pose): Pose {
  const round = (long: number) => (ms / long) * 2 * Math.PI;
  const easy = { ...rest, lean: 2, nod: 2, turn: 0, near: HANGING, far: { up: 176, low: 166 } };
  switch (drill) {
    case 'shoulders': { const a = round(2600); return { ...easy, lift: [-Math.sin(a) * 6, -4 + Math.cos(a) * 6] }; }
    // Out to the sides, so they look shorter and swing right round.
    case 'arms': { const a = 90 - (ms / 2200) * 360; return { ...easy, near: { up: a, low: a, short: 0.86 }, far: { up: a + 14, low: a + 14, short: 0.8 } }; }
    case 'turn': return { ...rest, turn: Math.sin(round(3200)) * 13, lean: 5 };
    case 'shake': { const by = Math.sin(round(420)) * 7; return { ...easy, near: { up: 184 + by * 0.5, low: 172 + by }, far: { up: 176 - by * 0.5, low: 166 - by }, lift: [0, Math.sin(round(420)) * 0.8] }; }
    case 'breathe': return { ...easy, lift: [0, -Math.sin(round(10_000) - Math.PI / 2) * 2.6 - 1] };
    case 'air': return rest;
  }
}

/** Which punch is going out at this moment, or -1. */
export function hitAt({ hits, beat, every }: Boxing, ms: number): number {
  const i = Math.floor((ms % every) / beat);
  return i < hits.length ? i : -1;
}

function swing({ hits, beat, every }: Boxing, ms: number): number {
  let angle = 0; // In degrees, away from the boxer.
  const now = ms % every;
  hits.forEach((h, i) => {
    const since = now - (i + 0.38) * beat;
    if (HAND[h] === 'move' || since < 0) return;
    angle += Math.min(1, since / 60) * Math.exp(-since / 620) * Math.cos(since / 330) * (h === '2' || h === '3' ? 7 : 4.5);
  });
  return angle;
}

/** The body at one moment of a punch. The hips and back go first and the arm follows, which is where the weight comes from. */
function moving(hit: Hit, t: number, rest: Pose, end: Pose, southpaw: boolean): Pose {
  if (hit === 'slip') return mixPose(rest, end, Math.sin(t * Math.PI));
  if (hit === 'roll') {
    // Down one side of a U and up the other.
    const low = mixPose(rest, end, Math.sin(t * Math.PI));
    return { ...low, hip: [low.hip[0] - Math.sin(t * 2 * Math.PI) * 5, low.hip[1]], lean: low.lean - Math.sin(t * 2 * Math.PI) * 9 };
  }
  const trunk = mixPose(rest, end, reachOf(Math.min(1, t + 0.07)));
  const arms = mixPose(rest, end, reachOf(t));
  if ((hit !== '5' && hit !== '6') || t >= 0.38) return { ...trunk, near: arms.near, far: arms.far };
  // An uppercut drops first, then comes up from underneath.
  const dip = Math.sin(Math.PI * ease(t / 0.38));
  const under = (l: Pose['near'], on: boolean) => (on && l.at ? { ...l, at: add(l.at, [0, 17 * dip]) } : l);
  const nearOne = (HAND[hit] === 'lead') === southpaw;
  return { ...trunk, hip: add(trunk.hip, [0, 4 * dip]), near: under(arms.near, nearOne), far: under(arms.far, !nearOne) };
}

/** A faint arrow over the head, for the moves that are all head. */
function arrow(hit: Hit | undefined, head: readonly [number, number], still: boolean, t: number): string {
  if ((hit !== 'slip' && hit !== 'roll') || (!still && (t < 0.12 || t > 0.88))) return 'M0 0';
  const [x, y] = still ? [head[0] - 6, head[1] - 4] : [122, 40];
  return hit === 'slip' ? `M${x - 22} ${y - 14}q20 -16 40 -2m-9 -2l9 2l-2 -9` : `M${x - 20} ${y - 32}q2 19 20 19q18 0 20 -18m-8 6l8 -6l6 8`;
}

export function boxerFrame(b: Boxing, ms: number, still = false): Shape[] {
  const { southpaw = false, seated = false, drill } = b;
  const i = still ? 0 : hitAt(b, ms);
  const hit = b.hits[i];
  const t = still ? 0.42 : ((ms % b.every) / b.beat) % 1;
  const bob = still ? 0 : Math.sin(ms / 420) * 0.8;
  const rest = pose({ ...GUARD, hip: [GUARD.hip[0], GUARD.hip[1] + bob] }, southpaw, seated);
  const now = drill && drill !== 'air' ? drillPose(drill, ms, rest) : hit ? moving(hit, t, rest, pose(POSES[hit], southpaw, seated), southpaw) : rest;
  const j = solve(now);
  const person = body(j, now, [], false);
  const [near, far]: [Tone, Tone] = southpaw ? ['lead', 'rear'] : ['rear', 'lead'];
  const glove = (l: typeof j.near, tone: Tone): Shape[] => {
    const back = Math.atan2(l[2][1] - l[1][1], l[2][0] - l[1][0]);
    const on = (by: number): [number, number] => [l[2][0] + Math.cos(back) * by, l[2][1] + Math.sin(back) * by];
    return [{ d: taper(on(-7), 5, on(-2), 5.6), tone: 'pad' }, { d: round(on(2.5), 9.6), tone }];
  };

  const ground: Shape = { d: `M14 ${FLOOR}h212a2 2 0 0 1 0 4H14a2 2 0 0 1 0-4z`, tone: 'mat' };
  const bench: Shape[] = seated ? [{ d: taper([62, SEAT + 7], 2.2, [62, FLOOR - 2], 2.2), tone: 'gear-dark' }, { d: taper([100, SEAT + 7], 2.2, [100, FLOOR - 2], 2.2), tone: 'gear-dark' }, { d: taper([52, SEAT + 4], 4.6, [110, SEAT + 4], 4.6), tone: 'pad' }] : [];
  const behind = [...person.back.slice(0, 3), ...(drill && drill !== 'air' ? [] : glove(j.far, far))];
  const ahead = [...person.back.slice(3), ...person.front, ...(drill && drill !== 'air' ? [] : glove(j.near, near))];
  if (drill) return [ground, ...bench, ...behind, ...ahead];

  const lean = still ? (hit && HAND[hit] !== 'move' ? 5 : 0) : swing(b, ms);
  const tall = dir(lean);
  /** So far up the bag, and so far across it. */
  const on = (by: number, out = 0): [number, number] => [BASE[0] + tall[0] * by - tall[1] * out, BASE[1] + tall[1] * by + tall[0] * out];
  return [
    ground,
    { d: taper([BASE[0], FLOOR - 24], 6, on(34), 6), tone: 'metal' },
    { d: `M${BASE[0] - 30} ${FLOOR}q-4 0-3-5l3-10q2-7 10-7h40q8 0 10 7l3 10q1 5-3 5z`, tone: 'gear-dark' }, { d: taper([BASE[0] - 16, FLOOR - 17], 2, [BASE[0] + 16, FLOOR - 17], 2), tone: 'metal' },
    // The far arm goes behind the bag and the near one in front, so a hook wraps round it.
    ...bench, ...behind,
    { d: taper(on(46), 16, on(126), 16), tone: 'bag' }, { d: taper(on(48, -7), 3.6, on(124, -7), 3.6), tone: 'bag-light' },
    { d: taper(on(112, -13), 2.4, on(112, 13), 2.4), tone: 'gear-dark' }, { d: taper(on(50, -13), 2.4, on(50, 13), 2.4), tone: 'gear-dark' },
    ...ahead, ...(b.hits.some((h) => HAND[h] === 'move') ? [{ d: arrow(hit, j.head, still, t), tone: 'cue' as Tone }] : []),
  ];
}
