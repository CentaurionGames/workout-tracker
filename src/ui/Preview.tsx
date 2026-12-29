/* SPOILERS. Only for checking drawings and moments while developing. It is left out of the published app. */
import { useEffect } from 'react';
import { paint, themeOf } from '../app/look';
import { store } from '../app/store';
import { Dial } from './Dial';
import { Crate } from './Crate';
import { Moment, Recap } from './Moments';
import { Mover } from './Mover';
import { MOVES } from '../figure/moves';
import { boxerFrame } from '../figure/boxer';
import { HIT_NAME, type Hit } from '../config/boxing';
import { Shapes } from './Mover';
import { BadgeArt, BossArt, CRATE_ART, scoutArt, SmallArt, Tower } from '../game/art';
import { BADGES, BOSSES, COSTUMES, FACTS, RANKS, SCOUTS } from '../game/secrets';

export default function Preview({ what }: { what: string }) {
  const [view = 'bosses', ...rest] = what.split('.');
  const theme = rest.join('.') || 'dial-blue';
  useEffect(() => { if (!view.match(/moment|crate|recap/)) paint(themeOf(theme)); }, [theme, view]);
  if (view === 'recap') return <Recap />;
  if (view === 'crate') return <Crate n={Number(theme)} onClose={() => {}} />;
  // Such as #/preview/moment.rank:15 or #/preview/moment.boss:curl:16
  if (view === 'moment') return <Moment reward={{ id: theme, kind: theme.split(':')[0] as 'rank', sessionId: store.get().sessions.at(-1)?.id ?? '', date: '2026-01-01', exerciseId: theme.startsWith('rank') ? undefined : theme.split(':')[1]!.length > 4 ? theme.split(':')[1] : 'flat-press' }} onClose={() => {}} />;
  if (view === 'dials') {
    const rest = theme === 'rest' ? 0.6 : null;
    return <main style={{ padding: 20, display: 'grid', gridTemplateColumns: 'repeat(4, 270px)', gap: 24, ['--dial' as string]: '260px' }}>{['blue', ...RANKS.map((r) => r.id)].map((f, i) => (
      <div key={f} style={{ position: 'relative', height: 270 }}><Dial weights={[0, 5, 8, 10.5, 13.5, 16, 18.5, 24]} kg={13.5} onChange={() => {}} locked={rest !== null} rest={rest} finish={f} snow={i === 0 && theme === 'snow'}
        number={theme === 'numbers' ? ['plain', 'stencil', 'scoreboard', 'engraved'][i % 4] : 'plain'} scene={rest ? ['ring', 'moon', 'tide', 'recital'][i % 4] : 'ring'}><div className="dial-n">{rest ? '1:20' : '13.5'}</div><div className="quiet">kg each</div></Dial></div>))}</main>;
  }
  const grid = (items: { key: string; art: React.ReactNode }[]) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>{items.map((x) => <div key={x.key} style={{ width: 'min-content', fontSize: 12 }}>{x.art}{x.key}</div>)}</div>
  );
  return (
    <main style={{ padding: 20 }}>
      {view === 'punches' && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 12 }}>{(Object.keys(HIT_NAME) as Hit[]).flatMap((h) => [0, 1].map((s) => <div key={h + s} style={{ fontSize: 12 }}><svg className="mover" viewBox="0 0 240 180"><Shapes shapes={boxerFrame({ hits: [h], beat: 500, every: 2000, southpaw: s === 1, seated: s === 1 }, 215)} /></svg>{HIT_NAME[h]}</div>))}</div>}
      {view === 'moves' && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '26px 12px' }}>{Object.keys(MOVES).flatMap((m) => [0, 1].map((t) => <div key={m + t} style={{ fontSize: 12 }}><Mover id={m} at={t} />{m}</div>))}</div>}
      {view === 'bosses' && grid([...BOSSES.map((b) => ({ key: b.id, art: <BossArt id={b.id} size={220} /> })), { key: 'you', art: <BossArt id="you" size={220} /> }])}
      {view === 'wear' && grid(Object.keys(COSTUMES).flatMap((e) => ['pip', 'gorrik', 'bramblehide'].map((b) => ({ key: `${b} ${e}`, art: <BossArt id={b} exerciseId={e} rematch size={150} /> }))))}
      {view === 'small' && grid([...FACTS.map((f) => ({ key: f.art, art: <SmallArt id={f.art} size={84} /> })), ...BOSSES.map((b) => ({ key: `T ${b.id}`, art: <SmallArt id={`trophy-${b.id}`} size={84} /> })),
        { key: 'T you', art: <SmallArt id="trophy-you" size={84} /> }, ...CRATE_ART.map((c, i) => ({ key: `${i} ${c}`, art: <SmallArt id={c} size={84} /> })),
        ...Object.keys(SCOUTS).map((k) => ({ key: k, art: <SmallArt id={scoutArt(Number(k))} size={84} /> })), { key: 'hidden', art: <SmallArt id="elephant" size={84} hidden /> }])}
      {view === 'badges' && grid([...BADGES.map((b) => ({ key: b.id, art: <BadgeArt id={b.id} got size={90} /> })), { key: 'no', art: <BadgeArt id="?" got={false} size={90} /> },
        { key: 'tower', art: <Tower /> }, { key: 'tower2', art: <Tower lighthouse door size={300} /> }])}
    </main>
  );
}
