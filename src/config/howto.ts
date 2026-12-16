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
  'leg-extension': { cues: ['Roller on your shins, above the ankles.', 'Straighten slowly, then lower slowly.', 'Stop if your foot or ankle aches.'] },
};

export const howTo = (ex: Exercise): HowTo =>
  (HOW_TO as Record<string, HowTo>)[ex.id] ?? { cues: ex.cues ?? [], ...(ex.videoId ? { videoId: ex.videoId } : {}) };

export const FOOT_NOTES: readonly string[] = [
  'Feet flat or braced through your heels. Never push through your toes.',
  'If the video shows a different foot position, follow these cues.',
];
