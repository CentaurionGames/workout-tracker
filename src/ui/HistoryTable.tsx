import { useState, type KeyboardEvent } from 'react';
import { activeSession } from '../app/device';
import { go, useToday } from '../app/hooks';
import { historyOf, store, useApp } from '../app/store';
import type { ExerciseId } from '../config/exercises';
import { exercisesFor, shortName, workoutName } from '../config/plan';
import { toCsv } from '../data/backup';
import { setId, type LoggedSet, type Session } from '../data/types';
import { longDate, monthName, planText, shortDate, weekdayName, weightText } from '../logic/describe';
import { estimateText } from '../logic/progress';
import { exerciseState, type ExerciseState } from '../logic/progression';
import { totalReps } from '../logic/ready';
import { exercisesDone, finishedToday, nextWorkout, type SetIndex } from '../logic/sessions';
import { nextTimeText, readReps, stateAfter } from '../logic/table';
import { saveFile } from './DataPanel';
import { choicesFor, choiceText, EditDetails, EditSet, pastSet, useSessionList } from './History';

/** History on a tablet or computer: pick a session, then change it straight in the table. */
export function HistoryTable({ id }: { id: string }) {
  const app = useApp();
  const today = useToday();
  const { plan } = app.settings;
  const { past, found, shown, index, xp, exercise, filters, older } = useSessionList();
  const [picked, setPicked] = useState<ExerciseId | null>(null);
  const session = found.find((s) => s.id === id) ?? found[0];
  const done = session ? exercisesDone(session) : [];
  const charted = [picked, exercise || null].find((x) => x && done.includes(x))
    ?? done.find((x) => index.get(session!, x).length > 0) ?? done[0];
  const nameOf = (s: Session) => (s.status === 'rest' ? 'Rest day' : shortName(workoutName(s.workout, plan, s.workoutName)));

  return (
    <main className="page">
      <header className="row">
        <h1>History</h1>
        <button className="chip" disabled={past.length === 0}
          onClick={() => void saveFile(`workouts-${today}.csv`, toCsv(app), 'text/csv')}>Export spreadsheet</button>
      </header>
      <div className="history-top">
        {session && charted ? <Recent session={session} state={stateAfter(historyOf(app), session, charted, today)} /> : (
          <section className="panel recent-empty">
            <h2>{past.length === 0 ? 'Nothing logged yet' : session ? 'Rest day' : 'No sessions match'}</h2>
            <p className="quiet">{past.length === 0 ? 'Every workout you finish is kept here. You can open it, correct it and see how each exercise is going.'
              : session ? 'Nothing to chart for this day. Pick a workout to see how an exercise is going.' : 'Try clearing a filter.'}</p>
          </section>
        )}
        <UpNext />
      </div>
      {past.length > 0 && (
        <section className="panel history-panel">
          {filters}
          <div className="history-split">
            <div className="history-list">
              <ul aria-label="Sessions">
                {shown.map((s, i) => (
                  <li key={s.id}>
                    {(i === 0 || monthName(shown[i - 1]!.localDate) !== monthName(s.localDate)) && <h2 className="month">{monthName(s.localDate)}</h2>}
                    <a href={`#/session/${s.id}`} aria-current={s === session ? 'true' : undefined}>
                      <span>{weekdayName(s.localDate).slice(0, 3)} {Number(s.localDate.slice(8))}</span>
                      <strong>{nameOf(s)}</strong><span className="quiet">{xp.get(s.id) ? `${xp.get(s.id)} XP` : ''}</span>
                    </a>
                  </li>
                ))}
              </ul>
              {older}
            </div>
            {session && (
              <SessionTable key={session.id} session={session} index={index} xp={xp.get(session.id)} charted={charted} onPick={setPicked} />
            )}
          </div>
        </section>
      )}
    </main>
  );
}

const BARS = 5;

/** Total reps in the last few sessions of one exercise, up to the one picked. */
function Recent({ session, state }: { session: Session; state: ExerciseState }) {
  const today = useToday();
  const { ex, entries } = state;
  const until = entries.findIndex((e) => e.sessionId === session.id);
  const shown = entries.slice(0, until + 1).slice(-BARS);
  const latest = shown.at(-1);
  const most = Math.max(1, ...shown.map(totalReps));
  const goal = state.top * ex.sets;
  const here = latest && latest.kg === state.kg && latest.variant === state.variant;
  const short = latest ? goal - totalReps(latest) : 0;
  return (
    <section className="panel recent">
      <div className="recent-words">
        <h2><a className="plain tall" href={`#/exercise/${ex.id}`}>{ex.name}</a></h2>
        {latest ? (
          <div>
            <div className="recent-n">{totalReps(latest)}</div>
            <p className="quiet">total reps{here && ex.ladder !== 'fixed' && (short > 0 ? `, ${short} short of the top` : ', top of the range')}</p>
            <p className="near">{estimateText(state)}</p>
          </div>
        ) : <p className="quiet">Not done in this session.</p>}
      </div>
      {latest && (
        <ol className="recent-bars" aria-label={`Total reps, last ${shown.length} sessions`}>
          {Array.from({ length: BARS - shown.length }, (_, i) => <li key={i} aria-hidden="true" />)}
          {shown.map((e, i) => (
            <li key={BARS - shown.length + i} className={e === latest ? 'now' : ''}>
              <div className="recent-track">
                <div className="recent-bar" style={{ transform: `translateY(${(1 - totalReps(e) / most) * 100}%)` }}><strong>{totalReps(e)}</strong></div>
              </div>
              <span className="quiet small">{shortDate(e.localDate, today)}<br />{e.kg > 0 ? weightText(ex, e.kg) : 'Body'}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function UpNext() {
  const app = useApp();
  const today = useToday();
  const { plan, useLegExtension } = app.settings;
  const history = historyOf(app);
  const active = activeSession(app.sessions);
  const workout = active?.workout ?? nextWorkout(history);
  const first = exercisesFor(workout, useLegExtension, plan)[0];
  const state = first && exerciseState(history, first, today);
  return (
    <section className="up-next">
      <div>
        <p>{active ? 'Under way' : finishedToday(history, today) ? 'Next time' : 'Up next'}</p>
        <h2>{workoutName(workout, plan, active?.workoutName)}</h2>
        {!active && state && <p>{state.ex.name} first: {planText(state.ex, state.suggestion)}</p>}
      </div>
      <a className="btn white" href="#/">{active ? 'Continue workout' : 'Go to Today'}</a>
    </section>
  );
}

const score = (v: number | null | undefined) => (v == null ? '–' : v);

function SessionTable({ session, index, xp, charted, onPick }: {
  session: Session; index: SetIndex; xp?: number; charted?: ExerciseId; onPick: (id: ExerciseId) => void;
}) {
  const app = useApp();
  const today = useToday();
  const [details, setDetails] = useState(false);
  const [editing, setEditing] = useState<{ exerciseId: ExerciseId; n: number } | null>(null);
  const rest = session.status === 'rest';
  const rows = rest ? [] : exercisesDone(session);
  const columns = Math.max(0, ...rows.map((x) => index.def(session, x).sets));
  const history = historyOf(app);
  const remove = () => {
    store.edit(rest ? 'Rest day deleted' : 'Session deleted', store.sessionRemoval(session.id));
    go('history', true);
  };
  return (
    <section className="history-session" aria-label={longDate(session.localDate)}>
      <div className="row history-head">
        <div>
          <h2>{longDate(session.localDate)}, {rest ? 'rest day' : shortName(workoutName(session.workout, app.settings.plan, session.workoutName))}</h2>
          <p className="quiet small">
            Pain {score(session.painBefore)} before{!rest && `, ${score(session.painAfter)} after, ${score(session.painNextMorning)} next morning`}
            {session.status === 'ended' && '. Ended early'}{xp ? `. ${xp} XP` : ''}
          </p>
        </div>
        <div className="row gap8">
          <button className="chip" onClick={() => setDetails(true)}>Edit details</button>
          <button className="chip" onClick={remove}>Delete {rest ? 'rest day' : 'session'}</button>
        </div>
      </div>
      {rest ? <p className="quiet">You logged a rest day for pain. It kept your streak safe that week.</p> : (
        <>
          <div className="table-box">
            <table className="sets">
              <thead><tr>
                <th scope="col">Exercise</th><th scope="col">Weight</th>
                {Array.from({ length: columns }, (_, i) => <th scope="col" key={i}>Set {i + 1}</th>)}
                <th scope="col">Next time</th>
              </tr></thead>
              <tbody>
                {rows.map((x) => {
                  const ex = index.def(session, x);
                  const sets = index.get(session, x);
                  const skip = session.skipped.find((s) => s.exerciseId === x);
                  const first = sets[0];
                  const mixed = sets.some((s) => s.weightKg !== first!.weightKg || s.variant !== first!.variant);
                  return (
                    <tr key={x}>
                      <th scope="row"><button className="pick" aria-pressed={x === charted} onClick={() => onPick(x)}>{ex.name}</button></th>
                      <td>{first ? <WeightCell session={session} index={index} id={x} sets={sets} mixed={mixed} />
                        : <span className="quiet">{skip?.reason === 'pain' ? 'Off for pain' : skip ? 'Skipped' : 'Not done'}</span>}</td>
                      {Array.from({ length: columns }, (_, i) => {
                        const n = i + 1;
                        if (n > ex.sets) return <td key={n} />;
                        const set = sets.find((s) => s.n === n);
                        const label = `${ex.name} set ${n}`;
                        return (
                          <td key={n}>
                            {first && !mixed
                              ? <RepsCell label={label} session={session} index={index} id={x} n={n} set={set} near={first} />
                              : <button className="cell" aria-label={set ? `Edit ${label}, ${set.weightKg} kg, ${set.reps} reps` : `Add ${label}`}
                                  onClick={() => setEditing({ exerciseId: x, n })}>{set ? `${set.weightKg || 'Body'} × ${set.reps}` : '+'}</button>}
                          </td>
                        );
                      })}
                      <td className="near">{first && nextTimeText(stateAfter(history, session, x, today))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="quiet small">Type in a box to correct it, or empty it to delete the set. Targets, XP and level follow.</p>
        </>
      )}
      {details && <EditDetails session={session} onClose={() => setDetails(false)} />}
      {editing && <EditSet session={session} {...editing} set={index.get(session, editing.exerciseId).find((s) => s.n === editing.n)}
        near={index.get(session, editing.exerciseId)[0]} onClose={() => setEditing(null)} />}
    </section>
  );
}

/** One weight for the whole row. A row with different weights shows each one beside its reps. */
function WeightCell({ session, index, id, sets, mixed }: {
  session: Session; index: SetIndex; id: ExerciseId; sets: LoggedSet[]; mixed: boolean;
}) {
  const { plateKg } = useApp().settings;
  const ex = index.def(session, id);
  const { choices, at } = choicesFor(ex, plateKg, { kg: sets[0]!.weightKg, variant: sets[0]!.variant });
  if (choices.length < 2) return <>{choiceText(ex, choices[at]!)}</>;
  return (
    <select className="cell" aria-label={`${ex.name} ${ex.ladder === 'variant' ? 'version' : 'weight'}`} value={mixed ? -1 : at}
      onChange={(e) => {
        const choice = choices[Number(e.target.value)]!;
        store.edit(`${ex.name} changed`, sets.map((s) => ({ put: 'set', value: pastSet(session, ex, s.n, choice, s.reps, s) })));
      }}>
      {mixed && <option value={-1} disabled>Mixed</option>}
      {choices.map((c, i) => <option key={i} value={i}>{choiceText(ex, c)}</option>)}
    </select>
  );
}

/** Saves on Enter or on leaving the box. Escape, or anything that isn't a number, puts it back. */
function RepsCell({ label, session, index, id, n, set, near }: {
  label: string; session: Session; index: SetIndex; id: ExerciseId; n: number; set?: LoggedSet; near: LoggedSet;
}) {
  const saved = set ? String(set.reps) : '';
  /** null unless something is being typed, so an undo or a change from another device shows at once. */
  const [typed, setTyped] = useState<string | null>(null);
  const text = typed ?? saved;
  const save = () => {
    const reps = readReps(text);
    setTyped(null);
    if (reps === undefined || reps === (set?.reps ?? null)) return;
    if (reps === null) store.edit('Set deleted', [{ remove: 'set', id: setId(set!) }]);
    else {
      const value = pastSet(session, index.def(session, id), n, { kg: near.weightKg, variant: near.variant }, reps, set);
      store.edit(set ? 'Set changed' : 'Set added', [{ put: 'set', value }]);
    }
  };
  const press = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') save();
    else if (e.key === 'Escape') setTyped(null);
  };
  return (
    <input className="cell" inputMode="numeric" autoComplete="off" maxLength={2} aria-label={`${label}, reps`} placeholder="+"
      value={text} data-clean={text === saved} onChange={(e) => setTyped(e.target.value)} onFocus={(e) => e.target.select()}
      onBlur={save} onKeyDown={press} />
  );
}
