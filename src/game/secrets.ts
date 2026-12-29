/*
 * SPOILERS. Owner: please close this file. It holds surprises the app will show you in time.
 */
import type { Exercise, Variant } from '../config/exercises';

/* ---------- Ranks ---------- */

export interface Rank { level: number; id: string; name: string; finish: string; card: string }
const rank = (level: number, name: string, finish: string, card: string): Rank => ({ level, id: name.toLowerCase().replace(/^the /, ''), name, finish, card });

export const RANKS: readonly Rank[] = [
  rank(1, 'Iron', 'Raw cast iron', 'Everything starts as iron.'),
  rank(5, 'Bronze', 'Warm brushed bronze', 'First colour in the metal.'),
  rank(10, 'Silver', 'Polished silver', 'It took a lot of small turns to get this shine.'),
  rank(15, 'Gold', 'Engraved gold', 'Heavy, soft and yours.'),
  rank(20, 'Platinum', 'Cool white platinum', 'Rarer than gold. So is turning up this often.'),
  rank(25, 'Diamond', 'Cut diamond', 'Carbon, pressure and patience.'),
  rank(30, 'Titan', 'Heat-blued titanium', 'This was the last name on the list. The list was not honest.'),
  rank(35, 'Obsidian', 'Black glass, one ember', 'Something is still warm in there.'),
  rank(40, 'Mythril', 'Pale metal with moving runes', 'Nobody can read them. They seem pleased.'),
  rank(50, 'Dragonforged', 'Overlapping scales', 'It opened one eye, looked you over and went back to sleep.'),
  rank(60, 'Starforged', 'Deep space', 'Every heavy atom you have lifted was made in one of these.'),
  rank(70, 'Eclipse', 'Black disc, burning rim', 'For a moment, everyone looked up.'),
  rank(80, 'Celestial', 'Aurora under glass', 'The sky is doing that on purpose.'),
  rank(90, 'Worldbearer', 'A very small planet', 'It weighs about six sextillion tonnes. You make it look easy.'),
  rank(100, 'The Unmoved', 'Polished iron, one gold tick', 'You started with iron. It was always enough.'),
];
/** The last one the owner knows about. Later names stay hidden until the one before is reached. */
export const LAST_KNOWN_RANK = 30;

/* ---------- Bosses ---------- */

export interface Boss {
  id: string;
  name: string;
  /** What it guards: a dial setting, or the next variation of one exercise. */
  kg?: number;
  exerciseId?: string;
  entrance: string;
  half: string;
  staggered: string;
  defeated: string;
  trophy: string;
  /** Words for the title maker: one that goes first, one that goes last. */
  words: [string, string];
}

export const BOSSES: readonly Boss[] = [
  { id: 'pip', name: 'Pip Sixpence', kg: 6, entrance: 'Halt! Toll is six. Kilos, not coins.', half: 'That was a warm-up. For me. Obviously.',
    staggered: 'Right. Well. This is awkward.', defeated: "Take the coin. I've got others. I do not have others.", trophy: 'A bent sixpence', words: ['Toll-Paid', 'Friend of Pip'] },
  { id: 'sevenknots', name: 'Lady Sevenknots', kg: 7, entrance: 'Seven knots. Nobody undoes more than three.', half: 'Four. Fine. Four.',
    staggered: 'Do not pull that end.', defeated: '...You pulled that end.', trophy: 'A length of golden cord', words: ['Golden-Corded', 'Undoer of Knots'] },
  { id: 'brasswick', name: 'Brasswick, Keeper of the Middle Door', kg: 9.5, entrance: 'Everyone stops at ten and a half minutes past nine. House rules.',
    half: 'You have broken a spring. I had only four thousand.', staggered: 'The door is not open. It is merely... resting open.',
    defeated: 'After you. I insist. I have no choice, but I insist.', trophy: 'A brass key', words: ['Brass-Keyed', 'Keeper of the Middle Door'] },
  { id: 'bramblehide', name: 'Old Bramblehide', kg: 13.5, entrance: "Mmf. Road's closed. I'm on it.", half: 'You moved my hoof. No one has moved my hoof since spring.',
    staggered: 'Five more minutes.', defeated: 'Fine. I was getting up anyway. Mind the flowers.', trophy: 'A thorn crown with one flower', words: ['Thorn-Crowned', 'Opener of the Road'] },
  { id: 'gorrik', name: 'Gorrik Anvilhead', kg: 16, entrance: 'SIXTEEN. I was made at sixteen. Show me what you were made at.', half: 'GOOD RING. Again.',
    staggered: 'There is a crack in me. I am... proud of it.', defeated: 'Now we are both forged. Take the hammer.', trophy: 'A small hammer that chimes', words: ['Twice-Forged', 'Bearer of the Hammer'] },
  { id: 'basalta', name: 'Madam Basalta', kg: 18.5, entrance: 'You are early. The finale is never early.', half: 'A wrong note! Mine! How thrilling!',
    staggered: 'I shall hold this last one... as long as I... can...', defeated: 'Brava. Bravo. Whichever you like. Take the bow, you have earned it.', trophy: 'A stone rose', words: ['Stone-Rosed', 'Star of the Finale'] },
  { id: 'ondrax', name: 'Ondrax, the Full Stack', kg: 24, entrance: 'You have met my hand. My foot. My voice. Now meet the rest.', half: 'Every plate you ever lifted was a letter. You are writing my name.',
    staggered: 'So. This is what light feels like.', defeated: 'There is no heavier plate. There is only you. Carry on.', trophy: 'The Last Plate', words: ['Full-Stacked', 'Holder of the Last Plate'] },
  { id: 'drawbridge', name: 'Baron Drawbridge', exerciseId: 'glute-bridge', entrance: 'This bridge is closed. The bridge is me.', half: 'One chain is not a lot of chains to lose.',
    staggered: 'My monocle! I can see... considerably less of you.', defeated: "Very well. Lower the... raise the... oh, you've done it.", trophy: 'A very small portcullis', words: ['Bridge-Raising', 'Guest of the Baron'] },
  { id: 'pendulum', name: 'The Pendulum Twins', exerciseId: 'side-leg-raise', entrance: 'Nobody rushes...  ...the second hand.', half: "We are not behind.  We are between ticks.",
    staggered: 'Tick.  ...Where is tock?', defeated: 'Slower than us.  Nobody is slower than us.  Somebody is.', trophy: 'A clock hand with two feathers', words: ['Unhurried', 'Third Owl'] },
  { id: 'tidewarden', name: 'The Tidewarden', exerciseId: 'ab-roller', entrance: 'Out is easy. Everyone can do out.', half: 'You came back. Most things wash up eventually.',
    staggered: 'My lamp is flickering. Pretend you saw nothing.', defeated: 'The tide goes out as far as you say. And comes back when you say.', trophy: 'A lamp in a bottle', words: ['Tide-Turning', 'Keeper of the Lamp'] },
];
export const REMATCH = 'You again. Different muscles, I see.';
export const ALREADY_BEATEN = 'Already beaten. Come back when it suits you.';

/** A returning boss dresses for the exercise. */
export const COSTUMES: Record<string, string> = {
  'flat-press': 'of the Level Ground', 'incline-press': 'of the Steep Road', 'one-arm-row': 'the Left and the Right', 'chest-row': 'of the Deep Pull',
  'shoulder-press': 'of the High Shelf', 'lateral-raise': 'of the Long Wings', curl: 'of the Turning Wheel', 'triceps-extension': 'from Behind the Curtain',
  'triceps-kickback': 'of the Backward Wind', 'close-grip-press': 'of the Narrow Gate', 'rear-delt-fly': 'of the Great Fan', 'romanian-deadlift': 'of the Deep Bow',
};

const heavierThanStart = (ex: Exercise, kg: number) => ex.ladder === 'dial' && kg > ex.startKg;

/** Who guards this step, if anyone. */
export function bossAt(ex: Exercise, kg: number, variant: Variant): Boss | null {
  if (ex.ladder === 'dial') return variant === 'standard' && heavierThanStart(ex, kg) ? BOSSES.find((b) => b.kg === kg) ?? null : null;
  const step = ex.ladder === 'bodyweight-dial' ? kg === 5 : ex.ladder === 'variant' && variant !== 'standard';
  return step ? BOSSES.find((b) => b.exerciseId === ex.id) ?? null : null;
}

/** Whether earning this step for the first time pays the milestone bonus. */
export function isMilestone(ex: Exercise, kg: number, variant: Variant): boolean {
  switch (ex.ladder) {
    case 'dial': return bossAt(ex, kg, variant) !== null;
    case 'bodyweight-dial': return kg === 5;
    case 'variant': return variant !== 'standard';
    default: return false;
  }
}

export const SCOUTS: Readonly<Record<string, { name: string; line: string }>> = {
  8: { name: 'A snail with a flag', line: 'Eight! I set off at seven. Last year.' },
  10.5: { name: 'Two moths sharing a lamp', line: 'Double figures and a half. We like the half.' },
  11.5: { name: 'A retired gargoyle', line: 'I used to guard this one. Lovely view.' },
  20.5: { name: 'A giraffe in a scarf', line: "Twenty and a bit. It's windy up here." },
  23: { name: "Ondrax's left boot", line: "He knows you're coming." },
};
export const scoutAt = (ex: Exercise, kg: number) => (heavierThanStart(ex, kg) ? SCOUTS[kg] ?? null : null);

export const GHOST = {
  name: 'You, One Year Ago', won: "I was hoping you'd catch up with me.", waiting: "I'm not here to fight. I kept your place.",
};

/* ---------- Muscles ---------- */

export const MUSCLE_NAMES: Readonly<Record<string, Readonly<Record<number, string>>>> = {
  chest: { 10: 'Breastplate', 25: 'Bulwark', 50: 'Cathedral Door' },
  back: { 10: 'Drawbow', 25: "Ship's Mast", 50: "Dragon's Spine" },
  shoulders: { 10: 'Crossbeam', 25: 'Archway', 50: 'Skyhook' },
  arms: { 10: 'Rope and Pulley', 25: 'Twin Pistons', 50: 'Thunder and Lightning' },
  legs: { 10: 'Roots', 25: 'Old Oak', 50: "The Mountain's Feet" },
  core: { 10: 'Keel', 25: 'Bedrock', 50: 'Centre of Gravity' },
};
export const ALL_MUSCLES: Readonly<Record<number, string>> = { 10: "Everything's awake.", 25: 'One machine.' };

/* ---------- Facts ---------- */

export type FactLadder = 'weight' | 'height' | 'reps' | 'rest';
export interface Fact {
  ladder: FactLadder;
  /** kg, metres, reps or hours. */
  total: number;
  line: string;
  art: string;
  /** Where the figure was checked. */
  source?: string;
  /** Used instead when another fact has not come first. */
  alone?: { needs: string; line: string };
}
export const FACTS: readonly Fact[] = [
  { ladder: 'weight', total: 100, art: 'panda', line: 'A giant panda, who did not help', source: 'https://ielc.libguides.com/sdzg/factsheets/giantpanda/characteristics' },
  { ladder: 'weight', total: 230, art: 'moa', line: 'A large female giant moa, if there were any left to lift', source: 'https://nzbirdsonline.org.nz/species/south-island-giant-moa' },
  { ladder: 'weight', total: 500, art: 'piano', line: 'A concert grand piano, without the pianist', source: 'https://eu.steinway.com/en/dealer/steinway-dresden/pianos/steinway/grand-pianos/d-274/' },
  { ladder: 'weight', total: 1000, art: 'croc', line: 'One of the largest saltwater crocodiles. Carefully', source: 'https://www.nationalgeographic.com/animals/article/120702-biggest-crocodile-lolong-guinness-world-records-animals-science' },
  { ladder: 'weight', total: 1400, art: 'car', line: 'A small car, such as a Toyota Corolla', source: 'https://media.toyota.co.uk/wp-content/uploads/sites/5/pdf/250305-Corolla-Tech-Specs.pdf' },
  { ladder: 'weight', total: 2300, art: 'rhino', line: 'A male white rhino', source: 'https://ielc.libguides.com/sdzg/factsheets/whiterhino/characteristics' },
  { ladder: 'weight', total: 3000, art: 'seal', line: 'A big bull elephant seal, who is furious', source: 'https://seamap.env.duke.edu/species/180671/html' },
  { ladder: 'weight', total: 6000, art: 'elephant', line: 'A bull African elephant', source: 'https://ielc.libguides.com/sdzg/factsheets/african_elephant/characteristics' },
  { ladder: 'weight', total: 7000, art: 'trex', line: 'A Tyrannosaurus rex', source: 'https://www.rom.on.ca/news-releases/how-weigh-dinosaur' },
  { ladder: 'weight', total: 11000, art: 'hubble', line: 'The Hubble Space Telescope, at launch', source: 'https://science.nasa.gov/missions/hubble/a-nasa-refresher-on-hubble-facts-for-the-25th-anniversary' },
  { ladder: 'weight', total: 12000, art: 'bus', line: 'A double-decker bus', source: 'https://www.transportengineer.org.uk/content/features/borismaster-or-saunamaster' },
  { ladder: 'weight', total: 20000, art: 'shark', line: 'A very large whale shark', source: 'https://marinemegafauna.org/guide-to-whale-sharks/size' },
  { ladder: 'weight', total: 30000, art: 'humpback', line: 'A humpback whale', source: 'https://thecanadianencyclopedia.ca/en/article/humpback-whale' },
  { ladder: 'weight', total: 40000, art: 'truck', line: 'A fully loaded articulated truck', source: 'https://www.gov.uk/government/publications/hgv-maximum-weights/hgv-maximum-weights' },
  { ladder: 'weight', total: 50000, art: 'sperm', line: 'A big sperm whale', source: 'https://australian.museum/learn/animals/mammals/sperm-whale/' },
  { ladder: 'weight', total: 62000, art: 'tank', line: 'A main battle tank', source: 'https://www.army.mod.uk/learn-and-explore/equipment/combat-vehicles/challenger-2' },
  { ladder: 'weight', total: 78000, art: 'orbiter', line: 'A space shuttle orbiter, empty', source: 'https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/Space_Shuttle/Shuttle_technical_facts' },
  { ladder: 'weight', total: 130000, art: 'loco', line: 'A heavy diesel locomotive', source: 'https://akiem.com/wp-content/uploads/2018/07/Fiche_Class-66-EN-new.pdf' },
  { ladder: 'weight', total: 150000, art: 'blue', line: 'A blue whale. No animal is known to have been heavier', source: 'https://www.fisheries.noaa.gov/species/blue-whale' },
  { ladder: 'weight', total: 277000, art: 'a380', line: 'An empty Airbus A380', source: 'https://www.gccports.com/aircraft-technical-data-details/airbus-a380' },
  { ladder: 'weight', total: 400000, art: 'jumbo', line: 'A fully loaded jumbo jet', source: 'https://www.cargolux.com/fleet-equipment/aircraft/747-400f-specifications' },
  { ladder: 'weight', total: 420000, art: 'iss', line: 'The International Space Station', source: 'https://www.space.com/16748-international-space-station.html' },
  { ladder: 'weight', total: 575000, art: 'a380', line: 'That A380 again, now full', source: 'https://www.airbus.com/sites/g/files/jlcbta136/files/2022-01/EN-Airbus-A380-Facts-and-Figures-January-2022.pdf' },
  { ladder: 'weight', total: 640000, art: 'antonov', line: 'The An-225, fully loaded, the heaviest aircraft ever flown', source: 'https://www.guinnessworldrecords.com/world-records/largest-aircraft-by-weight-present-day' },
  { ladder: 'weight', total: 1000000, art: 'stack', line: 'One thousand tonnes. No joke. Just look at that number' },
  { ladder: 'weight', total: 1270000, art: 'tree', line: 'The trunk of General Sherman, the giant sequoia', source: 'https://www.discoverwildlife.com/plant-facts/trees/largest-tree-world' },
  { ladder: 'weight', total: 2040000, art: 'shuttle', line: 'A space shuttle on the launch pad, fuelled', source: 'https://www3.nasa.gov/centers/kennedy/pdf/566250main_SHUTTLE%20ERA%20FACTS_040412.pdf' },
  { ladder: 'weight', total: 2800000, art: 'saturn', line: 'A Saturn V, ready for the Moon', source: 'https://www.nasa.gov/learning-resources/for-kids-and-students/what-was-the-saturn-v-grades-5-8/' },
  { ladder: 'weight', total: 5000000, art: 'starship', line: 'An early Starship stack, fully fuelled', source: 'https://www.guinnessworldrecords.com/world-records/largest-rocket' },
  { ladder: 'weight', total: 7300000, art: 'eiffel', line: 'All the iron in the Eiffel Tower', source: 'https://www.toureiffel.paris/en/the-monument/key-figures' },
  { ladder: 'weight', total: 10100000, art: 'eiffel', line: 'The rest of the Eiffel Tower too', source: 'https://www.toureiffel.paris/en/the-monument/key-figures' },
  { ladder: 'weight', total: 21000000, art: 'skytower', line: 'Auckland\'s Sky Tower', source: 'https://www.scoop.co.nz/stories/CU2208/S00024.htm' },
  { ladder: 'weight', total: 53100000, art: 'liner', line: 'The Titanic, fully laden', source: 'https://www.whoi.edu/ocean-learning-hub/ocean-topics/ocean-human-lives/underwater-archaeology/rms-titanic/history-of-rms-titanic' },
  { ladder: 'height', total: 93, art: 'torch', line: 'Top of the Statue of Liberty\'s torch (from the ground)', source: 'https://www.nps.gov/stli/historyculture/statue-statistics.htm' },
  { ladder: 'height', total: 328, art: 'skytower', line: 'Top of the Sky Tower (Auckland). No lift needed', source: 'https://skycityauckland.co.nz/sky-tower/' },
  { ladder: 'height', total: 828, art: 'burj', line: 'Top of the Burj Khalifa', source: 'https://burjkhalifa.ae/en/the-tower/facts-figures' },
  { ladder: 'height', total: 2518, art: 'cone', line: 'Summit of Taranaki', source: 'https://www.doc.govt.nz/parks-and-recreation/places-to-go/taranaki/places/te-papa-kura-o-taranaki/things-to-do/tracks/taranaki-maunga-summit-climb/' },
  { ladder: 'height', total: 3724, art: 'aoraki', line: 'Summit of Aoraki / Mount Cook', source: 'https://www.otago.ac.nz/otagobulletin/research/otago-led-study-revises-height-of-aoraki-mt-cook' },
  { ladder: 'height', total: 5895, art: 'kili', line: 'Summit of Kilimanjaro', source: 'https://whc.unesco.org/en/list/403' },
  { ladder: 'height', total: 8849, art: 'everest', line: 'Summit of Everest. Seated', source: 'https://www.aljazeera.com/news/2020/12/8/mt-everest-nepal-china-announce-revised-height-at-8848-metres' },
  { ladder: 'height', total: 10935, art: 'airliner', line: 'As high as an airliner, or as deep as the deepest ocean', source: 'https://repository.library.noaa.gov/view/noaa/33477' },
  { ladder: 'height', total: 21229, art: 'olympus', line: 'Olympus Mons, on Mars', source: 'https://geology.com/articles/highest-point-on-mars.shtml' },
  { ladder: 'height', total: 38969, art: 'capsule', line: 'Where Felix Baumgartner stepped off', source: 'https://fai.org/node/53039' },
  { ladder: 'height', total: 100000, art: 'space', line: 'The edge of space', source: 'https://www.fai.org/page/icare-boundary' },
  { ladder: 'height', total: 160000, art: 'orbit', line: 'Low enough to be an orbit, high enough to brag', source: 'https://www.esa.int/media/low-earth-orbit' },
  { ladder: 'height', total: 400000, art: 'iss', line: 'The International Space Station. You have already lifted it. Now you have reached it', source: 'https://www.asc-csa.gc.ca/eng/iss/information-kit/faq.asp', alone: { needs: 'fact:weight:420000', line: 'The International Space Station' } },
  { ladder: 'reps', total: 1000, art: 'tally', line: '1,000 reps' },
  { ladder: 'reps', total: 5000, art: 'tally', line: '5,000 reps' },
  { ladder: 'reps', total: 10000, art: 'tally', line: '10,000 reps' },
  { ladder: 'reps', total: 25000, art: 'tally', line: '25,000 reps' },
  { ladder: 'reps', total: 50000, art: 'tally', line: '50,000 reps' },
  { ladder: 'reps', total: 100000, art: 'heart', line: '100,000 reps. About as many as your heart beats in a day', source: 'https://health.clevelandclinic.org/facts-about-the-heart' },
  { ladder: 'rest', total: 1, art: 'chair', line: 'One hour of excellent sitting' },
  { ladder: 'rest', total: 5, art: 'sofa', line: 'Professional sitter' },
  { ladder: 'rest', total: 10, art: 'arm', line: 'Muscles say thank you' },
  { ladder: 'rest', total: 24, art: 'clock', line: 'One full day of doing exactly the right thing' },
  { ladder: 'rest', total: 100, art: 'crown', line: 'Grandmaster of the Bench' },
];
export const factId = (f: Fact): string => `fact:${f.ladder}:${f.total}`;

/* ---------- Themes ---------- */

export interface Theme { id: string; name: string; top: string; bottom: string; glow: string; text: string; light?: boolean; /** Rest is cyan where orange would blend in. */ coolRest?: boolean; unlock: string | null; hint?: string }
const theme = (id: string, name: string, top: string, bottom: string, glow: string, unlock: string | null, more: Partial<Theme> = {}): Theme =>
  ({ id, name, top, bottom, glow, unlock, text: '#FFFFFF', ...more });

export const THEMES: readonly Theme[] = [
  theme('dial-blue', 'Dial Blue', '#2E78F2', '#1A5BCF', '#17376B', null),
  theme('crimson', 'Crimson', '#DC3B4A', '#A81E30', '#541722', null, { coolRest: true }),
  theme('fernwood', 'Fernwood', '#2B8A57', '#176139', '#123D29', null),
  theme('paper', 'Paper', '#1F56C4', '#163F94', '#F4F6FA', null, { light: true }),
  theme('copper-wire', 'Copper Wire', '#B8612F', '#8C401A', '#4A2513', 'rank:5', { coolRest: true, hint: 'Unlocks at Bronze' }),
  theme('moonlit', 'Moonlit', '#D5DEEA', '#9FB0C6', '#27313F', 'rank:10', { text: '#0D1218', hint: 'Unlocks at Silver' }),
  theme('reef', 'Reef', '#14908A', '#0A6661', '#073F42', 'open:3'),
  theme('night-orchid', 'Night Orchid', '#9A4FE0', '#6F2BB5', '#3A1760', 'first:gorrik'),
  theme('gold-standard', 'Gold Standard', '#F2C14E', '#CF9420', '#4A360E', 'rank:15', { text: '#1A1204', coolRest: true, hint: 'Unlocks at Gold' }),
  theme('blood-orange', 'Blood Orange', '#E4532A', '#B2340F', '#561C0C', 'open:7', { coolRest: true }),
  theme('glacier', 'Glacier', '#7FE0F2', '#3BB3CF', '#0F4250', 'rank:20', { text: '#06181D', hint: 'Unlocks at Platinum' }),
  theme('obsidian-glass', 'Obsidian Glass', '#5A6270', '#383E49', '#1B1F27', 'rank:35'),
  theme('mythril', 'Mythril', '#A9F0DA', '#5FC4A8', '#134437', 'rank:40', { text: '#06201A' }),
  theme('ember-scale', 'Ember Scale', '#C93A1E', '#8C1D0E', '#4F0F0A', 'first:ondrax', { coolRest: true }),
  theme('nebula', 'Nebula', '#C04BC4', '#6A2FC0', '#2C145E', 'rank:60'),
  theme('eclipse', 'Eclipse', '#F7E3B0', '#E0A84A', '#1A1408', 'rank:70', { text: '#171003', coolRest: true }),
  theme('aurora', 'Aurora', '#5CF0A8', '#2FB6C9', '#0B3B46', 'rank:80', { text: '#04191A' }),
  theme('yesterday', 'Yesterday', '#5F7FB8', '#48659B', '#2A3548', 'ghost'),
];

/* ---------- Crates ---------- */

/** Small ones have either a thing for the shelf or a postcard `from` someone. */
export interface Crate { n: number; sessions: number; name: string; line: string; art?: string; from?: string }
const crate = (n: number, sessions: number, name: string, line: string): Crate => ({ n, sessions, name, line });
const ALL_CRATES: Crate[] = [
  crate(1, 3, 'Your first trophy shelf', 'And a tiny dumbbell to put on it. From now on, trophies have a home.'),
  crate(2, 7, 'Dial sounds', 'Soft Click, Safe Lock or Wooden Ratchet. Have a listen.'),
  crate(3, 12, 'A new theme: Reef', 'Cool, green and very calm.'),
  crate(4, 18, 'Rest scenes', 'The countdown can be a filling moon or a slow tide.'),
  crate(5, 25, 'The Number Wall', 'One dot for every set so far. It never stops growing.'),
  crate(6, 33, 'Pip Sixpence moves in', 'He says it is temporary. He has brought a lamp.'),
  crate(7, 42, 'A new theme: Blood Orange', 'Freshly squeezed.'),
  crate(8, 50, 'A letter', 'This one is addressed to you.'),
  crate(9, 63, 'Number styles', 'Stencil, Scoreboard or Engraved, for the big number on the dial.'),
  crate(10, 75, 'Replay', 'Your first workout and your latest, side by side, in twenty seconds.'),
  crate(11, 100, 'The Hundred', 'A hundred sessions. A hundred lit windows.'),
  crate(12, 125, 'Boss reunion', 'Everyone you have beaten, in one picture. They insisted.'),
  crate(13, 150, 'A recital', 'Madam Basalta hums while you rest. Silently. With subtitles.'),
  crate(14, 200, 'Title maker', 'Build a title from the words you have earned.'),
  crate(15, 250, 'A secret in the dial', 'During a workout, hold the centre of the dial for three seconds.'),
  crate(16, 300, "Gorrik's forge", 'Tap your trophies. They have all been tuned.'),
  crate(17, 400, 'Another letter', 'Same handwriting.'),
  crate(18, 500, 'The Five Hundred', 'The tower has a lighthouse now. Someone has moved in to look after it.'),
  crate(19, 750, 'Credits', 'With thanks to the whole cast.'),
  crate(20, 1000, 'The door opens', 'Session 1,000. You kept it safe.'),
  // Small ones, for the stretches where little else happens. See the pacing test.
  { ...crate(21, 88, 'A pot plant', 'It has been growing the whole time. Relatable.'), art: 'plant' },
  { ...crate(22, 113, 'A reading lamp', 'So the trophies can read.'), art: 'lamp' },
  { ...crate(23, 138, 'A chipped mug', 'World’s Okayest Planker, it says. Nobody knows who made it.'), art: 'mug' },
  { ...crate(24, 163, 'A bench, very small', 'For the dumbbell. It asked.'), art: 'bench' },
  { ...crate(25, 175, 'A snow globe', 'There is a tiny gym inside. Somebody is resting between sets.'), art: 'globe' },
  { ...crate(26, 188, 'A goldfish', 'Excellent form. Terrible memory. Cheers every set as if it were the first.'), art: 'fish' },
  { ...crate(27, 213, 'A teapot', 'For the rest timer.'), art: 'teapot' },
  { ...crate(28, 225, 'A boat in no bottle', 'It escaped.'), art: 'boat' },
  { ...crate(29, 238, 'A cactus called Keith', 'Do not hug Keith.'), art: 'cactus' },
  { ...crate(30, 263, 'A radio', 'It only gets one station, and that station is mostly breathing.'), art: 'radio' },
  { ...crate(31, 275, 'A cushion', 'The bench has been hinting.'), art: 'cushion' },
  { ...crate(32, 288, 'A cat', 'Nobody ordered a cat.'), art: 'cat' },
  { ...crate(33, 325, 'A postcard', 'Moved up in the world. Now guarding a biscuit tin. Nobody has got past me. Nobody has tried.'), from: 'pip' },
  { ...crate(34, 350, 'A postcard', 'THE FORGE IS WARM. I TOLD THEM ABOUT YOU. THEY WERE QUIET FOR A WHILE.'), from: 'gorrik' },
  { ...crate(35, 375, 'A postcard', 'Found a new gap. It is nicer than yours. Please do not visit before noon.'), from: 'bramblehide' },
  { ...crate(36, 425, 'A postcard', 'Darling! Sold out again! Two cliffs and a gull. The gull wept.'), from: 'basalta' },
  { ...crate(37, 450, 'A postcard', 'I have taken up knitting. It is mostly the same, but people thank me.'), from: 'sevenknots' },
  { ...crate(38, 475, 'A postcard', 'The middle door is now a revolving door. I have not been consulted.'), from: 'brasswick' },
  { ...crate(39, 525, 'A postcard', 'Walked to the next bay. They already had one. We waved.'), from: 'tidewarden' },
  { ...crate(40, 550, 'A postcard', 'One regrets nothing. One would, however, like one’s monocle back.'), from: 'drawbridge' },
  { ...crate(41, 575, 'A postcard', 'Having a lovely...  ...time.'), from: 'pendulum' },
  { ...crate(42, 600, 'A postcard', 'Biscuit tin has fallen. Long story. I have crumbs and no regrets.'), from: 'pip' },
  { ...crate(43, 625, 'A postcard', 'I MADE A SPOON. IT IS A VERY STRONG SPOON.'), from: 'gorrik' },
  { ...crate(44, 650, 'A postcard', 'The garden has bees now. They are doing the work. I supervise, lying down.'), from: 'bramblehide' },
  { ...crate(45, 675, 'A postcard', 'I am resting my voice. The village asked me to. All of them, together.'), from: 'basalta' },
  { ...crate(46, 700, 'A postcard', 'Finished a scarf. It is eleven metres long. Do you know any giraffes?'), from: 'sevenknots' },
  { ...crate(47, 725, 'A postcard', 'A spring came loose and I laughed for nine minutes. Highly recommended.'), from: 'brasswick' },
  { ...crate(48, 775, 'A postcard', 'Quiet night. One ship, two stars, no rush.'), from: 'tidewarden' },
  { ...crate(49, 800, 'A postcard', 'We tried being early.  ...Never again.'), from: 'pendulum' },
  { ...crate(50, 825, 'A postcard', 'I have been promoted. I promoted me. There was a small ceremony.'), from: 'pip' },
  { ...crate(51, 850, 'A postcard', 'RESTED TODAY. THE ANVIL WAS STILL THERE AFTER. GOOD LESSON.'), from: 'gorrik' },
  { ...crate(52, 875, 'A postcard', 'It snowed on me. I let it.'), from: 'bramblehide' },
  { ...crate(53, 900, 'A postcard', 'They are naming a landslide after me! I have never been so moved, and I move mountains.'), from: 'basalta' },
  { ...crate(54, 925, 'A postcard', 'Somebody finally undid four. I was so proud I tied a fifth.'), from: 'sevenknots' },
  { ...crate(55, 950, 'A postcard', 'I held the door for a moth today. It took its time. Quite right.'), from: 'brasswick' },
  { ...crate(56, 975, 'A postcard', 'The lamp still works. So do you, I hear.'), from: 'tidewarden' },
];
/** In the order they arrive. The number is only a name, so it never changes. */
export const CRATES: readonly Crate[] = ALL_CRATES.sort((a, b) => a.sessions - b.sessions);
export const crateOf = (n: number): Crate => CRATES.find((c) => c.n === n)!;

export const DIAL_SOUNDS = [['off', 'Silent'], ['click', 'Soft Click'], ['lock', 'Safe Lock'], ['ratchet', 'Wooden Ratchet']] as const;
export const REST_SCENES = [['ring', 'Ring', 0], ['moon', 'Filling moon', 4], ['tide', 'Slow tide', 4], ['recital', 'Recital', 13]] as const;
export const NUMBER_STYLES = [['plain', 'Usual'], ['stencil', 'Stencil'], ['scoreboard', 'Scoreboard'], ['engraved', 'Engraved']] as const;
export const RECITAL = ['Mmm-mmm, hmm.', '(a long, low note)', '(somewhere, a cliff agrees)', 'Hmm-hmm-hmmm.', '(she is very pleased with that one)', '(pause for applause)', 'Mmmmm.', '(the high note is being saved)'];

/* ---------- Badges ---------- */

export interface Badge { id: string; name: string; goal?: string; card: string }
export const BADGES: readonly Badge[] = [
  { id: 'first-plate', name: 'First Plate', goal: 'Finish one session', card: 'One down.' },
  { id: 'full-week', name: 'Full Week', goal: 'Three sessions in a week', card: 'All three.' },
  { id: 'both-sides', name: 'Both Sides of the Coin', goal: 'Finish two different workouts', card: 'Heads and tails.' },
  { id: 'click-up', name: 'One Click Up', goal: 'Move up a dial step for the first time', card: 'Click.' },
  { id: 'mondays', name: 'Month of Mondays', goal: 'Train on four Mondays in a row', card: 'Mondays had it coming.' },
  { id: 'ten-down', name: 'Ten Down', goal: '10 sessions', card: 'Double figures.' },
  { id: 'giant-slayer', name: 'Giant Slayer', goal: 'Beat three bosses', card: 'They talk about you now.' },
  { id: 'the-set', name: 'The Set', goal: 'Beat the same boss on three exercises', card: 'They have started to recognise you.' },
  { id: 'quarter-year', name: 'Quarter Year', goal: '12-week streak', card: 'A whole season.' },
  { id: 'whole-dial', name: 'Whole Dial', goal: 'Use every setting from 5 to 18.5 kg when the app suggests it', card: 'Every click, in order.' },
  { id: 'wise-call', name: 'Wise Call', card: 'Strongest decision of the day.' },
  { id: 'plan-b', name: 'Plan B', card: 'Still counts. Always did.' },
  { id: 'welcome-back', name: 'Welcome Back', card: 'Nothing expired. Nothing left. Hello again.' },
  { id: 'ice-cold', name: 'Ice Cold', card: "That's what it was for." },
  { id: 'manual', name: 'Read the Manual', card: 'You and one other person, ever.' },
  { id: 'symmetry', name: 'Symmetry', card: 'Suspiciously tidy.' },
  { id: 'long-way', name: 'The Long Way Up', card: 'The stubborn ones count double. Not in XP. In spirit.' },
  { id: 'one-hit', name: 'One-Hit Wonder', card: "Didn't even learn its name." },
  { id: 'palindrome', name: 'Palindrome', card: 'Lovely number, that.' },
  { id: 'round-trip', name: 'Round Trip', card: 'Down was part of up.' },
  { id: 'deep-breath', name: 'Deep Breath', card: 'Nobody rushed. Good.' },
  { id: 'nice-hat', name: 'Nice Hat', card: 'They all suit you.' },
  { id: 'full-house', name: 'Full House', card: 'The shelf has its own light now.' },
];
