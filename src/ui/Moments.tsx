import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { go, reducedMotion } from '../app/hooks';
import { themeOf, themeVars } from '../app/look';
import { useRewards } from '../app/rewards';
import { store, useApp, useExercise } from '../app/store';
import { finishOf } from '../config/finishes';
import { BadgeArt, BossArt, lightOf, Medal, SmallArt } from '../game/art';
import type { Reward } from '../game/journey';
import { badgeOf, bossOf, factLine, factOf } from '../game/show';
import { ALL_MUSCLES, COSTUMES, GHOST, RANKS, SCOUTS, THEMES, type Rank } from '../game/secrets';
import { Rune } from '../game/skins';
import { DialPicture } from './DialPicture';
import { indexOf } from '../logic/sessions';
import { historyOf } from '../app/store';

/** Covers the screen. Tap anywhere, press Escape or wait to close it. */
export function Cover({ label, kind, ms, onClose, children, style }: { label: string; kind: string; ms?: number; style?: CSSProperties; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const done = useRef(false);
  const close = () => { if (!done.current) { done.current = true; onClose(); } };
  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    // With motion turned off it is a still card, which stays until it is tapped.
    if (!ms || reducedMotion()) return;
    const t = setTimeout(close, ms);
    return () => clearTimeout(t);
  }, []);
  return (
    <dialog ref={ref} className={`cover ${kind}`} style={style} aria-label={label} onCancel={(e) => { e.preventDefault(); close(); }} onClick={ms ? close : undefined}>
      {children}
      {ms && <button className="sr" onClick={close}>Close</button>}
    </dialog>
  );
}

const many = (n: number, draw: (i: number) => CSSProperties, name = '') => Array.from({ length: n }, (_, i) => <i key={i} className={name} style={draw(i)} />);
const spread = (i: number, by: number) => (i * by) % 100;
/** Uneven, but the same every time. From 0 to 1. */
const uneven = (i: number) => { const x = Math.sin((i + 1) * 127.1) * 43758.5; return x - Math.floor(x); };
/** Outwards from the middle of the medal. */
const CRACKS = ['M0 0L-14 -13 -24 -9 -40 -26 -58 -24 -78 -44 -100 -48', 'M0 0L9 -17 7 -31 21 -47 17 -66 28 -100', 'M0 0L18 -6 29 -16 47 -15 60 -30 100 -36', 'M0 0L17 10 26 8 38 24 56 27 70 46 100 58', 'M0 0L-16 12 -22 26 -39 33 -44 56 -66 78 -70 100'];

/** Each rank arrives in its own way. */
function Arrival({ rank, total, first, today }: { rank: Rank; total: string; first: string; today: string }) {
  const { id } = rank;
  return (
    <div className="arrival" aria-hidden="true">
      {id === 'silver' && <i className="sweep" />}
      {id === 'gold' && many(36, (i) => ({ left: `${spread(i, 37)}%`, width: 3 + uneven(i) * 5, height: 3 + uneven(i) * 5, animationDelay: `${0.1 + uneven(i + 50) * 1.3}s` }), 'dust')}
      {id === 'platinum' && <><i className="plate up" /><i className="plate down" /></>}
      {id === 'mythril' && <svg className="spell" viewBox={`0 0 ${total.length * 22} 40`}>{[...total].map((c, i) => (
        <g key={i} transform={`translate(${i * 22 + 11} 20)`} style={{ animationDelay: `${i * 0.12}s` }}><g className="spell-rune">{/\d/.test(c) && <Rune n={Number(c)} />}</g><text className="spell-digit" textAnchor="middle" y="9">{c}</text></g>))}</svg>}
      {id === 'dragonforged' && <svg className="shadow" viewBox="0 0 200 104"><path d="M4 86L21 70 19 77 30 82 17 86z" /><path d="M20 79C42 92 58 86 74 74 86 64 104 60 118 63 132 65 137 58 139 48 142 36 151 31 162 34L178 38 191 46 177 48 170 51C161 48 155 51 153 59 149 74 138 83 120 84 102 85 90 82 77 87 56 96 38 95 20 81z" /><path d="M160 36L143 21 167 33zM167 36L156 14 174 37zM166 49L182 54 167 55z" /><path d="M121 67L103 6C92 14 68 17 46 9 56 20 57 29 52 41 65 36 74 40 77 51 87 46 94 52 97 66z" /><path d="M118 66L141 3C131 6 120 4 110 0L104 40z" /><path d="M113 80L104 95 110 93 112 100 116 93 123 95 123 80z" /></svg>}
      {id === 'starforged' && <svg className="stars" viewBox="0 0 200 120"><path pathLength="1" d="M20 70L46 50 60 58 96 56 132 54 148 46 178 62M46 50L40 78 60 58M148 46l6 30-22-22" />{[[20, 70], [46, 50], [60, 58], [96, 56], [132, 54], [148, 46], [178, 62], [40, 78], [154, 76]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3" />)}</svg>}
      {id === 'celestial' && <><i className="veil one" /><i className="veil two" /></>}
      {id === 'worldbearer' && <i className="dawn" />}
      {id === 'unmoved' && <div className="then-now"><span>{first}<small>the first day</small></span><span>{today}<small>today</small></span></div>}
    </div>
  );
}

/** What flies out from the medal, or closes in on it. */
function Around({ id }: { id: string }) {
  return (
    <div className="around" aria-hidden="true">
      {id === 'bronze' && many(18, (i) => ({ '--a': `${i * 20}deg` }) as CSSProperties, 'spark')}
      {id === 'diamond' && many(12, (i) => ({ '--a': `${i * 30}deg`, '--x': `${Math.cos(i * 2.1) * 46}vw`, '--y': `${Math.sin(i * 3.7) * 44}vh` }) as CSSProperties, 'facet')}
      {id === 'eclipse' && <i className="rim" />}
      {id === 'obsidian' && <svg viewBox="-100 -100 200 200">{['glow', 'core'].map((c) => CRACKS.map((d) => <path key={c + d} className={`crack ${c}`} pathLength="1" d={d} />))}</svg>}
    </div>
  );
}

const MOMENT_MS = 3800;

export function Moment({ reward, onClose }: { reward: Reward; onClose: () => void }) {
  const app = useApp();
  const exercise = useExercise();
  const { journey, shown } = useRewards();
  const boss = reward.kind === 'boss' ? bossOf(reward.id) : undefined;
  const unlocked = (how: string) => THEMES.find((t) => t.unlock === how);

  if (boss) {
    const others = [...shown.has].filter((x) => x.startsWith('boss:') && x !== reward.id && bossOf(x) === boss);
    // Only the first win over this one brings its theme.
    const theme = others.length === 0 ? unlocked(`first:${boss.id}`) : undefined;
    const long = boss.id === 'ondrax';
    return (
      <Cover kind={`won${long ? ' long' : ''}`} label={`${boss.name} beaten`} ms={long ? 3900 : MOMENT_MS} onClose={onClose} style={lightOf(boss.id)}>
        <div className="beams" />
        <div className="flash" />
        <BossArt id={boss.id} exerciseId={reward.exerciseId} rematch={others.length > 0} size="min(78vw, 42vh)" falling />
        <div className="stars-out" aria-hidden="true">{many(14, (i) => ({ '--a': `${i * 25.7}deg`, '--far': `${130 + (i % 4) * 34}px`, animationDelay: `${(long ? 1.7 : 1.2) + (i % 3) * 0.04}s` }) as CSSProperties)}</div>
        <h2>{boss.name}</h2>
        <p className="quiet">{others.length > 0 && COSTUMES[reward.exerciseId!] && <>...{COSTUMES[reward.exerciseId!]}<br /></>}Beaten on {exercise(reward.exerciseId!).name.toLowerCase()}</p>
        <div className="rival-bar"><div /></div>
        <p className="said">“{boss.defeated}”</p>
        <p className="prize"><SmallArt id={`trophy-${boss.id}`} size={64} /><span>{boss.trophy}{theme && <><br />New theme: {theme.name}</>}</span></p>
      </Cover>
    );
  }
  if (reward.kind === 'ghost' || reward.kind === 'meet-ghost') {
    const won = reward.kind === 'ghost';
    const past = [...app.sessions].reverse().find((s) => s.look && s.localDate <= (journey.ghost?.date ?? ''))?.look;
    return (
      <Cover kind="won still" label={GHOST.name} ms={MOMENT_MS} onClose={onClose}>
        <DialPicture finish={finishOf(past?.finish)} style={themeVars(themeOf(past?.theme ?? 'dial-blue')) as CSSProperties}><BossArt id="you" size="52%" /></DialPicture>
        <h2>{GHOST.name}</h2>
        <p className="quiet">On {exercise(reward.exerciseId!).name.toLowerCase()}</p>
        <p className="said">“{won ? GHOST.won : GHOST.waiting}”</p>
        {won && <p className="prize"><SmallArt id="trophy-you" size={64} /><span>An old photograph<br />New theme: Yesterday</span></p>}
      </Cover>
    );
  }
  if (reward.kind === 'muscles') {
    return (
      <Cover kind="awake" label={ALL_MUSCLES[Number(reward.id.split(':')[1])]!} ms={MOMENT_MS} onClose={onClose}>
        <SmallArt id="arm" size={170} /><h2>{ALL_MUSCLES[Number(reward.id.split(':')[1])]}</h2><p className="quiet">All six muscle groups are level {reward.id.split(':')[1]}.</p>
      </Cover>
    );
  }
  const rank = RANKS.find((r) => `rank:${r.level}` === reward.id)!;
  const theme = unlocked(reward.id);
  const index = indexOf(historyOf(app));
  const numbers = (id?: string) => {
    const s = app.sessions.find((x) => x.id === id);
    const set = s && s.exercises.flatMap((x) => index.get(s, x)).sort((a, b) => b.weightKg - a.weightKg)[0];
    return set ? `${set.weightKg} kg × ${set.reps}` : '';
  };
  const firstId = [...app.sessions].filter((s) => s.status === 'finished').sort((a, b) => a.startedAt - b.startedAt)[0]?.id;
  return (
    <Cover kind={`rank ${rank.id}`} label={`${rank.name} reached`} ms={MOMENT_MS} onClose={onClose}>
      <Arrival rank={rank} total={`${Math.round(journey.totals.weight).toLocaleString('en-GB')} kg`} first={numbers(firstId)} today={numbers(reward.sessionId)} />
      <div className="medal-spot"><Around id={rank.id} /><div className="medal-big"><Medal rank={rank.id} size="min(66vw, 36vh)" /></div></div>
      <h2>{rank.name}</h2>
      <p className="said">{rank.card}</p>
      <p className="quiet new-dial">New dial: {rank.finish.toLowerCase()}{theme && <><br />New theme: {theme.name}</>}</p>
    </Cover>
  );
}

const LADDER = { weight: 'Lifted so far', height: 'Climbed so far, for fun', reps: 'So far', rest: 'Rested so far' };

/** One line on the finish screen. */
export function newsLine(reward: Reward, has: ReadonlySet<string>): { art: ReactNode; text: string } {
  const small = (id: string) => <SmallArt id={id} size={48} />;
  switch (reward.kind) {
    case 'boss': { const b = bossOf(reward.id)!; return { art: small(`trophy-${b.id}`), text: `${b.name} beaten` }; }
    case 'ghost': return { art: small('trophy-you'), text: `${GHOST.name}: “${GHOST.won}”` };
    case 'meet-ghost': return { art: small('trophy-you'), text: `${GHOST.name}: “${GHOST.waiting}”` };
    case 'rank': return { art: <Medal rank={RANKS.find((r) => `rank:${r.level}` === reward.id)!.id} size={44} />, text: `You reached ${RANKS.find((r) => `rank:${r.level}` === reward.id)!.name}` };
    case 'crate': return { art: small('closed'), text: 'A crate is waiting in your collection' };
    case 'muscles': return { art: small('arm'), text: ALL_MUSCLES[Number(reward.id.split(':')[1])]! };
    case 'fact': { const f = factOf(reward.id)!; return { art: small(f.art), text: `${LADDER[f.ladder]}: ${factLine(f, has)}` }; }
    case 'badge': { const b = badgeOf(reward.id)!; return { art: <BadgeArt id={b.id} got size={52} />, text: `${b.name}. ${b.card}` }; }
    case 'scout': { const s = SCOUTS[reward.kg!]!; return { art: small(`scout-${reward.kg}`), text: `${s.name}: “${s.line}”` }; }
  }
}

/** The first time the game opens on top of workouts already logged. */
export function Recap() {
  const { journey, shown } = useRewards();
  const rank = shown.ranks.at(-1)!;
  const beaten = journey.rewards.filter((r) => r.kind === 'boss');
  const [close] = useState(() => (to: string) => {
    store.mark('found', shown.dates);
    store.mark('seen', { recap: journey.rewards.at(-1)!.date, ...Object.fromEntries(Object.entries(shown.dates).filter(([id]) => !id.startsWith('crate:'))) });
    go(to, true);
  });
  return (
    <main className="page recap">
      <div><p className="quiet">While you were training</p><h1>All of it counted</h1></div>
      <section className="panel recap-rank">
        <Medal rank={rank.id} size={104} />
        <div><h2>{rank.name}</h2><p className="quiet">{rank.card}</p></div>
      </section>
      {beaten.length > 0 && (
        <section className="panel stack">
          <h2>{beaten.length === 1 ? 'Someone you have already beaten' : `${beaten.length} bosses already beaten`}</h2>
          <div className="recap-row">{beaten.slice(-8).map((r) => {
            const b = bossOf(r.id)!;
            return <figure key={r.id}><BossArt id={b.id} exerciseId={r.exerciseId} rematch={beaten.find((x) => bossOf(x.id) === b) !== r} size={84} /><figcaption>{b.name.split(',')[0]}</figcaption></figure>;
          })}</div>
        </section>
      )}
      {shown.waiting.length > 0 && (
        <section className="panel recap-rank"><SmallArt id="closed" size={72} /><div><h2>{shown.waiting.length} {shown.waiting.length === 1 ? 'crate' : 'crates'} waiting</h2><p className="quiet">Open them one at a time, whenever you like.</p></div></section>
      )}
      <button className="btn primary" onClick={() => close('collection')}>See my collection</button>
      <button className="text-link" onClick={() => close('')}>Later</button>
    </main>
  );
}
