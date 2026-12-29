import type { BuiltInId, Exercise } from './exercises';

export interface HowTo {
  /** What to do, in order. */
  steps: readonly string[];
  /** Where it should be felt. */
  feel?: string;
  /** The mistake most worth looking out for. */
  watch?: string;
  /** Where the feet go, for this exercise. */
  feet?: string;
  videoId?: string;
  /** Where the video differs from the steps. */
  videoNote?: string;
}

/** Swap a video by changing its id: the part after "v=" in a YouTube address. */
export const HOW_TO: Record<BuiltInId, HowTo> = {
  'flat-press': {
    steps: [
      'Sit on the end of the bench with a dumbbell on each thigh. Lie back and bring them to your chest as you go.',
      'Squeeze your shoulder blades together and keep them there. Hold the dumbbells over your chest, arms straight.',
      'Lower for about 2 seconds until your hands are level with your chest, elbows about 45° from your sides.',
      'Press up and slightly in, without knocking the dumbbells together.',
      'After the last rep, bring them to your chest, then your thighs, and sit up.',
    ],
    feel: 'Across your chest, with some help from your triceps.',
    watch: 'Elbows drifting straight out to the sides. Stop the set before a rep you might miss.',
    feet: 'Both feet flat and wide enough to feel steady.',
    videoId: 'M0tN99QgPyU',
  },
  'one-arm-row': {
    steps: [
      'Rest one hand and the same-side knee on the middle of the bench. Your other foot is flat on the floor.',
      'Make your back flat like a table, and let the dumbbell hang straight down from your shoulder.',
      'Pull your elbow up and back towards your hip, close to your side.',
      'Pause at the top, then lower for about 2 seconds until your arm is straight.',
      'Do all the reps, then change sides.',
    ],
    feel: 'The side of your back, below your armpit.',
    watch: 'Twisting your chest open to get the weight up. Keep both shoulders level.',
    feet: 'The standing foot stays flat. If it aches, swap to the chest-supported row.',
    videoId: 'DTpRG8BUfYA',
  },
  'glute-bridge': {
    steps: [
      'Lie on your back with your knees bent and your heels about a hand from your bottom.',
      'If you are using a dumbbell, lay it across the front of your hips and hold it there with both hands.',
      'Flatten your lower back into the floor first, then lift your hips until knees, hips and shoulders are in line.',
      'Squeeze your glutes for 1 second, then lower slowly.',
    ],
    feel: 'Your glutes. If it is mostly hamstrings, bring your heels a little closer.',
    watch: 'Arching your lower back to get higher. Stop when your hips are straight.',
    feet: 'Push through your heels. Your toes can be light on the floor.',
    videoId: 'bcnun1NjZ1E',
  },
  'lateral-raise': {
    steps: [
      'Sit tall on the end of the bench, a dumbbell hanging at each side, palms facing in.',
      'Bend your elbows slightly and keep that bend.',
      'Lift out to the sides, leading with your elbows, until your hands reach shoulder height.',
      'Lower for about 2 seconds. Stop just before the dumbbells touch your sides.',
    ],
    feel: 'The outside of your shoulders.',
    watch: 'Shrugging up to your ears, or rocking back to swing the weight. Go lighter if you need to.',
    videoId: 'YnbYeT4gNeU',
  },
  curl: {
    steps: [
      'Sit tall on the end of the bench, arms straight down, palms facing forward.',
      'Pin your elbows to your sides.',
      'Curl both dumbbells up to the front of your shoulders. Only your forearms move.',
      'Lower for about 2 seconds until your arms are straight again.',
    ],
    feel: 'The front of your upper arms.',
    watch: 'Leaning back, or elbows sliding forward as you lift.',
    videoId: 'f-0_chhS6q0',
  },
  'ab-roller': {
    steps: [
      'Kneel on something soft, holding the roller on the floor under your shoulders.',
      'Tuck your hips under, squeeze your glutes and pull your ribs down. Keep that shape throughout.',
      'Roll forward slowly, moving your hips and arms together.',
      'Stop just before your lower back starts to sag, then pull the roller back to your knees.',
    ],
    feel: 'The front of your stomach, not your lower back.',
    watch: 'Lower back dipping. That means you have rolled too far, so make the next one shorter.',
    feet: 'Rest the tops of your feet on the floor, toes not tucked under.',
    videoId: 'ep26hq1kHwY',
  },
  'incline-press': {
    steps: [
      'Set the back pad to about 30–45°. Sit down with a dumbbell on each thigh.',
      'Lean back into the pad, bringing the dumbbells up to the front of your shoulders.',
      'Squeeze your shoulder blades into the pad. Press straight up towards the ceiling, over your collarbones.',
      'Lower for about 2 seconds until your hands are level with your upper chest, elbows about 45° from your sides.',
      'After the last rep, lower them to your thighs before you sit forward.',
    ],
    feel: 'Your upper chest and the front of your shoulders.',
    watch: 'Your lower back arching off the pad. Stop the set before a rep you might miss.',
    feet: 'Both feet flat, so you do not slide down the seat.',
    videoId: 'sh5ZsRpEZCw',
  },
  'chest-row': {
    steps: [
      'Set the back pad to about 30–45° and check the bench is steady before you lean on it.',
      'Lie with your chest on the pad and your weight over the middle of the bench. Let your arms hang down, palms facing each other.',
      'Pull your elbows up and back, close to your sides, until they pass your ribs.',
      'Squeeze your shoulder blades together for 1 second, then lower until your arms are straight.',
    ],
    feel: 'The middle of your back, between your shoulder blades.',
    watch: 'Lifting your chest off the pad to finish the rep.',
    feet: 'Rest your knees on the seat, or put both feet flat behind you. Whichever feels steadier.',
    videoId: 'h2Xafysr43E',
  },
  'side-leg-raise': {
    steps: [
      'Lie on your side on the floor, head on your lower arm. Bend your bottom knee for balance.',
      'Straighten your top leg in line with your body, or a little behind it. Stack your hips.',
      'Lift your top leg to about 45°, leading with your heel.',
      'Pause, then lower for about 2 seconds without letting it rest.',
      'Do all the reps, then roll over. Log the set after both sides.',
    ],
    feel: 'The side of your hip, just above the back pocket.',
    watch: 'Rolling backwards, or your toes turning up to the ceiling. Both move the work to your thigh.',
    feet: 'Keep the top foot relaxed. There is no need to point or pull it.',
    videoId: '6kGfIGy2YGg',
  },
  'shoulder-press': {
    steps: [
      'Set the back pad one notch down from upright. Sit with your bottom right back and a dumbbell on each thigh.',
      'Bring them up to shoulder height one at a time. Palms face forward or slightly in.',
      'Press up until your arms are straight, just in front of your ears.',
      'Lower for about 2 seconds, back to the level of your ears or shoulders.',
      'After the last rep, lower them to your thighs one at a time.',
    ],
    feel: 'The front and top of your shoulders.',
    watch: 'Your lower back arching off the pad. Pull your ribs down, or go lighter.',
    feet: 'Both feet flat, a little wider than your hips.',
    videoId: 'WKEl69bIGus',
  },
  'triceps-extension': {
    steps: [
      'Check the plates on the dumbbell are locked in, as it goes over your head.',
      'Sit tall. Hold one dumbbell upright with both palms under its top plates, and lift it overhead.',
      'Keep your elbows pointing forward and lower it behind your head, as far as feels comfortable.',
      'Straighten your arms without snapping them.',
    ],
    feel: 'The back of your upper arms.',
    watch: 'Elbows flaring out wide. If your elbows ache, swap this one for the kickback.',
    videoId: '4OCln88RJgo',
  },
  'med-ball-twist': {
    steps: [
      'Sit tall near the front of the bench and hold the ball at your chest with both hands.',
      'Lean back a little with a straight back, until your stomach switches on.',
      'Turn your ribs to one side and bring the ball beside your hip. Your knees stay facing forward.',
      'Come back through the middle and turn to the other side. A turn each way is one rep each side.',
    ],
    feel: 'The sides of your waist.',
    watch: 'Only your arms moving. Your chest should turn with the ball.',
    feet: 'Both feet stay flat on the floor.',
    videoId: 'u5BAVLX94uM',
    videoNote: 'The video is done on the floor. Yours is the same turn, sitting on the bench.',
  },
  'goblet-squat': {
    steps: [
      'Stand just in front of the bench or a sturdy chair, feet a little wider than your hips.',
      'Hold one dumbbell upright against your chest with both hands. With no weight, keep a hand on something solid.',
      'Push your hips back and sit down slowly until you touch the seat. Knees point the same way as your toes.',
      'Pause without relaxing, then stand up tall.',
    ],
    feel: 'The front of your thighs and your glutes.',
    watch: 'Dropping onto the seat. If you feel wobbly, stop the set. Balance first, weight later.',
    feet: 'Feet flat the whole time, with your weight through your heels.',
    videoId: 'N1amQp3mBpw',
  },
  'romanian-deadlift': {
    steps: [
      'Stand with your feet hip-width apart, a dumbbell in front of each thigh, knees slightly bent.',
      'Push your hips straight back, as if closing a door behind you. The dumbbells slide down your thighs.',
      'Keep your back flat. Stop when the backs of your legs are tight, somewhere between your knees and mid-shin.',
      'Push your hips forward to stand up, and squeeze your glutes at the top.',
    ],
    feel: 'A stretch down your hamstrings, then your glutes.',
    watch: 'Rounding your back to reach lower. How far you get is up to your hamstrings, not the floor.',
    feet: 'Feet flat, weight through your heels. Stand near a wall if balance is a worry.',
    videoId: 'hQgFixeXdZo',
  },
  'rear-delt-fly': {
    steps: [
      'Set the back pad to about 30–45° and check the bench is steady before you lean on it.',
      'Lie with your chest on the pad and your weight over the middle of the bench. Let your arms hang, palms facing each other.',
      'Bend your elbows slightly. Raise your arms out wide, like opening wings, until they are level with your shoulders.',
      'Pause, then lower for about 2 seconds.',
    ],
    feel: 'The backs of your shoulders.',
    watch: 'Pulling your elbows back into a row. Keep them out wide, and keep it light.',
    feet: 'Rest your knees on the seat, or put both feet flat behind you. Whichever feels steadier.',
    videoId: 'iCbVhDNpG-Y',
  },
  'dead-bug': {
    steps: [
      'Lie on your back, arms straight up. Lift your legs so your knees are bent at 90° above your hips.',
      'Press your lower back into the floor. It stays there for the whole set.',
      'Breathe out as you lower one arm behind you and straighten the opposite leg.',
      'Stop just above the floor, or sooner if your back starts to lift. Return, then do the other side.',
    ],
    feel: 'Deep in your stomach.',
    watch: 'A gap opening under your lower back. Lower your leg less far, or keep the knee bent.',
    videoId: 'UIL7VI5_EQg',
  },
  'triceps-kickback': {
    steps: [
      'Stand beside the bench with a dumbbell in one hand. Rest your other hand lightly on the bench, just for balance.',
      'Bend forward from your hips with a flat back, until your chest is nearly facing the floor.',
      'Lift your elbow until your upper arm is level with your body, forearm hanging straight down.',
      'Keep your upper arm still and straighten your elbow, so the dumbbell moves back and up.',
      'Squeeze for 1 second, then lower slowly. Do all the reps, then change arms.',
    ],
    feel: 'The back of your upper arm, hardest when your arm is straight.',
    watch: 'Your elbow dropping, or swinging the weight. This one works best light.',
    feet: 'Both feet flat, one a little ahead, knees soft. Feet sore? Kneel beside the bench instead.',
    videoId: 'AbOUz070DC4',
  },
  'close-grip-press': {
    steps: [
      'Sit on the end of the bench with a dumbbell on each thigh. Lie back and bring them to your chest as you go.',
      'Turn your palms to face each other and hold the dumbbells close together over your chest.',
      'Lower for about 2 seconds with your elbows brushing your sides, until your hands reach your ribs.',
      'Press up without snapping your elbows straight.',
      'After the last rep, bring them to your chest, then your thighs, and sit up.',
    ],
    feel: 'The backs of your arms, more than your chest.',
    watch: 'Elbows drifting out, which turns it into a flat press. Stop the set before a rep you might miss.',
    feet: 'Both feet flat and wide enough to feel steady.',
    videoId: 'U0nVKVnTbEA',
  },
  'floor-press': {
    steps: [
      'Sit on the floor with a dumbbell on each side of your hips. Lie back and roll them up onto your chest.',
      'Bend your knees. Hold the dumbbells over your chest, close together, palms facing each other.',
      'Lower slowly with your elbows close to your sides, until your upper arms rest on the floor.',
      'Pause for 1 second, then press up without snapping your elbows straight.',
      'After the last rep, lower them to your chest and roll them down to the floor beside you.',
    ],
    feel: 'The backs of your arms.',
    watch: 'Bouncing your elbows off the floor. Let them land softly.',
    feet: 'Knees bent, both feet flat.',
    videoId: 'lzbfnok3aH0',
  },
  'leg-extension': {
    steps: [
      'Sit back with your knees just over the edge of the seat and the roller on your shins, above your ankles.',
      'Hold the sides of the bench.',
      'Straighten your legs over about 2 seconds, without locking them hard.',
      'Lower for about 3 seconds.',
    ],
    feel: 'The front of your thighs.',
    watch: 'Any ache in your knee, foot or ankle, or the bench tipping. Stop if you notice either.',
    feet: 'Let them hang loose, off the floor. Nothing presses on them.',
  },
  'leg-curl': {
    steps: [
      'Lie face down with your knees just past the end of the pad. Rest the roller on the backs of your lower legs, above your heels.',
      'Hold the bench and keep your hips pressed into the pad.',
      'Bend your knees and bring the roller towards your bottom over about 2 seconds.',
      'Stop before your hips lift. Lower for about 3 seconds, until your legs are almost straight.',
    ],
    feel: 'The backs of your thighs.',
    watch: 'Hips lifting or your lower back arching, which means it is too heavy. Stop if your knee, foot or ankle aches.',
    feet: 'Keep them relaxed. The roller sits above the ankles, never on them.',
  },
};

/** Only in the warm-up, so it is not an exercise that can be planned or logged. */
export const ARM_CIRCLES: HowTo = {
  steps: [
    'Sit tall on the bench with both feet flat.',
    'Lift your arms out to the sides, a little below shoulder height.',
    'Draw small circles forwards, and let them grow bigger as you go. Do 10.',
    'Do 10 more backwards.',
  ],
  feel: 'Shoulders getting loose and warm, not tired.',
  watch: 'Shoulders creeping up to your ears. If it pinches, make the circles smaller or lower your arms.',
};

export const howTo = (ex: Exercise): HowTo =>
  (HOW_TO as Record<string, HowTo>)[ex.id] ?? { steps: ex.cues ?? [], ...(ex.videoId ? { videoId: ex.videoId } : {}) };

/** What to get ready while resting before an exercise, apart from the weight. */
export const SETUP: Record<BuiltInId, string> = {
  'flat-press': 'Bench flat.',
  'one-arm-row': 'Bench flat.',
  'glute-bridge': 'A mat on the floor.',
  'lateral-raise': 'Sit on the end of the bench.',
  curl: 'Sit on the end of the bench.',
  'ab-roller': 'Ab roller, and something soft to kneel on.',
  'incline-press': 'Back pad at 30–45°.',
  'chest-row': 'Back pad at 30–45°, to lie chest down.',
  'side-leg-raise': 'A mat on the floor.',
  'shoulder-press': 'Back pad near upright.',
  'triceps-extension': 'Sit on the bench. Check the plates are locked in.',
  'med-ball-twist': 'Sit near the front of the bench.',
  'goblet-squat': 'Bench or sturdy chair right behind you.',
  'romanian-deadlift': 'Room to stand, with a wall nearby.',
  'rear-delt-fly': 'Back pad at 30–45°, to lie chest down.',
  'dead-bug': 'A mat on the floor.',
  'triceps-kickback': 'Stand beside the bench, one hand on it for balance.',
  'close-grip-press': 'Bench flat.',
  'floor-press': 'A mat on the floor.',
  'leg-extension': 'Leg attachment on. Sit up, roller on your shins.',
  'leg-curl': 'Bench flat, leg attachment on. Lie face down.',
};

export const setupOf = (ex: Exercise): string => (SETUP as Record<string, string>)[ex.id] ?? '';
