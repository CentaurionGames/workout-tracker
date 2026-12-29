import { useEffect, useMemo, useRef, useState } from 'react';
import { go, reducedMotion } from '../app/hooks';
import { themeVars } from '../app/look';
import { fullTheme, journeyOf, useRewards } from '../app/rewards';
import { historyOf, localDate, store, useApp, useExercise } from '../app/store';
import { MUSCLES } from '../config/exercises';
import { workoutName } from '../config/plan';
import type { LoggedSet, Session } from '../data/types';
import { BossArt, CRATE_ART, SmallArt, Tower } from '../game/art';
import { kgLifted } from '../game/journey';
import { BOSSES, crateOf } from '../game/secrets';
import { bossOf, titleWords } from '../game/show';
import { longDate, shortDate, weightText } from '../logic/describe';
import { countsAsFinished, indexOf, inOrder } from '../logic/sessions';
import { Cover } from './Moments';

export const tonnes = (kg: number): string => (kg < 1000 ? `${Math.round(kg)} kg` : `${(kg / 1000).toLocaleString('en-GB', { maximumFractionDigits: kg < 100_000 ? 1 : 0 })} t`);

/** Opens a crate and shows what was in it. Can be looked at again later. */
export function Crate({ n, onClose }: { n: number; onClose: () => void }) {
  const crate = crateOf(n);
  const [fresh] = useState(() => !store.get().settings.seen[`crate:${n}`]);
  useEffect(() => store.mark('seen', { [`crate:${n}`]: localDate() }), [n]);
  const tower = n === 11 || n === 18 || n === 20;
  const looks = [2, 3, 4, 7, 9, 13].includes(n);
  return (
    <Cover kind={`crate${fresh ? ' opening' : ''}`} label={crate.name} onClose={onClose}>
      <div className="crate-in">
        {fresh && <div className="lid" aria-hidden="true"><SmallArt id="closed" size={230} className="shut" /><SmallArt id="open" size={270} className="burst" /></div>}
        <div className="crate-out stack">
          {tower ? <div className="tower-box"><Tower size={Math.min(380, innerHeight * 0.46)} lighthouse={n >= 18} door={n === 20} /></div>
            : crate.from ? <div className="postcard"><BossArt id={crate.from} size={120} /><p>{crate.line}</p></div>
            : ![5, 8, 10, 12, 17, 19].includes(n) && <SmallArt id={crate.art ?? CRATE_ART[n - 1]!} size={170} className="centred" />}
          <div className="centre-text"><h2>{crate.name}</h2><p className="quiet">{crate.from ? `From ${BOSSES.find((b) => b.id === crate.from)!.name}` : crate.line}</p></div>
          {n === 5 && <NumberWall />}
          {(n === 8 || n === 17) && <Letter second={n === 17} />}
          {n === 10 && <Replay />}
          {n === 12 && <Reunion />}
          {n === 14 && <TitleMaker />}
          {n === 19 && <Credits />}
        </div>
      </div>
      <div className="stack gap10 crate-buttons">
        {looks && <button className="btn" onClick={() => { onClose(); go('collection/looks'); }}>Try it now</button>}
        {n === 16 && <button className="btn" onClick={() => { onClose(); go('collection'); }}>Go to the shelf</button>}
        <button className="btn white" onClick={onClose}>Done</button>
      </div>
    </Cover>
  );
}

/** One dot for each set ever logged. */
export function NumberWall() {
  const app = useApp();
  const exercise = useExercise();
  const ref = useRef<HTMLCanvasElement>(null);
  const sets = useMemo(() => [...app.sets].sort((a, b) => a.loggedAt - b.loggedAt || a.n - b.n), [app.sets]);
  const colours = themeVars(fullTheme(app.settings.theme, app));
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const [w, h] = [canvas.width, canvas.height];
    ctx.fillStyle = '#0B0C0E';
    ctx.fillRect(0, 0, w, h);
    const room = { w: w - 120, h: h - 300 };
    const size = Math.min(120, Math.sqrt((room.w * room.h) / Math.max(1, sets.length)) * 0.97);
    const across = Math.max(1, Math.floor(room.w / size));
    const tones = [colours['--art-2'], colours['--art-3'], colours['--link'], colours['--fill'], colours['--bar-end'], colours['--theme-bottom']];
    sets.forEach((s, i) => {
      ctx.fillStyle = tones[MUSCLES.indexOf(exercise(s.exerciseId).muscle) % tones.length]!;
      ctx.beginPath();
      // More reps, bigger dot.
      ctx.arc(60 + (i % across + 0.5) * size, 60 + (Math.floor(i / across) + 0.5) * size, size * (0.2 + 0.26 * Math.min(1, s.reps / 20)), 0, 7);
      ctx.fill();
    });
    ctx.fillStyle = '#fff';
    ctx.font = "600 92px 'Geist Variable', system-ui, sans-serif";
    ctx.fillText(`${sets.length.toLocaleString('en-GB')} sets`, 60, h - 110);
    ctx.fillStyle = '#A7B0BA';
    ctx.font = "400 40px 'Geist Variable', system-ui, sans-serif";
    if (sets.length > 0) ctx.fillText(`${shortDate(sets[0]!.localDate)} ${sets[0]!.localDate.slice(0, 4)} to ${shortDate(sets.at(-1)!.localDate)} ${sets.at(-1)!.localDate.slice(0, 4)}`, 60, h - 52);
  }, [sets, app.settings.theme]);
  const save = () => ref.current!.toBlob((blob) => {
    if (!blob) return;
    const file = new File([blob], 'number-wall.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) return void navigator.share({ files: [file] }).catch(() => {});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  });
  return <>
    <canvas ref={ref} width={1080} height={1440} className="wall" role="img" aria-label={`A poster with one dot for each of ${sets.length} sets`} />
    <button className="btn" onClick={save}>Save as an image</button>
  </>;
}

function useFinished(): { sessions: Session[]; setsOf: (s: Session) => LoggedSet[]; index: ReturnType<typeof indexOf> } {
  const app = useApp();
  return useMemo(() => {
    const index = indexOf(historyOf(app));
    return { index, sessions: inOrder(app.sessions).filter((s) => countsAsFinished(s, index)), setsOf: (s: Session) => [...new Set([...s.exercises, ...s.skipped.flatMap((k) => k.replacedBy ?? [])])].flatMap((id) => index.get(s, id)) };
  }, [app.sessions, app.sets, app.settings.plan]);
}

function DayNumbers({ session, title }: { session: Session; title: string }) {
  const { plan } = useApp().settings;
  const { setsOf, index } = useFinished();
  const sets = setsOf(session);
  return (
    <section className="panel">
      <strong>{title}</strong>
      <p className="quiet">{longDate(session.localDate)}. {workoutName(session.workout, plan, session.workoutName)}: {sets.length} sets, {sets.reduce((a, s) => a + s.reps, 0)} reps, {tonnes(kgLifted(sets, (id) => index.def(session, id)))}.</p>
      <ul className="small soft">{[...new Set(sets.map((s) => s.exerciseId))].map((id) => {
        const mine = sets.filter((s) => s.exerciseId === id);
        return <li key={id}>{index.def(session, id).name}: {weightText(index.def(session, id), mine[0]!.weightKg)}, {mine.map((s) => s.reps).join(', ')}</li>;
      })}</ul>
    </section>
  );
}

function Letter({ second }: { second: boolean }) {
  const { settings } = useApp();
  const { sessions } = useFinished();
  const { notes, seen } = settings;
  // A note written when the first letter arrived belongs to the second one.
  const note = second ? (seen['letter:2'] ? notes.at(-1) : undefined) : seen['letter:1'] ? notes[0] : undefined;
  return <>
    {note ? <blockquote className="letter"><p>{note.text}</p><footer>You, {longDate(note.date)}</footer></blockquote>
      : <p className="centre-text quiet">There was no note inside, only some numbers.</p>}
    {sessions[0] && <DayNumbers session={sessions[0]} title="Your first day" />}
    {!second && !seen['letter:2'] && <WriteNote mark="letter:2" again={note !== undefined} />}
  </>;
}

/** The words are kept with the workouts and never leave the owner's own data. */
export function WriteNote({ mark, again, onDone }: { mark: 'letter:1' | 'letter:2'; again?: boolean; onDone?: () => void }) {
  const [text, setText] = useState('');
  const [saved, setSaved] = useState(false);
  const save = () => {
    const { notes } = store.get().settings;
    store.saveSettings({ notes: [...notes, { text: text.trim(), date: localDate() }] });
    store.mark('seen', { [mark]: localDate() });
    setSaved(true);
    onDone?.();
  };
  if (saved) return <p className="centre-text" role="status">Sealed. It'll turn up one day.</p>;
  return (
    <div className="stack gap10">
      <label className="stack gap8"><strong>{again ? 'Leave another one' : 'Leave a note for future you'}</strong><span className="quiet">It'll turn up one day.</span>
        <textarea className="field" rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <button className="btn" disabled={!text.trim()} onClick={save}>Seal it</button>
    </div>
  );
}

const REPLAY_MS = 20_000;

/** The first workout and the latest, set by set, side by side. */
export function Replay() {
  const { sessions, setsOf, index } = useFinished();
  const [from, setFrom] = useState(() => (reducedMotion() ? 0 : performance.now()));
  const [at, setAt] = useState(reducedMotion() ? 1 : 0);
  useEffect(() => {
    if (!from) return;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - from) / REPLAY_MS));
      setAt(t);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [from]);
  const first = sessions[0];
  const latest = sessions.at(-1);
  if (!first || !latest) return null;
  return <>
    <div className="replay">
      {[first, latest].map((s, i) => {
        const sets = setsOf(s);
        const done = sets.slice(0, Math.ceil(at * sets.length));
        const now = done.at(-1);
        return (
          <section key={i} className="panel">
            <strong>{i ? 'Latest' : 'First'}</strong><div className="quiet small">{shortDate(s.localDate)} {s.localDate.slice(0, 4)}</div>
            <div className="replay-n">{tonnes(kgLifted(done, (id) => index.def(s, id)))}</div>
            <div className="replay-now small">{now ? index.def(s, now.exerciseId).name : ''}</div>
            <div className="replay-sets">{sets.map((x, j) => <i key={j} className={j < done.length ? 'on' : ''} style={{ height: 8 + Math.min(20, x.reps) * 1.6 }} />)}</div>
            <div className="small soft">{done.reduce((a, x) => a + x.reps, 0)} reps</div>
          </section>
        );
      })}
    </div>
    <button className="btn" onClick={() => { setAt(0); setFrom(performance.now()); }}>Play again</button>
  </>;
}

/** Everyone beaten so far, in one picture. */
export function Reunion() {
  const { shown } = useRewards();
  const here = BOSSES.filter((b) => [...shown.has].some((id) => id.startsWith('boss:') && bossOf(id) === b));
  return (
    <div className="reunion" role="img" aria-label={`A group picture of ${here.map((b) => b.name).join(', ') || 'nobody yet'}`}>
      {here.map((b, i) => <div key={b.id} style={{ zIndex: i % 2, marginTop: i % 2 ? 26 : 0 }}><BossArt id={b.id} size={104} /></div>)}
      {here.length === 0 && <p className="quiet">The chairs are out. Nobody has arrived yet.</p>}
    </div>
  );
}

export function TitleMaker() {
  const { settings } = useApp();
  const { shown } = useRewards();
  const { first, last } = titleWords(shown.has);
  const [a = '', b = ''] = settings.title;
  const pick = (i: number, word: string) => store.saveSettings({ title: i ? [a || first[0]!, word] : word ? [word, b || last[0]!] : [] });
  return (
    <div className="stack gap10">
      <p className="title-now centre-text">{a ? `${a} ${b}` : 'No title yet'}</p>
      <label className="row setting"><span>First part</span><select value={a} onChange={(e) => pick(0, e.target.value)}><option value="">No title</option>{first.map((w) => <option key={w}>{w}</option>)}</select></label>
      <label className="row setting"><span>Last part</span><select value={b} disabled={!a} onChange={(e) => pick(1, e.target.value)}>{!b && <option value="" />}{last.map((w) => <option key={w}>{w}</option>)}</select></label>
      <p className="quiet small">Beating someone new adds their words.</p>
    </div>
  );
}

export function Credits() {
  const app = useApp();
  const exercise = useExercise();
  const { shown } = useRewards();
  const { totals, sessions } = journeyOf(app);
  const ids = [...new Set(app.sets.map((s) => s.exerciseId))];
  const beaten = BOSSES.filter((b) => [...shown.has].some((id) => id.startsWith('boss:') && bossOf(id) === b));
  return (
    <div className="credits" tabIndex={0} role="region" aria-label="Credits"><div className="credits-roll">
      <p className="small quiet">Directed by</p><h2>You</h2>
      <p className="small quiet">Starring</p>
      {ids.map((id) => {
        const mine = app.sets.filter((s) => s.exerciseId === id);
        const kg = kgLifted(mine, exercise);
        return <p key={id}><strong>{exercise(id).name}</strong><br /><span className="quiet">{mine.length.toLocaleString('en-GB')} sets, {kg > 0 ? tonnes(kg) : `${mine.reduce((a, s) => a + s.reps, 0).toLocaleString('en-GB')} reps`}</span></p>;
      })}
      <p className="small quiet">With</p>
      {beaten.map((b) => <p key={b.id}><strong>{b.name}</strong><br /><span className="quiet">played by {b.kg ? `${b.kg} kg of iron` : 'gravity'}</span></p>)}
      <p className="small quiet">Sitting consultant</p><p><strong>The bench</strong><br /><span className="quiet">{Math.round(totals.rest).toLocaleString('en-GB')} hours</span></p>
      <p className="small quiet">Filmed over</p><p><strong>{sessions.toLocaleString('en-GB')} sessions</strong></p>
      <p className="quiet">No feet were rushed in the making of this picture.</p>
    </div></div>
  );
}
