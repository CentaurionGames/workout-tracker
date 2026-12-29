import { useMemo, useState } from 'react';
import { go, useToday, useWide } from '../app/hooks';
import { activeSession, isElsewhere } from '../app/device';
import { useRewards } from '../app/rewards';
import { historyOf, store, useApp, useExercise } from '../app/store';
import { swapOptions, type ExerciseId } from '../config/exercises';
import { catalogOf, exercisesFor, workoutName } from '../config/plan';
import { levelFor, xpForLevel } from '../game/levels';
import { Medal, SmallArt } from '../game/art';
import { CRATES } from '../game/secrets';
import { occasion, surprisePair } from '../game/show';
import { addDays, longDate, minutesFor, nextPlannedDay, planText, weekdayName, weekdayOf } from '../logic/describe';
import { isLateNight } from '../logic/dates';
import { needsMorningCheck, painPlan, painSkips, painSwaps } from '../logic/pain';
import { exerciseState } from '../logic/progression';
import { countsAsFinished, finishedToday, indexOf, nextWorkout } from '../logic/sessions';
import { streak } from '../logic/streak';
import { setCounts, workoutOrder } from '../logic/workout';
import { Icon, PainScale, Sheet, SwapSheet } from './bits';
import { stars } from './Collection';
import { Art } from './Art';
import { BoxingCard } from './Boxing';
import { HowToSheet } from './HowTo';
import { DayNote, Hat, Lodger, YearSummary } from './Extras';
import { EndPanel } from './EndPanel';
import { LegCard } from './LegAttachment';
import { PainHelp } from './PainHelp';
import { Mover } from './Mover';
import { PushupCard } from './Pushups';
import { BossAhead } from './Rival';
import { StretchCard } from './Stretch';
import { SyncLine } from './SyncPanel';

const isIosBrowser = /iPhone|iPad/.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches;

export function Today() {
  const app = useApp();
  const { plan } = app.settings;
  const exercise = useExercise();
  const today = useToday();
  const wide = useWide();
  const [pain, setPain] = useState<number | null>(null);
  const [swapped, setSwapped] = useState<ReadonlySet<string>>(new Set());
  const [instead, setInstead] = useState<ReadonlyMap<ExerciseId, ExerciseId>>(new Map());
  const [choosing, setChoosing] = useState<ExerciseId | null>(null);
  const [learning, setLearning] = useState<ExerciseId | null>(null);
  const [asking, setAsking] = useState(false);
  const [ending, setEnding] = useState(false);

  const view = useMemo(() => {
    const history = historyOf(app);
    const workout = nextWorkout(history);
    return {
      workout, streak: streak(history, today),
      doneToday: finishedToday(history, today),
      states: exercisesFor(workout, plan).map((id) => exerciseState(history, instead.get(id) ?? id, today)),
    };
  }, [app, today, instead]);
  const ids = view.states.map((s) => s.exerciseId);
  const swaps = useMemo(() => {
    const history = historyOf(app);
    return new Map([...painSwaps(ids)].map(([id, other]) => [id, exerciseState(history, other, today)]));
  }, [app, today, instead]);

  const active = activeSession(app.sessions);
  const rested = app.sessions.find((s) => s.status === 'rest' && s.localDate === today);
  const morning = active ? null : needsMorningCheck(app.sessions, today);
  const advice = pain === null ? null : painPlan(pain, app.settings.painLimits);
  const skips = advice === 'reduced' ? painSkips(ids, catalogOf(plan)) : [];
  const name = workoutName(active?.workout ?? view.workout, plan, active?.workoutName);
  const index = useMemo(() => indexOf(historyOf(app)), [app]);
  const { journey, shown } = useRewards();
  const { level, toNext, into } = levelFor(journey.xp);
  const extras = app.settings.extras !== 'off';
  const special = occasion(today, journey.began);
  const crate = CRATES.find((c) => !shown.has.has(`crate:${c.n}`));
  const until = crate ? crate.sessions - journey.sessions : 99;
  const weeks = view.streak.weeks;
  const resting = !active && (view.doneToday || rested !== undefined);
  const picture = resting ? 'h-rest' : heroFor(name, ids.map((id) => exercise(id).muscle));
  const rank = shown.ranks.at(-1);

  const begin = () => {
    const skipped = skips.map((s) => {
      const other = swapped.has(s.exerciseId) ? swaps.get(s.exerciseId) : undefined;
      return other ? { ...s, replacedBy: other.exerciseId } : s;
    });
    if (extras && app.settings.surprise) store.saveSettings(surprisePair(shown, journey.sessions));
    store.startWorkout(pain!, skipped, instead);
    void navigator.storage?.persist?.();
    go('workout');
  };

  return (
    <main className="page today">
      <header className="row">
        <div className="quiet">{wide ? longDate(today) : longDate(today).replace(/^(\w{3})\w*/, '$1')}{isLateNight() && <span className="small late">Still counts until 4 am</span>}</div>
        {!wide && (
          <div className="row gap8">
            {extras ? <a className="badge plain" href="#/collection">{rank && <Medal rank={rank.id} size={34} />}Level {level}{stars(level)}{shown.fresh.length > 0 && <i className="dot" role="img" aria-label="Something new" />}{special.birthday > 0 && <Hat />}<Lodger today={today} /></a>
              : <div className="badge">Level {level}</div>}
            <a className="icon-btn" href="#/settings" aria-label="Settings"><Icon name="settings" /></a>
          </div>
        )}
      </header>
      <div className="hero">
        <Art key={picture} name={picture} eager />
        <h1 className={name.length > 11 ? 'big long' : name.length > 8 ? 'big mid' : 'big'}>{name}</h1>
        <div className="quiet sub">
          {view.doneToday && !active ? `Done for today. Next one is ${weekdayName(nextPlannedDay(today, plan.days))}`
            : `${ids.length} ${ids.length === 1 ? 'exercise' : 'exercises'}, about ${minutesFor(ids.map(exercise))} min`}
          {weeks > 0 && !wide && `. ${weeks}-week streak`}
        </div>
        {!wide && (
          <div className="row gap12 xp-row">
            <div className="bar"><div style={{ transform: `scaleX(${into / (xpForLevel(level + 1) - xpForLevel(level))})` }} /></div>
            <div className="small">{toNext.toLocaleString('en-GB')} XP to level {level + 1}</div>
          </div>
        )}
      </div>
      <WeekStrip today={today} />
      {extras && !active && (shown.waiting.length > 0 ? <a className="crate-hint" href="#/collection"><SmallArt id="closed" size={48} />{shown.waiting.length === 1 ? 'A crate is' : `${shown.waiting.length} crates are`} waiting to be opened</a>
        : until <= 3 && journey.sessions > 0 && <p className="quiet small">A crate in {until} {until === 1 ? 'session' : 'sessions'}</p>)}
      {extras && special.birthday > 0 && <YearSummary years={special.birthday} />}
      {extras && !active && <DayNote day={special} />}

      {isIosBrowser && !app.settings.installHintHidden && !active && (
        <section className="panel">
          <strong>Add this to your Home Screen first</strong>
          <p>Tap Share, then Add to Home Screen, and always log from that icon. Workouts logged here in Safari won't show up there yet.</p>
          <button className="chip" onClick={() => store.saveSettings({ installHintHidden: true })}>Got it</button>
        </section>
      )}

      {active && isElsewhere(active) ? (
        <section className="panel stack">
          <div>
            <strong>Workout under way on your {active.device!.name}</strong>
            <p className="quiet">{countText(active.id)} Carry on there, or move it to this device.</p>
          </div>
          <button className="btn primary" onClick={() => { store.continueHere(active); go('workout'); }}>Continue here</button>
        </section>
      ) : active ? (
        <section className="panel stack">
          <div>
            <strong>{active.localDate === today ? 'Workout under way' : `Workout from ${weekdayName(active.localDate)}`}</strong>
            <p className="quiet">{countText(active.id)} Carry on where you left off.</p>
          </div>
          <button className="btn primary" onClick={() => go('workout')}>Continue workout</button>
          <button className="btn" onClick={() => setEnding(true)}>End it here</button>
        </section>
      ) : morning ? (
        <MorningCheck key={morning.id} id={morning.id} day={morning.localDate} today={today} />
      ) : rested ? (
        <section className="panel stack">
          <div><strong>Rest day logged</strong><p className="quiet">Your streak is safe this week. {name} will wait.</p></div>
          <button className="btn" onClick={() => store.deleteSession(rested.id)}>Undo rest day</button>
        </section>
      ) : (
        <>
          <section>
            <PainScale id="pain-before" label="Foot and ankle pain" value={pain} onChange={setPain} />
            <p className="quiet note" role="status">
              {!advice ? 'Slide or tap to set how it feels right now.'
                : advice === 'rest' ? 'Best to rest today and get it checked.'
                : advice === 'reduced' ? 'Leg work is off today. You still earn full XP.'
                : 'Good to go with the full workout.'}
            </p>
          </section>
          {advice !== 'rest' && (
            <ul className="plan" aria-label="Exercises">
              {view.states.map((s, i) => {
                const off = skips.some((k) => k.exerciseId === s.exerciseId);
                const other = off ? swaps.get(s.exerciseId) : undefined;
                const on = other !== undefined && swapped.has(s.exerciseId);
                const shown = on ? other : s;
                const flip = () => setSwapped((was) => {
                  const next = new Set(was);
                  if (!next.delete(s.exerciseId)) next.add(s.exerciseId);
                  return next;
                });
                return (
                  <li key={s.exerciseId} className={off && !on ? 'off' : ''} style={{ animationDelay: `${i * 50}ms` }}>
                    <button className="plan-how" aria-label={`How to do ${shown.ex.name.toLowerCase()}`} onClick={() => setLearning(shown.exerciseId)} />
                    <i className="thumb"><Mover id={shown.exerciseId} /></i>
                    <span className="plan-name">{shown.ex.name}</span>
                    {!off && swapOptions(s.exerciseId, ids).length > 0
                      && <button className="chip push" aria-label={`Swap ${s.ex.name}`} onClick={() => setChoosing(s.exerciseId)}>Swap</button>}
                    {other ? <button className="chip" onClick={flip}>{on ? 'Skip it instead' : `Swap for ${other.ex.name.toLowerCase()}`}</button>
                      : <span className="soft">{off ? 'Skipped today' : planText(s.ex, s.suggestion)}</span>}
                  </li>
                );
              })}
              <li className="plan-edit"><span className="quiet">Tap one to see how.</span><a className="text-link inline" href={`#/plan/${view.workout}`}>Edit this workout</a></li>
            </ul>
          )}
          {advice === 'rest'
            ? <button className="btn primary" onClick={() => { store.logRestDay(pain!); setPain(null); }}>Log a rest day</button>
            : <button className="btn primary stick" disabled={!advice} onClick={() => (view.doneToday ? setAsking(true) : begin())}>
                {advice ? 'Start workout' : 'Set your pain score to start'}
              </button>}
        </>
      )}
      {wide && active && (
        <ul className="plan" aria-label="Sets so far">
          {workoutOrder(active).map((id) => (
            <li key={id}><i className="thumb"><Mover id={id} /></i><span className="plan-name">{index.def(active, id).name}</span>
              <span className="soft">{index.get(active, id).length} of {index.def(active, id).sets} sets</span></li>
          ))}
        </ul>
      )}
      {wide && !active && (morning || rested) && (
        <ul className="plan" aria-label={`Exercises in ${name}`}>
          {view.states.map((s) => <li key={s.exerciseId}><i className="thumb"><Mover id={s.exerciseId} /></i><span className="plan-name">{s.ex.name}</span><span className="soft">{planText(s.ex, s.suggestion)}</span></li>)}
        </ul>
      )}
      {!active && !rested && <BossAhead states={view.states} />}
      {!active && !rested && (advice === null || advice === 'full') && <LegCard />}
      {!active && <StretchCard />}
      {!active && <BoxingCard />}
      {!active && <PushupCard />}
      <PainHelp />
      {!wide && <SyncLine />}

      {choosing && (
        <SwapSheet from={exercise(choosing)} options={swapOptions(choosing, ids).map(exercise)} onClose={() => setChoosing(null)}
          onPick={(id) => {
            // Kept against the planned exercise, so a second swap replaces the first.
            const planned = [...instead].find(([, to]) => to === choosing)?.[0] ?? choosing;
            const next = new Map(instead);
            if (id === planned) next.delete(planned); else next.set(planned, id);
            setInstead(next);
            setChoosing(null);
          }} />
      )}
      {learning && <HowToSheet id={learning} progress onClose={() => setLearning(null)} />}
      {asking && (
        <Sheet title="Train again today?" onClose={() => setAsking(false)}>
          <p>You've already finished a workout today. Rest is part of getting stronger, and this one will wait.</p>
          <button className="btn" onClick={() => { setAsking(false); begin(); }}>Start anyway</button>
        </Sheet>
      )}
      {ending && active && (
        <Sheet title="End workout?" onClose={() => setEnding(false)}><EndPanel session={active} early /></Sheet>
      )}
    </main>
  );

  function countText(id: string): string {
    const session = app.sessions.find((s) => s.id === id)!;
    const { logged, planned } = setCounts(session, index);
    return `${logged} of ${planned} sets logged.`;
  }
}

/** The kit for whatever most of the workout trains. */
function heroFor(name: string, muscles: readonly string[]): string {
  if (/\bleg/i.test(name)) return 'h-legs';
  if (/\bcore/i.test(name)) return 'h-core';
  const count = (m: string) => muscles.filter((x) => x === m).length;
  const lower = count('legs') + count('core');
  return lower * 2 < muscles.length || muscles.length === 0 ? 'h-strength' : count('core') > count('legs') ? 'h-core' : 'h-legs';
}

function MorningCheck({ id, day, today }: { id: string; day: string; today: string }) {
  const [score, setScore] = useState<number | null>(null);
  const when = addDays(day, 1) === today ? 'this morning' : `the morning after ${weekdayName(day)}'s workout`;
  return (
    <section className="panel stack">
      <div><strong>How did they feel {when}?</strong><p className="quiet">This helps decide if leg work should be on today.</p></div>
      <PainScale id="pain-morning" label="Foot and ankle pain" value={score} onChange={setScore} />
      <button className="btn primary" disabled={score === null}
        onClick={() => store.updateSession(id, { painNextMorning: score })}>Save</button>
      <button className="text-link" onClick={() => store.updateSession(id, { painNextMorning: null })}>I don't remember</button>
    </section>
  );
}

function WeekStrip({ today }: { today: string }) {
  const app = useApp();
  const { sessions, settings: { plan } } = app;
  const index = indexOf(historyOf(app));
  const monday = addDays(today, -((weekdayOf(today) + 6) % 7));
  const next = nextPlannedDay(today, plan.days);
  return (
    <div className="week">
      {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((letter, i) => {
        const day = addDays(monday, i);
        const on = sessions.filter((s) => s.localDate === day);
        const done = on.some((s) => countsAsFinished(s, index));
        const rest = on.some((s) => s.status === 'rest');
        const kind = done ? 'done' : day === today ? 'today' : day === next ? 'next' : '';
        const text = done ? 'Done' : rest ? 'Rest' : day === today ? 'Today' : day === next ? 'Next' : '';
        return (
          <div key={day} aria-label={`${weekdayName(day)}${text ? `: ${text}` : ''}`} role="img">
            <div className={`day ${kind}`}>{letter}</div><div className="day-text">{text}</div>
          </div>
        );
      })}
    </div>
  );
}
