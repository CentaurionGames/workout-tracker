import { useEffect, useMemo, useRef, useState } from 'react';
import { reducedMotion, useWakeLock } from '../app/hooks';
import { hush, playBell, playClapper, playCount, say } from '../app/sound';
import { journeyOf } from '../app/rewards';
import { localDate, store, useApp } from '../app/store';
import { HAND, HIT_MARK, named, said, type Hit } from '../config/boxing';
import { boxerFrame, hitAt, type Drill } from '../figure/boxer';
import { HEIGHT, WIDTH } from '../figure/rig';
import { beatOf, boxingGoals, buildBoxing, callEvery, partAt, startOf, type BoxingChoice, type Part } from '../logic/boxing';
import { levelFor, xpForLevel } from '../game/levels';
import { boxingXp } from '../game/xp';
import { plural } from '../logic/describe';
import { Art } from './Art';
import { Moment, newsLine } from './Moments';
import { DRILL_VIEW, Shapes, useDrawing } from './Mover';

const clock = (ms: number) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/** After the bell, before the first call. */
const LEAD_IN = 1200;
/** Two touches this close together are one: a glove rarely lands once. */
const DOUBLE_MS = 900;

const DRILLS: Record<string, Drill> = { 'Shoulder rolls': 'shoulders', 'Arm circles': 'arms', 'Turn side to side': 'turn', 'Shake it out': 'shake', 'Long breaths': 'breathe' };
/** The punches in a part, and how fast to show them. In a rest it is what comes next, slowly. */
function showing(parts: readonly Part[], index: number, choice: BoxingChoice) {
  const p = parts[index]!;
  const combo = p.combo ?? (p.kind === 'rest' ? parts[index + 1]?.combo : undefined);
  if (combo) {
    const slow = p.kind === 'rest' ? 1.7 : 1;
    return { hits: combo.hits, beat: beatOf(choice.level) * slow, every: callEvery(combo, choice.level) * (p.kind === 'rest' ? 1.25 : 1) };
  }
  const hits: Hit[] = p.name.includes('1, 2') ? ['1', '2'] : p.name.includes('jab') ? ['1'] : [];
  return { hits, beat: 1100, every: Math.max(2400, hits.length * 1100 + 1200), drill: DRILLS[p.name] ?? 'air' as Drill };
}

/**
 * Runs by itself from the moment gloves go on. Everything is big enough to read from a few steps away,
 * and the whole screen is one button, so an elbow or a forearm can pause it.
 */
export function BoxingPlayer({ id, turn, choice, pain, onLeave }: {
  id: string; turn: number; choice: BoxingChoice; pain: number | null; onLeave: () => void;
}) {
  const parts = useMemo(() => buildBoxing(choice, turn), []);
  const rounds = parts.filter((p) => p.opens).length;
  const dialog = useRef<HTMLDialogElement>(null);
  /** Time gone, and the moment it was last counted from. Null while paused. */
  const time = useRef<{ gone: number; from: number | null }>({ gone: 0, from: Date.now() });
  const gone = () => time.current.gone + (time.current.from === null ? 0 : Date.now() - time.current.from);
  const [view, setView] = useState({ index: 0, second: parts[0]!.seconds });
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  const [done, setDone] = useState(0);
  const count = useRef(0);
  const began = useRef(Date.now());
  const last = useRef({ index: -1, second: -1, call: -1 });
  const touched = useRef(0);
  useWakeLock();
  useEffect(() => { if (!dialog.current!.open) dialog.current!.showModal(); return hush; }, []);

  const speak = (text: string, rate?: number) => { if (choice.voice) say(text, rate); };
  const enter = (index: number) => {
    const p = parts[index]!;
    const next = parts[index + 1];
    if (p.kind === 'warm-up') { if (choice.beeps && parts[index - 1]?.kind !== 'warm-up') playCount(true); speak(`${p.name}. ${p.cue}`); }
    else if (p.kind === 'rest') speak(`${p.round === 1 ? 'Get ready. First round' : 'Rest. Next round'}: ${named(next!.combo!.hits)}. That's ${said(next!.combo!.hits)}.`);
    else if (p.kind === 'round') { if (p.opens) { if (choice.bell) playBell(1); } else { if (choice.beeps) playCount(true); speak(`Now, ${named(p.combo!.hits)}`); } }
    else if (p.kind === 'cool-down') speak(parts[index - 1]?.kind === 'round' ? `That's every round done. ${p.name}. ${p.cue}` : `${p.name}. ${p.cue}`);
  };
  const leave = (index: number) => {
    const p = parts[index]!;
    if (!p.closes) return;
    if (choice.bell) playBell(3);
    count.current += 1;
    setDone(count.current);
    const { work } = parts.reduce((t, x) => ({ work: x.kind === 'round' && x.round === p.round ? t.work + x.seconds : t.work }), { work: 0 });
    store.saveBoxing({
      id, minutes: choice.minutes, level: choice.level, seated: choice.seated, rounds, done: count.current, workSeconds: count.current * work,
      painBefore: pain, localDate: localDate(), startedAt: began.current,
    });
  };

  const tick = () => {
    if (time.current.from === null) return;
    const now = partAt(parts, gone());
    const was = last.current;
    // Only a part that ran out by itself counts. Skipping moves `was` along first.
    if (was.index >= 0 && now?.index !== was.index) leave(was.index);
    if (!now) { time.current = { gone: gone(), from: null }; setOver(true); return; }
    const p = parts[now.index]!;
    const second = Math.ceil(now.left / 1000);
    if (now.index !== was.index) { last.current = { index: now.index, second, call: -1 }; enter(now.index); setView({ index: now.index, second }); return; }
    if (second !== was.second) {
      last.current.second = second;
      setView({ index: now.index, second });
      const ends = p.kind === 'round' ? p.closes : p.kind === 'rest' || p.kind === 'gloves';
      if (choice.clapper && ends && second === 10 && p.seconds > 10) playClapper();
      if (choice.beeps && (p.kind === 'rest' || p.kind === 'gloves') && second <= 3 && second > 0) playCount();
    }
    if (p.kind === 'round') {
      const every = callEvery(p.combo!, choice.level);
      const call = Math.floor((now.into - LEAD_IN) / every);
      const room = p.combo!.hits.length * beatOf(choice.level) + 400;
      if (call >= 0 && call !== was.call && now.left > room) { last.current.call = call; speak(said(p.combo!.hits), choice.level === 1 ? 1.05 : 1.25); }
    }
  };
  const latest = useRef(tick);
  latest.current = tick;
  useEffect(() => {
    latest.current();
    const t = setInterval(() => latest.current(), 80);
    return () => clearInterval(t);
  }, []);

  const pause = () => { if (time.current.from === null) return; time.current = { gone: gone(), from: null }; hush(); setPaused(true); };
  const resume = () => { time.current = { gone: time.current.gone, from: Date.now() }; setPaused(false); };
  /** To the next part that starts something: the next round's rest, or the cool-down. */
  const skip = () => {
    const from = view.index;
    const to = parts.findIndex((p, i) => i > from && (parts[from]!.kind === 'gloves' || parts[from]!.kind === 'warm-up' ? p.kind !== parts[from]!.kind
      : parts[from]!.kind === 'rest' ? p.kind === 'round' : p.kind === 'rest' || (p.kind === 'cool-down' && parts[from]!.kind !== 'cool-down')));
    if (to < 0) { time.current = { gone: gone(), from: null }; setPaused(false); setOver(true); return; }
    last.current = { index: -1, second: -1, call: -1 };
    time.current = { gone: startOf(parts, to), from: Date.now() };
    setPaused(false);
    latest.current();
  };
  const tap = () => {
    if (Date.now() - touched.current < DOUBLE_MS) return;
    touched.current = Date.now();
    if (parts[view.index]!.kind === 'gloves') skip();
    else if (paused) resume(); else pause();
  };
  useEffect(() => {
    const away = () => { if (document.visibilityState === 'hidden') pause(); };
    document.addEventListener('visibilitychange', away);
    return () => document.removeEventListener('visibilitychange', away);
  }, []);

  // Going back pauses first. Once it is over, going back is the same as Done.
  const back = useRef(() => {});
  back.current = () => { if (over) return onLeave(); history.pushState({ boxing: true }, ''); pause(); };
  useEffect(() => {
    const press = () => back.current();
    window.addEventListener('popstate', press);
    return () => window.removeEventListener('popstate', press);
  }, []);
  const close = () => { onLeave(); history.back(); };

  const p = parts[view.index]!;
  const show = useMemo(() => showing(parts, view.index, choice), [view.index]);
  /** Milliseconds into the part, less the pause after the bell. It stands still with the clock. */
  const beatNow = () => { const now = partAt(parts, gone()); return now && now.index === view.index ? now.into - (p.kind === 'round' ? LEAD_IN : 0) : 0; };
  const next = parts[view.index + 1]?.combo;
  const combo = p.combo ?? (p.kind === 'rest' ? next : undefined);
  const mood = over ? 'over' : p.kind === 'round' ? 'work' : p.kind === 'rest' ? 'rest' : 'easy';
  const ending = p.kind === 'round' && p.closes === true && view.second <= 10;

  return (
    <dialog ref={dialog} className={`box ${mood}${ending ? ' ending' : ''}${paused ? ' paused' : ''}`} aria-label="Boxing" onCancel={(e) => { e.preventDefault(); if (!over) pause(); }}>
      {over ? <Done id={id} done={done} rounds={rounds} onLeave={close} /> : (
        <>
          <button className="box-tap" onClick={tap} aria-label={p.kind === 'gloves' ? 'Gloves are on, start now' : paused ? 'Carry on' : 'Pause'} />
          <div className="box-clock">
            <div className="box-pips" role="img" aria-label={`${done} of ${rounds} rounds done`}>
              {Array.from({ length: rounds }, (_, i) => <i key={i} className={i < done ? 'done' : p.kind === 'round' && p.round === i + 1 ? 'now' : ''} />)}
            </div>
            <h1 className="box-name display">{p.kind === 'round' ? <>{p.name}<span> of {rounds}</span></> : p.name}</h1>
            <div className="box-time display" role="timer">{clock(view.second * 1000)}</div>
          </div>
          <div className="box-show">
            {p.kind === 'gloves' ? <GlovesOn rounds={rounds} /> : (
              <>
                <Demo key={view.index} {...show} southpaw={choice.stance === 'southpaw'} seated={choice.seated} at={beatNow} />
                <div className="box-words">
                  {p.kind === 'rest' && <p className="box-next">{p.round === 1 ? 'First round' : 'Next round'}</p>}
                  {combo ? <Lit hits={combo.hits} beat={show.beat} every={show.every} at={beatNow} next={p.kind === 'rest'} /> : null}
                  {combo && <p className="box-combo">{named(combo.hits)}</p>}
                  <p className="box-cue">{p.kind === 'rest' ? (p.round === 1 ? p.cue : next?.cue) : p.cue}</p>
                  {p.reminder && <p className="box-cue faint">{p.reminder}</p>}
                </div>
              </>
            )}
          </div>
          <p className="box-hint">{p.kind === 'gloves' ? 'Gloves on already? Tap anywhere with your elbow.' : 'Tap anywhere with your elbow to pause'}</p>
          {paused && (
            <div className="box-paused">
              <p className="display">Paused</p>
              <button className="box-big go" onClick={tap}>Carry on</button>
              <button className="box-big" onClick={skip}>{p.kind === 'rest' ? 'Skip the rest' : p.kind === 'round' ? 'Skip this round' : p.kind === 'cool-down' ? 'Finish' : 'Skip the warm-up'}</button>
              <button className="box-big" onClick={() => (count.current > 0 ? (setPaused(false), setOver(true)) : close())}>End here</button>
            </div>
          )}
        </>
      )}
    </dialog>
  );
}

function Demo({ hits, beat, every, drill, southpaw, seated, at }: { hits: readonly Hit[]; beat: number; every: number; drill?: Drill; southpaw: boolean; seated: boolean; at: () => number }) {
  const b = { hits, beat, every, southpaw, seated, ...(drill ? { drill } : {}) };
  // Before the first call it waits in its guard.
  const ref = useDrawing(() => { const ms = at(); return boxerFrame(ms < 0 ? { ...b, hits: [] } : b, Math.max(0, ms)); });
  return <svg className="mover" viewBox={drill ? DRILL_VIEW : `40 6 ${WIDTH - 50} ${HEIGHT - 6}`} aria-hidden="true"><g ref={ref}><Shapes shapes={boxerFrame(b, 0, true)} /></g></svg>;
}

/** The numbers, each lighting up as its punch goes out. */
function Lit({ hits, beat, every, at, next }: { hits: readonly Hit[]; beat: number; every: number; at: () => number; next: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const read = useRef(at);
  read.current = at;
  useEffect(() => {
    if (reducedMotion()) return;
    let frame = 0;
    let was = -2;
    const tick = () => {
      const ms = read.current();
      const on = ms < 0 ? -1 : hitAt({ hits, beat, every }, ms);
      if (on !== was) { was = on; [...ref.current!.children].forEach((c, i) => c.classList.toggle('on', i === on)); }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [hits, beat, every]);
  return (
    <div ref={ref} className={`gloves big n${hits.length}`} role="img" aria-label={`${next ? 'Next: ' : ''}${named(hits)}`}>
      {hits.map((h, i) => <span key={i} className={`glove ${HAND[h]}`}>{HIT_MARK[h]}{h.endsWith('b') && <small>body</small>}</span>)}
    </div>
  );
}

const GlovesOn = ({ rounds }: { rounds: number }) => (
  <div className="gloves-on">
    <Art name="h-boxing" eager />
    <ul>
      <li>Wraps, then gloves.</li><li>Phone up where you can see it.</li><li>{rounds} rounds, and it runs by itself from here.</li>
    </ul>
  </div>
);

function Done({ id, done, rounds, onLeave }: { id: string; done: number; rounds: number; onLeave: () => void }) {
  const app = useApp();
  const { boxing } = app;
  const xp = boxingXp(boxing).get(id) ?? 0;
  const { level, toNext, into } = levelFor(journeyOf(app).xp);
  const mine = boxing.find((b) => b.id === id);
  const before = boxingGoals(boxing.filter((b) => b.id !== id));
  const reached = boxingGoals(boxing).filter((g, i) => g.reached && !before[i]!.reached).at(-1);
  // The XP from a round can be what reaches a new rank. Chosen once, as noting it as found would empty it.
  const [rank] = useState(() => journeyOf(app).rewards.find((r) => r.kind === 'rank' && r.sessionId === id && !app.settings.found[r.id]));
  const [playing, setPlaying] = useState(rank !== undefined && app.settings.extras === 'full');
  useEffect(() => {
    if (!rank) return;
    store.mark('found', { [rank.id]: rank.date });
    if (app.settings.extras === 'off') return;
    store.mark('seen', { [rank.id]: rank.date, ...(journeyOf(app).sessions === 0 ? { recap: rank.date } : {}) });
  }, []);
  useEffect(() => { document.querySelector<HTMLElement>('.box h1')?.focus(); }, []);
  return (
    <div className="box-done">
      {playing && <Moment reward={rank!} onClose={() => setPlaying(false)} />}
      <Art name="h-boxing" eager />
      <div>
        <h1 className="display" tabIndex={-1}>{done === rounds ? 'Every round done' : done > 0 ? `${done} ${done === 1 ? 'round' : 'rounds'} done` : 'Stopped early'}</h1>
        <p>{mine ? `${plural(done, 'round')} and ${plural(Math.round(mine.workSeconds / 60 * 10) / 10, 'minute')} of punching, all saved.` : 'No full rounds this time, so nothing was saved.'}</p>
        {xp > 0 && (
          <div className="box-xp">
            <strong className="display">+{xp} XP</strong><span>Level {level}, {toNext.toLocaleString('en-GB')} XP to go</span>
            <div className="finish-bar"><div style={{ transform: `scaleX(${into / (xpForLevel(level + 1) - xpForLevel(level))})` }} /></div>
          </div>
        )}
        {rank && app.settings.extras !== 'off' && <p className="box-goal">{newsLine(rank, new Set()).art} {newsLine(rank, new Set()).text}</p>}
        {reached && <p className="box-goal"><b className="display">{reached.goal}</b> {reached.goal === 1 ? 'Your first round on the bag' : `${reached.goal} rounds in all`}</p>}
      </div>
      <button className="box-big go" onClick={onLeave}>Done</button>
      <p className="box-hint">Gloves off in your own time. This will wait.</p>
    </div>
  );
}
