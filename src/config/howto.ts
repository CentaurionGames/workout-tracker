import type { BuiltInId, Exercise } from './exercises';

export interface HowTo { cues: readonly string[]; videoId?: string }

const LIE_BACK =
  'Rest the dumbbells on your thighs, then lie back with them held to your chest. Reverse that to finish. Never drop them.';

/** Swap a video by changing its id: the part after "v=" in a YouTube address. */
export const HOW_TO: Record<BuiltInId, HowTo> = {
  'flat-press': { videoId: 'M0tN99QgPyU', cues: ['Shoulder blades squeezed back.', 'Lower to chest level, elbows about 45° out.', 'Press up. Stop before a rep you might miss.', LIE_BACK] },
  'one-arm-row': { videoId: 'DTpRG8BUfYA', cues: ['One hand and knee on the bench, other foot flat.', 'Pull to your hip.', 'If the standing foot aches, switch to the chest-supported row.'] },
  'glute-bridge': { videoId: 'bcnun1NjZ1E', cues: ['Lie on the floor, knees bent.', 'Push through your heels.', 'Squeeze for 1 second at the top.'] },
  'lateral-raise': { videoId: 'YnbYeT4gNeU', cues: ['Sit tall, slight bend in the elbows.', 'Raise to shoulder height, lower slowly.'] },
  curl: { videoId: 'f-0_chhS6q0', cues: ['Sit tall, elbows by your sides, no swinging.'] },
  'ab-roller': { videoId: 'ep26hq1kHwY', cues: ['Kneel on something soft, toes not tucked under.', 'Ribs down, glutes tight.', 'Roll only as far as your lower back stays flat.'] },
  'incline-press': { videoId: 'sh5ZsRpEZCw', cues: ['Back pad at about 30–45°.', 'Shoulder blades squeezed back. Lower to chest level, elbows about 45° out.', 'Press up. Stop before a rep you might miss.', LIE_BACK] },
  'chest-row': { videoId: 'h2Xafysr43E', cues: ['Back pad at about 30–45°. Check the bench is steady.', 'Lie chest down, knees on the seat if comfortable.', 'Pull your elbows back and squeeze.'] },
  'side-leg-raise': { videoId: '6kGfIGy2YGg', cues: ['Lie on your side on the floor, top leg straight.', 'Lift from the hip, lower slowly.', 'Do both sides before you log the set.'] },
  'shoulder-press': { videoId: 'WKEl69bIGus', cues: ['Back pad near upright.', 'Press from shoulder height without arching your back.', LIE_BACK] },
  'triceps-extension': { videoId: '4OCln88RJgo', cues: ['Check the plates are locked in.', 'One dumbbell in both hands.', 'Lower behind your head, then straighten.'] },
  'med-ball-twist': { videoId: 'u5BAVLX94uM', cues: ['Sit tall, both feet down.', 'Turn from your ribs, slow and controlled.', 'The video is on the floor; sitting on the bench is fine.'] },
  'goblet-squat': { videoId: 'N1amQp3mBpw', cues: ['Bench or sturdy chair right behind you. Feet a little wider than hips, flat.', 'Hold one dumbbell upright against your chest. At bodyweight, keep a hand on something solid.', 'Sit back onto the bench, pause, then stand up through your heels.', 'Wobbly? Stop the set. Balance first, weight later.'] },
  'romanian-deadlift': { videoId: 'hQgFixeXdZo', cues: ['Feet hip-width, flat. Knees soft. A wall nearby is fine.', 'Push your hips back and slide the dumbbells down your thighs, back flat.', 'Stop when your hamstrings stretch, about mid-shin. Stand up by squeezing your glutes.'] },
  'rear-delt-fly': { videoId: 'iCbVhDNpG-Y', cues: ['Lie chest down on the bench at about 30–45°, as for the chest-supported row.', 'Slight bend in the elbows. Raise the dumbbells out to the sides.', 'Squeeze your shoulder blades, lower slowly. Light is right.'] },
  'dead-bug': { videoId: 'UIL7VI5_EQg', cues: ['Lie on your back, arms straight up, knees bent at 90° over your hips.', 'Press your lower back into the floor and keep it there.', 'Lower one arm and the opposite leg, then return. Both sides make one rep each side.'] },
  'triceps-kickback': { videoId: 'NQETKe1P2UE', cues: ['Lie chest down on the bench at about 30–45°, as for the chest-supported row.', 'Upper arms by your sides, level with your body, and keep them still.', 'Straighten your arms behind you without snapping them, then lower slowly. Light is right.'] },
  'close-grip-press': { videoId: 'U0nVKVnTbEA', cues: ['Palms facing each other, dumbbells close together over your chest.', 'Lower slowly with your elbows close to your sides.', 'Press up without snapping your elbows straight. Stop before a rep you might miss.', LIE_BACK] },
  'floor-press': { videoId: 'lzbfnok3aH0', cues: ['Lie on the floor, knees bent, palms facing each other.', 'Lower slowly, elbows close to your sides, until your upper arms rest on the floor.', 'Pause, then press up without snapping your elbows straight.', LIE_BACK] },
  'leg-extension': { cues: ['Roller on your shins, above the ankles.', 'Straighten slowly, then lower slowly.', 'Stop if your foot or ankle aches.'] },
};

export const howTo = (ex: Exercise): HowTo =>
  (HOW_TO as Record<string, HowTo>)[ex.id] ?? { cues: ex.cues ?? [], ...(ex.videoId ? { videoId: ex.videoId } : {}) };

export const FOOT_NOTES: readonly string[] = [
  'Feet flat or braced through your heels. Never push through your toes.',
  'If the video shows a different foot position, follow these cues.',
];

/** What to get ready while resting before an exercise, apart from the weight. */
export const SETUP: Record<BuiltInId, string> = {
  'flat-press': 'Bench flat.',
  'one-arm-row': 'Bench flat.',
  'glute-bridge': 'A mat on the floor.',
  'lateral-raise': 'Sit on the bench.',
  curl: 'Sit on the bench.',
  'ab-roller': 'Ab roller, and something soft to kneel on.',
  'incline-press': 'Back pad at 30–45°.',
  'chest-row': 'Back pad at 30–45°.',
  'side-leg-raise': 'A mat on the floor.',
  'shoulder-press': 'Back pad near upright.',
  'triceps-extension': 'Sit on the bench. Check the plates are locked in.',
  'med-ball-twist': 'Sit on the bench.',
  'goblet-squat': 'Bench or sturdy chair right behind you.',
  'romanian-deadlift': 'Room to stand, with a wall nearby.',
  'rear-delt-fly': 'Back pad at 30–45°, to lie chest down.',
  'dead-bug': 'A mat on the floor.',
  'triceps-kickback': 'Back pad at 30–45°, to lie chest down.',
  'close-grip-press': 'Bench flat.',
  'floor-press': 'A mat on the floor.',
  'leg-extension': 'The leg extension, with your plates.',
};

export const setupOf = (ex: Exercise): string => (SETUP as Record<string, string>)[ex.id] ?? '';
