import { useEffect, useMemo, useState } from 'react';
import { journeyOf } from '../app/rewards';
import { localDate, store, useApp } from '../app/store';
import { BossArt } from '../game/art';
import { bossFight, type BossFight } from '../game/journey';
import { ALREADY_BEATEN, COSTUMES, GHOST, REMATCH } from '../game/secrets';
import { occasion, shown } from '../game/show';
import type { ExerciseState } from '../logic/progression';
import { Sheet } from './bits';

const ENTRANCE_MS = 2400;

/** Who is guarding the next step, as a thin bar. Tap it for more. */
export function Rival({ state }: { state: ExerciseState }) {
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
      {flipped && <span className="hanging"><BossArt id={fight.boss.id} size={34} /></span>}
      <span>{fight.boss.name.split(',')[0]}</span>
      <div className="rival-bar"><div style={{ transform: `scaleX(${fight.health})` }} /></div>
      <span className="small">{fight.beaten ? 'Beaten' : `${left}%`}</span>
    </button>
    {entering === met && (
      <div className="entrance" onClick={() => setEntering('')}>
        <BossArt id={fight.boss.id} exerciseId={state.exerciseId} rematch={fight.rematch} size={92} /><div><strong>{fight.boss.name}</strong><p>“{fight.rematch ? REMATCH : fight.boss.entrance}”</p></div>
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
      <span className={flipped ? 'hanging' : ''}><BossArt id={boss.id} exerciseId={exerciseId} rematch={rematch} size="min(60vw, 240px)" /></span>
      {COSTUMES[exerciseId] && boss.kg && <p className="quiet">{COSTUMES[exerciseId]}</p>}
      <p className="said">{beaten ? line : `“${line}”`}</p>
      {flipped && <p className="quiet">It is Friday the 13th. Nobody will say who tied the rope.</p>}
      <div className="rival-bar" role="img" aria-label={beaten ? 'Beaten' : `${Math.round(health * 100)}% left`}><div style={{ transform: `scaleX(${health})` }} /></div>
      <p className="quiet">{beaten ? '' : staggered ? 'Staggered. Hit the top of the range on every set once more to finish it.'
        : `Guards ${boss.kg ? `${guards} kg` : 'the next version'}. Hit the top of the range on every set, two sessions in a row.`}</p>
    </div>
  );
}
