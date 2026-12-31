import { useEffect, useMemo, useRef, useState } from 'react';
import { reducedMotion, useToday } from '../app/hooks';
import { hush, playBell, playClapper, playCount, prepareSound, say } from '../app/sound';
import { newId, localDate, store, useApp } from '../app/store';
import { type Combo, HIT_MARK, HAND, named, SAFETY, TECHNIQUES, type Hit, type Technique } from '../config/boxing';
import { boxerFrame } from '../figure/boxer';
import { HEIGHT, WIDTH } from '../figure/rig';
import { boxingXp } from '../game/xp';
import { BOXING_DAYS, boxingGoals, boxingTotals, buildBoxing, GLOVE_TIMES, LENGTHS, lengthOf, LEVELS, roundsFor, suggestedLevel, type BoxingChoice, type Level } from '../logic/boxing';
import { plural, shortDate } from '../logic/describe';
import { painPlan } from '../logic/pain';
import { Art } from './Art';
import { Icon, PainScale, Sheet } from './bits';
import { BoxingPlayer } from './BoxingPlayer';
import { Shapes, useDrawing } from './Mover';

const minutesOf = (seconds: number) => Math.round(seconds / 60);
export const gloveTime = (s: number) => (s < 60 ? `${s} seconds` : s === 60 ? '1 minute' : s === 90 ? '1½ minutes' : `${s / 60} minutes`);

/** The numbers on the gloves: yellow for the front hand, red for the back one. */
export const Gloves = ({ hits, small }: { hits: readonly Hit[]; small?: boolean }) => (
  <span className={`gloves${small ? ' small' : ''}`} role="img" aria-label={named(hits)}>
    {hits.map((h, i) => <span key={i} className={`glove ${HAND[h]}`}>{HIT_MARK[h]}{h.endsWith('b') && <small>body</small>}</span>)}
  </span>
);

/** The boxer showing one punch, over and over. */
export function Boxer({ hits, southpaw, seated, playing = false, beat = 700 }: { hits: readonly Hit[]; southpaw?: boolean; seated?: boolean; playing?: boolean; beat?: number }) {
  const b = { hits, beat, every: hits.length * beat + 900, ...(southpaw ? { southpaw } : {}), ...(seated ? { seated } : {}) };
  const ref = useDrawing(playing ? (ms) => boxerFrame(b, ms) : null);
  return <svg className="mover" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true"><g ref={ref}><Shapes shapes={boxerFrame(b, 0, true)} /></g></svg>;
}

/** On Today: a way in, with how this week is going. */
export function BoxingCard() {
  const app = useApp();
  const today = useToday();
  const { daysThisWeek: days, sessions } = boxingTotals(app.boxing, today);
  return (
    <a className="panel plain tile boxing-tile" href="#/boxing">
      <Art name="h-boxing" />
      <span><strong>Boxing <Icon name="next" size={20} /></strong><span className="quiet">{sessions === 0 ? 'Learn the first punches on your bag' : days < BOXING_DAYS ? `${days} of ${BOXING_DAYS} days this week` : `${days} days this week, goal met`}</span></span>
    </a>
  );
}

const SOUNDS = [
  ['voice', 'Voice', 'Calls out each punch', () => say('One, two')],
  ['bell', 'Round bell', 'Starts and ends each round', () => playBell(1)],
  ['clapper', 'Ten-second warning', 'A wooden clap near the end', playClapper],
  ['beeps', 'Beeps', 'Count you in, and mark a change of punches', () => playCount(true)],
] as const;
/** One switch for each sound. Turning one on plays it. */
export function BoxingSounds() {
  const { boxing } = useApp().settings;
  return (
    <>
      {SOUNDS.map(([key, name, about, play]) => (
        <label key={key} className="row setting"><span>{name}<span className="quiet small block">{about}</span></span>
          <input type="checkbox" className="switch" checked={boxing[key]} onChange={(e) => {
            store.saveSettings({ boxing: { ...boxing, [key]: e.target.checked } });
            if (e.target.checked) { prepareSound(); play(); } else if (key === 'voice') hush();
          }} /></label>
      ))}
      <p className="quiet small">Turning one on plays it. Nothing to hear? Take your phone off silent and turn the volume up.</p>
    </>
  );
}

const SAFE = 'boxing:safety';

export function Boxing({ section }: { section?: string }) {
  const app = useApp();
  const today = useToday();
  const { boxing: choice, painLimits, seen } = app.settings;
  const [pain, setPain] = useState<number | null>(() => app.sessions.find((s) => s.localDate === today && s.painBefore != null)?.painBefore ?? app.boxing.find((b) => b.localDate === today)?.painBefore ?? null);
  const [learning, setLearning] = useState<Technique | null>(null);
  const [combo, setCombo] = useState<Combo | null>(null);
  const [safety, setSafety] = useState<'read' | 'first' | null>(null);
  const [openSetup] = useState(section === 'setup');
  const numbers = useRef<HTMLElement>(null);
  useEffect(() => { if (openSetup) document.getElementById('setup')?.scrollIntoView(); }, []);
  const [going, setGoing] = useState<{ id: string; turn: number } | null>(null);
  const set = (patch: Partial<BoxingChoice>) => store.saveSettings({ boxing: { ...choice, ...patch } });
  const advice = pain === null ? null : painPlan(pain, painLimits);
  // Standing costs sore feet, so a sore day is a seated day.
  const seated = choice.seated || advice === 'reduced';
  const southpaw = choice.stance === 'southpaw';
  const turn = app.boxing.length;
  const parts = useMemo(() => buildBoxing({ ...choice, seated }, turn), [choice, seated, turn]);
  const drills = [...new Map(parts.flatMap((p) => (p.combo ? [[p.combo.hits.join(), p.combo] as const] : []))).values()];
  const best = suggestedLevel(app.boxing);

  const start = () => {
    prepareSound();
    // Phones only let a page talk if it first does so from a tap.
    if (choice.voice) say('Gloves on');
    store.mark('seen', { [SAFE]: localDate() });
    // Gives the phone's back button or swipe something to go back from, so it pauses instead of ending the workout.
    history.pushState({ boxing: true }, '');
    setGoing({ id: newId(), turn });
  };
  if (going) return <main><BoxingPlayer id={going.id} turn={going.turn} choice={{ ...choice, seated }} pain={pain} onLeave={() => { hush(); setGoing(null); }} /></main>;

  return (
    <main className="page boxing">
      <header className="hero">
        <Art name="h-boxing" eager />
        <h1 className="big">Boxing</h1><p className="soft sub">Set it up bare-handed. Once your gloves are on it runs by itself.</p>
      </header>

      <section>
        <PainScale id="pain-boxing" label="Foot and ankle pain" value={pain} onChange={setPain} />
        <p className="quiet note" role="status">
          {!advice ? 'Slide or tap to set how it feels right now.' : advice === 'rest' ? 'Best to rest today. The bag will wait.'
            : advice === 'reduced' ? 'Seated today, so your feet get the day off.' : 'Good to go.'}
        </p>
      </section>

      <section className="stack">
        <h2>How long?</h2>
        <div className="choices four" role="radiogroup" aria-label="Length">
          {LENGTHS.map((m) => (
            <button key={m} role="radio" aria-checked={choice.minutes === m} className="choice" onClick={() => set({ minutes: m })}>
              <b className="display">{m}</b><span>min</span><span className="quiet small">{roundsFor(m, choice.level)} rounds</span>
            </button>
          ))}
        </div>
      </section>

      <section className="stack">
        <h2>Which rounds?</h2>
        <div className="choices" role="radiogroup" aria-label="Level">
          {([1, 2, 3] as Level[]).map((l) => (
            <button key={l} role="radio" aria-checked={choice.level === l} className="choice wide" onClick={() => set({ level: l })}>
              <strong>{LEVELS[l].name}{l === best && <em>Suggested</em>}</strong><span className="quiet">{LEVELS[l].about}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="stack">
        <div className="row"><h2>Today's drills</h2><span className="quiet small">About {minutesOf(lengthOf(parts) - choice.gloves)} min</span></div>
        <ul className="drills">
          {drills.map((c) => <li key={c.hits.join()}><button className="drill" onClick={() => setCombo(c)}><Gloves hits={c.hits} small /><span className="soft">{named(c.hits)}</span><Icon name="next" /></button></li>)}
        </ul>
        <button className="text-link" onClick={() => numbers.current!.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' })}>New to the numbers? See each punch</button>
      </section>

      {advice !== 'rest' && (
        <button className="btn big-btn primary stick" disabled={!advice} onClick={() => (seen[SAFE] ? start() : setSafety('first'))}>{advice ? 'Start, then gloves on' : 'Set your pain score to start'}</button>
      )}

      <section ref={numbers} className="numbers">
        <h2>What the numbers mean</h2>
        <p className="quiet sub">Every punch has a number. Yellow is your front hand, red is your back one.</p>
        <ul className="technique-grid">
          {TECHNIQUES.map((t) => (
            <li key={t.id}><button className="panel technique" onClick={() => setLearning(t)}><Boxer hits={t.hit ? [t.hit] : []} southpaw={southpaw} /><strong>{t.name}</strong></button></li>
          ))}
        </ul>
        {seen[SAFE] && <button className="text-link" onClick={() => setSafety('read')}>Looking after your hands and feet</button>}
      </section>

      <details className="panel" id="setup" open={openSetup}>
        <summary><h2>Set-up and sounds</h2><Icon name="down" /></summary>
        <div className="stack">
          <label className="row setting"><span>Front hand<span className="quiet small block">Left, if you're right-handed</span></span>
            <select value={choice.stance} onChange={(e) => set({ stance: e.target.value as BoxingChoice['stance'] })}>
              <option value="orthodox">Left</option><option value="southpaw">Right</option>
            </select></label>
          <label className="row setting"><span>Sit on the bench<span className="quiet small block">Punch seated, with no weight on your feet</span></span>
            <input type="checkbox" className="switch" checked={seated} disabled={advice === 'reduced'} onChange={(e) => set({ seated: e.target.checked })} /></label>
          <label className="row setting"><span>Time to get gloves on</span>
            <select value={choice.gloves} onChange={(e) => set({ gloves: Number(e.target.value) })}>{GLOVE_TIMES.map((s) => <option key={s} value={s}>{gloveTime(s)}</option>)}</select></label>
          <p className="quiet small">Prop your phone at chest height, either way up, where a stray glove can't reach it.</p>
          <h3>Sounds</h3>
          <BoxingSounds />
        </div>
      </details>

      {app.boxing.length > 0 && <Rounds today={today} />}

      {learning && (
        <Sheet title={learning.name} onClose={() => setLearning(null)}>
          <div className="stretch-picture"><Boxer hits={learning.hit ? [learning.hit] : []} southpaw={southpaw} playing beat={1300} /></div>
          <p className="soft">{learning.about}{learning.hit && HAND[learning.hit] !== 'move' && ` For you, that's your ${(HAND[learning.hit] === 'lead') === southpaw ? 'right' : 'left'} hand.`}</p>
          <ol className="cues">{learning.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          <dl className="tips"><div><dt>Watch for</dt><dd>{learning.watch}</dd></div></dl>
        </Sheet>
      )}
      {combo && (
        <Sheet title={named(combo.hits)} onClose={() => setCombo(null)}>
          <div className="stretch-picture"><Boxer hits={combo.hits} southpaw={southpaw} seated={seated} playing beat={900} /></div>
          <Gloves hits={combo.hits} />
          <p className="soft">{combo.cue}</p>
          <ul className="list">
            {TECHNIQUES.filter((t) => t.hit && combo.hits.includes(t.hit)).map((t) => (
              <li key={t.id}><button className="list-main" onClick={() => { setCombo(null); setLearning(t); }}><strong>{t.name}</strong><span className="quiet">See how it's done</span></button><Icon name="next" /></li>
            ))}
          </ul>
        </Sheet>
      )}
      {safety && (
        <Sheet title={safety === 'first' ? 'Before your first round' : 'Hands and feet'} onClose={() => setSafety(null)}>
          <ul className="ticks">{SAFETY.map((s) => <li key={s}>{s}</li>)}</ul>
          {safety === 'first' && <button className="btn primary" onClick={() => { setSafety(null); start(); }}>Got it, start</button>}
        </Sheet>
      )}
    </main>
  );
}

function Rounds({ today }: { today: string }) {
  const { boxing } = useApp();
  const totals = boxingTotals(boxing, today);
  const goals = boxingGoals(boxing);
  const next = goals.find((g) => !g.reached);
  const xp = boxingXp(boxing);
  const recent = [...boxing].sort((a, b) => b.startedAt - a.startedAt).slice(0, 8);
  return (
    <section className="stack">
      <h2>Your rounds</h2>
      <div className="tiles">
        <div className="panel"><strong className="display">{totals.rounds.toLocaleString('en-GB')}</strong><span>rounds</span></div>
        <div className="panel"><strong className="display">{totals.minutes.toLocaleString('en-GB')}</strong><span>min punching</span></div>
        <div className="panel"><strong className="display">{totals.week}</strong><span>this week</span></div>
      </div>
      {next && (
        <div>
          <div className="row small"><span className="soft">Next: {plural(next.goal, 'round')}</span><span className="quiet">{totals.rounds} of {next.goal}</span></div>
          <div className="bar goal-bar"><div style={{ transform: `scaleX(${totals.rounds / next.goal})` }} /></div>
        </div>
      )}
      <ul className="medals" aria-label="Milestones">
        {goals.filter((g) => g.reached).map((g) => <li key={g.goal}><b className="display">{g.goal}</b><span className="quiet small">{shortDate(g.reached!, today)}</span></li>)}
      </ul>
      <ul className="list panel">
        {recent.map((b) => (
          <li key={b.id}>
            <div className="list-main"><strong>{b.done} of {plural(b.rounds, 'round')}</strong><span className="quiet">{shortDate(b.localDate, today)}, {LEVELS[b.level].name.toLowerCase()}{b.seated && ', seated'}{xp.get(b.id)! > 0 && `. ${xp.get(b.id)} XP`}</span></div>
            <button className="chip" aria-label={`Remove boxing from ${shortDate(b.localDate, today)}`} onClick={() => store.edit('Boxing removed', [{ remove: 'boxing', id: b.id }])}>Remove</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
