/*
 * A jointed figure drawn as solid shapes. Limbs keep their length, so a pose only says where the
 * hips are, how far the back leans, and where each hand and foot goes.
 * Angles are in degrees clockwise from straight up. The box is 240 wide and 180 high.
 */

export type P = readonly [number, number];
export const WIDTH = 240;
export const HEIGHT = 180;
export const FLOOR = 168;
export const SEAT = 131;

/** A limb goes to a point, or has its two parts at set angles. */
export interface Limb {
  at?: P;
  up?: number;
  low?: number;
  /** Which way the elbow or knee points when going to a point: 1 or -1, or in between while it turns over. */
  bend?: number;
  /** Below 1 when it points towards or away from the viewer. */
  short?: number;
  /** The same for the lower part alone, when it is turned less. */
  shortLow?: number;
  /** Where the toes point, and how long the foot looks. */
  toe?: number;
  foot?: number;
}

export interface Pose {
  hip: P;
  lean: number;
  /** Added to the lean. */
  nod?: number;
  near: Limb;
  far: Limb;
  nearLeg: Limb;
  farLeg: Limb;
  /** How far the near shoulder is ahead of the far one. */
  turn?: number;
  /** Moves both shoulders without the body, as in a shrug. */
  lift?: P;
}

export type Work = 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps' | 'core' | 'glutes' | 'quads' | 'hams';
export type Tone = 'near' | 'far' | 'torso' | 'head' | 'work' | 'work-far' | 'gear' | 'gear-dark' | 'metal' | 'pad' | 'mat' | 'lead' | 'rear' | 'bag' | 'bag-light' | 'cue';
export interface Shape { d: string; tone: Tone }

const LEN = { torso: 46, neck: 22, upper: 25, fore: 23, thigh: 37, shin: 37, foot: 11 };
const RAD = Math.PI / 180;
export const add = (p: P, q: P): P => [p[0] + q[0], p[1] + q[1]];
export const dir = (deg: number, by = 1): P => [Math.sin(deg * RAD) * by, -Math.cos(deg * RAD) * by];
export const along = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const n = (v: number) => v.toFixed(1);

/** Two circles and everything between them: a limb that narrows. */
export function taper(p: P, r1: number, q: P, r2: number): string {
  const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
  const gap = Math.hypot(dx, dy);
  if (gap <= Math.abs(r1 - r2) + 0.01) return round(r1 > r2 ? p : q, Math.max(r1, r2));
  const a = Math.atan2(dy, dx);
  const b = Math.acos((r1 - r2) / gap);
  const on = (c: P, r: number, at: number) => `${n(c[0] + r * Math.cos(at))} ${n(c[1] + r * Math.sin(at))}`;
  const wide = b > Math.PI / 2 ? 1 : 0;
  return `M${on(p, r1, a - b)}L${on(q, r2, a - b)}A${r2} ${r2} 0 ${wide} 1 ${on(q, r2, a + b)}L${on(p, r1, a + b)}A${r1} ${r1} 0 ${1 - wide} 1 ${on(p, r1, a - b)}Z`;
}
export const round = (c: P, r: number): string => `M${n(c[0] - r)} ${n(c[1])}a${r} ${r} 0 1 1 ${n(2 * r)} 0a${r} ${r} 0 1 1 ${n(-2 * r)} 0Z`;

/** The middle joint and the end of a limb. */
function reach(from: P, l: Limb, upper: number, lower: number): [P, P] {
  const s = l.short ?? 1;
  const [a, b] = [upper * s, lower * (l.shortLow ?? s)];
  if (!l.at) {
    const joint = add(from, dir(l.up ?? 180, a));
    return [joint, add(joint, dir(l.low ?? 180, b))];
  }
  const [dx, dy] = [l.at[0] - from[0], l.at[1] - from[1]];
  const gap = Math.min(a + b - 0.1, Math.max(Math.abs(a - b) + 0.1, Math.hypot(dx, dy) || 0.1));
  const face = Math.atan2(dy, dx);
  const inner = Math.acos((a * a + gap * gap - b * b) / (2 * a * gap));
  const joint = along([from[0] + a * Math.cos(face + inner), from[1] + a * Math.sin(face + inner)],
    [from[0] + a * Math.cos(face - inner), from[1] + a * Math.sin(face - inner)], ((l.bend ?? 1) + 1) / 2);
  return [joint, [from[0] + gap * Math.cos(face), from[1] + gap * Math.sin(face)]];
}

export interface Joints {
  hip: P; shoulder: P; head: P;
  near: [P, P, P]; far: [P, P, P];
  nearLeg: [P, P, P]; farLeg: [P, P, P];
  toes: [P, P];
}

export function solve(pose: Pose, front = false): Joints {
  const { hip, lean, turn = 0, lift = [0, 0] } = pose;
  const shoulder = add(hip, dir(lean, LEN.torso));
  const across = dir(lean + 90);
  const out = (by: number): P => [across[0] * by, across[1] * by];
  // Seen from the front, the near side is on the right and the far side is its mirror image.
  const half = front ? 15 : turn;
  const flip = (l: Limb): Limb => (front && !l.at ? { ...l, up: -(l.up ?? 180), low: -(l.low ?? 180) } : l);
  const [ns, fs] = [add(add(shoulder, lift), out(half)), add(add(shoulder, lift), out(-half))];
  const [nh, fh] = front ? [add(hip, out(8)), add(hip, out(-8))] : [hip, hip];
  const arm = (s: P, l: Limb): [P, P, P] => [s, ...reach(s, l, LEN.upper, LEN.fore)];
  const leg = (h: P, l: Limb): [P, P, P] => [h, ...reach(h, l, LEN.thigh, LEN.shin)];
  const nearLeg = leg(nh, pose.nearLeg);
  const farLeg = leg(fh, flip(pose.farLeg));
  return {
    hip, shoulder, head: add(shoulder, dir(lean + (pose.nod ?? 0), LEN.neck)),
    near: arm(ns, pose.near), far: arm(fs, flip(pose.far)), nearLeg, farLeg,
    toes: [add(nearLeg[2], dir(pose.nearLeg.toe ?? 96, pose.nearLeg.foot ?? (front ? 5 : LEN.foot))), add(farLeg[2], dir(pose.farLeg.toe ?? 96, pose.farLeg.foot ?? (front ? 5 : LEN.foot)))],
  };
}

/** Always the same shapes in the same order for the same move, so only their outlines need changing. */
export function body(j: Joints, pose: Pose, works: readonly Work[], front = false): { back: Shape[]; front: Shape[] } {
  const ahead = pose.lean + 90;
  const [arm, leg] = [(l: [P, P, P], tone: Tone): Shape[] => [
    { d: taper(l[0], 7.2, l[1], 5.4), tone }, { d: taper(l[1], 5.4, l[2], 4), tone }, { d: round(l[2], 4.8), tone },
  ], (l: [P, P, P], toe: P, tone: Tone): Shape[] => [
    { d: taper(l[0], 9.6, l[1], 6.6), tone }, { d: taper(l[1], 6.4, l[2], 4.4), tone }, { d: taper(l[2], 4.6, toe, 3.2), tone },
  ]];
  const has = (w: Work) => works.includes(w);
  const side = (l: [P, P, P], part: 0 | 1, off: number, from: number, to: number, r: number): string => {
    const [a, b] = [l[part], l[part + 1]!] as [P, P];
    const gap = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const across: P = [((b[1] - a[1]) / gap) * off, (-(b[0] - a[0]) / gap) * off];
    return taper(add(along(a, b, from), across), r, add(along(a, b, to), across), r * 0.7);
  };
  const work = (tone: Tone, l: [P, P, P], k: [P, P, P]): Shape[] => [
    ...(has('biceps') ? [{ d: side(l, 0, front ? 0 : 2.6, 0.3, 0.8, 3.4), tone }] : []),
    ...(has('triceps') ? [{ d: side(l, 0, front ? 0 : -2.8, 0.24, 0.8, 3.4), tone }] : []),
    ...(has('shoulders') ? [{ d: round(along(l[0], l[1], 0.08), 6), tone }] : []),
    ...(has('quads') ? [{ d: side(k, 0, 3, 0.22, 0.82, 4.8), tone }] : []),
    ...(has('hams') ? [{ d: side(k, 0, -3.2, 0.25, 0.85, 4.6), tone }] : []),
  ];
  const at = (up: number, out: number): P => add(along(j.hip, j.shoulder, up), dir(ahead, out));
  const trunk: Shape[] = front ? [
    { d: taper(add(j.shoulder, dir(ahead, 9)), 8, add(j.hip, dir(ahead, 4)), 8), tone: 'torso' },
    { d: taper(add(j.shoulder, dir(ahead, -9)), 8, add(j.hip, dir(ahead, -4)), 8), tone: 'torso' },
    { d: taper(j.shoulder, 9, j.hip, 9), tone: 'torso' },
    ...(has('chest') ? [6.5, -6.5].map((x): Shape => ({ d: taper(at(0.82, x), 5.6, at(0.8, x * 1.1), 5), tone: 'work' })) : []),
    ...(has('core') ? [{ d: taper(at(0.58, 0), 6, at(0.14, 0), 5.4), tone: 'work' as Tone }] : []),
  ] : [
    { d: taper(along(j.hip, j.shoulder, 0.92), 11, along(j.hip, j.shoulder, 0.42), 8.4), tone: 'torso' },
    { d: taper(along(j.hip, j.shoulder, 0.5), 8.6, j.hip, 10), tone: 'torso' },
    ...(has('chest') ? [{ d: taper(at(0.88, 5.4), 5, at(0.66, 5), 3.6), tone: 'work' as Tone }] : []),
    ...(has('back') ? [{ d: taper(at(0.9, -4.6), 5.4, at(0.5, -4), 3.6), tone: 'work' as Tone }] : []),
    ...(has('core') ? [{ d: taper(at(0.52, 4.2), 3.8, at(0.12, 5), 3.8), tone: 'work' as Tone }] : []),
    ...(has('glutes') ? [{ d: taper(at(0.05, -4.4), 6, along(at(0, -3), j.nearLeg[1], 0.16), 5), tone: 'work' as Tone }] : []),
  ];
  const top: Shape[] = [{ d: taper(j.shoulder, 5, along(j.shoulder, j.head, 0.7), 4.6), tone: 'torso' }, { d: round(j.head, 10), tone: 'head' }];
  // From the front both sides are alike, so neither may cover the body while the other hides behind it.
  if (front) return { back: [], front: [
    ...top, ...trunk, ...leg(j.farLeg, j.toes[1], 'near'), ...leg(j.nearLeg, j.toes[0], 'near'),
    ...arm(j.far, 'near'), ...work('work', j.far, j.farLeg), ...arm(j.near, 'near'), ...work('work', j.near, j.nearLeg),
  ] };
  return {
    back: [...arm(j.far, 'far'), ...work('work-far', j.far, j.farLeg), ...leg(j.farLeg, j.toes[1], 'far')],
    front: [...top, ...leg(j.nearLeg, j.toes[0], 'near'), ...trunk, ...arm(j.near, 'near'), ...work('work', j.near, j.nearLeg)],
  };
}

const mixAngle = (a = 180, b = 180, t = 0) => a + (b - a) * t;
function mixLimb(a: Limb, b: Limb, t: number): Limb {
  const more: Limb = { short: (a.short ?? 1) + ((b.short ?? 1) - (a.short ?? 1)) * t, toe: mixAngle(a.toe ?? 96, b.toe ?? 96, t) };
  if (a.shortLow !== undefined || b.shortLow !== undefined) more.shortLow = mixAngle(a.shortLow ?? a.short ?? 1, b.shortLow ?? b.short ?? 1, t);
  if (a.foot !== undefined) more.foot = a.foot;
  // The elbow passes through the middle, as an arm does when it turns over.
  more.bend = mixAngle(a.bend ?? b.bend ?? 1, b.bend ?? a.bend ?? 1, t);
  return a.at && b.at ? { ...more, at: along(a.at, b.at, t) } : { ...more, up: mixAngle(a.up, b.up, t), low: mixAngle(a.low, b.low, t) };
}
export const mixPose = (a: Pose, b: Pose, t: number): Pose => ({
  hip: along(a.hip, b.hip, t), lean: mixAngle(a.lean, b.lean, t), nod: mixAngle(a.nod ?? 0, b.nod ?? 0, t), turn: mixAngle(a.turn ?? 0, b.turn ?? 0, t),
  near: mixLimb(a.near, b.near, t), far: mixLimb(a.far, b.far, t), nearLeg: mixLimb(a.nearLeg, b.nearLeg, t), farLeg: mixLimb(a.farLeg, b.farLeg, t),
});
export const ease = (t: number): number => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
