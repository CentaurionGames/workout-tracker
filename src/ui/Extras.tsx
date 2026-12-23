import { useState } from 'react';
import { useRewards } from '../app/rewards';
import { historyOf, localDate, store, useApp } from '../app/store';
import { BossArt } from '../game/art';
import { kgLifted } from '../game/journey';
import type { Occasion } from '../game/show';
import { tonnes } from './Crate';
import { addDays } from '../logic/describe';
import { countsAsFinished, indexOf } from '../logic/sessions';

export const Hat = () => (
  <svg className="hat" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
    <defs>
      <linearGradient id="hat-lit" x1="0" x2="1"><stop offset="0" stopColor="#FFC24B" /><stop offset=".55" stopColor="#FF8A3D" /><stop offset="1" stopColor="#D9541E" /></linearGradient>
      <clipPath id="hat-cone"><path d="M16 5L27 27Q16 31 5 27z" /></clipPath>
    </defs>
    <path d="M16 5L27 27Q16 31 5 27z" fill="url(#hat-lit)" />
    <g clipPath="url(#hat-cone)" fill="none" stroke="#FFF3DC" strokeWidth="2.6"><path d="M8 12q8 6 18 2M4 19q11 7 24 2M2 26q13 7 28 2" /></g>
    <path d="M16 0l1.5 3.4 3.7-.7-2.2 3 2.2 3-3.7-.7L16 11.4l-1.5-3.4-3.7.7 2.2-3-2.2-3 3.7.7z" fill="#FFF3DC" />
  </svg>
);

const FLAGS = ['#FF8A3D', '#5B9DFF', '#FFC24B', '#4CC38A', '#F2708F'];
/** Little flags on a string. */
const Bunting = () => (
  <svg className="bunting" viewBox="0 0 340 40" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <path d="M-10 2Q75 26 170 8Q265 26 350 2" fill="none" stroke="#8D98A5" strokeWidth="1.5" />
    {Array.from({ length: 13 }, (_, i) => {
      const t = (i + 0.7) / 13.4;
      // The same curve as the string: two quadratic halves.
      const [a, c, b, u] = t < 0.5 ? [[-10, 2], [75, 26], [170, 8], t * 2] as const : [[170, 8], [265, 26], [350, 2], t * 2 - 1] as const;
      const at = (k: 0 | 1) => (1 - u) ** 2 * a[k] + 2 * u * (1 - u) * c[k] + u * u * b[k];
      return <path key={i} transform={`translate(${at(0).toFixed(1)} ${at(1).toFixed(1)})`} d="M-8 0H8L0 17z" fill={FLAGS[i % FLAGS.length]} />;
    })}
  </svg>
);

export const YearStats = ({ sessions, sets, kg }: { sessions: number; sets: number; kg: number }) => {
  const [amount, ...unit] = tonnes(kg).split(' ');
  return (
    <div className="year-stats">
      <div><strong>{sessions.toLocaleString('en-GB')}</strong><span>{sessions === 1 ? 'session' : 'sessions'}</span></div>
      <div><strong>{sets.toLocaleString('en-GB')}</strong><span>{sets === 1 ? 'set' : 'sets'}</span></div>
      <div><strong>{amount}</strong><span>{unit[0] === 't' ? 'tonnes' : unit.join(' ')} lifted</span></div>
    </div>
  );
};

/** The top of a calendar page. */
const LeapPage = () => (
  <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
    <rect x="7" y="11" width="50" height="48" rx="11" fill="#F3F5F8" /><path d="M7 26V22a11 11 0 0 1 11-11h28a11 11 0 0 1 11 11v4z" fill="#E5533D" />
    <path d="M20 6v9M44 6v9" stroke="#AEB8C4" strokeWidth="4" strokeLinecap="round" />
    <text x="32" y="51" textAnchor="middle" fontSize="24" fontWeight="700" letterSpacing="-1" fill="#171B20">29</text>
  </svg>
);

/** A few words on Today for a day that only comes round now and then. */
export function DayNote({ day }: { day: Occasion }) {
  const { shown } = useRewards();
  const note = day.leapDay ? (shown.opened.has('crate:6')
    ? { art: <BossArt id="pip" size={64} />, title: 'Pip Sixpence has a complaint', text: '“There is no 29 February. Today does not count.” It does.' }
    : { art: <LeapPage />, title: 'A spare day', text: 'This date comes round once every four years. Anything you lift today still counts.' })
    : day.friday13 ? { art: <span className="hanging"><BossArt id="pip" size={64} /></span>, title: 'Friday the 13th', text: 'Every boss is hanging upside down today. They still go down the same way.' }
    : null;
  return note && <section className="panel day-note">{note.art}<div><strong>{note.title}</strong><p className="quiet">{note.text}</p></div></section>;
}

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
    <section className="panel year">
      <Bunting />
      <strong className="year-title">{years === 1 ? 'One year' : `${years} years`} since your first session</strong>
      <p className="quiet">Here is the last one, all together.</p>
      <YearStats {...numbers} />
      <button className="chip" onClick={() => store.mark('seen', { [key]: localDate() })}>Lovely</button>
    </section>
  );
}
