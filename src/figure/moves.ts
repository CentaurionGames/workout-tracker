import type { BuiltInId } from '../config/exercises';
import { add, along, body, dir, FLOOR, mixPose, round, SEAT, solve, taper, type Joints, type Limb, type P, type Pose, type Shape, type Work } from './rig';

type Hold = 'bells' | 'one' | 'goblet' | 'ball' | 'roller' | 'hips' | 'none';
type Scene = 'flat' | 'incline' | 'chest-down' | 'upright' | 'end' | 'behind' | 'beside' | 'mat' | 'stand' | 'legs-sit' | 'legs-lie';

export interface Move {
  from: Pose;
  to: Pose;
  works: readonly Work[];
  scene: Scene;
  hold: Hold;
  front?: boolean;
  /** Dumbbells seen from the side instead of end on. */
  long?: boolean;
  /** Goes from one side to the other, instead of up and back. */
  swing?: boolean;
}

const both = (l: Limb) => ({ near: l, far: l });
const feet = (near: P, far: P = near) => ({ nearLeg: { at: near }, farLeg: { at: far } });
const go = (from: Pose, change: Partial<Pose>): { from: Pose; to: Pose } => ({ from, to: { ...from, ...change } });

const LYING: Pose = { hip: [128, 121], lean: -90, ...both({ up: 0, low: 0 }), ...feet([163, 163], [158, 163]) };
const MAT: Pose = { hip: [116, 157], lean: -90, ...both({ up: 92, low: 91 }), ...feet([152, 163], [147, 163]) };
const SIT: Pose = { hip: [100, 121], lean: 2, ...both({ up: 178, low: 176 }), ...feet([136, 163], [130, 163]) };
const FACING: Pose = { hip: [120, 121], lean: 0, ...both({ up: 172, low: 176 }), nearLeg: { up: 112, low: 178, short: 0.62, shortLow: 0.9 }, farLeg: { up: 112, low: 178, short: 0.62, shortLow: 0.9 } };
const INCLINE: Pose = { hip: [122, 124], lean: -48, nod: 6, ...both({ up: 2, low: 0 }), ...feet([160, 163], [154, 163]) };
const PRONE: Pose = { hip: [86, 113], lean: 50, nod: 8, ...both({ up: 178, low: 180 }), ...feet([36, 163], [42, 163]) };
const STAND: Pose = { hip: [104, 90], lean: 3, ...both({ up: 178, low: 176 }), ...feet([104, 163], [99, 163]) };
const HINGE: Pose = { hip: [84, 94], lean: 73, nod: 6, near: { up: 180, low: 180 }, far: { at: [142, 125], bend: -1 }, ...feet([72, 163], [102, 163]) };

export const MOVES: Record<BuiltInId, Move> = {
  'flat-press': { ...go({ ...LYING, ...both({ up: 128, low: -4, short: 0.8 }) }, both({ up: 4, low: 0 })), works: ['chest', 'triceps'], scene: 'flat', hold: 'bells' },
  'close-grip-press': { ...go({ ...LYING, ...both({ up: 100, low: 2 }) }, both({ up: 4, low: 0 })), works: ['triceps', 'chest'], scene: 'flat', hold: 'bells' },
  'incline-press': { ...go({ ...INCLINE, ...both({ up: 122, low: 0, short: 0.8 }) }, both({ up: 6, low: 0 })), works: ['chest', 'shoulders'], scene: 'incline', hold: 'bells' },
  'one-arm-row': { ...go(HINGE, { near: { up: 262, low: 182 } }), works: ['back', 'biceps'], scene: 'beside', hold: 'one' },
  'chest-row': { ...go(PRONE, both({ up: 246, low: 184 })), works: ['back', 'biceps'], scene: 'chest-down', hold: 'bells' },
  'rear-delt-fly': { ...go(PRONE, { near: { up: 145, low: 135, short: 0.75 }, far: { up: 325, low: 315, short: 0.75 } }), works: ['shoulders', 'back'], scene: 'chest-down', hold: 'bells' },
  'lateral-raise': { ...go({ ...FACING, ...both({ up: 166, low: 174 }) }, both({ up: 96, low: 90 })), works: ['shoulders'], scene: 'end', hold: 'bells', front: true },
  'shoulder-press': { ...go({ ...FACING, ...both({ up: 122, low: -4 }) }, both({ up: 22, low: -14 })), works: ['shoulders', 'triceps'], scene: 'upright', hold: 'bells', front: true, long: true },
  curl: { ...go(SIT, both({ up: 172, low: 28 })), works: ['biceps'], scene: 'end', hold: 'bells' },
  'triceps-extension': { ...go({ ...SIT, ...both({ up: 8, low: 214 }) }, both({ up: 4, low: 362 })), works: ['triceps'], scene: 'end', hold: 'goblet' },
  'triceps-kickback': { ...go({ ...HINGE, near: { up: 254, low: 176 } }, { near: { up: 254, low: 256 } }), works: ['triceps'], scene: 'beside', hold: 'one' },
  'floor-press': { ...go({ ...MAT, ...both({ up: 96, low: 0 }) }, both({ up: 4, low: 0 })), works: ['triceps', 'chest'], scene: 'mat', hold: 'bells' },
  'med-ball-twist': { ...go({ ...FACING, lean: -4, near: { at: [82, 106], bend: 1, short: 0.95 }, far: { at: [74, 104], bend: 1, short: 0.85 } },
    { lean: 4, near: { at: [166, 104], bend: -1, short: 0.85 }, far: { at: [158, 106], bend: -1, short: 0.95 } }), works: ['core'], scene: 'end', hold: 'ball', front: true, swing: true },
  'glute-bridge': { ...go(MAT, { hip: [111, 136], lean: -116, nod: 26, ...both({ up: 100, low: 90 }) }), works: ['glutes', 'hams'], scene: 'mat', hold: 'hips' },
  'side-leg-raise': { ...go({ ...MAT, hip: [112, 154], nod: 26, near: { up: 118, low: 112, short: 0.72 }, far: { up: -102, low: 14, shortLow: 0.7 }, nearLeg: { up: 90, low: 91, toe: 180, foot: 4 }, farLeg: { up: 98, low: 97, short: 0.8, shortLow: 0.62, toe: 180, foot: 4 } }, { nearLeg: { up: 58, low: 58, toe: 150, foot: 4 } }), works: ['glutes'], scene: 'mat', hold: 'none' },
  'dead-bug': { ...go({ ...MAT, ...both({ up: 2, low: 0 }), nearLeg: { up: 2, low: 90, toe: 30 }, farLeg: { up: 2, low: 90, toe: 30 } }, { near: { up: -78, low: -80 }, farLeg: { up: 74, low: 84, toe: 30 } }), works: ['core'], scene: 'mat', hold: 'none' },
  'ab-roller': { ...go({ hip: [84, 126], lean: 74, nod: 14, ...both({ at: [138, 158], bend: -1 }), nearLeg: { up: 196, low: 270, toe: 262 }, farLeg: { up: 196, low: 270, toe: 262 } },
    { hip: [98, 134], lean: 80, ...both({ at: [181, 158], bend: -1 }), nearLeg: { up: 219, low: 270, toe: 262 }, farLeg: { up: 219, low: 270, toe: 262 } }), works: ['core'], scene: 'mat', hold: 'roller' },
  'goblet-squat': { ...go({ ...STAND, ...both({ at: [122, 60], bend: -1 }) }, { hip: [78, 122], lean: 26, nod: -12, ...both({ at: [112, 91], bend: -1 }) }), works: ['quads', 'glutes'], scene: 'behind', hold: 'goblet' },
  'romanian-deadlift': { ...go({ ...STAND, ...both({ at: [115, 92], bend: -1 }) }, { hip: [84, 95], lean: 76, nod: 4, ...both({ at: [113, 126], bend: -1 }) }), works: ['hams', 'glutes'], scene: 'stand', hold: 'bells' },
  'leg-extension': { ...go({ ...SIT, lean: -8, ...both({ up: 196, low: 166 }), nearLeg: { up: 92, low: 184, toe: 110 }, farLeg: { up: 92, low: 184, toe: 110 } }, { nearLeg: { up: 92, low: 104, toe: 34 }, farLeg: { up: 92, low: 104, toe: 34 } }), works: ['quads'], scene: 'legs-sit', hold: 'none' },
  'leg-curl': { ...go({ hip: [122, 121], lean: 90, nod: -8, ...both({ up: 122, low: 218 }), nearLeg: { up: 270, low: 266, toe: 200 }, farLeg: { up: 270, low: 266, toe: 200 } }, { nearLeg: { up: 270, low: 350, toe: 290 }, farLeg: { up: 270, low: 350, toe: 290 } }), works: ['hams'], scene: 'legs-lie', hold: 'none' },
};

const bar = (a: P, b: P, r: number, tone: Shape['tone']): Shape => ({ d: taper(a, r, b, r), tone });
const legsOf = (...xs: number[]): Shape[] => xs.map((x) => bar([x, SEAT + 7], [x, FLOOR - 2], 2.2, 'gear-dark'));
const pad = (a: P, b: P): Shape => bar(a, b, 4.6, 'pad');

function scenery(m: Move): Shape[] {
  const ground: Shape = { d: `M14 ${FLOOR}h212a2 2 0 0 1 0 4H14a2 2 0 0 1 0-4z`, tone: 'mat' };
  const bench = (from: number, to: number) => [...legsOf(from + 12, to - 12), pad([from + 4, SEAT + 4], [to - 4, SEAT + 4])];
  /** A back pad behind (or in front of) the body, at the angle it leans. */
  const back = (hip: P, lean: number, off: number, long = 58) => {
    const at = add(hip, dir(lean + (off > 0 ? 90 : -90), Math.abs(off)));
    return [bar(add(at, dir(lean, long * 0.6)), [at[0] + (off > 0 ? 34 : -34) * 0.7, FLOOR - 3], 2.2, 'gear-dark'), pad(at, add(at, dir(lean, long)))];
  };
  switch (m.scene) {
    case 'flat': return [ground, ...bench(56, 146)];
    case 'end': return m.front ? [ground, ...bench(92, 148)] : [ground, ...bench(46, 118)];
    case 'upright': return [ground, ...bench(92, 148), pad([113, 82], [113, 122]), pad([127, 82], [127, 122]), pad([120, 82], [120, 122])];
    case 'incline': return [ground, ...back(m.from.hip, m.from.lean, -15, 66), ...legsOf(126), pad([116, SEAT + 8], [146, SEAT + 5])];
    case 'chest-down': return [ground, ...back(m.from.hip, m.from.lean, 16, 62), pad([88, SEAT + 6], [112, SEAT + 6])];
    case 'behind': return [ground, ...bench(28, 84)];
    case 'beside': return [ground, ...bench(124, 220)];
    case 'legs-sit': return [ground, ...bench(34, 132)];
    case 'legs-lie': return [ground, ...bench(88, 206)];
    case 'mat': return [{ d: `M30 ${FLOOR - 1}h176a3 3 0 0 1 0 5H30a3 3 0 0 1 0-5z`, tone: 'mat' }];
    case 'stand': return [ground];
  }
}

/** The adjustable dumbbell, end on or from the side. */
function dumbbell(c: P, long: boolean, tilt = 90): Shape[] {
  if (!long) return [{ d: round(c, 9), tone: 'gear' }, { d: round(c, 6), tone: 'metal' }, { d: round(c, 2.4), tone: 'gear' }];
  const end = (by: number) => add(c, dir(tilt, by));
  return [bar(end(-8), end(8), 2, 'metal'), bar(add(end(-10), dir(tilt + 90, 5)), add(end(-10), dir(tilt - 90, 5)), 4, 'gear'), bar(add(end(10), dir(tilt + 90, 5)), add(end(10), dir(tilt - 90, 5)), 4, 'gear')];
}

function held(m: Move, j: Joints): { back: Shape[]; front: Shape[] } {
  const [near, far] = [j.near[2], j.far[2]];
  switch (m.hold) {
    case 'bells': return { back: dumbbell(far, m.long ?? false), front: dumbbell(near, m.long ?? false) };
    case 'one': return { back: [], front: dumbbell(near, false) };
    case 'goblet': return { back: [], front: dumbbell(add(near, [0, 6]), true, 0) };
    case 'ball': return { back: [], front: [{ d: round(along(near, far, 0.5), 13), tone: 'gear' }, { d: round(add(along(near, far, 0.5), [-3, -4]), 5), tone: 'metal' }] };
    case 'roller': return { back: [], front: [{ d: round(near, 10), tone: 'gear' }, { d: round(near, 4), tone: 'metal' }] };
    case 'hips': return { back: [], front: dumbbell(add(j.hip, dir(m.from.lean + 80, 16)), false) };
    case 'none': {
      if (!m.scene.startsWith('legs')) return { back: [], front: [] };
      // The attachment turns level with the knee. Its roller rests on the front of the shin, or behind it for curls.
      const [, knee, ankle] = j.nearLeg;
      const sit = m.scene === 'legs-sit';
      const pivot: P = sit ? [knee[0], SEAT + 5] : [knee[0] + 3, SEAT + 3];
      const shin = Math.atan2(ankle[0] - knee[0], -(ankle[1] - knee[1])) * (180 / Math.PI);
      const roller = add(along(knee, ankle, 0.84), dir(shin - 90 * (sit ? 1 : -1), 9.5));
      const plate = along(pivot, roller, 0.6);
      return { back: [bar(pivot, roller, 2.6, 'metal'), { d: round(pivot, 4.5), tone: 'gear-dark' }],
        front: [{ d: round(plate, 11), tone: 'gear' }, { d: round(plate, 8), tone: 'gear-dark' }, { d: round(plate, 2.6), tone: 'metal' }, { d: round(roller, 6), tone: 'pad' }] };
    }
  }
}

/** Everything to draw at one moment, from the back to the front. `t` goes from 0 at the start to 1 at the top. */
export function frame(m: Move, t: number): Shape[] {
  const pose = mixPose(m.from, m.to, t);
  const j = solve(pose, m.front);
  const person = body(j, pose, m.works, m.front);
  const gear = held(m, j);
  return [...scenery(m), ...(m.front ? [] : gear.back), ...person.back, ...person.front, ...(m.front ? gear.back : []), ...gear.front];
}

/** The part of the drawing the figure uses between two moments, in the same 4:3 shape and down to the floor. */
export function viewOf(m: Move, from: number, to: number): string {
  const points = [from, (from + to) / 2, to].flatMap((t) => {
    const j = solve(mixPose(m.from, m.to, t), m.front);
    return [...[j.head, ...j.near.slice(1), ...j.far.slice(1)].map((p) => [p, 11] as const), ...[j.nearLeg[1], j.farLeg[1], ...j.toes, j.hip].map((p) => [p, 7] as const)];
  });
  const [left, right] = [Math.min(...points.map(([p, r]) => p[0] - r)), Math.max(...points.map(([p, r]) => p[0] + r))];
  const top = Math.min(...points.map(([p, r]) => p[1] - r));
  const bottom = FLOOR + 5;
  const wide = Math.max(right - left, ((bottom - top) * 4) / 3) + 6;
  const high = (wide * 3) / 4;
  return [(left + right - wide) / 2, bottom - high, wide, high].map((v) => v.toFixed(1)).join(' ');
}
