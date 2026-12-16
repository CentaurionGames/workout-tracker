import { useEffect, useMemo, useState } from 'react';
import { go, reducedMotion } from '../app/hooks';
import { historyOf, useApp, useExercise } from '../app/store';
import { shortName, workoutName } from '../config/plan';
import { levelFor, xpForLevel } from '../game/levels';
import { XP, xpBySession } from '../game/xp';
import { longDate, nextPlannedDay, weekdayName } from '../logic/describe';
import { nextWorkout } from '../logic/sessions';

const RISE_MS = 450;
const COUNT_MS = 1100;

export function Finish({ id }: { id: string }) {
  const app = useApp();
  const { plan } = app.settings;
  const exercise = useExercise();
  const result = useMemo(() => {
    const all = xpBySession(historyOf(app));
    const at = all.findIndex((s) => s.sessionId === id);
    return at < 0 ? null : { xp: all[at]!, before: all.slice(0, at).reduce((sum, s) => sum + s.total, 0) };
  }, [app, id]);
  const session = app.sessions.find((s) => s.id === id);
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
  const names = (ids: { exerciseId: string }[]) => ids.map((x) => exercise(x.exerciseId).name.toLowerCase()).join(', ');
  const lines: [string, number][] = [
    ['Session finished', xp.session],
    ['Work done', xp.lift],
    [`Beat last time on ${xp.beatLastTime.length} ${xp.beatLastTime.length === 1 ? 'exercise' : 'exercises'}`, xp.beatLastTime.length * XP.beatLastTime],
    [`New weight: ${names(xp.newWeights)}`, xp.newWeights.length * XP.newWeight],
    [`Step up earned: ${names(xp.milestones)}`, xp.milestones.length * XP.milestone],
    ['Three sessions this week', xp.fullWeek],
  ];
  return (
    <main className="finish" onPointerDown={() => setPart(1)}>
      <div>{longDate(session.localDate)}</div>
      <div>
        <div className="finish-xp">+{Math.round(xp.total * part)}</div>
        <div className="finish-for">XP for {xp.finished ? 'finishing' : 'the work you did in'} {workoutName(session.workout, plan, session.workoutName)}</div>
        <div className="row finish-level">
          <strong className={climbed ? 'climbed' : ''}><span key={level} className="rolling">Level {level}</span>{climbed && ' reached'}</strong>
          <span>{toNext.toLocaleString('en-GB')} XP to level {level + 1}</span>
        </div>
        <div className="finish-bar"><div style={{ transform: `scaleX(${into / (xpForLevel(level + 1) - xpForLevel(level))})` }} /></div>
      </div>
      <div className="finish-lines">
        {lines.filter(([, v]) => v > 0).map(([text, v]) => <div className="row" key={text}><span>{text}</span><strong>{v}</strong></div>)}
        <div className="row"><span>Next workout</span><strong>{weekdayName(nextPlannedDay(session.localDate, plan.days))}, {shortName(workoutName(nextWorkout(historyOf(app)), plan))}</strong></div>
      </div>
      <button className="btn big-btn white" onClick={() => go('', true)}>Done</button>
    </main>
  );
}
