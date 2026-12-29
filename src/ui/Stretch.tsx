import { useEffect, useMemo, useRef, useState } from 'react';
import { go, useSecondsLeft, useToday, useWakeLock, useWide } from '../app/hooks';
import { playRestOver, playStretchStart, prepareSound } from '../app/sound';
import { historyOf, localDate, store, useApp, type AppState } from '../app/store';
import { ALL_STRETCHES, ROUTINES, type Routine, type Stretch, type StretchId } from '../config/stretches';
import type { Muscle } from '../config/exercises';
import { shortDate } from '../logic/describe';
import { finishedToday, indexOf, inOrder } from '../logic/sessions';
import { afterWorkout, lastStretched, readySeconds, routineOf, stepsOf, stretchDays, stretchMark, stretchMinutes } from '../logic/stretch';
import { Art } from './Art';
import { Icon, Sheet } from './bits';
import { Figure } from './Figure';

/** Picked for the last workout. Null when there hasn't been one, or it hurt: sore feet and ankles need rest first. */
export function afterRoutine(app: AppState): Routine | null {
  const index = indexOf(historyOf(app));
  const last = inOrder(app.sessions).filter((s) => s.status === 'finished' || s.status === 'ended').at(-1);
  if (!last || (last.painAfter ?? 0) >= app.settings.painLimits.reduceFrom || (last.painAfter == null && last.skipped.some((s) => s.reason === 'pain'))) return null;
  const setsFor = new Map<Muscle, number>();
  for (const s of app.sets) {
    if (s.sessionId !== last.id) continue;
    const { muscle } = index.def(last, s.exerciseId);
    setsFor.set(muscle, (setsFor.get(muscle) ?? 0) + 1);
  }
  return { id: 'after', name: 'After your workout', about: 'Picked for what you just trained.', stretches: afterWorkout(setsFor) };
}

/** On Today, once a workout is done and until it has been stretched out. */
export function StretchCard() {
  const app = useApp();
  const today = useToday();
  const routine = useMemo(() => afterRoutine(app), [app]);
  if (!routine || !finishedToday(historyOf(app), today) || Object.values(app.settings.stretched).includes(today)) return null;
  return (
    <a className="panel plain stretch-offer" href="#/stretch/after">
      <Figure stretch={ALL_STRETCHES.find((s) => s.id === 'hip-flexor')!} />
      <span><strong>Stretch it out</strong><span className="quiet">{stretchMinutes(routine.stretches)} min, picked for today's workout</span></span>
      <Icon name="next" />
    </a>
  );
}

const lengthOf = (s: Stretch) => `${s.seconds} seconds${s.sides === 2 ? ' each side' : ''}`;

export function StretchPage({ id }: { id: string }) {
  const app = useApp();
  const today = useToday();
  const [open, setOpen] = useState<StretchId | null>(null);
  const after = useMemo(() => (finishedToday(historyOf(app), today) ? afterRoutine(app) : null), [app, today]);
  const { stretched } = app.settings;
  if (id) return <RoutinePage key={id} id={id} />;
  const days = stretchDays(stretched, today);
  const shown = open && ALL_STRETCHES.find((s) => s.id === open);
  return (
    <main className="page stretches">
      <div className="hero">
        <Art name="h-stretch" eager />
        <h1 className="big">Stretch</h1>
        <p className="quiet sub">{days === 0 ? 'A few minutes, whenever you feel like it.' : `You've stretched on ${days} ${days === 1 ? 'day' : 'days'} this week.`}</p>
      </div>
      <ul className="routines">
        {[...(after ? [after] : []), ...ROUTINES].map((r) => {
          const last = lastStretched(stretched, r.id);
          return (
            <li key={r.id}>
              <a className="panel plain routine" href={`#/stretch/${r.id}`}>
                <Figure stretch={ALL_STRETCHES.find((s) => s.id === cover(r))!} />
                <span className="routine-words">
                  <strong>{r.name}</strong>
                  <span className="soft">{r.about}</span>
                  <span className="quiet small">{stretchMinutes(r.stretches)} min, {r.stretches.length} stretches{last && `. Last done ${last === today ? 'today' : shortDate(last, today)}`}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
      <section>
        <h2>One at a time</h2>
        <ul className="stretch-grid">
          {ALL_STRETCHES.map((s) => (
            <li key={s.id}>
              <button className="panel stretch-tile" onClick={() => setOpen(s.id)}>
                <Figure stretch={s} /><strong>{s.name}</strong>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <p className="quiet small">Aim for a mild pull you can breathe through, never pain. None of these pull on your foot or tuck your toes. Stop if anything feels sharp or numb.</p>
      {shown && (
        <Sheet title={shown.name} onClose={() => setOpen(null)}>
          <StretchDetail stretch={shown} />
          <button className="btn primary" onClick={() => go(`stretch/${shown.id}`)}>Do this one</button>
        </Sheet>
      )}
    </main>
  );
}

/** The picture for a routine: the one that says most about it. */
const cover = (r: Routine): StretchId => (({ hips: 'hip-flexor', legs: 'lying-hamstring', quick: 'seated-hamstring', whole: 'side-reach' }) as Record<string, StretchId>)[r.id] ?? r.stretches.at(-1)!;

function StretchDetail({ stretch }: { stretch: Stretch }) {
  return (
    <>
      <div className="stretch-picture"><Figure stretch={stretch} playing /></div>
      <ol className="cues">{stretch.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <dl className="tips">
        <div><dt>Feel it</dt><dd>{stretch.feel}</dd></div>
        <div><dt>Easier</dt><dd>{stretch.easier}</dd></div>
        <div><dt>Time</dt><dd>{lengthOf(stretch)}</dd></div>
      </dl>
    </>
  );
}

/** What is in it, then the timer once started. */
function RoutinePage({ id }: { id: string }) {
  const app = useApp();
  const wide = useWide();
  // Kept as it was when opened, so nothing changes halfway through.
  const [routine] = useState(() => (id === 'after' ? afterRoutine(app) : routineOf(id)));
  const [going, setGoing] = useState(false);
  const [open, setOpen] = useState<Stretch | null>(null);
  useEffect(() => { if (!routine) go('stretch', true); }, [routine]);
  if (!routine) return null;
  if (going) return <Player routine={routine} onLeave={() => setGoing(false)} />;
  const list = routine.stretches.map((x) => ALL_STRETCHES.find((s) => s.id === x)!);
  const start = () => { if (app.settings.restSound) prepareSound(); setGoing(true); };
  return (
    <main className="page routine-page">
      <header className="row gap12">
        {!wide && <a className="icon-btn" href="#/stretch" aria-label="Back to Stretch"><Icon name="back" /></a>}
        <h1 className="grow">{routine.name}</h1>
      </header>
      {list.length === 1 ? <section className="panel stack"><StretchDetail stretch={list[0]!} /></section> : (
        <>
          <p className="soft">{routine.about} About {stretchMinutes(routine.stretches)} minutes.</p>
          <ol className="list panel stretch-list">
            {list.map((s) => (
              <li key={s.id}>
                <Figure stretch={s} />
                <button className="list-main" onClick={() => setOpen(s)}><strong>{s.name}</strong><span className="quiet">{lengthOf(s)}</span></button>
                <Icon name="next" />
              </li>
            ))}
          </ol>
        </>
      )}
      <button className="btn big-btn primary stick" onClick={start}>Start stretching</button>
      {open && <Sheet title={open.name} onClose={() => setOpen(null)}><StretchDetail stretch={open} /></Sheet>}
    </main>
  );
}

type Phase = 'ready' | 'hold';

function Player({ routine, onLeave }: { routine: Routine; onLeave: () => void }) {
  const { settings } = useApp();
  const today = useToday();
  const steps = useMemo(() => stepsOf(routine.stretches), [routine]);
  const [at, setAt] = useState(0);
  const [phase, setPhase] = useState<Phase>('ready');
  const [endsAt, setEndsAt] = useState<number | null>(() => Date.now() + readySeconds(steps[0]!) * 1000);
  /** Seconds left when paused. */
  const [paused, setPaused] = useState<number | null>(null);
  /** Which ones were held to the end, so that skipping through does not count. */
  const held = useRef(new Set<number>());
  const counting = useSecondsLeft(endsAt);
  const left = paused ?? counting;
  const step = steps[at];
  const length = !step ? 0 : phase === 'ready' ? readySeconds(step) : step.stretch.seconds;
  useWakeLock();

  const begin = (to: number, next: Phase) => {
    const s = steps[to];
    setAt(to);
    setPhase(next);
    setPaused(null);
    setEndsAt(s ? Date.now() + (next === 'ready' ? readySeconds(s) : s.stretch.seconds) * 1000 : null);
  };
  const save = () => { if (held.current.size * 2 >= steps.length) store.mark('stretched', stretchMark(localDate(), routine.id)); };

  useEffect(() => {
    if (!step || !endsAt || paused !== null || counting > 0) return;
    if (phase === 'ready') {
      if (settings.restSound) playStretchStart();
      begin(at, 'hold');
    } else {
      held.current.add(at);
      if (settings.restSound) playRestOver();
      if (at + 1 === steps.length) save();
      begin(at + 1, 'ready');
    }
  });

  const pause = () => {
    if (paused === null) { setPaused(counting); setEndsAt(null); } else { setEndsAt(Date.now() + paused * 1000); setPaused(null); }
  };
  const move = (by: number) => {
    // Going back while part-way through starts this one again first.
    const to = by < 0 && phase === 'hold' ? at : Math.max(0, at + by);
    if (to >= steps.length) save();
    begin(to, 'ready');
  };
  const leave = () => { save(); onLeave(); };
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (!step || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === ' ' && !(e.target as HTMLElement).closest('button, a')) { e.preventDefault(); pause(); }
      else if (e.key === 'ArrowRight') move(1);
      else if (e.key === 'ArrowLeft') move(-1);
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  });

  if (!step) {
    const counted = held.current.size * 2 >= steps.length;
    const days = stretchDays(settings.stretched, today);
    return (
      <main className="page flow flow-done">
        <div className="flow-stage"><Ring part={1} /><Figure stretch={ALL_STRETCHES.find((s) => s.id === 'open-arms')!} /></div>
        <div className="centre-words">
          <h1>All loosened up</h1>
          <p className="quiet sub">{counted && days > 0 ? `That's ${days} ${days === 1 ? 'day' : 'days'} of stretching this week.` : 'Come back to the ones you skipped any time.'}</p>
        </div>
        <button className="btn big-btn primary" onClick={() => go('', true)}>Done</button>
      </main>
    );
  }
  const { stretch, side } = step;
  const next = steps[at + 1];
  const nextText = !next ? 'Last one' : next.stretch === stretch ? 'Next: the other side' : `Next: ${next.stretch.name}`;
  return (
    <main className={`page flow ${phase}`}>
      <header className="row gap12">
        <button className="icon-btn" aria-label="Stop stretching" onClick={leave}><Icon name="back" /></button>
        <div className="steps" role="img" aria-label={`Stretch ${at + 1} of ${steps.length}`}>
          {steps.map((_, i) => <div key={i}><div style={{ transform: `scaleX(${i < at ? 1 : i > at || phase === 'ready' ? 0 : 1 - left / length})` }} /></div>)}
        </div>
        <button className="icon-btn" aria-label="Sound" aria-pressed={settings.restSound}
          onClick={() => { if (!settings.restSound) prepareSound(); store.saveSettings({ restSound: !settings.restSound }); }}>
          <Icon name={settings.restSound ? 'sound' : 'silent'} />
        </button>
      </header>
      <div className="flow-stage">
        <Ring part={phase === 'hold' ? left / length : 1} />
        <Figure key={at} stretch={stretch} playing={paused === null} flip={side === 2} />
      </div>
      <div className="flow-time">
        <div className="flow-n" role="timer">{Math.ceil(left)}</div>
        <div className="quiet">{paused !== null ? 'Paused' : phase === 'ready' ? (side === 2 ? 'Swap sides' : 'Get into position') : stretch.kind === 'move' ? 'Slowly, with your breath' : 'Hold and breathe'}</div>
      </div>
      <div className="title flow-words" key={stretch.id}>
        <h1>{stretch.name}</h1>
        {side && <p className="soft">{side === 1 ? 'First side' : 'Second side'}</p>}
        <ol className="cues">{stretch.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      </div>
      <div className="flow-foot">
        <p className="quiet small">{nextText}</p>
        <div className="row flow-buttons">
          <button className="round" aria-label="Go back" onClick={() => move(-1)}><Icon name="back" size={26} /></button>
          <button className="btn big-btn primary" onClick={phase === 'ready' && paused === null ? () => begin(at, 'hold') : pause}>
            {paused !== null ? 'Carry on' : phase === 'ready' ? "I'm in position" : 'Pause'}
          </button>
          <button className="round" aria-label="Skip" onClick={() => move(1)}><Icon name="next" size={26} /></button>
        </div>
      </div>
      <div className="sr" aria-live="polite">{phase === 'ready' ? `${stretch.name}${side === 2 ? ', other side' : ''}. ${stretch.steps[0]}` : 'Hold'}</div>
    </main>
  );
}

const ROUND = 2 * Math.PI * 145;
const Ring = ({ part }: { part: number }) => (
  <svg className="flow-ring" viewBox="0 0 300 300" aria-hidden="true">
    <circle className="track" cx="150" cy="150" r="145" />
    <circle className="left" cx="150" cy="150" r="145" transform="rotate(-90 150 150)" strokeDasharray={ROUND} strokeDashoffset={ROUND * (1 - part)} />
  </svg>
);
