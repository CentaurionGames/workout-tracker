/* Boxing for a complete beginner on a free-standing bag. Nothing here bounces, skips, pivots on the toes or needs footwork. */

/** 1 jab, 2 cross, 3 lead hook, 4 rear hook, 5 lead uppercut, 6 rear uppercut. `b` is the same punch to the body. */
export type Hit = '1' | '2' | '3' | '4' | '5' | '6' | '1b' | '2b' | '3b' | '4b' | 'slip' | 'roll';

export interface Technique { id: string; name: string; hit?: Hit; about: string; steps: readonly string[]; watch: string }

export const HAND: Record<Hit, 'lead' | 'rear' | 'move'> = {
  1: 'lead', 2: 'rear', 3: 'lead', 4: 'rear', 5: 'lead', 6: 'rear', '1b': 'lead', '2b': 'rear', '3b': 'lead', '4b': 'rear', slip: 'move', roll: 'move',
};
export const HIT_NAME: Record<Hit, string> = {
  1: 'Jab', 2: 'Cross', 3: 'Lead hook', 4: 'Rear hook', 5: 'Lead uppercut', 6: 'Rear uppercut',
  '1b': 'Body jab', '2b': 'Body cross', '3b': 'Body hook', '4b': 'Rear body hook', slip: 'Slip', roll: 'Roll',
};
/** What goes on the glove. */
export const HIT_MARK: Record<Hit, string> = { 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', '1b': '1', '2b': '2', '3b': '3', '4b': '4', slip: 'Slip', roll: 'Roll' };
const SAID: Record<Hit, string> = {
  1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', '1b': 'one body', '2b': 'two body', '3b': 'three body', '4b': 'four body', slip: 'slip', roll: 'roll',
};
export const said = (hits: readonly Hit[]): string => hits.map((h) => SAID[h]).join(', ');
/** "Jab, cross, lead hook" */
export const named = (hits: readonly Hit[]): string => {
  const words = hits.map((h, i) => (i ? HIT_NAME[h].toLowerCase() : HIT_NAME[h]));
  return words.join(', ');
};

export interface Combo { hits: readonly Hit[]; cue: string; level: 1 | 2 | 3; /** Needs the legs, so it is left out when seated. */ standing?: boolean }

/** Easiest first. */
export const COMBOS: readonly Combo[] = [
  { hits: ['1'], level: 1, cue: 'Straight out, straight back to your cheek.' },
  { hits: ['1', '2'], level: 1, cue: 'Turn your back shoulder into the 2.' },
  { hits: ['1', '1'], level: 1, cue: 'Two quick taps. The first one finds the range.' },
  { hits: ['1', '1', '2'], level: 1, cue: 'Light, light, then a solid 2.' },
  { hits: ['1', '2', '1'], level: 1, cue: 'Finish with the jab and bring both hands home.' },
  { hits: ['2', '1', '2'], level: 1, cue: 'Let your shoulders swing like a gate.' },
  { hits: ['1b', '1'], level: 1, cue: 'Bend your knees to go low. Keep your back tall.', standing: true },
  { hits: ['1', '2', 'slip'], level: 1, cue: 'After the 2, tip your head just off the line.' },
  { hits: ['1', '2', '3'], level: 2, cue: 'Elbow level with your fist on the 3. Keep it short.' },
  { hits: ['3', '2'], level: 2, cue: 'The hook loads up the cross.' },
  { hits: ['1', '3'], level: 2, cue: 'Same hand, two shapes: straight, then around.' },
  { hits: ['1', '2', '3', '2'], level: 2, cue: 'Smooth first. Speed comes by itself.' },
  { hits: ['1', '2', '3b'], level: 2, cue: 'Bend your knees for the low hook.', standing: true },
  { hits: ['1', 'slip', '2'], level: 2, cue: 'Slip, then send the 2 straight back.' },
  { hits: ['1', '2', 'roll', '2'], level: 2, cue: 'Dip under with your knees, eyes up.', standing: true },
  { hits: ['1', '2', '5', '2'], level: 3, cue: 'The 5 comes up from your ribs, palm facing you.' },
  { hits: ['1', '6', '3'], level: 3, cue: 'Up the middle, then around the side.' },
  { hits: ['1', '2', '3', '6'], level: 3, cue: 'Stay close and keep the 6 small.' },
  { hits: ['1', '2', '3b', '3'], level: 3, cue: 'Low, then high, with the same hand.', standing: true },
  { hits: ['5', '2', '3', '2'], level: 3, cue: 'Four punches, one breath out for each.' },
];

/** One of these is shown in each round, under the combo's own cue. */
export const REMINDERS: readonly string[] = [
  'Breathe out on every punch.', 'Hands back to your cheeks.', 'Keep both feet flat.', 'Shoulders loose, chin down.',
  'Wrist straight, land on your first two knuckles.', 'Half power is plenty.', 'Let the bag rock back to you before the next one.',
];

export const WARM_UP: readonly { name: string; cue: string }[] = [
  { name: 'Shoulder rolls', cue: 'Big slow circles, back then forward.' },
  { name: 'Arm circles', cue: 'Start small and let them grow.' },
  { name: 'Turn side to side', cue: 'Hands at your cheeks. Turn from your ribs, feet flat.' },
  { name: 'Slow jabs in the air', cue: 'No bag yet. Straight out, straight back.' },
  { name: 'Slow 1, 2 in the air', cue: 'Turn your back shoulder into the 2.' },
];
export const COOL_DOWN: readonly { name: string; cue: string }[] = [
  { name: 'Shake it out', cue: 'Arms loose by your sides. Slow breaths.' },
  { name: 'Long breaths', cue: 'In for 4, out for 6.' },
  { name: 'Shoulder rolls', cue: 'Slow and easy. Nice work.' },
];

export const TECHNIQUES: readonly Technique[] = [
  { id: 'stance', name: 'Stance and guard', about: 'Where every punch starts and ends.', steps: [
    'Stand an arm\'s length from the bag, feet shoulder-width apart.', 'If you\'re right-handed, put your left foot in front. Left-handed, your right foot.',
    'Turn your body slightly sideways, with your weight spread over both flat feet and your knees soft.', 'Fists at your cheeks, elbows tucked in, chin down.'],
    watch: 'Standing up on your toes or bouncing. You don\'t need either to hit well.' },
  { id: 'jab', name: '1, the jab', hit: '1', about: 'Quick and straight, with your front hand.', steps: [
    'From your guard, push your front fist straight at the bag.', 'Turn your knuckles up to flat as your arm gets long.', 'Touch the bag and pull it straight back to your cheek.'],
    watch: 'Your other hand dropping. It stays on your cheek.' },
  { id: 'cross', name: '2, the cross', hit: '2', about: 'Your strong straight one, from the back hand.', steps: [
    'From your guard, turn your hips and back shoulder towards the bag.', 'Let your back fist follow in a straight line.', 'Land it, then turn back into your guard.'],
    watch: 'Leaning over your front foot. The power comes from turning, not falling forward.' },
  { id: 'lead-hook', name: '3, the lead hook', hit: '3', about: 'Around the side, with your front hand.', steps: [
    'Stand half a step closer than for a jab.', 'Lift your front elbow level with your fist, arm bent like a hook.', 'Turn your whole body, and let the arm come round with it.'],
    watch: 'Swinging your arm wide. Keep it short and keep your wrist straight.' },
  { id: 'rear-hook', name: '4, the rear hook', hit: '4', about: 'The same shape with your back hand.', steps: [
    'Stand close, hands at your cheeks.', 'Lift your back elbow level with your fist.', 'Turn your hips and shoulders, and land with your first two knuckles.'],
    watch: 'Hitting with your thumb side. Your palm faces you or the floor.' },
  { id: 'lead-uppercut', name: '5, the lead uppercut', hit: '5', about: 'Up the middle, with your front hand.', steps: [
    'Stand close and bend your knees a little.', 'Drop your front fist to your ribs, palm facing you.', 'Straighten your legs and drive the fist up a short way.'],
    watch: 'Winding up. On a straight bag, keep it small so your wrist stays safe.' },
  { id: 'rear-uppercut', name: '6, the rear uppercut', hit: '6', about: 'Up the middle, with your back hand.', steps: [
    'Stand close and bend your knees a little.', 'Drop your back fist to your ribs, palm facing you.', 'Turn your hip in and drive the fist up a short way.'],
    watch: 'Your front hand dropping while you punch.' },
  { id: 'body', name: 'Body shots', hit: '1b', about: 'The same punches, lower down.', steps: [
    'Bend your knees until your shoulder is level with where you want to hit.', 'Throw the punch straight from there.', 'Stand back up into your guard.'],
    watch: 'Bending at your waist and looking down. Go low with your legs. Skip these when your feet are sore.' },
  { id: 'slip', name: 'Slip', hit: 'slip', about: 'Move your head just off the line.', steps: [
    'Start in your guard.', 'Turn and dip your shoulders a little to one side, as if a punch is going past your ear.', 'Come straight back up.'],
    watch: 'Going too far. A few centimetres is enough.' },
  { id: 'roll', name: 'Roll', hit: 'roll', about: 'Dip under and come up the other side.', steps: [
    'Bend your knees and sink straight down.', 'Shift your weight from one foot to the other in a small U shape.', 'Come up in your guard.'],
    watch: 'Bending over at the waist. Keep your eyes on the bag.' },
];

export const SAFETY: readonly string[] = [
  'Fill the base right up with sand or water, and keep a metre clear all round, as the bag will rock and creep.',
  'Aim for the middle of the padding. High hits tip the bag more, and low ones can catch the hard base.',
  'Wear hand wraps under your gloves. They hold your wrists and knuckles together.',
  'Hit at half power for your first few weeks. Hands and wrists toughen up slower than muscles do.',
  'Keep your wrist in line with your forearm. If it bends when you land, ease off.',
  'Stop if a hand, wrist, elbow or shoulder hurts, or if your feet or ankles start to.',
];
