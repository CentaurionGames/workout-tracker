import { useMemo, useState } from 'react';
import { useToday, useWide } from '../app/hooks';
import { historyOf, store, useApp } from '../app/store';
import { PUSHUP_STYLES, type PushupSet, type PushupStyle } from '../data/types';
import { shortDate } from '../logic/describe';
import {
  bestSet, dayTotal, GETTING_DOWN, harderStyle, lastStyle, milestones, nextGoal, nextMilestone, PUSHUP_STYLE, pushupNote,
  recentWeeks, weekTarget, weekTotal,
} from '../logic/pushups';
import { finishedToday } from '../logic/sessions';
import { Art } from './Art';
import { Icon, Rolling } from './bits';

function usePushups() {
  const app = useApp();
  const today = useToday();
  const { pushups } = app;
  const trained = useMemo(() => finishedToday(historyOf(app), today), [app, today]);
  return {
    pushups, today,
    target: weekTarget(pushups, today), week: weekTotal(pushups, today),
    note: pushupNote(pushups, today, app.settings.plan.days, trained),
  };
}

/** On Today, below the workout: the next thing to aim for, and a way in. */
export function PushupCard() {
  const { pushups, target, week, note } = usePushups();
  const style = lastStyle(pushups);
  const harder = harderStyle(pushups, style);
  return (
    <a className="panel plain stack pushup-card" href="#/pushups">
      <Art name="h-pushups" />
      <div>
        <div className="row baseline gap12"><strong>Pushups <Icon name="next" size={20} /></strong><span className="quiet small">{PUSHUP_STYLE[style].name}</span></div>
        <p className="soft">{nextGoal(pushups, style)}.{harder && ` Ready for ${PUSHUP_STYLE[harder].name.toLowerCase()}?`}</p>
      </div>
      <WeekBar week={week} target={target} />
      {note && <p className="quiet small">{note}</p>}
    </a>
  );
}

function WeekBar({ week, target }: { week: number; target: number }) {
  return (
    <div className="row gap12">
      <div className="bar" role="img" aria-label={`${week} of ${target} this week`}>
        <div style={{ transform: `scaleX(${Math.min(1, week / target)})` }} />
      </div>
      <div className="small">{week} / {target} this week{week >= target && ' ✓'}</div>
    </div>
  );
}

export function Pushups() {
  const { pushups, today, target, week, note } = usePushups();
  const wide = useWide();
  const [chosen, setChosen] = useState<PushupStyle | null>(null);
  const style = chosen ?? lastStyle(pushups);
  const usual = [...pushups].filter((p) => p.style === style).sort((a, b) => a.loggedAt - b.loggedAt).at(-1)?.reps ?? 10;
  const [count, setCount] = useState<{ style: PushupStyle; reps: number } | null>(null);
  const reps = count?.style === style ? count.reps : usual;
  const change = (by: number) => setCount({ style, reps: Math.min(200, Math.max(1, reps + by)) });
  const harder = harderStyle(pushups, style);
  const best = bestSet(pushups, style);
  const todays = pushups.filter((p) => p.localDate === today).sort((a, b) => a.loggedAt - b.loggedAt);
  const all = milestones(pushups);
  const next = nextMilestone(pushups);

  const log = () => {
    store.logPushups(style, reps, today);
    setCount(null);
  };
  const remove = (p: PushupSet) => store.edit(`Set of ${p.reps} removed`, [{ remove: 'pushup', id: p.id }]);

  return (
    <main className="page pushups">
      <header className="row gap12 hero">
        <Art name="h-pushups" eager />
        {!wide && <a className="icon-btn" href="#/" aria-label="Back to Today"><Icon name="back" /></a>}
        <h1 className="grow big">Pushups</h1>
      </header>

      <section className="panel stack">
        <div>
          <strong>{nextGoal(pushups, style)}</strong>
          {best > 0 && reps > best && <p className="soft">That would be a new best.</p>}
          {harder && (
            <p className="soft">
              {best} in one set is plenty here. Ready to try {PUSHUP_STYLE[harder].name.toLowerCase()}?{' '}
              <button className="text-link inline" onClick={() => setChosen(harder)}>Switch</button>
            </p>
          )}
        </div>
        <label className="row gap12 setting">
          <span>Version</span>
          <select value={style} onChange={(e) => setChosen(e.currentTarget.value as PushupStyle)}>
            {PUSHUP_STYLES.map((s) => <option key={s} value={s}>{PUSHUP_STYLE[s].name}</option>)}
          </select>
        </label>
        <p className="quiet small">{PUSHUP_STYLE[style].how}{style !== 'bench' && ` ${GETTING_DOWN}`}</p>
        <div className="row">
          <button className="round" aria-label="One fewer" onClick={() => change(-1)}><Icon name="minus" size={26} /></button>
          <div className="reps" aria-live="polite"><Rolling value={reps} /><span className="quiet">pushups</span></div>
          <button className="round" aria-label="One more" onClick={() => change(1)}><Icon name="plus" size={26} /></button>
        </div>
        <button className="btn big-btn primary" onClick={log}>Log {reps} {reps === 1 ? 'pushup' : 'pushups'}</button>
        {note && <p className="quiet small">{note}</p>}
      </section>

      <section className="stack">
        <h2>Today</h2>
        {todays.length === 0 ? <p className="quiet">Nothing yet today. Whenever you feel like it.</p> : (
          <ul className="list panel">
            {todays.map((p) => (
              <li key={p.id}>
                <div className="list-main"><strong>{p.reps}</strong><span className="quiet">{PUSHUP_STYLE[p.style].name}</span></div>
                <button className="chip" aria-label={`Remove the set of ${p.reps}`} onClick={() => remove(p)}>Remove</button>
              </li>
            ))}
            <li><div className="list-main"><span className="quiet">{dayTotal(pushups, today)} today</span></div></li>
          </ul>
        )}
      </section>

      <section className="stack">
        <h2>This week</h2>
        <WeekBar week={week} target={target} />
        <p className="quiet small">Reach the target and next week's goes up a little. Miss it and it stays the same.</p>
        {pushups.length > 0 && <PushupWeeks pushups={pushups} today={today} />}
      </section>

      {pushups.length > 0 && <section className="stack">
        <h2>Best sets</h2>
        <ul className="list panel">
          {PUSHUP_STYLES.map((s) => (
            <li key={s}>
              <div className="list-main"><strong>{PUSHUP_STYLE[s].name}</strong></div>
              <span className="soft">{bestSet(pushups, s) || '–'}</span>
            </li>
          ))}
        </ul>
      </section>}

      <section className="stack">
        <h2>Milestones</h2>
        {next && <p className="soft">Next: {next.text}, {next.have} of {next.goal}</p>}
        <ul className="list panel">
          {all.filter((m) => m.reached || m.id === next?.id).map((m) => (
            <li key={m.id} className={m.reached ? '' : 'dim'}>
              <div className="list-main"><strong>{m.text}</strong></div>
              <span className="quiet">{m.reached ? shortDate(m.reached, today) : 'Next'}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function PushupWeeks({ pushups, today }: { pushups: readonly PushupSet[]; today: string }) {
  const weeks = recentWeeks(pushups, today);
  const most = Math.max(10, ...weeks.flatMap((w) => [w.total, w.target]));
  return (
    <div className="bars" role="img" aria-label={`Pushups each week: ${weeks.map((w) => `week of ${shortDate(w.monday)}, ${w.total} of ${w.target}`).join('; ')}`}>
      {weeks.map((w, i) => (
        <div key={w.monday} className={i === weeks.length - 1 ? 'now' : ''}>
          <span className="bar-n">{w.total || ''}</span>
          <div className="bar-track target-track">
            <i className="target-line" style={{ bottom: `${(w.target / most) * 100}%` }} />
            <div style={{ transform: `scaleY(${w.total / most})` }} />
          </div>
          <span className="bar-label">{shortDate(w.monday).replace(' ', '\n')}</span>
        </div>
      ))}
    </div>
  );
}
