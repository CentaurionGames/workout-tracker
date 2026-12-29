/*
 * SPOILERS. Owner: please close this file. It holds drawings the app will show you in time.
 */
import type { CSSProperties } from 'react';
import { artUrl } from '../ui/Art';
import { BOSSES, RANKS } from './secrets';

/* Three flat tones in the theme colour, darkest first, for the tower. */
const A = (d: string) => <path className="t1" d={d} />;
const B = (d: string) => <path className="t2" d={d} />;
const C = (d: string) => <path className="t3" d={d} />;
/** An outline in one of the tones. */
const L = (d: string, tone: string, width = 4) => <path className={`l${tone}`} d={d} strokeWidth={width} />;
const dot = (x: number, y: number, r: number, tone: string) => <circle key={[x, y, r, tone].join()} className={`t${tone}`} cx={x} cy={y} r={r} />;

/* ---------- Bosses, rendered from design/art ---------- */

const FACE: Record<string, string> = { ...Object.fromEntries(BOSSES.map((b, i) => [b.id, `b${String(i + 1).padStart(2, '0')}`])), you: 'b11', 'pip-asleep': 'b01z' };
/** The colour of the light each one stands in. */
const LIGHT: Record<string, string> = {
  pip: '#C2352B', sevenknots: '#B98A3C', brasswick: '#1F7A57', bramblehide: '#5A8F3A', gorrik: '#B5622A', basalta: '#5B6FB8', ondrax: '#1F8FB0', drawbridge: '#B8935A',
  pendulum: '#4A4FC0', tidewarden: '#1C8C93', you: '#6C7F95',
};
export const lightOf = (id: string): CSSProperties => ({ '--arena': LIGHT[id] ?? '#4A545F' }) as CSSProperties;
/* What a returning boss wears: something behind, something in front, or both. */
const WEAR: Record<string, string> = {
  'flat-press': 'f', 'incline-press': 'bf', 'chest-row': 'bf', 'shoulder-press': 'b', 'lateral-raise': 'b', curl: 'b', 'triceps-kickback': 'b', 'close-grip-press': 'bf',
  'rear-delt-fly': 'b', 'romanian-deadlift': 'b', 'leg-curl': 'b', 'leg-extension': 'f',
};
/** Where each face is, across and down, and how far to zoom in to fill a small circle with it. */
const CLOSE: Record<string, [number, number, number]> = {
  pip: [0.5, 0.42, 1.8], sevenknots: [0.46, 0.32, 2.1], brasswick: [0.5, 0.36, 2], bramblehide: [0.5, 0.65, 1.9], gorrik: [0.5, 0.32, 2.1], basalta: [0.5, 0.33, 2],
  ondrax: [0.5, 0.16, 2.6], drawbridge: [0.5, 0.5, 1.7], pendulum: [0.48, 0.4, 1.7], tidewarden: [0.5, 0.46, 2], you: [0.5, 0.18, 2.2],
};
const layer = (name: string, className = '') => <img key={name + className} src={artUrl(name)} className={className} alt="" draggable={false} decoding="sync" />;

/**
 * `close` fills the space with its face. `dazed` shows it staggered, `falling` goes from one to the other as it is hit, and `alive` lets it breathe.
 */
export function BossArt({ id, exerciseId, rematch, size = 120, hidden, close, dazed, falling, alive }: {
  id: string; exerciseId?: string | undefined; rematch?: boolean; size?: number | string; hidden?: boolean; close?: boolean; dazed?: boolean; falling?: boolean; alive?: boolean;
}) {
  const wear = (rematch && exerciseId && WEAR[exerciseId]) || '';
  const face = FACE[id]!;
  const swings = id in FACE && id !== 'you' && id !== 'pip-asleep';
  const now = dazed && swings ? `${face}s` : face;
  const [x, y, zoom] = CLOSE[id] ?? [0.5, 0.5, 1];
  if (close) return <span className="boss-art close" style={{ width: size, height: size }} aria-hidden="true"><span style={{ transform: `translate(${(0.5 - x) * zoom * 100}%, ${(0.5 - y) * zoom * 100}%) scale(${zoom})` }}>{layer(now, 'face')}</span></span>;
  return (
    <span className={`boss-art${hidden ? ' in-shadow' : ''}${alive ? ' alive' : ''}${falling && swings ? ' falling' : ''}`} style={{ width: size, height: size }} aria-hidden="true">
      {wear.includes('b') && layer(`w-${exerciseId}-b`, 'wear')}
      {rematch && exerciseId === 'one-arm-row' ? <>{layer(now, 'half')}{layer(now, 'half other')}</> : layer(now, 'face')}
      {falling && swings && layer(`${face}s`, 'face after')}
      {wear.includes('f') && layer(`w-${exerciseId}-f`, 'wear')}
    </span>
  );
}

/** The medal for a rank. One not reached yet is only a shape. */
export const Medal = ({ rank, size = 48, hidden }: { rank: string; size?: number | string; hidden?: boolean }) => (
  <img className={`medal${hidden ? ' in-shadow' : ''}`} src={artUrl(`r${String(RANKS.findIndex((r) => r.id === rank) + 1).padStart(2, '0')}`)} style={{ width: size, height: size }} alt="" draggable={false} decoding="async" />
);
const RENDERED: Record<string, string> = { closed: 'c1', open: 'c2', pip: 'b01', ...Object.fromEntries(Object.entries(FACE).filter(([id]) => id !== 'pip-asleep').map(([id, face]) => [`trophy-${id}`, face.replace('b', 't')])) };

/* ---------- Everything smaller, rendered from design/art ---------- */

const numbered = (letter: string, names: string): Record<string, string> => Object.fromEntries(names.split(' ').map((name, i) => [name, letter + String(i + 1).padStart(2, '0')]));
const SMALL: Record<string, string> = { ...RENDERED, ...numbered('m',
  'panda moa croc rhino seal elephant trex shark humpback sperm blue car bus truck tank loco airliner '
  + 'a380 jumbo antonov orbiter hubble iss shuttle saturn starship liner eiffel skytower burj torch cone aoraki kili '
  + 'everest olympus space orbit capsule tree stack tally heart chair sofa arm clock crown dumbbell shelf sound '
  + 'swatch moon wall letter number replay tower reunion recital title dial forge lighthouse credits door plant lamp '
  + 'mug bench globe fish teapot boat cactus radio cushion cat snail moths gargoyle giraffe boot goldbell piano'
) };
const PIN = numbered('g',
  'first-plate full-week both-sides click-up mondays ten-down giant-slayer the-set quarter-year whole-dial wise-call plan-b '
  + 'welcome-back ice-cold manual symmetry long-way one-hit palindrome round-trip deep-breath nice-hat full-house'
);
const SCOUT_ART: Record<string, string> = { 8: 'snail', 10.5: 'moths', 11.5: 'gargoyle', 20.5: 'giraffe', 23: 'boot' };
export const scoutArt = (kg: number): string => SCOUT_ART[kg] ?? 'dumbbell';
/** What each crate looks like once open. */
export const CRATE_ART = ['shelf', 'sound', 'swatch', 'moon', 'wall', 'pip', 'swatch', 'letter', 'number', 'replay', 'tower', 'reunion', 'recital', 'title', 'dial', 'forge', 'letter', 'lighthouse', 'credits', 'door'];

/** The file each picture is kept in, without its ending. */
export const smallName = (id: string): string | undefined => SMALL[id.startsWith('scout-') ? scoutArt(Number(id.slice(6))) : id];
export const pinName = (id: string): string => PIN[id] ?? 'g24';

/** One of the smaller pictures. `hidden` shows only a blurred shape. */
export function SmallArt({ id, size = 72, hidden, className = '' }: { id: string; size?: number; hidden?: boolean; className?: string }) {
  const name = smallName(id)!;
  return <img className={`small-art${hidden ? ' in-shadow' : ''} ${className}`} src={artUrl(name)} style={{ width: size, height: size }} alt="" draggable={false} decoding="async" />;
}

/** An achievement badge. One not earned yet has no colour, and an unknown one is a question mark. */
export const BadgeArt = ({ id, got, size = 92 }: { id: string; got: boolean; size?: number }) => (
  <img className={`small-art${got || !PIN[id] ? '' : ' not-yet'}`} src={artUrl(pinName(id))} style={{ width: size, height: size }} alt="" draggable={false} decoding="async" />
);

/** A tower with one window for each session, up to 100. Later it gains a lighthouse and an open door. */
export function Tower({ lit = 100, lighthouse, door, size = 200 }: { lit?: number; lighthouse?: boolean; door?: boolean; size?: number }) {
  return (
    <svg className="art tower" viewBox="0 0 100 200" height={size} width={size / 2} aria-hidden="true">
      {lighthouse ? <image href={artUrl('b10')} x="24" y="-6" width="52" height="52" /> : <>{L('M50 22V4', '2', 2)}{C('M50 4l12 4-12 4z')}</>}
      {A('M12 34h76v160H12z')}{B('M8 28h84v8H8z')}{A('M2 192h96v6H2z')}
      {Array.from({ length: 100 }, (_, i) => {
        const [x, y] = [i % 10, 9 - Math.floor(i / 10)];
        return <path key={i} className={i < lit ? 't3 window' : 'tk'} style={{ animationDelay: `${i * 22}ms` }} d={`M${16.5 + x * 7} ${42 + y * 12}h4v7h-4z`} />;
      })}
      {door ? <>{C('M40 194v-22c0-10 20-10 20 0v22z')}<image href={artUrl(SMALL.goldbell!)} x="42" y="177" width="16" height="16" /></> : <>{B('M40 194v-22c0-10 20-10 20 0v22z')}{dot(56, 182, 1.5, '3')}</>}
    </svg>
  );
}
