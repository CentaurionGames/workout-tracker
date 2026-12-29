import { useEffect, useState, type ReactNode } from 'react';
import { ring } from '../app/sound';
import { useWide } from '../app/hooks';
import { useRewards } from '../app/rewards';
import { store, useApp, useExercise } from '../app/store';
import { BadgeArt, BossArt, CRATE_ART, Medal, SmallArt, Tower } from '../game/art';
import { levelFor } from '../game/levels';
import { BADGES, BOSSES, COSTUMES, CRATES, FACTS, factId, GHOST, LAST_KNOWN_RANK, RANKS, SCOUTS, type FactLadder } from '../game/secrets';
import { bossOf, factLine } from '../game/show';
import { Icon } from './bits';
import { Crate, NumberWall, Replay, Reunion, TitleMaker, tonnes } from './Crate';
import { Looks } from './Looks';

const LADDERS: [FactLadder, string][] = [['weight', 'Lifted'], ['height', 'Climbed, for fun'], ['reps', 'Reps'], ['rest', 'Time spent resting']];
const amount = (ladder: FactLadder, n: number): string =>
  ladder === 'weight' ? tonnes(n) : ladder === 'height' ? (n < 10_000 ? `${Math.round(n).toLocaleString('en-GB')} m` : `${Math.round(n / 1000).toLocaleString('en-GB')} km`)
  : ladder === 'reps' ? Math.round(n).toLocaleString('en-GB') : n < 10 ? `${n.toFixed(1)} h` : `${Math.round(n)} h`;

/** Everything found so far, and only a hint of the rest. */
export function Collection({ part }: { part: string }) {
  const { settings } = useApp();
  const { shown } = useRewards();
  // Worked out on arrival, so the dots stay until the owner leaves.
  const [fresh] = useState(() => new Set(shown.fresh));
  useEffect(() => {
    store.mark('found', shown.dates);
    if (part !== 'looks') store.mark('seen', Object.fromEntries(Object.entries(shown.dates).filter(([id]) => !id.startsWith('crate:'))));
  }, [shown.dates, part]);
  if (part === 'looks' || settings.extras === 'off') {
    return <main className="page collection"><header className="row gap12 row start"><a className="icon-btn" href={settings.extras === 'off' ? '#/settings' : '#/collection'} aria-label="Back"><Icon name="back" /></a><h1>Themes and dials</h1></header><Looks /></main>;
  }
  return <Everything fresh={fresh} />;
}

function Everything({ fresh }: { fresh: ReadonlySet<string> }) {
  const { settings } = useApp();
  const exercise = useExercise();
  const { journey, shown } = useRewards();
  const wide = useWide();
  const [crate, setCrate] = useState<number | null>(null);
  const [open, setAll] = useState<ReadonlySet<FactLadder>>(new Set());
  const { level } = levelFor(journey.xp);
  const { has, opened } = shown;
  const dot = (id: string) => fresh.has(id) && <i className="dot" role="img" aria-label="New" />;
  const rank = shown.ranks.at(-1)!;
  const beaten = [...has].filter((id) => id.startsWith('boss:'));
  const faces = BOSSES.filter((b) => beaten.some((id) => bossOf(id) === b));
  const met = BOSSES.filter((b) => !faces.includes(b) && Object.keys(settings.seen).some((id) => id.startsWith('met:') && bossOf(`boss:${id.slice(4)}`) === b));
  const known = BOSSES.filter((b) => [16, 18.5, 24].includes(b.kg ?? 0) && !faces.includes(b) && !met.includes(b));
  const others = faces.length + met.length + known.length < BOSSES.length;
  const ghostWins = [...has].filter((id) => id.startsWith('ghost:'));
  const scouts = [...new Set([...has].filter((id) => id.startsWith('scout:')).map((id) => Number(id.split(':')[2])))];
  const nextCrate = CRATES.find((c) => !has.has(`crate:${c.n}`));
  const trophies: { id: string; art: ReactNode; name: string }[] = [
    { id: 'dumbbell', art: <SmallArt id={opened.has('crate:20') ? 'goldbell' : 'dumbbell'} size={84} />, name: opened.has('crate:20') ? 'A tiny gold dumbbell' : 'A tiny dumbbell' },
    ...faces.map((b) => ({ id: b.id, art: <SmallArt id={`trophy-${b.id}`} size={84} />, name: b.trophy })),
    ...CRATES.filter((c) => c.art && opened.has(`crate:${c.n}`)).map((c) => ({ id: c.art!, art: <SmallArt id={c.art!} size={84} />, name: c.name })),
    ...(ghostWins.length > 0 ? [{ id: 'you', art: <SmallArt id="trophy-you" size={84} />, name: 'An old photograph' }] : []),
    ...(opened.has('crate:11') ? [{ id: 'tower', art: opened.has('crate:18') ? <Tower size={84} lighthouse={opened.has('crate:18')} door={opened.has('crate:20')} /> : <SmallArt id="tower" size={84} />, name: 'The Hundred' }] : []),
  ];
  const tap = (id: string, i: number) => { if (id === 'gorrik' || opened.has('crate:16')) ring(i); };
  return (
    <main className="page collection">
      <header className="row gap12">
        <div><div className="row gap12 start">{!wide && <a className="icon-btn" href="#/" aria-label="Back to Today"><Icon name="back" /></a>}<h1>Collection</h1></div>
          <p className="quiet sub">{has.size} found. Level {level}, {rank.name}{stars(level)}</p>
          {settings.title.length === 2 && <p className="title-now">{settings.title.join(' ')}</p>}
        </div>
        <Medal rank={rank.id} size={104} />
      </header>

      {shown.waiting.length > 0 ? (
        <section className="panel recap-rank">
          <SmallArt id="closed" size={112} /><div className="grow stack gap10"><div><h2>{shown.waiting.length === 1 ? 'A crate is waiting' : `${shown.waiting.length} crates are waiting`}</h2></div>
            <button className="btn primary" onClick={() => setCrate(shown.waiting[0]!.n)}>Open {shown.waiting.length === 1 ? 'it' : 'one'}</button></div>
        </section>
      ) : nextCrate && <p className="quiet">Next crate in {nextCrate.sessions - journey.sessions} {nextCrate.sessions - journey.sessions === 1 ? 'session' : 'sessions'}.</p>}

      <a className="panel row plain setting-link" href="#/collection/looks"><span><strong>Themes and dials</strong><span className="quiet">{shown.themes.length} themes, {shown.finishes.length} dials</span></span><Icon name="next" /></a>

      <section className="stack gap10">
        <h2>Trophy shelf</h2>
        {opened.has('crate:1') ? (
          <ul className={`shelf${has.has('badge:full-house') ? ' lit' : ''}`}>
            {trophies.map((t, i) => <li key={t.id}><button className="trophy" onClick={() => tap(t.id, i)}>{t.art}<span>{t.name}</span></button></li>)}
          </ul>
        ) : <p className="quiet">Nowhere to put anything yet.</p>}
        <ul className="badges">
          {BADGES.map((b) => {
            const got = has.has(`badge:${b.id}`);
            return <li key={b.id}><BadgeArt id={got || b.goal ? b.id : '?'} got={got} />{dot(`badge:${b.id}`)}
              <strong className="small">{got || b.goal ? b.name : '?'}</strong>{(got || b.goal) && <span className="quiet small">{got ? b.card : b.goal}</span>}</li>;
          })}
        </ul>
      </section>

      <section className="stack gap10">
        <h2>Ranks</h2>
        <ol className="list panel">
          {RANKS.filter((r) => r.level <= LAST_KNOWN_RANK || shown.ranks.includes(r)).map((r) => {
            const got = shown.ranks.includes(r);
            return <li key={r.id} className={got ? '' : 'dim'}><Medal rank={r.id} size={64} hidden={!got} />
              <div className="list-main"><strong>{r.name}{dot(`rank:${r.level}`)}</strong><span className="quiet">{got ? r.card : `Level ${r.level}`}</span></div></li>;
          })}
          {shown.ranks.length < RANKS.length && <li className="dim"><span className="unknown" aria-hidden="true">?</span><div className="list-main"><strong>???</strong><span className="quiet">{shown.ranks.some((r) => r.level >= LAST_KNOWN_RANK) ? `There is something after ${rank.name}` : 'There is something after Titan'}</span></div></li>}
        </ol>
      </section>

      <section className="stack gap10">
        <h2>Bosses</h2>
        <ul className="gallery">
          {faces.map((b) => {
            const on = beaten.filter((id) => bossOf(id) === b).map((id) => id.split(':')[1]!);
            return <li key={b.id}><BossArt id={b.id} size={136} />{beaten.some((id) => bossOf(id) === b && fresh.has(id)) && <i className="dot" role="img" aria-label="New" />}<strong>{b.name}</strong>
              <span className="quiet small">{on.map((id) => `${exercise(id).name}${on.length > 1 && COSTUMES[id] ? ` (${COSTUMES[id]})` : ''}`).join(', ')}</span></li>;
          })}
          {met.map((b) => <li key={b.id}><BossArt id={b.id} size={136} hidden /><strong>{b.name}</strong><span className="quiet small">Still standing</span></li>)}
          {known.map((b) => <li key={b.id}><BossArt id={b.id} size={136} hidden /><strong>The {b.kg}</strong></li>)}
          {others && <li><div className="nobody" aria-hidden="true">?</div><strong>???</strong></li>}
          {(ghostWins.length > 0 || [...has].some((id) => id.startsWith('ghost-met:'))) && <li><BossArt id="you" size={136} /><strong>{GHOST.name}</strong><span className="quiet small">{ghostWins.length > 0 ? GHOST.won : GHOST.waiting}</span></li>}
        </ul>
        {scouts.length > 0 && <ul className="facts">{scouts.sort((a, b) => a - b).map((kg) => <li key={kg}><SmallArt id={`scout-${kg}`} /><span>{SCOUTS[kg]!.name}: “{SCOUTS[kg]!.line}”</span></li>)}</ul>}
      </section>

      {LADDERS.map(([ladder, title]) => {
        const all = FACTS.filter((f) => f.ladder === ladder);
        const got = all.filter((f) => has.has(factId(f)));
        const ahead = all.filter((f) => !has.has(factId(f))).slice(0, 3);
        return (
          <section key={ladder} className="stack gap10">
            <div className="row baseline"><h2>{title}</h2><span className="soft">{amount(ladder, journey.totals[ladder])}</span></div>
            <ul className="facts panel">
              {ahead.map((f, i) => <li key={f.total} className="blurred"><SmallArt id={f.art} hidden />{i === 0 ? <span className="quiet">{amount(ladder, f.total - journey.totals[ladder])} to go</span> : <span className="sr">Something further on</span>}</li>).reverse()}
              {[...got].reverse().slice(0, open.has(ladder) ? got.length : 3).map((f) => <li key={f.total}><SmallArt id={f.art} /><span>{factLine(f, has)}{f.line.startsWith(amount(ladder, f.total)) ? '' : <span className="quiet small">{amount(ladder, f.total)}</span>}</span>{dot(factId(f))}</li>)}
              {got.length > 3 && !open.has(ladder) && <li><button className="chip" onClick={() => setAll(new Set([...open, ladder]))}>Show all {got.length}</button></li>}
            </ul>
          </section>
        );
      })}

      {opened.size > 0 && (
        <section className="stack gap10">
          <h2>Opened crates</h2>
          <ul className="swatches">{CRATES.filter((c) => opened.has(`crate:${c.n}`)).map((c) => (
            <li key={c.n}><button className="swatch" onClick={() => setCrate(c.n)}><SmallArt id={c.art ?? (c.from ? 'letter' : CRATE_ART[c.n - 1]!)} size={72} />{c.name}</button></li>))}</ul>
        </section>
      )}
      {opened.has('crate:14') && <details className="panel"><summary><h2>Title maker</h2><Icon name="down" /></summary><TitleMaker /></details>}
      {opened.has('crate:12') && <details className="panel"><summary><h2>Group picture</h2><Icon name="down" /></summary><Reunion /></details>}
      {opened.has('crate:10') && <Later title="Replay"><Replay /></Later>}
      {opened.has('crate:5') && <Later title="Number wall"><NumberWall /></Later>}
      {crate !== null && <Crate key={crate} n={crate} onClose={() => setCrate(null)} />}
    </main>
  );
}

/** Only starts once it is opened. */
function Later({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <details className="panel" onToggle={(e) => setOpen(e.currentTarget.open)}><summary><h2>{title}</h2><Icon name="down" /></summary>{open && <div className="stack">{children}</div>}</details>;
}

/** One small star for each ten levels past the last rank. */
export const stars = (level: number): string => (level >= 110 ? ` ${'★'.repeat(Math.floor((level - 100) / 10))}` : '');
