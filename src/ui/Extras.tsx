import { useState } from 'react';
import { useRewards } from '../app/rewards';
import { historyOf, localDate, store, useApp } from '../app/store';
import { BossArt } from '../game/art';
import { kgLifted } from '../game/journey';
import { tonnes } from './Crate';
import { addDays } from '../logic/describe';
import { countsAsFinished, indexOf } from '../logic/sessions';

export const Hat = () => (
  <svg className="hat" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path className="t2" d="M12 3l8 18H4z" /><path className="l3" strokeWidth="2" d="M9 11l6 2M7 16l10 2" /><circle className="t3" cx="12" cy="3" r="2.5" /></svg>
);

/** Someone who sits on the badge now and then. */
export function Lodger({ today }: { today: string }) {
  const { shown } = useRewards();
  const day = Number(today.slice(8));
  return shown.opened.has('crate:6') && (day % 3 === 0 || today.endsWith('02-29')) ? <span className="lodger" aria-hidden="true"><BossArt id="pip" size={30} /></span> : null;
}

/** The last year in a few numbers, on the day the first session was logged. */
export function YearSummary({ years }: { years: number }) {
  const app = useApp();
  const [numbers] = useState(() => {
    const index = indexOf(historyOf(app));
    const from = addDays(localDate(), -366);
    const all = app.sessions.filter((s) => s.localDate >= from && countsAsFinished(s, index));
    const ids = new Set(all.map((s) => s.id));
    const sets = app.sets.filter((s) => ids.has(s.sessionId));
    return { sessions: all.length, sets: sets.length, kg: all.reduce((sum, s) => sum + kgLifted(sets.filter((x) => x.sessionId === s.id), (x) => index.def(s, x)), 0) };
  });
  const key = `birthday:${localDate().slice(0, 4)}`;
  if (app.settings.seen[key]) return null;
  return (
    <section className="panel">
      <strong>{years === 1 ? 'One year' : `${years} years`} since your first session</strong>
      <p>In the last year: {numbers.sessions} sessions, {numbers.sets.toLocaleString('en-GB')} sets and {tonnes(numbers.kg)}.</p>
      <button className="chip" onClick={() => store.mark('seen', { [key]: localDate() })}>Lovely</button>
    </section>
  );
}
