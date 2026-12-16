import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { go, reducedMotion } from '../app/hooks';
import { themeOf, themeVars } from '../app/look';
import { useRewards } from '../app/rewards';
import { store, useApp, useExercise } from '../app/store';
import { finishOf } from '../config/finishes';
import { BossArt, SmallArt } from '../game/art';
import type { Reward } from '../game/journey';
import { badgeOf, bossOf, factLine, factOf } from '../game/show';
import { ALL_MUSCLES, COSTUMES, GHOST, RANKS, SCOUTS, THEMES, type Rank } from '../game/secrets';
import { Rune } from '../game/skins';
import { DialPicture } from './DialPicture';
import { indexOf } from '../logic/sessions';
import { historyOf } from '../app/store';

/** Covers the screen. Tap anywhere, press Escape or wait to close it. */
export function Cover({ label, kind, ms, onClose, children }: { label: string; kind: string; ms?: number; onClose: () => void; children: ReactNode }) {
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
    <dialog ref={ref} className={`cover ${kind}`} aria-label={label} onCancel={(e) => { e.preventDefault(); close(); }} onClick={ms ? close : undefined}>
      {children}
      {ms && <button className="sr" onClick={close}>Close</button>}
    </dialog>
  );
}

const many = (n: number, draw: (i: number) => CSSProperties, name = '') => Array.from({ length: n }, (_, i) => <i key={i} className={name} style={draw(i)} />);
const spread = (i: number, by: number) => (i * by) % 100;

/** Each rank arrives in its own way. */
function Arrival({ rank, total, first, today }: { rank: Rank; total: string; first: string; today: string }) {
  const { id } = rank;
  return (
    <div className="arrival" aria-hidden="true">
      {id === 'bronze' && many(18, (i) => ({ '--a': `${i * 20}deg` }) as CSSProperties, 'spark')}
      {id === 'silver' && <i className="sweep" />}
      {id === 'gold' && many(36, (i) => ({ left: `${spread(i, 37)}%`, animationDelay: `${(i % 9) * 0.14}s` }), 'dust')}
      {id === 'platinum' && <><i className="plate up" /><i className="plate down" /></>}
      {id === 'diamond' && many(12, (i) => ({ '--a': `${i * 30}deg`, '--x': `${Math.cos(i * 2.1) * 46}vw`, '--y': `${Math.sin(i * 3.7) * 44}vh` }) as CSSProperties, 'facet')}
      {id === 'obsidian' && <svg viewBox="0 0 100 180" preserveAspectRatio="none"><path className="crack" pathLength="1" d="M0 40L22 52 30 44 52 70 48 92 70 104 78 96 100 118M52 70L60 40 54 0M48 92L30 130 38 180" /></svg>}
      {id === 'mythril' && <svg className="spell" viewBox={`0 0 ${total.length * 22} 40`}>{[...total].map((c, i) => (
        <g key={i} transform={`translate(${i * 22 + 11} 20)`} style={{ animationDelay: `${i * 0.12}s` }}><g className="spell-rune">{/\d/.test(c) && <Rune n={Number(c)} />}</g><text className="spell-digit" textAnchor="middle" y="9">{c}</text></g>))}</svg>}
      {id === 'dragonforged' && <svg className="shadow" viewBox="0 0 200 90"><path d="M100 30c6-10 14-8 20-4l10 2-10 5c-2 8-6 12-10 16 22-18 50-24 88-18-18 4-24 12-28 20-10-4-18-2-24 6-8-4-16-2-22 6l-18 4-8 23-6-23-20-4c-6-8-14-10-22-6-6-8-14-10-24-6C22 43 16 35 2 31c36-6 66 0 86 18 6-6 8-12 12-19z" /></svg>}
      {id === 'starforged' && <svg className="stars" viewBox="0 0 200 120"><path pathLength="1" d="M20 70L46 50 60 58 96 56 132 54 148 46 178 62M46 50L40 78 60 58M148 46l6 30-22-22" />{[[20, 70], [46, 50], [60, 58], [96, 56], [132, 54], [148, 46], [178, 62], [40, 78], [154, 76]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3" />)}</svg>}
      {id === 'eclipse' && <i className="rim" />}
      {id === 'celestial' && <><i className="veil one" /><i className="veil two" /></>}
      {id === 'worldbearer' && <i className="dawn" />}
      {id === 'unmoved' && <div className="then-now"><span>{first}<small>the first day</small></span><span>{today}<small>today</small></span></div>}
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
      <Cover kind={`won${long ? ' long' : ''}`} label={`${boss.name} beaten`} ms={long ? 5900 : MOMENT_MS} onClose={onClose}>
        <div className="flash" />
        <BossArt id={boss.id} exerciseId={reward.exerciseId} rematch={others.length > 0} size="min(64vw, 38vh)" />
        <h2>{boss.name}</h2>
        <p className="quiet">{others.length > 0 && COSTUMES[reward.exerciseId!] && <>...{COSTUMES[reward.exerciseId!]}<br /></>}Beaten on {exercise(reward.exerciseId!).name.toLowerCase()}</p>
        <div className="rival-bar"><div /></div>
        <p className="said">“{boss.defeated}”</p>
        <p className="prize"><SmallArt id={`trophy-${boss.id}`} size={44} /><span>{boss.trophy}{theme && <><br />New theme: {theme.name}</>}</span></p>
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
        {won && <p className="prize"><SmallArt id="trophy-you" size={44} /><span>An old photograph<br />New theme: Yesterday</span></p>}
      </Cover>
    );
  }
  if (reward.kind === 'muscles') {
    return (
      <Cover kind="awake" label={ALL_MUSCLES[Number(reward.id.split(':')[1])]!} ms={MOMENT_MS} onClose={onClose}>
        <SmallArt id="arm" size={120} /><h2>{ALL_MUSCLES[Number(reward.id.split(':')[1])]}</h2><p className="quiet">All six muscle groups are level {reward.id.split(':')[1]}.</p>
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
      <DialPicture finish={rank.id}><div className="dial-n">{rank.level}</div></DialPicture>
      <h2>{rank.name}</h2>
      <p className="said">{rank.card}</p>
      <p className="quiet">New dial: {rank.finish.toLowerCase()}{theme && <><br />New theme: {theme.name}</>}</p>
    </Cover>
  );
}

const LADDER = { weight: 'Lifted so far', height: 'Climbed so far, for fun', reps: 'So far', rest: 'Rested so far' };

/** One line on the finish screen. */
export function newsLine(reward: Reward, has: ReadonlySet<string>): { art: ReactNode; text: string } {
  const small = (id: string) => <SmallArt id={id} size={36} />;
  switch (reward.kind) {
    case 'boss': { const b = bossOf(reward.id)!; return { art: small(`trophy-${b.id}`), text: `${b.name} beaten` }; }
    case 'ghost': return { art: small('trophy-you'), text: `${GHOST.name}: “${GHOST.won}”` };
    case 'meet-ghost': return { art: small('trophy-you'), text: `${GHOST.name}: “${GHOST.waiting}”` };
    case 'rank': return { art: small('dial'), text: `You reached ${RANKS.find((r) => `rank:${r.level}` === reward.id)!.name}` };
    case 'crate': return { art: small('closed'), text: 'A crate is waiting in your collection' };
    case 'muscles': return { art: small('arm'), text: ALL_MUSCLES[Number(reward.id.split(':')[1])]! };
    case 'fact': { const f = factOf(reward.id)!; return { art: small(f.art), text: `${LADDER[f.ladder]}: ${factLine(f, has)}` }; }
    case 'badge': { const b = badgeOf(reward.id)!; return { art: small('medal'), text: `${b.name}. ${b.card}` }; }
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
        <DialPicture finish={rank.id}><div className="dial-n">{rank.level}</div></DialPicture>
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
