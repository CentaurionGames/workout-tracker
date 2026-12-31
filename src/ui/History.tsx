import { useMemo, useState } from 'react';
import { go, useToday, useWide } from '../app/hooks';
import { historyOf, store, useApp, useExercise } from '../app/store';
import type { Exercise, ExerciseId, Variant } from '../config/exercises';
import { catalogOf, shortName, workoutName } from '../config/plan';
import { setId, type LoggedSet, type Session } from '../data/types';
import { hasCsv, toCsv } from '../data/backup';
import { xpBySession } from '../game/xp';
import { longDate, monthName, VARIANT_CUE, weekdayName, weightText } from '../logic/describe';
import { ladderFor } from '../logic/ladder';
import { exercisesDone, indexOf, inOrder } from '../logic/sessions';
import { Icon, Sheet } from './bits';
import { saveFile } from './DataPanel';

const PAGE = 40;

/** Past sessions, newest first, with the filters for them. Shared by the phone list and the table. */
export function useSessionList() {
  const app = useApp();
  const { plan } = app.settings;
  const [workout, setWorkout] = useState('');
  const [exercise, setExercise] = useState<ExerciseId | ''>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [count, setCount] = useState(PAGE);
  const wide = useWide();
  const [filtering, setFiltering] = useState(false);
  const index = useMemo(() => indexOf(historyOf(app)), [app]);
  const xp = useMemo(() => new Map(xpBySession(historyOf(app)).map((x) => [x.sessionId, x.total])), [app]);

  const past = inOrder(app.sessions).filter((s) => s.status !== 'active').reverse();
  const found = past.filter((s) =>
    (!workout || (s.status !== 'rest' && s.workout === workout)) && (!exercise || index.get(s, exercise).length > 0)
    && (!from || s.localDate >= from) && (!to || s.localDate <= to));
  // Workouts in the plan, plus any removed ones that still have sessions.
  const names = new Map([...plan.workouts.map((w) => w.id), ...past.filter((s) => s.status !== 'rest').map((s) => s.workout)]
    .map((w) => [w, workoutName(w, plan, past.find((s) => s.workout === w)?.workoutName)]));
  const filtered = Boolean(workout || exercise || from || to);

  const filters = (
    <>
      {(wide || filtering || filtered) && <div className="filters">
        <label>Workout<select value={workout} onChange={(e) => setWorkout(e.target.value)}>
          <option value="">All</option>
          {[...names].map(([id, name]) => <option key={id} value={id}>{shortName(name)}</option>)}</select></label>
        <label>Exercise<select value={exercise} onChange={(e) => setExercise(e.target.value as ExerciseId | '')}>
          <option value="">All</option>
          {Object.values(catalogOf(plan)).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
        <label>From<input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>To<input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label>
      </div>}
      <div className="row small found">
        <span className="quiet" role="status">{found.length} {found.length === 1 ? 'session' : 'sessions'}</span>
        {filtered && <button className="text-link small" onClick={() => { setWorkout(''); setExercise(''); setFrom(''); setTo(''); }}>Clear filters</button>}
        {!wide && !filtered && <button className="chip" aria-expanded={filtering} onClick={() => setFiltering(!filtering)}>{filtering ? 'Hide filters' : 'Filter'}</button>}
      </div>
    </>
  );
  const older = found.length > count && <button className="btn" onClick={() => setCount(count + PAGE)}>Show older</button>;
  return { past, found, shown: found.slice(0, count), index, xp, exercise, filters, older };
}

export function History() {
  const app = useApp();
  const { plan } = app.settings;
  const today = useToday();
  const exerciseOf = useExercise();
  const { past, shown, index, xp, exercise, filters, older } = useSessionList();
  return (
    <main className="page">
      <header className="row">
        <div className="row gap12"><a className="icon-btn" href="#/progress" aria-label="Back to Progress"><Icon name="back" /></a><h1>History</h1></div>
        <button className="chip" disabled={!hasCsv(app)} aria-label="Export spreadsheet" onClick={() => void saveFile(`workouts-${today}.csv`, toCsv(app), 'text/csv')}>Export</button>
      </header>
      {app.boxing.length > 0 && <p className="quiet small">Your lifting sessions. Rounds on the bag are on the <a href="#/boxing">Boxing page</a>.</p>}
      {past.length === 0 ? <p className="quiet">Every workout you finish will be listed here.</p> : (
        <>
          {filters}
          <ul className="rows">
            {shown.map((s, i) => {
              const month = monthName(s.localDate);
              const sets = exercise ? index.get(s, exercise) : [];
              const total = exercisesDone(s).reduce((n, id) => n + index.get(s, id).length, 0);
              return (
                <li key={s.id}>
                  {(i === 0 || monthName(shown[i - 1]!.localDate) !== month) && <h2 className="month">{month}</h2>}
                  <a href={`#/session/${s.id}`} className="session-row">
                    <span className="soft">{weekdayName(s.localDate).slice(0, 3)} {Number(s.localDate.slice(8))}</span>
                    <span><strong>{s.status === 'rest' ? 'Rest day' : workoutName(s.workout, plan, s.workoutName)}</strong>
                      <span className="quiet small">{exercise ? `${weightText(exerciseOf(exercise), sets[0]!.weightKg)}: ${sets.map((x) => x.reps).join(', ')}`
                        : s.status === 'rest' ? 'For pain' : `${total} sets${s.status === 'ended' ? ', ended early' : ''}`}</span></span>
                    <span className="quiet small">{xp.get(s.id) ? `${xp.get(s.id)} XP` : ''}</span>
                    <Icon name="next" size={20} />
                  </a>
                </li>
              );
            })}
          </ul>
          {older}
        </>
      )}
    </main>
  );
}

export function SessionDetail({ id }: { id: string }) {
  const app = useApp();
  const [editing, setEditing] = useState<{ exerciseId: ExerciseId; n: number } | null>(null);
  const [details, setDetails] = useState(false);
  const session = app.sessions.find((s) => s.id === id);
  const index = useMemo(() => indexOf(historyOf(app)), [app]);
  const xp = useMemo(() => xpBySession(historyOf(app)).find((x) => x.sessionId === id), [app, id]);
  const back = <button className="icon-btn" aria-label="Back" onClick={() => (history.length > 1 ? history.back() : go('history'))}><Icon name="back" /></button>;
  if (!session || session.status === 'active') {
    return <main className="page"><header className="row">{back}</header><h1>Session not found</h1><p className="quiet">It may have been deleted.</p></main>;
  }
  const rest = session.status === 'rest';
  const pain = (v: number | null | undefined) => (v == null ? '–' : v);
  return (
    <main className="page">
      <header className="row">{back}<button className="chip" onClick={() => setDetails(true)}>Edit details</button></header>
      <div>
        <h1>{rest ? 'Rest day' : workoutName(session.workout, app.settings.plan, session.workoutName)}</h1>
        <p className="quiet sub">{longDate(session.localDate)} {session.localDate.slice(0, 4)}
          {session.status === 'ended' && ', ended early'}{xp && `. ${xp.total} XP`}</p>
      </div>
      <div className="tiles">
        <div className="panel"><strong>{pain(session.painBefore)}</strong><span>pain before</span></div>
        {!rest && <div className="panel"><strong>{pain(session.painAfter)}</strong><span>pain after</span></div>}
        {!rest && <div className="panel"><strong>{pain(session.painNextMorning)}</strong><span>next morning</span></div>}
      </div>
      {!rest && (
        <section className="panel stack">
          {exercisesDone(session).map((x) => {
            const ex = index.def(session, x);
            const sets = index.get(session, x);
            const skip = session.skipped.find((s) => s.exerciseId === x);
            const same = sets.every((s) => s.weightKg === sets[0]!.weightKg);
            return (
              <div key={x}>
                <div className="row baseline"><a className="plain tall" href={`#/exercise/${x}`}><strong>{ex.name}</strong></a>
                  <span className="soft small">{sets.length === 0 ? (skip?.reason === 'pain' ? 'Off for pain' : skip ? 'Skipped' : 'Not done')
                    : same ? weightText(ex, sets[0]!.weightKg) : 'Mixed weights'}</span></div>
                <div className="pills edit">
                  {Array.from({ length: ex.sets }, (_, i) => {
                    const s = sets.find((y) => y.n === i + 1);
                    return (
                      <button key={i} className={`pill${s ? ' done' : ''}`} onClick={() => setEditing({ exerciseId: x, n: i + 1 })}
                        aria-label={s ? `Edit ${ex.name} set ${i + 1}, ${s.weightKg} kg, ${s.reps} reps` : `Add ${ex.name} set ${i + 1}`}>
                        {s ? (same ? s.reps : `${s.weightKg} × ${s.reps}`) : '+'}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <p className="quiet small">Tap a set to change it. Targets, XP and level are worked out again from what you change.</p>
        </section>
      )}
      <button className="btn" onClick={() => { store.edit(rest ? 'Rest day deleted' : 'Session deleted', store.sessionRemoval(id)); go('history', true); }}>
        Delete {rest ? 'rest day' : 'session'}</button>
      {editing && <EditSet session={session} {...editing} set={index.get(session, editing.exerciseId).find((s) => s.n === editing.n)}
        near={index.get(session, editing.exerciseId)[0]} onClose={() => setEditing(null)} />}
      {details && <EditDetails session={session} onClose={() => setDetails(false)} />}
    </main>
  );
}

export interface Choice { kg: number; variant: Variant }

/** Every weight or version an exercise can be logged at, including the one already there. */
export function choicesFor(ex: Exercise, plateKg: readonly number[], was: Choice): { choices: Choice[]; at: number } {
  const choices: Choice[] = ladderFor(ex, plateKg).map(({ kg, variant }) => ({ kg, variant }));
  const find = () => choices.findIndex((r) => r.kg === was.kg && r.variant === was.variant);
  if (find() < 0) choices.unshift(was);
  return { choices, at: find() };
}
export const choiceText = (ex: Exercise, { kg, variant }: Choice): string =>
  ex.ladder === 'variant' ? (variant === 'standard' ? 'Usual' : 'Harder') : weightText(ex, kg) + (variant === 'standard' ? '' : ', slow lower');

/** A set added to, or changed in, a past session. */
export const pastSet = (session: Session, ex: Exercise, n: number, { kg, variant }: Choice, reps: number, set?: LoggedSet): LoggedSet => ({
  sessionId: session.id, exerciseId: ex.id, n, targetReps: ex.lo, suggestedKg: kg, loggedAt: session.startedAt,
  ...set, weightKg: kg, variant, reps, localDate: session.localDate, updatedAt: Date.now(),
});

export function EditSet({ session, exerciseId, n, set, near, onClose }: {
  session: Session; exerciseId: ExerciseId; n: number; set?: LoggedSet; near?: LoggedSet; onClose: () => void;
}) {
  const app = useApp();
  const { settings } = app;
  const ex = indexOf(historyOf(app)).def(session, exerciseId);
  const from = set ?? near;
  const { choices, at } = choicesFor(ex, settings.plateKg, { kg: from?.weightKg ?? ex.startKg, variant: from?.variant ?? 'standard' });
  const [choice, setChoice] = useState(at);
  const [reps, setReps] = useState(from?.reps ?? ex.lo);
  const { variant } = choices[choice]!;
  const save = () => {
    store.edit(set ? 'Set changed' : 'Set added', [{ put: 'set', value: pastSet(session, ex, n, choices[choice]!, reps, set) }]);
    onClose();
  };
  return (
    <Sheet title={`${ex.name}, set ${n}`} onClose={onClose}>
      {choices.length > 1 && (
        <label className="row setting"><span>{ex.ladder === 'variant' ? 'Version' : 'Weight'}</span>
          <select value={choice} onChange={(e) => setChoice(Number(e.target.value))}>
            {choices.map((c, i) => <option key={i} value={i}>{choiceText(ex, c)}</option>)}
          </select></label>
      )}
      {variant !== 'standard' && <p className="quiet">{VARIANT_CUE[variant]}</p>}
      <div className="row">
        <button className="round" aria-label="One rep fewer" onClick={() => setReps(Math.max(0, reps - 1))}><Icon name="minus" size={26} /></button>
        <div className="reps"><span className="rolling" key={reps}>{reps}</span><span className="quiet">{ex.sides === 2 ? 'reps each side' : 'reps'}</span></div>
        <button className="round" aria-label="One rep more" onClick={() => setReps(Math.min(99, reps + 1))}><Icon name="plus" size={26} /></button>
      </div>
      <button className="btn primary" onClick={save}>{set ? 'Save set' : 'Add set'}</button>
      {set && <button className="text-link" onClick={() => { store.edit('Set deleted', [{ remove: 'set', id: setId(set) }]); onClose(); }}>Delete set</button>}
    </Sheet>
  );
}

export function EditDetails({ session, onClose }: { session: Session; onClose: () => void }) {
  const { sets } = useApp();
  const today = useToday();
  const [date, setDate] = useState(session.localDate);
  const [pain, setPain] = useState({
    painBefore: session.painBefore, painAfter: session.painAfter, painNextMorning: session.painNextMorning,
  });
  const score = (key: keyof typeof pain, label: string) => (
    <label className="row setting"><span>{label}</span>
      <select value={pain[key] ?? ''} onChange={(e) => setPain({ ...pain, [key]: e.target.value === '' ? null : Number(e.target.value) })}>
        <option value="">No score</option>
        {Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i}</option>)}
      </select></label>
  );
  const save = () => {
    // Keeps the time of day, so sessions stay in the right order.
    const shift = Date.parse(`${date}T00:00:00Z`) - Date.parse(`${session.localDate}T00:00:00Z`);
    const scores = Object.fromEntries(Object.entries(pain).filter(([, v]) => v !== undefined));
    store.edit('Session changed', [
      { put: 'session', value: { ...session, ...scores, localDate: date, startedAt: session.startedAt + shift,
        finishedAt: session.finishedAt === null ? null : session.finishedAt + shift } },
      ...(shift === 0 ? [] : sets.filter((s) => s.sessionId === session.id)
        .map((s) => ({ put: 'set' as const, value: { ...s, localDate: date, updatedAt: Date.now() } }))),
    ]);
    onClose();
  };
  return (
    <Sheet title="Edit details" onClose={onClose}>
      <label className="row setting"><span>Date</span>
        <input className="field" type="date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} /></label>
      {score('painBefore', 'Pain before')}
      {session.status !== 'rest' && score('painAfter', 'Pain after')}
      {session.status !== 'rest' && score('painNextMorning', 'Pain next morning')}
      <button className="btn primary" disabled={date > today} onClick={save}>Save</button>
    </Sheet>
  );
}
