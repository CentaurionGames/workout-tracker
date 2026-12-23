import type { Muscle } from './exercises';

/** A line through these points. `feel` is the part being stretched, `far` is the limb behind. */
export interface Limb { at: readonly (readonly [number, number])[]; as?: 'far' | 'feel'; wide?: number; curve?: boolean }
/** Drawn in a box 200 wide and 150 high. */
export interface Pose { head: readonly [number, number]; limbs: readonly Limb[] }

export interface Stretch {
  id: StretchId;
  name: string;
  /** For one side, when it has two. */
  seconds: number;
  sides: 1 | 2;
  /** hold: settle and stay. move: slowly back and forth. */
  kind: 'hold' | 'move';
  steps: readonly string[];
  feel: string;
  /** How to make it gentler, or what to avoid. */
  easier: string;
  /** What to draw it on. `above` looks down on a mat. */
  scene: 'floor' | 'above' | 'bench';
  /** Where it starts, then where it ends up. Both have the same limbs. */
  from: Pose;
  to: Pose;
}

export type StretchId = 'pelvic-tilt' | 'hip-flexor' | 'slow-bridge' | 'knee-hug' | 'cat-cow' | 'childs-pose' | 'side-quad'
  | 'lying-hamstring' | 'figure-four' | 'butterfly' | 'lying-twist' | 'open-arms' | 'cross-body' | 'side-reach' | 'seated-hamstring';

/*
 * None of these pull on the foot, tuck the toes or need standing, so they suit sore feet and ankles.
 * There is no overhead triceps stretch, as that is a hard position on the elbows.
 */
const ROWS: readonly Stretch[] = [
  {
    id: 'pelvic-tilt', name: 'Pelvic tilts', seconds: 45, sides: 1, kind: 'move', scene: 'floor',
    steps: ['Lie on your back, knees bent, feet flat.', 'Breathe out and gently flatten your lower back into the floor, so your hips tuck under.', 'Hold for a breath, then let go slowly.'],
    feel: 'Your lower stomach working, and your lower back easing.', easier: 'Keep it small. Your hips stay on the floor.',
    from: { head: [27, 117], limbs: [{ at: [[45, 119], [70, 126], [93, 126]], as: 'far', wide: 8 }, { at: [[45, 118], [69, 110], [94, 119]], wide: 17, curve: true }, { at: [[62, 112], [70, 111], [79, 113]], as: 'feel', wide: 17, curve: true }, { at: [[94, 118], [118, 90], [138, 124]] }] },
    to: { head: [27, 117], limbs: [{ at: [[45, 119], [70, 126], [93, 126]], as: 'far', wide: 8 }, { at: [[45, 119], [69, 121], [94, 115]], wide: 17, curve: true }, { at: [[62, 120], [70, 119], [79, 118]], as: 'feel', wide: 17, curve: true }, { at: [[94, 115], [118, 90], [138, 124]] }] },
  },
  {
    id: 'hip-flexor', name: 'Kneeling hip stretch', seconds: 40, sides: 2, kind: 'hold', scene: 'floor',
    steps: ['Kneel on one knee on something soft, other foot flat in front.', 'Tuck your hips under and squeeze the glute of the kneeling leg.', 'Keep that tuck and shift forward a few centimetres.'],
    feel: 'The front of the hip on your kneeling side.', easier: 'A small shift is plenty. Hold the bench if you wobble, and rest the back foot flat, toes not tucked.',
    from: { head: [80, 19], limbs: [{ at: [[81, 84], [117, 88], [118, 125], [130, 126]], as: 'far' }, { at: [[79, 42], [80, 84]], wide: 17 }, { at: [[80, 86], [68, 122], [30, 125]] }, { at: [[80, 86], [72, 110]], as: 'feel' }, { at: [[79, 44], [70, 66], [86, 80]], wide: 8 }] },
    to: { head: [97, 19], limbs: [{ at: [[95, 86], [127, 89], [120, 125], [132, 126]], as: 'far' }, { at: [[96, 42], [95, 86]], wide: 17 }, { at: [[94, 88], [68, 122], [30, 125]] }, { at: [[94, 88], [77, 110]], as: 'feel' }, { at: [[96, 44], [84, 67], [100, 82]], wide: 8 }] },
  },
  {
    id: 'slow-bridge', name: 'Slow bridges', seconds: 45, sides: 1, kind: 'move', scene: 'floor',
    steps: ['Lie on your back, knees bent, feet flat.', 'Tuck your hips under, then peel your back off the floor from the bottom up.', 'Squeeze your glutes for a breath at the top, then roll back down slowly.'],
    feel: 'Your glutes working and the front of your hips opening.', easier: 'Only go as high as you can without arching your back. Push through your heels.',
    from: { head: [27, 117], limbs: [{ at: [[45, 119], [70, 126], [92, 126]], as: 'far', wide: 8 }, { at: [[45, 119], [92, 119]], wide: 17 }, { at: [[92, 118], [118, 90], [136, 124]] }, { at: [[88, 119], [98, 111]], as: 'feel', wide: 15 }] },
    to: { head: [27, 118], limbs: [{ at: [[45, 119], [70, 126], [92, 126]], as: 'far', wide: 8 }, { at: [[45, 118], [88, 97]], wide: 17 }, { at: [[88, 97], [122, 84], [136, 124]] }, { at: [[84, 99], [97, 93]], as: 'feel', wide: 15 }] },
  },
  {
    id: 'knee-hug', name: 'One-knee hug', seconds: 30, sides: 2, kind: 'hold', scene: 'floor',
    steps: ['Lie on your back with both legs long.', 'Bring one knee to your chest and hold behind the thigh.', 'Let the other leg get heavy and sink towards the floor.'],
    feel: 'The front of the hip on your long leg, and your lower back easing.', easier: 'Bend the long leg a little if your back lifts.',
    from: { head: [27, 117], limbs: [{ at: [[94, 119], [132, 118], [170, 123]] }, { at: [[96, 118], [122, 118]], as: 'feel' }, { at: [[45, 119], [94, 119]], wide: 17 }, { at: [[94, 115], [98, 78], [130, 86]] }, { at: [[47, 117], [66, 98], [92, 94]], wide: 8 }] },
    to: { head: [27, 117], limbs: [{ at: [[94, 119], [133, 121], [172, 124]] }, { at: [[96, 119], [122, 120]], as: 'feel' }, { at: [[45, 119], [94, 119]], wide: 17 }, { at: [[94, 115], [74, 84], [108, 76]] }, { at: [[47, 117], [58, 98], [80, 96]], wide: 8 }] },
  },
  {
    id: 'cat-cow', name: 'Cat and cow', seconds: 45, sides: 1, kind: 'move', scene: 'floor',
    steps: ['Start on hands and knees, hands under your shoulders.', 'Breathe out, round your back up and tuck your hips under.', 'Breathe in, let your stomach lower and look ahead.'],
    feel: 'Your whole back, bit by bit.', easier: 'Move slowly, and spend longer in the rounded shape. Rest the tops of your feet down.',
    from: { head: [156, 66], limbs: [{ at: [[74, 84], [76, 122], [40, 125]] }, { at: [[134, 82], [135, 104], [134, 125]], wide: 9 }, { at: [[74, 82], [104, 98], [134, 80]], wide: 17, curve: true }, { at: [[90, 88], [104, 91], [118, 88]], as: 'feel', wide: 17, curve: true }] },
    to: { head: [153, 100], limbs: [{ at: [[74, 88], [76, 122], [40, 125]] }, { at: [[134, 84], [135, 104], [134, 125]], wide: 9 }, { at: [[74, 88], [104, 46], [134, 82]], wide: 17, curve: true }, { at: [[88, 71], [104, 62], [119, 68]], as: 'feel', wide: 17, curve: true }] },
  },
  {
    id: 'childs-pose', name: "Child's pose", seconds: 45, sides: 1, kind: 'hold', scene: 'floor',
    steps: ['Kneel with your knees apart and the tops of your feet on the floor.', 'Sit back towards your heels and walk your hands forward.', 'Rest your forehead down and breathe into your back.'],
    feel: 'Your lower back and the sides of your back.', easier: 'Put a cushion behind your knees, and a rolled towel under your ankles if they feel squashed.',
    from: { head: [146, 90], limbs: [{ at: [[70, 90], [92, 120], [50, 124]] }, { at: [[70, 88], [98, 78], [126, 86]], wide: 17, curve: true }, { at: [[84, 83], [98, 81], [112, 83]], as: 'feel', wide: 17, curve: true }, { at: [[126, 88], [140, 108], [156, 125]], wide: 9 }] },
    to: { head: [130, 116], limbs: [{ at: [[58, 106], [94, 118], [50, 124]] }, { at: [[58, 104], [84, 80], [112, 108]], wide: 17, curve: true }, { at: [[70, 95], [84, 92], [98, 97]], as: 'feel', wide: 17, curve: true }, { at: [[112, 110], [140, 121], [168, 125]], wide: 9 }] },
  },
  {
    id: 'side-quad', name: 'Side-lying thigh stretch', seconds: 30, sides: 2, kind: 'hold', scene: 'above',
    steps: ['Lie on your side, head on your lower arm.', 'Bend your top knee and hold your shin, just above the ankle.', 'Tuck your hips under, then ease the knee back until the front of your thigh pulls.'],
    feel: 'The front of your top thigh.', easier: "Can't reach? Loop a towel round your shin. Hold the shin or the towel, never the toes.",
    from: { head: [28, 62], limbs: [{ at: [[52, 66], [36, 44], [22, 40]], as: 'far', wide: 8 }, { at: [[104, 70], [142, 66], [180, 68]], as: 'far' }, { at: [[52, 68], [104, 70]], wide: 17 }, { at: [[104, 70], [138, 62], [132, 98]] }, { at: [[106, 70], [130, 64]], as: 'feel' }, { at: [[52, 70], [80, 90], [122, 94]], wide: 8 }] },
    to: { head: [28, 62], limbs: [{ at: [[52, 66], [36, 44], [22, 40]], as: 'far', wide: 8 }, { at: [[104, 70], [142, 66], [180, 68]], as: 'far' }, { at: [[52, 68], [104, 70]], wide: 17 }, { at: [[104, 70], [141, 80], [110, 101]] }, { at: [[106, 71], [130, 77]], as: 'feel' }, { at: [[52, 70], [76, 94], [104, 100]], wide: 8 }] },
  },
  {
    id: 'lying-hamstring', name: 'Lying hamstring stretch', seconds: 40, sides: 2, kind: 'hold', scene: 'floor',
    steps: ['Lie on your back, one knee bent with the foot flat.', 'Bring the other leg up and hold behind the thigh with both hands.', 'Slowly straighten that knee until the back of your leg pulls, then stay there.'],
    feel: 'The back of your thigh, well above the knee.', easier: 'A bent knee is fine. Keep the foot relaxed, as pulling the toes back moves it to your nerves and calf.',
    from: { head: [27, 117], limbs: [{ at: [[94, 118], [122, 90], [140, 124]], as: 'far' }, { at: [[45, 119], [94, 119]], wide: 17 }, { at: [[94, 116], [98, 78], [132, 70]] }, { at: [[95, 110], [98, 84]], as: 'feel' }, { at: [[47, 117], [68, 102], [94, 94]], wide: 8 }] },
    to: { head: [27, 117], limbs: [{ at: [[94, 118], [122, 90], [140, 124]], as: 'far' }, { at: [[45, 119], [94, 119]], wide: 17 }, { at: [[94, 116], [97, 78], [106, 40]] }, { at: [[95, 110], [97, 84]], as: 'feel' }, { at: [[47, 117], [68, 102], [94, 94]], wide: 8 }] },
  },
  {
    id: 'figure-four', name: 'Figure four', seconds: 35, sides: 2, kind: 'hold', scene: 'floor',
    steps: ['Lie on your back with your knees bent.', 'Cross one ankle over the other thigh, just above the knee.', 'Hold behind the lower thigh and draw both legs towards you.'],
    feel: 'Deep in the glute of the crossed leg.', easier: 'Leave the bottom foot on the floor and just let the crossed knee fall away from you.',
    from: { head: [27, 117], limbs: [{ at: [[94, 118], [116, 86], [138, 118]], as: 'far' }, { at: [[45, 119], [94, 119]], wide: 17 }, { at: [[94, 116], [130, 106], [112, 82]] }, { at: [[92, 117], [112, 111]], as: 'feel', wide: 14 }, { at: [[47, 117], [68, 104], [96, 102]], wide: 8 }] },
    to: { head: [27, 117], limbs: [{ at: [[94, 118], [92, 76], [130, 74]], as: 'far' }, { at: [[45, 119], [94, 119]], wide: 17 }, { at: [[94, 116], [124, 96], [92, 74]] }, { at: [[92, 117], [111, 105]], as: 'feel', wide: 14 }, { at: [[47, 117], [64, 102], [88, 94]], wide: 8 }] },
  },
  {
    id: 'butterfly', name: 'Butterfly', seconds: 45, sides: 1, kind: 'hold', scene: 'floor',
    steps: ['Sit tall on a cushion or folded towel.', 'Bring the soles of your feet together and let your knees fall out.', 'Hold your shins, sit up tall and lean forward slightly.'],
    feel: 'Your inner thighs.', easier: 'Slide your feet further away. Let your knees drop by themselves, no bouncing.',
    from: { head: [100, 26], limbs: [{ at: [[100, 54], [100, 104]], wide: 28 }, { at: [[92, 108], [52, 92], [96, 122]] }, { at: [[108, 108], [148, 92], [104, 122]] }, { at: [[86, 106], [62, 96]], as: 'feel' }, { at: [[114, 106], [138, 96]], as: 'feel' }, { at: [[86, 52], [74, 80], [84, 110]], wide: 8 }, { at: [[114, 52], [126, 80], [116, 110]], wide: 8 }] },
    to: { head: [100, 32], limbs: [{ at: [[100, 60], [100, 104]], wide: 28 }, { at: [[92, 108], [46, 110], [96, 122]] }, { at: [[108, 108], [154, 110], [104, 122]] }, { at: [[86, 108], [56, 110]], as: 'feel' }, { at: [[114, 108], [144, 110]], as: 'feel' }, { at: [[86, 58], [72, 86], [84, 114]], wide: 8 }, { at: [[114, 58], [128, 86], [116, 114]], wide: 8 }] },
  },
  {
    id: 'lying-twist', name: 'Lying twist', seconds: 30, sides: 2, kind: 'hold', scene: 'above',
    steps: ['Lie on your back, arms out wide, knees bent.', 'Let both knees drop slowly to one side.', 'Keep both shoulders heavy on the floor and breathe out.'],
    feel: 'Your lower back and the outside of your hip.', easier: 'Rest your knees on a cushion if they do not reach the floor.',
    from: { head: [26, 75], limbs: [{ at: [[54, 75], [56, 42], [56, 18]], wide: 8 }, { at: [[54, 75], [56, 108], [56, 132]], wide: 8 }, { at: [[96, 70], [134, 68], [152, 70]], as: 'far' }, { at: [[96, 80], [134, 80], [152, 80]] }, { at: [[50, 75], [98, 75]], wide: 24 }, { at: [[84, 75], [99, 76]], as: 'feel', wide: 24 }] },
    to: { head: [26, 75], limbs: [{ at: [[54, 75], [56, 42], [56, 18]], wide: 8 }, { at: [[54, 75], [56, 108], [56, 132]], wide: 8 }, { at: [[98, 74], [126, 100], [158, 90]], as: 'far' }, { at: [[96, 82], [120, 112], [154, 106]] }, { at: [[50, 75], [98, 77]], wide: 24 }, { at: [[84, 76], [100, 80]], as: 'feel', wide: 24 }] },
  },
  {
    id: 'open-arms', name: 'Open arms', seconds: 45, sides: 1, kind: 'hold', scene: 'above',
    steps: ['Lie on your back, knees bent or legs long.', 'Put your arms out like goalposts, elbows bent at 90° and level with your shoulders.', 'Let your elbows and the backs of your hands get heavy.'],
    feel: 'Across your chest and the front of your shoulders.', easier: 'Lower your elbows towards your waist, or rest your hands on cushions.',
    from: { head: [30, 75], limbs: [{ at: [[104, 69], [142, 66], [178, 64]] }, { at: [[104, 81], [142, 84], [178, 86]] }, { at: [[58, 75], [104, 75]], wide: 26 }, { at: [[60, 66], [80, 46], [54, 38]], wide: 9 }, { at: [[60, 84], [80, 104], [54, 112]], wide: 9 }, { at: [[62, 65], [74, 52]], as: 'feel', wide: 9 }, { at: [[62, 85], [74, 98]], as: 'feel', wide: 9 }] },
    to: { head: [30, 75], limbs: [{ at: [[104, 69], [142, 66], [178, 64]] }, { at: [[104, 81], [142, 84], [178, 86]] }, { at: [[58, 75], [104, 75]], wide: 26 }, { at: [[60, 66], [60, 38], [32, 32]], wide: 9 }, { at: [[60, 84], [60, 112], [32, 118]], wide: 9 }, { at: [[60, 65], [60, 47]], as: 'feel', wide: 9 }, { at: [[60, 85], [60, 103]], as: 'feel', wide: 9 }] },
  },
  {
    id: 'cross-body', name: 'Arm across', seconds: 25, sides: 2, kind: 'hold', scene: 'bench',
    steps: ['Sit tall and bring one arm across your chest.', 'Hold it just above the elbow with your other hand.', 'Draw it in gently, keeping that shoulder down.'],
    feel: 'The back of your shoulder.', easier: 'Hold above the elbow, never on it.',
    from: { head: [100, 26], limbs: [{ at: [[92, 104], [84, 112], [84, 134]], as: 'far' }, { at: [[108, 104], [116, 112], [116, 134]], as: 'far' }, { at: [[100, 54], [100, 100]], wide: 28 }, { at: [[86, 54], [96, 74], [134, 80]], wide: 9 }, { at: [[86, 54], [92, 66]], as: 'feel', wide: 10 }, { at: [[114, 54], [138, 76], [118, 88]], wide: 9 }] },
    to: { head: [100, 26], limbs: [{ at: [[92, 104], [84, 112], [84, 134]], as: 'far' }, { at: [[108, 104], [116, 112], [116, 134]], as: 'far' }, { at: [[100, 54], [100, 100]], wide: 28 }, { at: [[86, 54], [112, 62], [148, 58]], wide: 9 }, { at: [[86, 54], [104, 60]], as: 'feel', wide: 10 }, { at: [[114, 54], [134, 80], [114, 66]], wide: 9 }] },
  },
  {
    id: 'side-reach', name: 'Seated side reach', seconds: 25, sides: 2, kind: 'hold', scene: 'bench',
    steps: ['Sit tall, both feet flat, one hand on the bench beside you.', 'Reach the other arm up, then over your head.', 'Lean to the side without tipping forward.'],
    feel: 'Down the side of your back, from armpit to hip.', easier: 'Rest your raised hand on your head and just lean.',
    from: { head: [100, 27], limbs: [{ at: [[94, 104], [84, 112], [84, 134]], as: 'far' }, { at: [[106, 104], [116, 112], [116, 134]], as: 'far' }, { at: [[112, 54], [128, 78], [128, 98]], wide: 8 }, { at: [[100, 54], [100, 78], [100, 100]], wide: 26, curve: true }, { at: [[90, 60], [89, 78], [91, 94]], as: 'feel', wide: 8, curve: true }, { at: [[88, 52], [82, 28], [86, 8]], wide: 9 }] },
    to: { head: [126, 32], limbs: [{ at: [[94, 104], [84, 112], [84, 134]], as: 'far' }, { at: [[106, 104], [116, 112], [116, 134]], as: 'far' }, { at: [[124, 62], [142, 80], [138, 98]], wide: 8 }, { at: [[114, 58], [100, 74], [100, 100]], wide: 26, curve: true }, { at: [[101, 56], [89, 76], [91, 94]], as: 'feel', wide: 8, curve: true }, { at: [[104, 52], [110, 24], [138, 10]], wide: 9 }] },
  },
  {
    id: 'seated-hamstring', name: 'Seated hamstring stretch', seconds: 35, sides: 2, kind: 'hold', scene: 'bench',
    steps: ['Sit near the front of the bench, one foot flat, the other leg out with its heel on the floor.', 'Sit tall and put your hands on the bent leg.', 'Tip forward from your hips with a long back, until the straight leg pulls.'],
    feel: 'The back of your straight thigh.', easier: 'Keep a soft bend in the knee. Chest forward beats head down.',
    from: { head: [80, 22], limbs: [{ at: [[78, 90], [114, 94], [112, 134]], as: 'far' }, { at: [[79, 48], [78, 90]], wide: 17 }, { at: [[78, 92], [118, 110], [156, 132]] }, { at: [[84, 95], [110, 107]], as: 'feel' }, { at: [[79, 50], [90, 72], [106, 86]], wide: 8 }] },
    to: { head: [126, 40], limbs: [{ at: [[78, 90], [114, 94], [112, 134]], as: 'far' }, { at: [[107, 56], [78, 90]], wide: 17 }, { at: [[78, 92], [118, 110], [156, 132]] }, { at: [[84, 95], [110, 107]], as: 'feel' }, { at: [[107, 58], [108, 76], [118, 90]], wide: 8 }] },
  },
];

export const STRETCHES = Object.fromEntries(ROWS.map((s) => [s.id, s])) as Record<StretchId, Stretch>;
export const ALL_STRETCHES = ROWS;

export interface Routine { id: string; name: string; about: string; stretches: readonly StretchId[] }

/** Short, in an order that keeps getting up and down to a minimum. */
export const ROUTINES: readonly Routine[] = [
  {
    id: 'hips', name: 'Hip reset', about: 'For hips that tip forward. Eases the front of your hips and wakes up your glutes and stomach.',
    stretches: ['pelvic-tilt', 'knee-hug', 'slow-bridge', 'side-quad', 'hip-flexor', 'childs-pose'],
  },
  {
    id: 'legs', name: 'Looser legs', about: 'Hamstrings, thighs, glutes and inner thighs.',
    stretches: ['lying-hamstring', 'figure-four', 'side-quad', 'butterfly'],
  },
  {
    id: 'quick', name: 'Quick one', about: 'The three that do the most for tight hips and legs.',
    stretches: ['pelvic-tilt', 'hip-flexor', 'seated-hamstring'],
  },
  {
    id: 'whole', name: 'Head to toe', about: 'A gentle bit of everything.',
    stretches: ['side-reach', 'cat-cow', 'hip-flexor', 'open-arms', 'lying-hamstring', 'lying-twist'],
  },
];

/** The best stretches for each area, first choice first. */
export const FOR_MUSCLE: Readonly<Record<Muscle, readonly StretchId[]>> = {
  legs: ['lying-hamstring', 'figure-four'],
  chest: ['open-arms'],
  back: ['childs-pose', 'side-reach'],
  shoulders: ['cross-body'],
  core: ['cat-cow'],
  arms: ['open-arms'],
};
