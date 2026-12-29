import { useEffect, useMemo, useRef, useState } from 'react';
import { go, useSecondsLeft, useToday, useWakeLock } from '../app/hooks';
import { journeyOf, useRewards } from '../app/rewards';
import { playClick, playRestOver, prepareSound } from '../app/sound';
import { activeSession, isElsewhere } from '../app/device';
import { historyOf, store, useApp, useExercise } from '../app/store';
import { swapOptions, type ExerciseId, type Variant } from '../config/exercises';
import { finishOf } from '../config/finishes';
import { workoutName } from '../config/plan';
import { BossArt } from '../game/art';
import { kgLifted } from '../game/journey';
import { RECITAL } from '../game/secrets';
import { occasion } from '../game/show';
import { setId, type LoggedSet, type Session } from '../data/types';
import { setupOf } from '../config/howto';
import { gearText, reasonText, unitText, VARIANT_CUE, warmUpKg, weightText } from '../logic/describe';
import { ladderFor } from '../logic/ladder';
import { exerciseState } from '../logic/progression';
import { indexOf, type SetIndex } from '../logic/sessions';
import { nextExercise, nextSet, workoutOrder } from '../logic/workout';
import { Icon, Rolling, Sheet, SwapSheet } from './bits';
import { Dial } from './Dial';
import { EndPanel } from './EndPanel';
import { ARM_CIRCLES } from '../config/howto';
import { HowToSheet, MoveSheet } from './HowTo';
import { Drill, hasMove, Mover } from './Mover';
import { PainHelp } from './PainHelp';
import { Rival } from './Rival';

const UNDO_MS = 7000;

export function Workout() {
  const { sessions } = useApp();
  const active = activeSession(sessions);
  // Continued on another device, so leave it to that one.
  const session = active && !isElsewhere(active) ? active : undefined;
  useEffect(() => { if (!session) go('', true); }, [session]);
  return session ? <ActiveWorkout session={session} /> : null;
}

interface Numbers { kg: number; variant: Variant; reps: number }

function ActiveWorkout({ session }: { session: Session }) {
  const app = useApp();
  const today = useToday();
  const [sheet, setSheet] = useState<'how' | 'list' | 'end' | null>(null);
  const [chosen, setChosen] = useState<(Numbers & { key: string }) | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [undo, setUndo] = useState<LoggedSet | null>(null);
  const [lifetime, setLifetime] = useState(false);
  const { shown } = useRewards();
  useWakeLock();
  useEffect(() => {
    if (!lifetime) return;
    const t = setTimeout(() => setLifetime(false), 5000);
    return () => clearTimeout(t);
  }, [lifetime]);

  const index = useMemo(() => indexOf(historyOf(app)), [app]);
  const live = session.live!;
  const order = workoutOrder(session);
  const id = live.current;
  const left = useSecondsLeft(live.restEndsAt);

  // The sound plays only if the rest ran out while the app was on screen.
  const wasResting = useRef(false);
  useEffect(() => {
    if (left > 0) wasResting.current = true;
    else if (wasResting.current) {
      wasResting.current = false;
      if (app.settings.restSound && live.restEndsAt && Date.now() - live.restEndsAt < 1500) playRestOver();
    }
  }, [left, live.restEndsAt, app.settings.restSound]);

  // Offered for the whole rest, and a few seconds after it.
  const isResting = left > 0;
  useEffect(() => {
    if (!undo || isResting) return;
    const t = setTimeout(() => setUndo(null), UNDO_MS);
    return () => clearTimeout(t);
  }, [undo, isResting]);
  useEffect(() => { window.scrollTo(0, 0); }, [live.warmedUp]);

  const state = useMemo(
    () => (id ? exerciseState(historyOf(app), id, today) : null), [app, id, today]);

  const setLive = (patch: Partial<typeof live>) => store.updateSession(session.id, { live: { ...live, ...patch } });
  const moveTo = (next: ExerciseId | null) => { setEditing(null); setLive({ current: next }); };

  const header = (
    <header className="row gap12">
      <a className="icon-btn" href="#/" aria-label="Leave workout"><Icon name="back" /></a>
      <div className="steps" role="img" aria-label={`Exercise ${id ? order.indexOf(id) + 1 : order.length} of ${order.length}`}>
        {order.map((x) => (
          <div key={x}><div style={{ transform: `scaleX(${index.get(session, x).length / index.def(session, x).sets})` }} /></div>
        ))}
      </div>
      <button className="icon-btn" aria-label="Exercises in this workout" onClick={() => setSheet('list')}><Icon name="list" /></button>
      {id && <button className="chip" onClick={() => setSheet('how')}>How to</button>}
    </header>
  );
  const sheets = (
    <>
      {sheet === 'how' && id && state && <HowToSheet id={id} variant={state.suggestion.variant} onClose={() => setSheet(null)} />}
      {sheet === 'list' && (
        <ListSheet session={session} index={index} onPick={(x) => { moveTo(x); setSheet(null); }}
          onEnd={() => setSheet('end')} onClose={() => setSheet(null)} />
      )}
      {sheet === 'end' && <Sheet title="End workout?" onClose={() => setSheet(null)}><EndPanel session={session} early /></Sheet>}
    </>
  );

  if (!id || !state) {
    return (
      <main className="page workout calm">
        {header}
        <div className="stack grow centre">
          <h1>That's every set</h1>
          <EndPanel session={session} early={false} />
        </div>
        <button className="text-link" onClick={() => moveTo(order.at(-1) ?? null)}>Go back and correct a set</button>
        {sheets}
      </main>
    );
  }
  if (!live.warmedUp) {
    return (
      <main className="page workout calm">
        {header}
        <WarmUp order={order} today={today} onDone={() => setLive({ warmedUp: true })} />
        <PainHelp session={session} />
        {sheets}
      </main>
    );
  }

  const ex = index.def(session, id);
  const logged = index.get(session, id);
  const edited = logged.find((s) => setId(s) === editing);
  const n = edited?.n ?? nextSet(session, id, index);
  const key = `${id}:${n}:${edited ? 'edit' : 'new'}`;
  const before = edited ?? logged.at(-1);
  const suggestion = state.suggestion;
  const numbers: Numbers = chosen?.key === key ? chosen
    : before ? { kg: before.weightKg, variant: before.variant, reps: before.reps }
    : { kg: suggestion.kg, variant: suggestion.variant, reps: suggestion.target };
  const choose = (patch: Partial<Numbers>) => setChosen({ ...numbers, ...patch, key });

  const weights = [...new Set([...ladderFor(ex, app.settings.plateKg).map((r) => r.kg), numbers.kg])].sort((a, b) => a - b);
  // The slower, harder version belongs to the suggested weight. Any other weight is done normally.
  const chooseKg = (kg: number) => {
    playClick(app.settings.dialSound);
    choose({ kg, variant: kg === suggestion.kg ? suggestion.variant : 'standard' });
  };
  const turn = (by: number) => {
    const kg = weights[weights.indexOf(numbers.kg) + by];
    if (app.settings.dialSound !== 'off') prepareSound();
    if (kg !== undefined) chooseKg(kg);
  };
  const changeReps = (by: number) => choose({ reps: Math.min(99, Math.max(0, numbers.reps + by)) });

  const resting = left > 0 && !edited && n !== null;
  const fixed = weights.length < 2;
  const last = state.entries.at(-1);
  const declinable = !edited && logged.length === 0
    && (suggestion.kg !== state.kg || suggestion.variant !== state.variant);
  const atSuggestion = numbers.kg === suggestion.kg && numbers.variant === suggestion.variant;
  // Resting before a new exercise: say what to set up, so it is ready when the rest ends.
  const upNext = resting && logged.length === 0 ? [`${gearText(ex, numbers.kg)}.`, setupOf(ex)].filter(Boolean).join(' ') : null;

  const save = () => {
    if (app.settings.restSound) prepareSound();
    if (edited) {
      store.correctSet(edited, { weightKg: numbers.kg, reps: numbers.reps, variant: numbers.variant });
      setEditing(null);
    } else if (n === null) {
      moveTo(nextExercise(session, id, index));
    } else {
      const set = {
        exerciseId: id, n, weightKg: numbers.kg, reps: numbers.reps, variant: numbers.variant,
        targetReps: suggestion.target, suggestedKg: suggestion.kg,
      };
      store.finishSet(session, set);
      setUndo({ ...set, sessionId: session.id, localDate: session.localDate, loggedAt: 0, updatedAt: 0 });
    }
  };
  const takeBack = () => {
    if (!undo) return;
    store.undoSet(session, undo);
    setEditing(null);
    setChosen({ key: `${undo.exerciseId}:${undo.n}:new`, kg: undo.weightKg, variant: undo.variant, reps: undo.reps });
    setUndo(null);
  };
  const extras = app.settings.extras !== 'off';
  const tonsLifted = () => (journeyOf(app).totals.weight + kgLifted(app.sets.filter((s) => s.sessionId === session.id), (x) => index.def(session, x))) / 1000;
  const ready = () => setLive({ restEndsAt: null });

  return (
    <main className="page workout">
      <Keys active={!sheet} onReps={changeReps} onWeight={resting ? () => {} : turn} onEnter={resting ? ready : save} />
      {header}
      <div className="title" key={id}>
        {hasMove(id) && <button className="title-move" aria-label={`Watch ${ex.name}`} onClick={() => setSheet('how')}><Mover id={id} playing close /></button>}
        <h1>{ex.name}</h1>
        <div className="row aim">
          <div className="quiet">
            {edited ? <strong className="get-ready">Correcting set {edited.n}</strong> : <>Aim for {suggestion.target} reps{ex.sides === 2 && ' each side'}.
              {last && ` Last time ${last.sets.map((s) => s.reps).join(', ')}`}</>}
          </div>
          {edited ? <button className="chip" onClick={() => { setChosen(null); setEditing(null); }}>Cancel</button>
            : undo && <button className="chip" onClick={takeBack}>{undo.exerciseId === id ? 'Undo set' : 'Undo last set'}</button>}
        </div>
        <p className="reason">
          {edited ? 'Change the weight or reps, then save.' : upNext ? <><strong className="get-ready">Get ready:</strong> {upNext}</>
            : <>{reasonText(state)}{numbers.variant !== 'standard' && ` ${VARIANT_CUE[numbers.variant]}`}</>}
          {declinable && !upNext && (
            <button className="text-link inline" onClick={() => choose(atSuggestion
              ? { kg: state.kg, variant: state.variant, reps: state.target }
              : { kg: suggestion.kg, variant: suggestion.variant, reps: suggestion.target })}>
              {atSuggestion ? `Stay at ${state.variant === suggestion.variant || state.kg !== suggestion.kg ? weightText(ex, state.kg) : 'the usual version'}`
                : 'Use the suggestion'}
            </button>
          )}
        </p>
      </div>
      <Rival key={`rival-${id}`} state={state} hits={logged.length} />

      <div className="dial-area">
        <Dial weights={weights} kg={numbers.kg} onChange={chooseKg} locked={fixed || resting} finish={finishOf(app.settings.dialFinish)}
          rest={resting ? left / Math.max(live.restSeconds, left) : null} number={app.settings.numberStyle} sound={app.settings.dialSound !== 'off'}
          scene={app.settings.restScene} snow={extras && occasion(today, undefined).snow} onHold={extras && shown.opened.has('crate:15') ? () => setLifetime(true) : undefined}>
          {resting
            ? <><div className="dial-n time" role="timer">{clock(left)}</div><div className="quiet">{app.settings.restScene === 'recital' ? RECITAL[Math.floor(left / 12) % RECITAL.length] : 'Sit and rest'}</div></>
            : lifetime ? <><div className="dial-n word">{Math.round(tonsLifted()).toLocaleString('en-GB')}</div><div className="quiet">tonnes, all together</div></>
            : <><div className={`dial-n${numbers.kg ? '' : ' word'}`}><Rolling value={numbers.kg || 'Body'} /></div><div className="quiet">{unitText(ex, numbers.kg)}</div></>}
        </Dial>
        {resting && extras && shown.opened.has('crate:6') && <div className="sleeper" aria-hidden="true"><BossArt id="pip-asleep" size={46} /></div>}
        {!fixed && !resting && (
          <>
            <button className="round left" aria-label="Lighter" onClick={() => turn(-1)}><Icon name="minus" size={26} /></button>
            <button className="round right" aria-label="Heavier" onClick={() => turn(1)}><Icon name="plus" size={26} /></button>
          </>
        )}
        <div className="sr" aria-live="polite">{resting ? `Resting. ${upNext ? `Next, ${ex.name}. ` : ''}` : n === null ? '' : `Set ${n}. `}{numbers.kg ? `${numbers.kg} kg` : 'Bodyweight'}, {numbers.reps} reps</div>
      </div>

      <div className="row">
        <button className="round" aria-label="One rep fewer" onClick={() => changeReps(-1)}><Icon name="minus" size={26} /></button>
        <div className="reps"><Rolling value={numbers.reps} /><span className="quiet">{ex.sides === 2 ? 'reps each side' : 'reps'}</span></div>
        <button className="round" aria-label="One rep more" onClick={() => changeReps(1)}><Icon name="plus" size={26} /></button>
      </div>

      <div className="pills">
        {Array.from({ length: ex.sets }, (_, i) => {
          const done = logged.find((s) => s.n === i + 1);
          const now = n === i + 1;
          return done
            ? <button key={i} className={`pill done${now ? ' now' : ''}`} aria-label={`Correct set ${i + 1}, ${done.reps} reps`}
                onClick={() => { setChosen(null); setEditing(now ? null : setId(done)); }}>Set {i + 1}: {done.reps}</button>
            : <div key={i} className={`pill${now ? ' now' : ''}`}>Set {i + 1}</div>;
        })}
      </div>

      {resting ? (
        <div className="row gap10">
          <button className="btn big-btn" style={{ flex: 1 }}
            onClick={() => setLive({ restEndsAt: live.restEndsAt! + 15_000, restSeconds: Math.max(live.restSeconds, left + 15) })}>+15 s</button>
          <button className="btn big-btn rest" style={{ flex: 2 }} onClick={ready}>I'm ready</button>
        </div>
      ) : (
        <button className="btn big-btn primary" onClick={save}>
          {edited ? `Save set ${n}` : n === null ? 'Next exercise' : `Finish set ${n}`}
        </button>
      )}
      <p className="keys quiet small">
        <span><kbd>↑</kbd><kbd>↓</kbd> reps</span>
        {!fixed && !resting && <span><kbd>Shift</kbd><kbd>↑</kbd><kbd>↓</kbd> weight</span>}
        <span><kbd>Enter</kbd> {resting ? "I'm ready" : edited ? 'save set' : n === null ? 'next exercise' : 'finish set'}</span>
      </p>
      <PainHelp session={session} />
      {sheets}
    </main>
  );
}

const clock = (seconds: number): string => {
  const s = Math.ceil(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function Keys({ active, onReps, onWeight, onEnter }:
  { active: boolean; onReps: (by: number) => void; onWeight: (by: number) => void; onEnter: () => void }) {
  useEffect(() => {
    if (!active) return;
    const press = (e: KeyboardEvent) => {
      // Those are the browser's own shortcuts, such as Alt + Left for back.
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
      if (by) {
        e.preventDefault();
        (e.shiftKey ? onWeight : onReps)(by);
      } else if (e.key === 'Enter' && !e.repeat && !(e.target as HTMLElement).closest('button, a')) onEnter();
    };
    // A button keeps the focus after a mouse click, and Enter would then press it again instead of finishing the set.
    const click = (e: MouseEvent) => {
      if (e.detail > 0 && document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
    };
    window.addEventListener('keydown', press);
    window.addEventListener('click', click);
    return () => { window.removeEventListener('keydown', press); window.removeEventListener('click', click); };
  });
  return null;
}

function WarmUp({ order, today, onDone }: { order: ExerciseId[]; today: string; onDone: () => void }) {
  const app = useApp();
  const exercise = useExercise();
  const [open, setOpen] = useState<ExerciseId | 'arms' | null>(null);
  // The first push, the first pull and the first standing leg lift that use dumbbells, in workout order.
  const firstFor = (...muscles: string[]) => order.find((x) => exercise(x).ladder === 'dial' && muscles.includes(exercise(x).muscle)
    && (exercise(x).muscle !== 'legs' || exercise(x).footLoad));
  const picked = new Set([firstFor('chest', 'shoulders'), firstFor('back'), firstFor('legs')].flatMap((x) => x ?? []));
  const easy = order.filter((x) => picked.has(x));
  return (
    <div className="stack grow centre warm-up">
      <div><h1>Warm up first</h1><p className="quiet sub">About 5 minutes. None of this is logged.</p></div>
      <ol className="list panel">
        <li>
          <i className="thumb"><Drill name="arms" seated /></i>
          <button className="list-main" onClick={() => setOpen('arms')}>
            <strong>Arm circles</strong><span className="quiet">10 each way, sitting down</span>
          </button>
          <Icon name="next" />
        </li>
        {easy.map((x) => (
          <li key={x}>
            <i className="thumb"><Mover id={x} /></i>
            <button className="list-main" onClick={() => setOpen(x)}>
              <strong>{exercise(x).name}</strong>
              <span className="quiet">One easy set at {warmUpKg(exerciseState(historyOf(app), x, today).suggestion.kg)} kg</span>
            </button>
            <Icon name="next" />
          </li>
        ))}
      </ol>
      <button className="btn big-btn primary" onClick={onDone}>I'm warm, start set 1</button>
      <button className="text-link" onClick={onDone}>Skip warm-up</button>
      {open === 'arms' ? <MoveSheet title="Arm circles" picture={<Drill name="arms" seated playing />} how={ARM_CIRCLES} onClose={() => setOpen(null)} />
        : open && <HowToSheet id={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function ListSheet({ session, index, onPick, onEnd, onClose }: {
  session: Session; index: SetIndex; onPick: (id: ExerciseId) => void; onEnd: () => void; onClose: () => void;
}) {
  const order = workoutOrder(session);
  const live = session.live!;
  const exercise = useExercise();
  const { plan } = useApp().settings;
  const [swapping, setSwapping] = useState<ExerciseId | null>(null);
  const slotOf = (id: ExerciseId) => session.skipped.find((s) => s.replacedBy === id)?.exerciseId ?? id;

  const move = (id: ExerciseId, by: number) => {
    const exercises = [...session.exercises];
    const other = order[order.indexOf(id) + by];
    if (!other) return;
    const [a, b] = [exercises.indexOf(slotOf(id)), exercises.indexOf(slotOf(other))];
    [exercises[a], exercises[b]] = [exercises[b]!, exercises[a]!];
    store.updateSession(session.id, { exercises });
  };
  const skip = (id: ExerciseId) => {
    const skipped = [...session.skipped.filter((s) => s.exerciseId !== slotOf(id)), { exerciseId: slotOf(id), reason: 'choice' as const }];
    const next = { ...session, skipped };
    const current = live.current === id ? nextExercise(next, null, index) : live.current;
    store.updateSession(session.id, { skipped, live: { ...live, current } });
  };
  const swap = (from: ExerciseId, to: ExerciseId) => {
    const { sets, lo, hi } = exercise(to);
    store.updateSession(session.id, {
      exercises: session.exercises.map((x) => (x === from ? to : x)),
      specs: { ...session.specs, [to]: { sets, lo, hi } },
      live: { ...live, current: live.current === from ? to : live.current },
    });
    setSwapping(null);
  };
  const bringBack = (id: ExerciseId) => {
    const skipped = session.skipped.filter((s) => s.exerciseId !== id);
    store.updateSession(session.id, { skipped, live: { ...live, current: live.current ?? id } });
  };
  if (swapping) {
    return <SwapSheet from={exercise(swapping)} options={swapOptions(swapping, session.exercises).map(exercise)}
      onPick={(to) => swap(swapping, to)} onClose={() => setSwapping(null)} />;
  }
  return (
    <Sheet title={workoutName(session.workout, plan, session.workoutName)} onClose={onClose}>
      <ul className="list">
        {order.map((id, i) => {
          const done = index.get(session, id).length;
          const { name, sets } = index.def(session, id);
          return (
            <li key={id}>
              <button className="list-main" onClick={() => onPick(id)} aria-current={id === live.current}>
                <strong>{name}</strong><span className="quiet">{done} of {sets} sets{id === live.current ? ', now' : ''}</span>
              </button>
              <button className="icon-btn" aria-label={`Move ${name} up`} disabled={i === 0} onClick={() => move(id, -1)}><Icon name="up" /></button>
              <button className="icon-btn" aria-label={`Move ${name} down`} disabled={i === order.length - 1} onClick={() => move(id, 1)}><Icon name="down" /></button>
              {done === 0 && swapOptions(id, session.exercises).length > 0
                && <button className="chip" aria-label={`Swap ${name}`} onClick={() => setSwapping(id)}>Swap</button>}
              {done < sets && <button className="chip" aria-label={`Skip ${name}`} onClick={() => skip(id)}>Skip</button>}
            </li>
          );
        })}
        {session.skipped.filter((s) => !s.replacedBy).map((s) => (
          <li key={s.exerciseId} className="dim">
            <div className="list-main"><strong>{exercise(s.exerciseId).name}</strong><span className="quiet">{s.reason === 'pain' ? 'Off today for pain' : 'Skipped'}</span></div>
            {s.reason === 'choice' && <button className="chip" onClick={() => bringBack(s.exerciseId)}>Bring back</button>}
          </li>
        ))}
      </ul>
      <button className="btn" onClick={onEnd}>End workout early</button>
    </Sheet>
  );
}
