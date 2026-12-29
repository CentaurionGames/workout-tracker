import { useEffect, useMemo, useRef, useState } from 'react';
import { journeyOf } from '../app/rewards';
import { localDate, store, useApp, useExercise } from '../app/store';
import { BossArt, lightOf } from '../game/art';
import { bossFight, type BossFight } from '../game/journey';
import { ALREADY_BEATEN, COSTUMES, GHOST, REMATCH } from '../game/secrets';
import { occasion, shown } from '../game/show';
import type { ExerciseState } from '../logic/progression';
import { Sheet } from './bits';

const ENTRANCE_MS = 2400;

/** Who is guarding the next step, as a thin bar. Tap it for more. */
export function Rival({ state, hits = 0 }: { state: ExerciseState; hits?: number }) {
  const app = useApp();
  const [open, setOpen] = useState(false);
  const { extras, seen } = app.settings;
  // A workout under way does not change what has been earned, so this only needs doing once for each exercise.
  const now = useMemo(() => journeyOf(app), [state.exerciseId]);
  const fight = useMemo(() => bossFight(state, shown(now, app.settings).has), [state, now]);
  const met = fight ? `met:${state.exerciseId}:${fight.boss.kg ?? 'next'}` : '';
  const [entering, setEntering] = useState(() => (fight !== null && !fight.beaten && !seen[met] && extras === 'full' ? met : ''));
  useEffect(() => {
    if (!fight || extras === 'off') return;
    store.mark('seen', { [met]: localDate() });
    if (!entering) return;
    const t = setTimeout(() => setEntering(''), ENTRANCE_MS);
    return () => clearTimeout(t);
  }, [met]);
  // Flinches each time a set goes in.
  const before = useRef(hits);
  const struck = hits > before.current;
  if (extras === 'off') return null;
  const ghost = now.ghost;
  if (!fight) {
    if (!ghost || ghost.won || ghost.exerciseId !== state.exerciseId) return null;
    return (
      <div className="rival" role="img" aria-label={`${GHOST.name}: ${Math.round((ghost.now / ghost.best) * 100)}% of the way back`}>
        <span>{GHOST.name}</span><div className="rival-bar kept"><div style={{ transform: `scaleX(${Math.min(1, ghost.now / ghost.best)})` }} /></div>
      </div>
    );
  }
  const left = Math.round(fight.health * 100);
  const flipped = occasion(localDate(), undefined).friday13;
  return <>
    <button className={`rival${flipped ? ' upside-down' : ''}`} onClick={() => setOpen(true)}>
      <span key={hits} className={`rival-face${struck ? ' struck' : ''}${flipped ? ' hanging' : ''}`} style={lightOf(fight.boss.id)}><BossArt id={fight.boss.id} size={44} close dazed={fight.staggered || fight.beaten} /></span>
      <span>{fight.boss.name.split(',')[0]}</span>
      <div className="rival-bar"><div style={{ transform: `scaleX(${fight.health})` }} /></div>
      <span className="small">{fight.beaten ? 'Beaten' : `${left}%`}</span>
    </button>
    {entering === met && (
      <div className="entrance" style={lightOf(fight.boss.id)} onClick={() => setEntering('')}>
        <BossArt id={fight.boss.id} exerciseId={state.exerciseId} rematch={fight.rematch} size={150} dazed={fight.staggered} /><div><strong>{fight.boss.name}</strong><p>“{fight.rematch ? REMATCH : fight.boss.entrance}”</p></div>
      </div>
    )}
    {open && <Sheet title={fight.boss.name} onClose={() => setOpen(false)}><Card fight={fight} exerciseId={state.exerciseId} guards={state.next!.kg} flipped={flipped} /></Sheet>}
  </>;
}

function Card({ fight, exerciseId, guards, flipped }: { fight: BossFight; exerciseId: string; guards: number; flipped: boolean }) {
  const { boss, beaten, staggered, health, rematch } = fight;
  const line = beaten ? ALREADY_BEATEN : staggered ? boss.staggered : health <= 0.5 ? boss.half : rematch ? REMATCH : boss.entrance;
  return (
    <div className="stack rival-card">
      <div className="arena" style={lightOf(boss.id)}><span className={flipped ? 'hanging' : ''}><BossArt id={boss.id} exerciseId={exerciseId} rematch={rematch} size="min(72vw, 290px)" dazed={staggered || beaten} alive /></span></div>
      {COSTUMES[exerciseId] && boss.kg && <p className="quiet">{COSTUMES[exerciseId]}</p>}
      <p className="said">{beaten ? line : `“${line}”`}</p>
      {flipped && <p className="quiet">It is Friday the 13th. Nobody will say who tied the rope.</p>}
      <div className="rival-bar" role="img" aria-label={beaten ? 'Beaten' : `${Math.round(health * 100)}% left`}><div style={{ transform: `scaleX(${health})` }} /></div>
      <p className="quiet">{beaten ? '' : staggered ? 'Staggered. Hit the top of the range on every set once more to finish it.'
        : `Guards ${boss.kg ? `${guards} kg` : 'the next version'}. Hit the top of the range on every set, two sessions in a row.`}</p>
    </div>
  );
}

/** On Today: whoever is closest to falling in the next workout, once they have been met. */
export function BossAhead({ states }: { states: readonly ExerciseState[] }) {
  const app = useApp();
  const exercise = useExercise();
  const { extras, seen } = app.settings;
  const next = useMemo(() => {
    const { has } = shown(journeyOf(app), app.settings);
    return states.flatMap((state) => {
      const fight = bossFight(state, has);
      return fight && !fight.beaten && seen[`met:${state.exerciseId}:${fight.boss.kg ?? 'next'}`] ? [{ state, fight }] : [];
    }).sort((a, b) => a.fight.health - b.fight.health)[0];
  }, [app, states]);
  if (!next || extras === 'off') return null;
  const { state, fight } = next;
  const left = Math.round(fight.health * 100);
  return (
    <a className="arena boss-ahead plain" style={lightOf(fight.boss.id)} href={`#/exercise/${state.exerciseId}`}>
      <BossArt id={fight.boss.id} exerciseId={state.exerciseId} rematch={fight.rematch} size={150} dazed={fight.staggered} alive />
      <span className="boss-words"><strong className="display">{fight.boss.name.split(',')[0]}</strong>
        <span>{fight.staggered ? 'One more good session to finish it' : `Next fight: ${exercise(state.exerciseId).name}`}</span>
        <span className="rival-bar" role="img" aria-label={`${left}% left`}><i style={{ transform: `scaleX(${fight.health})` }} /></span></span>
    </a>
  );
}
