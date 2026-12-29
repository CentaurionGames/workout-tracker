import { Fragment, useMemo, useState } from 'react';
import { go, useToday, useWide } from '../app/hooks';
import { historyOf, store, useApp } from '../app/store';
import type { ExerciseId } from '../config/exercises';
import { catalogOf } from '../config/plan';
import { adjustmentId } from '../data/types';
import { planText, reasonText, shortDate, VARIANT_CUE, weightText } from '../logic/describe';
import { ladderFor } from '../logic/ladder';
import { byStatus, estimateText, headline, longTerm, personalBests, sessionsPerWeek } from '../logic/progress';
import { exerciseState, type Entry, type ExerciseState } from '../logic/progression';
import { readyEstimate, statusOf, totalReps } from '../logic/ready';
import { Icon, Sheet } from './bits';
import { Body } from './Body';
import { LineChart, WeekBars } from './Chart';
import { HowToSheet } from './HowTo';
import { Mover } from './Mover';

export function Progress() {
  const app = useApp();
  const wide = useWide();
  const today = useToday();
  const { states, weeks } = useMemo(() => {
    const history = historyOf(app);
    const { plan } = app.settings;
    // Everything in the plan, plus anything done before that has since been taken out.
    const used = new Set(app.sets.map((s) => s.exerciseId).filter((id) => id in catalogOf(plan)));
    const planned = new Set([...plan.workouts.flatMap((w) => w.exercises), ...used]);
    return {
      states: [...planned].map((id) => exerciseState(history, id, today)).sort(byStatus),
      weeks: sessionsPerWeek(history, today).map((w) => ({ label: shortDate(w.monday), count: w.count })),
    };
  }, [app, today]);
  const started = states.some((s) => s.entries.length > 0);
  return (
    <main className="page overview">
      <h1>Progress</h1>
      {!started && (
        <section className="panel">
          <strong>Nothing logged yet</strong>
          <p className="quiet">Finish your first workout and each exercise gets its own chart, personal bests and an estimate of when you'll move up.</p>
        </section>
      )}
      {started && (
        <section className="panel stack">
          <h2>Sessions a week</h2>
          <WeekBars weeks={weeks} />
          {!wide && <button className="btn" onClick={() => go('history')}>See full history</button>}
        </section>
      )}
      <ul className="list panel">
        {states.map((s) => (
          <li key={s.exerciseId}>
            <i className="thumb"><Mover id={s.exerciseId} /></i>
            <a className="list-main" href={`#/exercise/${s.exerciseId}`}>
              <strong>{s.ex.name}</strong>
              <span className={isNear(s) ? 'near' : 'quiet'}>{headline(s)}</span>
            </a>
            <span className="soft small">{weightText(s.ex, s.kg)}</span>
            <Icon name="next" />
          </li>
        ))}
      </ul>
      {started && app.settings.extras !== 'off' && <Body />}
    </main>
  );
}

const isNear = (s: ExerciseState) => ['ready', 'once-more', 'nearly-ready'].includes(statusOf(s));
const repsList = (e: Entry) => e.sets.map((s) => s.reps).join(', ');

export function ExerciseProgress({ id }: { id: ExerciseId }) {
  const app = useApp();
  const today = useToday();
  const wide = useWide();
  const [changing, setChanging] = useState(false);
  const [all, setAll] = useState(false);
  const [learning, setLearning] = useState(false);
  const state = useMemo(() => exerciseState(historyOf(app), id, today), [app, id, today]);
  const { ex, entries, run } = state;
  const goal = state.top * ex.sets;
  const estimate = readyEstimate(state);
  const latest = run.at(-1);
  const long = longTerm(entries);
  const bests = personalBests(state);
  const newestFirst = [...entries].reverse();
  const { suggestion } = state;

  // The dashed line: the recent pace up to the goal, then once more to confirm.
  const ahead: number[] = [];
  if (latest && estimate.kind === 'sessions' && state.topsInRow < 2 && estimate.sessionsLeft <= 8) {
    for (let i = 1; i <= estimate.sessionsLeft; i++) {
      ahead.push(i >= estimate.sessionsLeft - 1 ? goal : Math.min(goal, totalReps(latest) + estimate.averageChange * i));
    }
  }
  const changes = long.points.flatMap(({ entry }, i) => {
    const before = long.points[i - 1]?.entry;
    return before && (before.kg !== entry.kg || before.variant !== entry.variant)
      ? [{ at: i, text: before.kg !== entry.kg ? weightText(ex, entry.kg) : 'Harder' }] : [];
  });

  const charted = latest && ex.ladder !== 'fixed';
  const parts = {
    chart: charted && (
      <LineChart
        label={`Total reps at ${weightText(ex, state.kg)}: ${run.map(totalReps).join(', ')}, with ${goal} needed`}
        points={run.map((e) => ({ value: totalReps(e), title: `${shortDate(e.localDate, today)}: ${repsList(e)}`, detail: `${totalReps(e)} reps` }))}
        goal={{ value: goal, text: `${goal} reps, two sessions in a row` }} ahead={ahead}
        ends={ahead.length ? [shortDate(run[0]!.localDate, today), shortDate(latest.localDate, today), 'Estimate']
          : [shortDate(run[0]!.localDate, today), run.length > 1 ? shortDate(latest.localDate, today) : '']} />
    ),
    tiles: charted && (
      <div className="tiles">
        <div className="panel"><strong>{totalReps(latest)}</strong><span>of {goal} reps</span></div>
        <div className="panel"><strong>{averageText(run)}</strong><span>a session</span></div>
        <div className="panel"><strong>{suggestion.target}</strong><span>reps next time</span></div>
      </div>
    ),
    next: (
      <section className="panel stack">
        <div>
          <h2>Next time</h2>
          <p>{planText(ex, suggestion)}</p>
          <p className="quiet">
            {suggestion.reason === 'owner' ? 'Your choice.' : reasonText(state)}
            {suggestion.variant !== 'standard' && ` ${VARIANT_CUE[suggestion.variant]}`}
          </p>
        </div>
        {ex.ladder !== 'fixed' && <button className="btn" onClick={() => setChanging(true)}>Change next time</button>}
      </section>
    ),
    allTime: long.points.length > 1 && ex.ladder !== 'fixed' && (
      <section className="stack gap10">
        <div><h2>All time</h2><p className="quiet small">{long.measure === 'strength'
          ? 'Strength estimate from your best set, in kg. It stays comparable when the weight changes.' : 'Reps in your best set'}</p></div>
        <LineChart marks={changes}
          label={`${long.measure === 'strength' ? 'Strength estimate' : 'Best set'} from ${long.points[0]!.value.toFixed(1)} to ${long.points.at(-1)!.value.toFixed(1)}`}
          points={long.points.map(({ entry, value }) => ({
            value, title: `${shortDate(entry.localDate, today)}: ${weightText(ex, entry.kg)}, ${repsList(entry)}`,
            detail: long.measure === 'strength' ? `${value.toFixed(1)} kg estimate` : `${value} reps`,
          }))}
          ends={[shortDate(long.points[0]!.entry.localDate, today), shortDate(long.points.at(-1)!.entry.localDate, today)]} />
      </section>
    ),
    bests: bests.length > 0 && (
      <section>
        <h2>Personal bests</h2>
        <ul className="rows">
          {bests.slice(0, all ? undefined : 4).map((b) => (
            <li key={b.label}><span>{b.label}</span><strong>{b.value}</strong><span className="quiet">{shortDate(b.date, today)}</span></li>
          ))}
        </ul>
      </section>
    ),
    sessions: entries.length > 0 && (
      <section>
        <div className="row baseline"><h2>Every session</h2><span className="quiet small">Since {shortDate(entries[0]!.localDate, today)}</span></div>
        <ul className="rows">
          {newestFirst.slice(0, all ? undefined : 12).map((e, i) => {
            const older = newestFirst[i + 1];
            const changed = older && (older.kg !== e.kg || older.variant !== e.variant);
            return (
              <li key={e.sessionId} className={changed ? 'changed' : ''}>
                <a href={`#/session/${e.sessionId}`}>
                  <span className="soft">{shortDate(e.localDate, today)}</span>
                  <strong>{repsList(e)}</strong>
                  <span className="quiet">{totalReps(e)} reps</span>
                </a>
                {changed && <div className="change-note">{older.kg !== e.kg ? `${weightText(ex, older.kg)} to ${weightText(ex, e.kg)}`
                  : e.variant === 'standard' ? 'Back to the usual version' : 'Harder version'}</div>}
              </li>
            );
          })}
        </ul>
        {!all && (newestFirst.length > 12 || bests.length > 4) && <button className="text-link" onClick={() => setAll(true)}>Show all</button>}
      </section>
    ),
  };
  const show = (...names: (keyof typeof parts)[]) => names.map((n) => <Fragment key={n}>{parts[n]}</Fragment>);

  return (
    <main className="page">
      <header className="row">
        <button className="icon-btn" aria-label="Back" onClick={() => history.length > 1 ? history.back() : go('progress')}><Icon name="back" /></button>
        <button className="chip" onClick={() => setLearning(true)}>How to</button>
      </header>
      <div>
        <h1 className="headline">{ex.name}</h1>
        <p className="sub now-at"><strong>{weightText(ex, state.kg).replace(/^./, (c) => c.toUpperCase())}</strong><span className={isNear(state) ? 'near' : 'soft'}>{headline(state)}</span></p>
        <p className="soft">{estimateText(state)}</p>
      </div>

      {wide ? (
        <div className="cols">
          <div className="stack">{show('chart', 'allTime', 'sessions')}</div>
          <div className="stack">{show('tiles', 'next', 'bests')}</div>
        </div>
      ) : show('chart', 'tiles', 'next', 'allTime', 'bests', 'sessions')}
      {learning && <HowToSheet id={id} onClose={() => setLearning(false)} />}
      {changing && <ChangeNext state={state} onClose={() => setChanging(false)} />}
    </main>
  );
}

function averageText(run: readonly Entry[]): string {
  const totals = run.map(totalReps).slice(-5);
  if (totals.length < 2) return '–';
  const average = Math.round(((totals.at(-1)! - totals[0]!) / (totals.length - 1)) * 10) / 10;
  return average > 0 ? `+${average}` : String(average).replace('-', '−');
}

function ChangeNext({ state, onClose }: { state: ExerciseState; onClose: () => void }) {
  const app = useApp();
  const today = useToday();
  const { ex } = state;
  const ladder = ladderFor(ex, app.settings.plateKg);
  const at = Math.max(0, ladder.findIndex((r) => r.kg === state.suggestion.kg && r.variant === state.suggestion.variant));
  const [rung, setRung] = useState(at);
  const [target, setTarget] = useState(state.suggestion.target);
  const { lo, hi, kg, variant } = ladder[rung]!;
  const isCurrent = kg === state.kg && variant === state.variant;
  const top = isCurrent ? state.top : hi;

  // Choices made since the last full attempt. Older ones are part of history and stay.
  const lastAttempt = state.entries.findLast((e) => e.isAttempt || e.outcome === 'lighter-session');
  const since = app.sessions.find((s) => s.id === lastAttempt?.sessionId)?.startedAt ?? 0;
  const current = app.adjustments.filter((a) => a.exerciseId === ex.id && a.createdAt >= since);

  const pick = (i: number) => {
    setRung(i);
    const r = ladder[i]!;
    setTarget(r.kg === state.kg && r.variant === state.variant ? state.target : r.lo);
  };
  const save = () => {
    store.edit('Next session changed', [{ put: 'adjustment', value: {
      exerciseId: ex.id, createdAt: Date.now(), localDate: today, kind: 'set', weightKg: kg, variant, target,
    } }]);
    onClose();
  };
  return (
    <Sheet title={`Next ${ex.name.toLowerCase()}`} onClose={onClose}>
      <label className="row setting"><span>{ex.ladder === 'variant' ? 'Version' : 'Weight'}</span>
        <select value={rung} onChange={(e) => pick(Number(e.target.value))}>
          {ladder.map((r, i) => (
            <option key={i} value={i}>{ex.ladder === 'variant' ? (r.variant === 'standard' ? 'Usual' : 'Harder')
              : weightText(ex, r.kg) + (r.variant === 'standard' ? '' : ', slow lower')}</option>
          ))}
        </select>
      </label>
      <label className="row setting"><span>Reps on every set</span>
        <select value={target} onChange={(e) => setTarget(Number(e.target.value))}>
          {Array.from({ length: top - lo + 1 }, (_, i) => <option key={i} value={lo + i}>{lo + i}</option>)}
        </select>
      </label>
      <p className="quiet">This is for the next session only. After that, the app carries on from what you log.</p>
      <button className="btn primary" onClick={save}>Save</button>
      {current.length > 0 && (
        <button className="text-link" onClick={() => {
          store.edit("Back to the app's suggestion", current.map((a) => ({ remove: 'adjustment', id: adjustmentId(a) })));
          onClose();
        }}>Use the app's suggestion</button>
      )}
    </Sheet>
  );
}
