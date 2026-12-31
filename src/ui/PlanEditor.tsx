import { useState, type ReactNode } from 'react';
import { go } from '../app/hooks';
import { store, useApp, useExercise } from '../app/store';
import { LEG_ATTACHMENT, MUSCLES, RETIRED, type Exercise, type ExerciseId, type LadderKind, type Muscle } from '../config/exercises';
import { catalogOf, MIN_DAYS, splitPlan, threeDayPlan, usesSplitPlan, usesThreeDayPlan, type Plan, type PlannedWorkout } from '../config/plan';
import { DIAL_KG } from '../config/weights';
import {
  addExercise, addWorkout, deleteCustom, isUsable, moveExercise, moveWorkout, originalPlan, removeExercise,
  removeWorkout, renameWorkout, saveCustom, tweakExercise, youtubeId,
} from '../logic/editPlan';
import { minutesFor } from '../logic/describe';
import { Icon, Sheet } from './bits';
import { Mover } from './Mover';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const newId = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
const capital = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const repRange = (ex: Pick<Exercise, 'lo' | 'hi'>) => (ex.lo === ex.hi ? `${ex.lo}` : `${ex.lo}–${ex.hi}`);

/** Every change is saved straight away and can be undone. */
function useSavePlan(): (text: string, plan: Plan) => boolean {
  const { settings } = useApp();
  return (text, plan) => {
    if (!isUsable(plan)) return false;
    store.edit(text, [{ put: 'settings', value: { ...settings, plan } }]);
    return true;
  };
}

export function PlanEditor({ workoutId }: { workoutId: string }) {
  const { settings: { plan }, sessions } = useApp();
  const workout = plan.workouts.find((w) => w.id === workoutId);
  if (sessions.some((s) => s.status === 'active')) {
    return (
      <Page title="Edit workouts" back="settings">
        <p className="quiet">You have a workout under way. Finish it first, then come back to change your plan.</p>
        <a className="btn" href="#/workout">Continue workout</a>
      </Page>
    );
  }
  return workout ? <EditWorkout key={workout.id} workout={workout} /> : <Overview />;
}

const Page = ({ title, back, children }: { title: string; back: string; children: ReactNode }) => (
  <main className="page">
    <header className="row gap12 start">
      <a className="icon-btn" href={`#/${back}`} aria-label="Back"><Icon name="back" /></a>
      <h1 className="fit">{title}</h1>
    </header>
    {children}
  </main>
);

const Movers = ({ name, first, last, onMove }: { name: string; first: boolean; last: boolean; onMove: (by: number) => void }) => (
  <>
    <button className="icon-btn" aria-label={`Move ${name} up`} disabled={first} onClick={() => onMove(-1)}><Icon name="up" /></button>
    <button className="icon-btn" aria-label={`Move ${name} down`} disabled={last} onClick={() => onMove(1)}><Icon name="down" /></button>
  </>
);

function Overview() {
  const { plan } = useApp().settings;
  const exercise = useExercise();
  const save = useSavePlan();
  const toggleDay = (d: number) => {
    const days = plan.days.includes(d) ? plan.days.filter((x) => x !== d) : [...plan.days, d].sort();
    if (days.length >= MIN_DAYS) save('Training days changed', { ...plan, days });
  };
  return (
    <Page title="Edit workouts" back="settings">
      <section className="stack gap10">
        <p className="quiet">Workouts go round in this order, whichever day you train. Sessions you've already done never change.</p>
        <ul className="list panel">
          {plan.workouts.map((w, i) => (
            <li key={w.id}>
              <a className="list-main" href={`#/plan/${w.id}`}>
                <strong>{w.name}</strong>
                <span className="quiet">{w.exercises.length === 0 ? 'Empty, so it is left out'
                  : `${w.exercises.length} ${w.exercises.length === 1 ? 'exercise' : 'exercises'}, about ${minutesFor(w.exercises.map(exercise))} min`}</span>
              </a>
              <Movers name={w.name} first={i === 0} last={i === plan.workouts.length - 1}
                onMove={(by) => save('Order changed', moveWorkout(plan, w.id, by))} />
              <Icon name="next" />
            </li>
          ))}
        </ul>
        <button className="btn" onClick={() => { const id = `w-${newId()}`; save('Workout added', addWorkout(plan, id)); go(`plan/${id}`); }}>Add a workout</button>
      </section>

      <section className="panel stack">
        <div><h2>Training days</h2><p className="quiet">At least {MIN_DAYS}, as that is what keeps your weekly streak going.</p></div>
        <div className="week">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => {
            const on = plan.days.includes(d);
            return (
              <button key={d} className={`day pick${on ? ' done' : ''}`} aria-pressed={on} aria-label={DAYS[d]}
                disabled={on && plan.days.length <= MIN_DAYS} onClick={() => toggleDay(d)}>{DAYS[d]![0]}</button>
            );
          })}
        </div>
      </section>
      {!usesSplitPlan(plan) && (
        <section className="panel stack">
          <div>
            <h2>Even split</h2>
            <p className="quiet">Chest &amp; Shoulders, Back &amp; Legs and Upper Body, in turn, each about 40 to 45 minutes. Over three sessions, chest, back, shoulders, arms and core come up twice and legs once.</p>
            <p className="quiet small">Replaces your workouts. Your training days, your own exercises and past sessions stay as they are.</p>
          </div>
          <button className="btn" onClick={() => save('Even split set up', splitPlan(plan))}>Use the even split</button>
        </section>
      )}
      {!usesThreeDayPlan(plan) && (
        <section className="panel stack">
          <div>
            <h2>Three-day plan</h2>
            <p className="quiet">Upper Strength, Shoulders &amp; Core and Leg Day, in turn. Heavy leg work comes round once a week, and chest, back and arms are in every workout. Triceps come up twice a week: standing kickbacks one day, close-grip press another. On a sore day, leg work can be swapped for something seated.</p>
            <p className="quiet small">Replaces your workouts. Your training days, your own exercises and past sessions stay as they are.</p>
          </div>
          <button className="btn" onClick={() => save('Three-day plan set up', threeDayPlan(plan))}>Use the three-day plan</button>
        </section>
      )}
      <button className="text-link" onClick={() => save('Original plan is back', originalPlan(plan))}>Go back to the original plan</button>
    </Page>
  );
}

function EditWorkout({ workout }: { workout: PlannedWorkout }) {
  const { plan } = useApp().settings;
  const exercise = useExercise();
  const save = useSavePlan();
  const [name, setName] = useState(workout.name);
  const [sheet, setSheet] = useState<{ edit: Exercise; isNew?: boolean } | 'add' | null>(null);
  const without = removeWorkout(plan, workout.id);
  const { exercises } = workout;

  const saveName = () => {
    const next = name.trim();
    if (next && next !== workout.name) save('Workout renamed', renameWorkout(plan, workout.id, next));
    else setName(workout.name);
  };
  return (
    <Page title={workout.name} back="plan">
      <label className="stack gap8 setting"><span>Name</span>
        <input className="field" type="text" maxLength={24} value={name} onChange={(e) => setName(e.target.value)}
          onBlur={saveName} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} /></label>
      {exercises.length === 0 ? <p className="quiet">Add at least one exercise and this workout joins the order.</p> : (
        <section className="stack gap10">
          <p className="quiet">About {minutesFor(exercises.map(exercise))} minutes, warm-up included. Tap an exercise to change or remove it.</p>
          <ul className="list panel">
            {exercises.map((id, i) => {
              const ex = exercise(id);
              return (
                <li key={id}>
                  <i className="thumb"><Mover id={id} /></i>
                  <button className="list-main" onClick={() => setSheet({ edit: ex })}>
                    <strong>{ex.name}</strong><span className="quiet">{ex.sets} × {repRange(ex)}{ex.sides === 2 && ' each side'}</span>
                  </button>
                  <Movers name={ex.name} first={i === 0} last={i === exercises.length - 1}
                    onMove={(by) => save('Order changed', moveExercise(plan, workout.id, id, by))} />
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <button className="btn" onClick={() => setSheet('add')}>Add an exercise</button>
      {isUsable(without)
        ? <button className="text-link" onClick={() => { save('Workout removed', without); go('plan', true); }}>Remove this workout</button>
        : <p className="quiet small">This is your only workout, so it can't be removed.</p>}

      {sheet === 'add' && (
        <AddSheet workout={workout} onClose={() => setSheet(null)}
          onPick={(id) => { save(`${exercise(id).name} added`, addExercise(plan, workout.id, id)); setSheet(null); }}
          onNew={() => setSheet({ edit: BLANK, isNew: true })} />
      )}
      {sheet && sheet !== 'add' && (
        <ExerciseSheet key={sheet.edit.id} ex={sheet.edit} isNew={sheet.isNew ?? false} workout={workout} onClose={() => setSheet(null)} />
      )}
    </Page>
  );
}

function AddSheet({ workout, onPick, onNew, onClose }: {
  workout: PlannedWorkout; onPick: (id: ExerciseId) => void; onNew: () => void; onClose: () => void;
}) {
  const { plan } = useApp().settings;
  // The leg attachment has its own safety checks, so it can only be switched on in Settings.
  const free = Object.values(catalogOf(plan)).filter((ex) => ![...workout.exercises, ...LEG_ATTACHMENT, ...RETIRED].includes(ex.id));
  return (
    <Sheet title="Add an exercise" onClose={onClose}>
      <button className="btn" onClick={onNew}>Make your own</button>
      {MUSCLES.map((m) => {
        const here = free.filter((ex) => ex.muscle === m);
        return here.length > 0 && (
          <section key={m}>
            <h2 className="month">{capital(m)}</h2>
            <ul className="list">
              {here.map((ex) => (
                <li key={ex.id}>
                  <button className="list-main" onClick={() => onPick(ex.id)}>
                    <strong>{ex.name}</strong><span className="quiet">{ex.sets} × {repRange(ex)}{ex.sides === 2 && ' each side'}</span>
                  </button>
                  <Icon name="plus" />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <p className="quiet small">Leg extensions and leg curls have their own switch in Settings.</p>
    </Sheet>
  );
}

const BLANK: Exercise = {
  id: '', name: '', sets: 3, lo: 8, hi: 12, startKg: 5, restSeconds: 60, ladder: 'dial', implements: 2, sides: 1,
  muscle: 'chest', leg: false, footLoad: false, cues: [],
};

const KINDS: [LadderKind, string][] = [
  ['dial', 'Dumbbells'], ['variant', 'Bodyweight'], ['bodyweight-dial', 'Bodyweight, then a dumbbell'], ['fixed', 'Same weight every time'],
];

const numbers = (from: number, to: number, step = 1) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

function Pick<T extends string | number>({ label, value, options, text = String, onChange, disabled }: {
  label: string; value: T; options: readonly T[]; text?: (v: T) => string; onChange: (v: T) => void; disabled?: boolean;
}) {
  return (
    <label className="row setting"><span>{label}</span>
      <select value={options.indexOf(value)} disabled={disabled} onChange={(e) => onChange(options[Number(e.target.value)]!)}>
        {options.map((o, i) => <option key={i} value={i}>{text(o)}</option>)}
      </select></label>
  );
}

const withValue = (options: number[], v: number) => [...new Set([...options, v])].sort((a, b) => a - b);

function ExerciseSheet({ ex, isNew, workout, onClose }: { ex: Exercise; isNew: boolean; workout: PlannedWorkout; onClose: () => void }) {
  const app = useApp();
  const { plan } = app.settings;
  const save = useSavePlan();
  const [draft, setDraft] = useState(ex);
  const [notes, setNotes] = useState((ex.cues ?? []).join('\n'));
  const [video, setVideo] = useState(ex.videoId ? `https://youtu.be/${ex.videoId}` : '');
  const [ball, setBall] = useState(String(ex.startKg));
  const set = (patch: Partial<Exercise>) => setDraft({ ...draft, ...patch });

  const own = isNew || plan.custom.some((c) => c.id === ex.id);
  const logged = app.sets.some((s) => s.exerciseId === ex.id);
  const fixed = draft.ladder === 'fixed';
  const others = plan.workouts.filter((w) => w.id !== workout.id && w.exercises.includes(ex.id));
  const without = removeExercise(plan, workout.id, ex.id);
  const taken = Object.values(catalogOf(plan)).some((c) => c.id !== ex.id && c.name.toLowerCase() === draft.name.trim().toLowerCase());
  const videoId = video.trim() ? youtubeId(video) : undefined;
  const ballKg = Number(ball.replace(',', '.'));
  const badBall = own && fixed && !(ball.trim() !== '' && ballKg >= 0 && ballKg <= 100);
  const problem = own && !draft.name.trim() ? 'Give it a name first.'
    : own && taken ? 'You already have an exercise with that name.'
    : badBall ? 'The weight should be a number from 0 to 100.'
    : videoId === null ? "That doesn't look like a YouTube link." : null;

  const submit = () => {
    if (problem) return;
    const { sets, lo, restSeconds } = draft;
    const hi = fixed ? lo : draft.hi;
    if (!own) {
      save(`${ex.name} changed`, tweakExercise(plan, ex.id, { sets, lo, hi, restSeconds, ...(logged ? {} : { startKg: draft.startKg }) }));
    } else {
      const { videoId: _, ...rest } = draft;
      const saved: Exercise = {
        ...rest, id: isNew ? `own-${newId()}` : ex.id, name: draft.name.trim(), hi,
        startKg: fixed ? ballKg : draft.startKg, leg: draft.muscle === 'legs',
        cues: notes.split('\n').map((c) => c.trim()).filter(Boolean).slice(0, 12).map((c) => c.slice(0, 300)),
        ...(videoId ? { videoId } : {}),
      };
      const next = saveCustom(plan, saved);
      save(isNew ? `${saved.name} added` : `${saved.name} changed`, isNew ? addExercise(next, workout.id, saved.id) : next);
    }
    onClose();
  };
  const setKind = (ladder: LadderKind) => set({
    ladder, startKg: ladder === 'dial' ? 5 : 0, implements: ladder === 'dial' ? draft.implements : 1, hi: Math.max(draft.hi, draft.lo),
  });

  return (
    <Sheet title={isNew ? 'Your own exercise' : ex.name} onClose={onClose}>
      {own && (
        <>
          <label className="stack gap8 setting"><span>Name</span>
            <input className="field" type="text" maxLength={40} value={draft.name} onChange={(e) => set({ name: e.target.value })} /></label>
          <Pick label="Main area" value={draft.muscle} options={MUSCLES} text={capital} disabled={logged} onChange={(muscle: Muscle) => set({ muscle })} />
          <Pick label="Weight type" value={draft.ladder} options={KINDS.map(([k]) => k)} text={(k) => KINDS.find(([x]) => x === k)![1]}
            disabled={logged} onChange={setKind} />
          {draft.ladder === 'dial' && (
            <Pick label="Dumbbells used" value={draft.implements} options={[2, 1]} text={(n) => (n === 2 ? 'Two' : 'One')}
              disabled={logged} onChange={(n) => set({ implements: n })} />
          )}
          <label className="row setting"><span>Done one side at a time</span>
            <input type="checkbox" className="switch" checked={draft.sides === 2} disabled={logged} onChange={(e) => set({ sides: e.target.checked ? 2 : 1 })} /></label>
          <label className="row setting"><span>Puts weight through your feet or ankles</span>
            <input type="checkbox" className="switch" checked={draft.footLoad} onChange={(e) => set({ footLoad: e.target.checked })} /></label>
          <p className="quiet small">Leg exercises, and any that load your feet, are switched off on sore days.</p>
        </>
      )}

      <Pick label="Sets" value={draft.sets} options={withValue(numbers(1, 6), draft.sets)} onChange={(sets) => set({ sets })} />
      {fixed ? <Pick label="Reps" value={draft.lo} options={numbers(1, 30)} onChange={(lo) => set({ lo, hi: lo })} /> : (
        <>
          <Pick label="Lowest reps" value={draft.lo} options={numbers(1, 30)} onChange={(lo) => set({ lo, hi: Math.max(lo, draft.hi) })} />
          <Pick label="Highest reps" value={draft.hi} options={numbers(draft.lo, 30)} onChange={(hi) => set({ hi })} />
        </>
      )}
      <Pick label="Rest" value={draft.restSeconds} options={withValue(numbers(30, 180, 15), draft.restSeconds)} text={(s) => `${s} s`}
        onChange={(restSeconds) => set({ restSeconds })} />
      {draft.ladder === 'dial' && !logged && (
        <Pick label="Starting weight" value={draft.startKg} options={withValue([...DIAL_KG], draft.startKg)} text={(kg) => `${kg} kg`} onChange={(startKg) => set({ startKg })} />
      )}
      {own && fixed && (
        <label className="row setting"><span>Weight in kg, or 0 for none</span>
          <input className="field short" type="text" inputMode="decimal" value={ball} disabled={logged} onChange={(e) => setBall(e.target.value)} /></label>
      )}

      {own && (
        <>
          <label className="stack gap8 setting"><span>Notes for How to, one per line</span>
            <textarea className="field" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
          <label className="stack gap8 setting"><span>YouTube link, if you have one</span>
            <input className="field" type="url" inputMode="url" value={video} onChange={(e) => setVideo(e.target.value)} /></label>
        </>
      )}
      {logged && (
        <p className="quiet small">
          These start from your next session. Past sessions keep the sets and reps they had.
          {ex.ladder !== 'fixed' && ' To change the weight, use Change next time on its Progress page.'}
        </p>
      )}
      {others.length > 0 && <p className="quiet small">It's also in {others.map((w) => w.name).join(' and ')}, and will change there too.</p>}
      {problem && (draft.name.trim() || !isNew) && <p className="problem" role="alert">{problem}</p>}
      <button className="btn primary" disabled={problem !== null} onClick={submit}>{isNew ? 'Add exercise' : 'Save'}</button>
      {!isNew && (isUsable(without)
        ? <button className="text-link" onClick={() => { save(`${ex.name} removed`, without); onClose(); }}>Remove from {workout.name}</button>
        : <p className="quiet small">It's your only exercise, so add another before removing it.</p>)}
      {!isNew && own && !logged && isUsable(deleteCustom(plan, ex.id)) && (
        <button className="text-link" onClick={() => { save(`${ex.name} deleted`, deleteCustom(plan, ex.id)); onClose(); }}>Delete it completely</button>
      )}
    </Sheet>
  );
}
