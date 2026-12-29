import { useEffect, useMemo, useState } from 'react';
import { go, reducedMotion } from '../app/hooks';
import { journeyOf, useRewards } from '../app/rewards';
import { historyOf, localDate, store, useApp, useExercise } from '../app/store';
import { shortName, workoutName } from '../config/plan';
import { BossArt, Medal, SmallArt } from '../game/art';
import { kgLifted } from '../game/journey';
import { crateOf, type Crate as CrateInfo } from '../game/secrets';
import { news, occasion } from '../game/show';
import { levelFor, xpForLevel } from '../game/levels';
import { XP, xpBefore, xpBySession } from '../game/xp';
import { longDate, nextPlannedDay, weekdayName } from '../logic/describe';
import { countsAsFinished, indexOf, inOrder, nextWorkout } from '../logic/sessions';
import { stretchMinutes } from '../logic/stretch';
import { Crate, WriteNote } from './Crate';
import { YearStats } from './Extras';
import { afterRoutine } from './Stretch';
import { Moment, newsLine } from './Moments';

const RISE_MS = 450;
const COUNT_MS = 1100;

export function Finish({ id }: { id: string }) {
  const app = useApp();
  const { plan } = app.settings;
  const exercise = useExercise();
  const result = useMemo(() => {
    const all = xpBySession(historyOf(app));
    const at = all.findIndex((s) => s.sessionId === id);
    const mine = app.sessions.find((s) => s.id === id);
    return at < 0 || !mine ? null : { xp: all[at]!, before: xpBefore(historyOf(app), mine, all) };
  }, [app, id]);
  const session = app.sessions.find((s) => s.id === id);
  const { shown } = useRewards();
  const { extras, notes, seen } = app.settings;
  // Chosen once, as noting them as found would otherwise empty the list.
  const [fresh] = useState(() => {
    const { settings } = app;
    const late = settings.seen.recap !== undefined;
    return journeyOf(app).rewards.filter((r) => !settings.found[r.id] && (late || r.sessionId === id));
  });
  const { moment, lines: rewards } = useMemo(() => news(fresh, extras !== 'full'), [fresh, extras]);
  const [playing, setPlaying] = useState(extras === 'full' && moment !== null && moment.kind !== 'crate');
  const [crate, setCrate] = useState<CrateInfo | null>(moment?.kind === 'crate' ? crateOf(Number(moment.id.split(':')[1])) : null);
  const [opening, setOpening] = useState(false);
  const [noted, setNoted] = useState(false);
  const [askNote] = useState(() => xpNote(app.settings));
  useEffect(() => {
    if (fresh.length === 0) return;
    store.mark('found', Object.fromEntries(fresh.map((r) => [r.id, r.date])));
    if (extras === 'off') return;
    // Bigger ones that had to wait keep their dot in the collection.
    const looked = fresh.filter((r) => r === moment ? r.kind !== 'crate' : ['fact', 'badge', 'scout', 'muscles'].includes(r.kind));
    store.mark('seen', Object.fromEntries([...looked.map((r) => [r.id, r.date]), ...(journeyOf(app).sessions <= 1 ? [['recap', localDate()]] : [])]));
  }, []);
  const [part, setPart] = useState(() => (reducedMotion() ? 1 : 0));

  useEffect(() => {
    if (reducedMotion()) return;
    let frame = 0;
    const began = performance.now() + RISE_MS;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - began) / COUNT_MS));
      // Never go back, so a tap to skip stays skipped.
      setPart((p) => Math.max(p, 1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => { if (app.ready && !result) go('', true); }, [app.ready, result]);
  if (!result || !session) return null;

  const { xp, before } = result;
  const { level, into, toNext } = levelFor(before + Math.round(xp.total * part));
  const climbed = level > levelFor(before).level;
  const stretch = session.localDate === localDate() ? afterRoutine(app) : null;
  const names = (ids: { exerciseId: string }[]) => ids.map((x) => exercise(x.exerciseId).name.toLowerCase()).join(', ');
  const lines: [string, number][] = [
    ['Session finished', xp.session],
    ['Work done', xp.lift],
    [`Beat last time on ${xp.beatLastTime.length} ${xp.beatLastTime.length === 1 ? 'exercise' : 'exercises'}`, xp.beatLastTime.length * XP.beatLastTime],
    [`New weight: ${names(xp.newWeights)}`, xp.newWeights.length * XP.newWeight],
    [`Step up earned: ${names(xp.milestones)}`, xp.milestones.length * XP.milestone],
    ['Three sessions this week', xp.fullWeek],
  ];
  const extra = extras === 'off' ? [] : rewards.slice(0, 4).map((r) => ({ id: r.id, ...newsLine(r, shown.has) }));
  const more = extras === 'off' ? 0 : rewards.length - extra.length;
  const past = extras === 'off' ? null : lastYear(app, session.id);
  const leapDay = extras !== 'off' && occasion(session.localDate, undefined).leapDay;
  return (
    <main className="finish" onPointerDown={() => setPart(1)}>
      {playing && part === 1 && <Moment reward={moment!} onClose={() => setPlaying(false)} />}
      {opening && <Crate n={crate!.n} onClose={() => { setOpening(false); setCrate(null); }} />}
      <div className="finish-head row"><span>{longDate(session.localDate)}</span>{extras !== 'off' && shown.ranks.length > 0 && <Medal rank={shown.ranks.at(-1)!.id} size={132} />}</div>
      <div>
        <div className="finish-xp">+{Math.round(xp.total * part)}</div>
        <h1 className="finish-for">XP for {xp.finished ? 'finishing' : 'the work you did in'} {workoutName(session.workout, plan, session.workoutName)}</h1>
        <div className="row finish-level">
          <strong className={climbed ? 'climbed' : ''}><span key={level} className="rolling">Level {level}</span>{climbed && ' reached'}</strong>
          <span>{toNext.toLocaleString('en-GB')} XP to level {level + 1}</span>
        </div>
        <div className="finish-bar"><div style={{ transform: `scaleX(${into / (xpForLevel(level + 1) - xpForLevel(level))})` }} /></div>
      </div>
      <div className="finish-lines">
        {lines.filter(([, v]) => v > 0).map(([text, v]) => <div className="row" key={text}><span>{text}</span><strong>{v}</strong></div>)}
        <div className="row"><span>Next workout</span><strong>{weekdayName(nextPlannedDay(session.localDate, plan.days))}, {shortName(workoutName(nextWorkout(historyOf(app)), plan))}</strong></div>
        {leapDay && <div className="news"><BossArt id="pip" size={44} /><span>Pip Sixpence insists that today does not count. It does.</span></div>}
        {extra.map((l) => <div className="news" key={l.id}>{l.art}<span>{l.text}</span></div>)}
        {more > 0 && <div>And {more} more in your collection.</div>}
      </div>
      {past && (
        <section className="finish-card"><div className="grow">
          <strong className="year-title">That was {past.year}</strong>
          <YearStats {...past} />
          <span className="quiet">First session of the new year, done.</span>
        </div></section>
      )}
      {crate && !playing && (
        <section className="finish-card">
          <SmallArt id="closed" size={104} /><div className="grow"><strong>A crate has arrived</strong><div className="row gap8">
            <button className="chip" onClick={() => setOpening(true)}>Open</button><button className="chip" onClick={() => setCrate(null)}>Save for later</button></div></div>
        </section>
      )}
      <div className="finish-end">
        {stretch && <button className="btn big-btn ghost" onClick={() => go('stretch/after', true)}>Stretch for {stretchMinutes(stretch.stretches)} minutes</button>}
        <button className="btn big-btn white" onClick={() => go('', true)}>Done</button>
      </div>
      {askNote && !noted && !crate && xp.finished && extras !== 'off' && (
        <section className="finish-card">
          <div className="grow"><WriteNote mark="letter:1" />
            <button className="text-link" onClick={() => { setNoted(true); store.mark('seen', { 'letter:asked': localDate() }); }}>{seen['letter:1'] && notes.length > 0 ? 'Close' : 'No thanks'}</button></div>
        </section>
      )}
    </main>
  );
}

/** Asked once, early on, and never after the first letter has arrived. */
const xpNote = (s: { notes: unknown[]; seen: Record<string, string>; found: Record<string, string> }): boolean =>
  s.notes.length === 0 && !s.seen['letter:asked'] && !s.found['crate:8'];

/** Last year's totals, for the first session of a new one. */
function lastYear(app: ReturnType<typeof useApp>, id: string) {
  const index = indexOf(historyOf(app));
  const finished = inOrder(app.sessions).filter((s) => countsAsFinished(s, index));
  const at = finished.findIndex((s) => s.id === id);
  const session = finished[at];
  if (!session) return null;
  const year = session.localDate.slice(0, 4);
  const before = finished[at - 1];
  if (before && before.localDate.slice(0, 4) < year) {
    const then = before.localDate.slice(0, 4);
    const all = finished.filter((s) => s.localDate.startsWith(then));
    const kg = all.reduce((sum, s) => sum + kgLifted(app.sets.filter((x) => x.sessionId === s.id), (x) => index.def(s, x)), 0);
    const ids = new Set(all.map((s) => s.id));
    return { year: then, sessions: all.length, sets: app.sets.filter((x) => ids.has(x.sessionId)).length, kg };
  }
  return null;
}
