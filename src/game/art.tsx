/*
 * SPOILERS. Owner: please close this file. It holds drawings the app will show you in time.
 */
import type { ReactNode } from 'react';

/* Three flat tones in the theme colour, darkest first, plus k for near-black details. */
const A = (d: string) => <path className="t1" d={d} />;
const B = (d: string) => <path className="t2" d={d} />;
const C = (d: string) => <path className="t3" d={d} />;
const K = (d: string) => <path className="tk" d={d} />;
/** An outline in one of the tones. */
const L = (d: string, tone: string, width = 4) => <path className={`l${tone}`} d={d} strokeWidth={width} />;
const dot = (x: number, y: number, r: number, tone: string) => <circle key={[x, y, r, tone].join()} className={`t${tone}`} cx={x} cy={y} r={r} />;

const pip = (asleep: boolean) => <>
    {A('M38 46L22 20L46 34ZM82 46L98 20L74 34Z')}
    {A('M60 26c18 0 27 12 27 27 0 14-11 24-27 24S33 67 33 53c0-15 9-27 27-27z')}
    {A('M44 74h32l6 34H38z')}{L('M78 88c16 2 22 10 20 20', '1', 5)}{A('M92 104l12-4-2 13z')}
    {asleep ? L('M44 51c3 4 9 4 12 0M64 51c3 4 9 4 12 0', '3', 3) : <>{dot(50, 50, 6, '3')}{dot(70, 50, 6, '3')}{dot(51.5, 50, 2.6, 'k')}{dot(71.5, 50, 2.6, 'k')}
    {L('M41 40l14 4M79 40l-14 4', 'k', 3.5)}</>}
    {L('M50 62c6 6 14 6 21 0', '3', 3)}
    {dot(50, 88, 22, '2')}<circle className="l3" cx="50" cy="88" r="17" strokeWidth="2.5" />
    <text className="t3" x="50" y="97" fontSize="26" fontWeight="700" textAnchor="middle">6</text>
    {L('M44 106v7M76 106v7', '1', 7)}
  </>;
const BOSS: Record<string, ReactNode> = {
  pip: pip(false), 'pip-asleep': pip(true),
  sevenknots: <>
    {L('M60 40C40 52 80 62 60 74S42 94 60 112M60 40C80 52 40 62 60 74s18 20 0 38', '2', 9)}
    {L('M60 48C40 50 28 62 32 80M60 48c20 2 34 8 30 26', '1', 8)}
    {dot(32, 82, 7, '2')}{dot(90, 76, 7, '2')}
    {dot(60, 57, 8, '1')}{dot(60, 75, 9, '1')}{dot(60, 94, 8, '1')}
    {A('M60 8c13 0 20 9 20 20S72 48 60 48 40 39 40 28 47 8 60 8z')}
    {L('M42 24c10-8 26-8 36 0M41 33c12 6 26 6 38 0', '2', 4)}
    {dot(53, 28, 3, '3')}{dot(67, 28, 3, '3')}{L('M55 39h10', '3', 2.5)}
    {L('M76 18c14-8 22 0 18 10s4 12 10 8', '3', 4)}
    {L('M28 80h8M86 74h8M54 57h12M53 75h14M54 94h12', '3', 2)}
  </>,
  brasswick: <>
    {A('M26 112V74c0-12 10-18 34-18s34 6 34 18v38z')}{B('M52 58h16v54H52z')}{[70, 84, 98].map((y) => dot(60, y, 3.2, '3'))}
    {A('M36 22h48v8H36z')}{A('M42 6h36v18H42z')}{B('M42 17h36v5H42z')}
    {B('M60 24c15 0 24 9 24 22s-9 20-24 20-24-7-24-20 9-22 24-22z')}
    {K('M60 32a6.5 6.5 0 0 1 3.6 12L67 53H53l3.4-9A6.5 6.5 0 0 1 60 32z')}
    {L('M58 57c-5-6-12-4-14 1s4 8 8 5 1-9-6-9-14 4-18 10c-3 4-9 3-9-2', '3', 3.5)}
    {L('M62 57c5-6 12-4 14 1s-4 8-8 5-1-9 6-9 14 4 18 10c3 4 9 3 9-2', '3', 3.5)}
    {dot(30, 92, 8, '2')}{dot(90, 92, 8, '2')}{dot(30, 92, 3, 'k')}{dot(90, 92, 3, 'k')}
    {L('M30 82v-4M30 106v-4M20 92h-4M44 92h-4M90 82v-4M90 106v-4M80 92h-4M104 92h-4', '2', 4)}
  </>,
  bramblehide: <>
    {A('M8 98c0-34 22-52 54-52 26 0 46 14 50 38 2 10-2 18-10 18H18c-6 0-10 0-10-4z')}
    {B('M14 62c4-14 12-20 18-12 2-14 16-18 20-6 4-12 18-12 20 0 6-8 16-4 16 8-24-12-52-8-74 10z')}
    {[[24, 50], [43, 38], [63, 36], [80, 45]].map(([x, y]) => <g key={x}>{dot(x! - 4, y!, 3.6, '3')}{dot(x! + 4, y!, 3.6, '3')}{dot(x!, y! - 4, 3.6, '3')}{dot(x!, y! + 4, 3.6, '3')}{dot(x!, y!, 2.2, 'k')}</g>)}
    {B('M76 74c10-8 26-6 32 6 4 8 2 20-8 22-14 2-28-2-30-12-1-7 1-12 6-16z')}
    {A('M78 74l-4-14 14 8zM98 70l6-12 4 16z')}
    {C('M76 92c-4 2-6 8-4 12 4-1 7-5 8-9zM106 90c4 2 5 8 3 12-4-1-6-5-7-9z')}
    {B('M84 88h14c3 0 5 2 5 5s-4 6-12 6-12-3-12-6 2-5 5-5z')}{dot(87, 93, 2, 'k')}{dot(95, 93, 2, 'k')}
    {L('M80 81c2 2 5 2 7 0M95 81c2 2 5 2 7 0', 'k', 2.5)}
    {A('M22 98h14v10H22zM54 98h14v10H54z')}
    <text className="t3" x="104" y="50" fontSize="13" fontWeight="700">z</text><text className="t3" x="111" y="38" fontSize="10" fontWeight="700">z</text>
  </>,
  gorrik: <>
    {A('M24 112V78c0-8 12-14 36-14s36 6 36 14v34z')}{B('M42 68h36v44H42z')}
    {L('M28 80L12 96M92 80l16 16', '1', 11)}
    {L('M12 94c-6 4-8 10-4 16M14 98c4 2 4 8 0 12M108 94c6 4 8 10 4 16M106 98c-4 2-4 8 0 12', '3', 4)}
    {B('M14 20h66c0 10 10 12 26 12-2 12-12 16-26 18v6c4 2 8 4 8 10H34c0-6 4-8 8-10v-6C28 48 16 40 14 20z')}
    {C('M14 20h66c0 4 2 7 5 9H17c-2-3-3-6-3-9z')}
    {L('M44 37l10 3M76 37l-10 3', 'k', 4)}{dot(50, 44, 2.8, '3')}{dot(70, 44, 2.8, '3')}{L('M53 56h14', 'k', 3)}
    {L('M50 78l20 22M70 78L50 100', '3', 4)}
  </>,
  basalta: <>
    {A('M60 46c22 6 34 34 42 66H18c8-32 20-60 42-66z')}
    {B('M60 46c10 6 16 34 18 66H42c2-32 8-60 18-66z')}{L('M36 84l8-10M30 102l10-14M84 84l-8-10M90 102L80 88', '3', 2.5)}
    {A('M46 12l12-6 14 2 10 12-2 20-12 12H52L40 40l-2-16z')}
    {B('M50 18l10-4 12 4 4 10-3 14-9 8h-8l-9-8-3-13z')}
    {L('M50 29c2-3 6-3 8 0M65 29c2-3 6-3 8 0', 'k', 2.5)}<ellipse className="tk" cx="61" cy="41" rx="5" ry="6.5" />
    {C('M36 10l6-8 8 6 10-8 10 8 8-5 6 9-10 2H46z')}
    {L('M28 66C12 60 8 46 12 36M92 66c16-6 20-20 16-30', '1', 8)}{dot(12, 35, 5, '3')}{dot(108, 35, 5, '3')}
    {dot(98, 14, 3, '3')}{L('M101 14V2l8 3', '3', 2.5)}{dot(16, 16, 3, '3')}{L('M19 16V5l7 3', '3', 2.5)}
  </>,
  ondrax: <>
    {[[-6, 26, 30], [126, 26, 30]].map(([x, y, r]) => <g key={x}>{dot(x!, y! + 34, r!, '1')}{dot(x!, y! + 34, r! - 11, '2')}{dot(x!, y! + 34, 6, 'k')}</g>)}
    {A('M0 120V88c14-20 106-20 120 0v32z')}
    {dot(60, 84, 36, '2')}{dot(60, 84, 27, '1')}{dot(60, 84, 18, '2')}{dot(60, 84, 7, 'k')}
    {B('M24 -4h72v36c0 12-12 20-36 20S24 44 24 32z')}{A('M24 8h72v5H24zM24 34h72v5H24z')}
    {C('M34 18h20v9H34zM66 18h20v9H66z')}{dot(46, 22.5, 3, 'k')}{dot(74, 22.5, 3, 'k')}{L('M46 45h28', 'k', 3)}
    {L('M8 106h22M90 106h22', '3', 3)}
  </>,
  drawbridge: <>
    {A('M12 32h14v8h8v-8h14v8h24v-8h14v8h8v-8h14v80H12z')}{B('M36 18h10v6h8v-6h12v6h8v-6h10v40H36z')}
    {L('M60 18V4', '1', 3)}{C('M60 4l16 5-16 6z')}
    {dot(49, 40, 4.5, '3')}{dot(49, 40, 2, 'k')}<circle className="l3" cx="72" cy="40" r="8" strokeWidth="3" />{dot(72, 40, 2.5, 'k')}{L('M79 45c6 6 4 14 2 20', '3', 2)}
    {K('M34 66h52v46H34z')}{C('M38 66h6v7h-6zM50 66h6v7h-6zM64 66h6v7h-6zM76 66h6v7h-6z')}
    {B('M30 98h60l8 14H22z')}{L('M34 70L26 98M86 70l8 28', '3', 2.5)}{L('M46 98l-4 14M60 98v14M74 98l4 14', '1', 2.5)}
    {dot(22, 58, 4, 'k')}{dot(98, 58, 4, 'k')}
  </>,
  pendulum: <>
    <circle className="l1" cx="60" cy="60" r="54" strokeWidth="5" />{[0, 90, 180, 270].map((a) => <path key={a} className="l2" d="M60 10v8" strokeWidth="4" transform={`rotate(${a} 60 60)`} />)}
    {L('M10 88L110 72', '3', 6)}{dot(60, 80, 6, '2')}
    {[[36, 56, '2', '1'], [84, 49, '1', '2']].map(([x, y, body, wing]) => <g key={x} transform={`translate(${x} ${y})`}>
      <path className={`t${body}`} d="M-17 -24l7 6h20l7-6c3 10 2 18 1 26 0 14-8 24-18 24s-18-10-18-24c-1-8-2-16 1-26z" />
      <path className={`t${wing}`} d="M-17 0c6 4 8 12 4 20-4-4-6-12-4-20zM17 0c-6 4-8 12-4 20 4-4 6-12 4-20z" />
      {dot(-7, -7, 6.5, '3')}{dot(7, -7, 6.5, '3')}{dot(-7, -7, 2.8, 'k')}{dot(7, -7, 2.8, 'k')}<path className="tk" d="M-3 0h6l-3 5z" />
    </g>)}
  </>,
  tidewarden: <>
    {A('M0 100c10-8 20-8 30 0s20 8 30 0 20-8 30 0 20 8 30 0v20H0z')}
    {L('M50 84L36 104h-8M70 84l14 20h8', '2', 8)}
    {B('M44 34h32l8 54H36z')}{A('M42 48h36l1.8 12H40.2zM39 70h42l2 12H37z')}
    {C('M47 16h26v18H47z')}{A('M43 32h34v5H43zM44 16L60 3l16 13z')}{dot(60, 25, 5, '2')}
    <path className="t3" opacity=".35" d="M73 18l45-14v34L73 32zM47 18L2 4v34l45-6z" />
    {dot(54, 54, 2.6, '3')}{dot(66, 54, 2.6, '3')}{L('M54 65c4 3 8 3 12 0', '3', 2.5)}
    {L('M4 112c8-5 16-5 24 0s16 5 24 0 16-5 24 0 16 5 24 0 10-5 16-2', '2', 3)}
  </>,
  you: <>{B('M60 12c11 0 18 8 18 19s-7 20-18 20-18-9-18-20 7-19 18-19z')}{B('M20 112c0-32 10-52 40-52s40 20 40 52z')}{L('M34 112c0-14 1-22 4-28M86 112c0-14-1-22-4-28', '1', 3)}</>,
};

/* What a returning boss wears: something behind, something in front, and how it stands. */
const WEAR: Record<string, { back?: ReactNode; front?: ReactNode; stand?: string; mirror?: boolean }> = {
  'flat-press': { back: <>{A('M0 108h120v12H0z')}</>, front: L('M2 110h116M14 116h22M84 116h22', '3', 3), stand: 'translate(60 112) scale(1.12 .9) translate(-60 -112)' },
  'incline-press': { back: <>{A('M0 120L120 62v58z')}{L('M2 4C40 10 80 24 110 60', '3', 3.5)}{L('M98 56l12 5 0-14', '3', 3.5)}</>, front: <>{L('M30 92c16 8 44 2 58-10', '3', 3)}{dot(60, 93, 3.5, '3')}</>, stand: 'rotate(-12 60 80) scale(.86) translate(9 8)' },
  'one-arm-row': { mirror: true, front: L('M60 2v116', '3', 2.5) },
  'chest-row': { back: <>{L('M14 0v84M106 0v84', '1', 6)}</>, front: <>{L('M14 4v10M14 22v10M14 40v10M14 58v10M106 4v10M106 22v10M106 40v10M106 58v10', '3', 5)}{L('M96 88v24M84 100c2 10 8 14 12 14s10-4 12-14', '3', 5)}{dot(96, 84, 4, '3')}</>, stand: 'scale(.84) translate(11 8)' },
  'shoulder-press': { back: <>{B('M0 0h120v9H0z')}{C('M10 -2h14v11H10zM30 2h8v7h-8zM88 -2h20v11H88z')}</>, stand: 'translate(60 120) scale(1.18 .92) translate(-60 -118)', front: L('M0 119L26 70M120 119L94 70', '3', 2) },
  'lateral-raise': { back: <>{[-1, 1].map((s) => <g key={s} transform={`translate(60 56) scale(${s} 1)`}><path className="t2" d="M10 8C26 -22 44 -30 62 -30 58 -22 60 -16 58 -10 56 -4 52 -2 52 4 48 8 44 8 42 14 34 18 22 18 10 20z" /><path className="l3" strokeWidth="2.5" d="M20 6C32 -8 44 -16 56 -18M22 13C34 4 42 -2 52 -4" /></g>)}</>, stand: 'scale(.8) translate(15 22)' },
  curl: { back: <path className="l2" strokeWidth="6" d="M60 60c0-6 9-6 9 2s-14 12-20 2 2-28 18-26 26 22 16 38-36 18-50 2-12-44 8-60 46-12 62 8 18 50 4 70" />, stand: 'translate(60 64) scale(.74) translate(-60 -60)' },
  'triceps-extension': { front: <>{B('M0 0h120v16c-10 8-20 8-30 0-10 8-20 8-30 0-10 8-20 8-30 0-10 8-20 8-30 0z')}{B('M0 10h30c6 40 0 74-14 110H0zM120 10H98c-6 40 0 74 10 110h12z')}{L('M10 22c4 30 2 60-4 90M21 20c4 30 1 56-8 92M108 22c-3 30 0 60 6 90', '1', 3)}</>, stand: 'translate(6 8) scale(.96)' },
};

export function BossArt({ id, exerciseId, rematch, size = 120, hidden }: { id: string; exerciseId?: string; rematch?: boolean; size?: number | string; hidden?: boolean }) {
  const wear = (rematch && exerciseId && WEAR[exerciseId]) || {};
  const body = <g transform={wear.stand}>{BOSS[id]}</g>;
  const clip = `half-${id}-${exerciseId}`;
  return (
    <svg className={`art boss-art${hidden ? ' hidden-art' : ''}`} viewBox="0 0 120 120" width={size} height={size} aria-hidden="true">
      {wear.back}
      {wear.mirror ? <>
        {/* Uses whichever half has the face on it. */}
        <clipPath id={clip}><path d={id === 'bramblehide' ? 'M60 0h60v120H60z' : 'M0 0h60v120H0z'} /></clipPath>
        <g clipPath={`url(#${clip})`}>{body}</g>
        <g transform="translate(120 0) scale(-1 1)"><g clipPath={`url(#${clip})`} className="swap">{body}</g></g>
      </> : body}
      {wear.front}
    </svg>
  );
}

/* ---------- Small drawings, 48 across ---------- */

const eiffel = <>{B('M24 3l2 12 4 15 9 15h-8c-1-6-4-9-7-9s-6 3-7 9H9l9-15 4-15z')}{L('M15 32h18M19 20h10', '3', 2)}</>;
const skytower = <>{B('M23 2h2v9h-2z')}{B('M17 12h14l-2 6H19z')}{C('M15 10h18v3H15z')}{B('M21 18h6l1 27h-8z')}{A('M14 43h20v3H14z')}</>;
const plane = (two: boolean) => <g transform="rotate(-8 24 24)">{B(`M4 22c2-3 8-${two ? 8 : 5} 16-${two ? 8 : 5}h14c8 0 12 4 12 7s-6 5-12 5H14C8 ${two ? 26 : 26} 4 25 4 22z`)}{B('M2 8h7l9 13H6z')}{A('M1 19h10l3 4H5z')}{C('M20 24h14l-18 12h-6z')}{A('M20 29h8v4h-8z')}{L(two ? 'M17 18h20M17 21.5h22' : 'M15 20h22', '3', 1.5)}</g>;
const iss = <>{B('M3 8h9v32H3zM36 8h9v32h-9z')}{L('M12 24h24', '3', 3)}{C('M19 17h10v14H19z')}{L('M3 16h9M3 24h9M3 32h9M36 16h9M36 24h9M36 32h9', '1', 1.5)}{dot(24, 36, 4, '2')}</>;
const peak = (d: string, snow: string) => <>{B(d)}{C(snow)}{A('M0 43h48v3H0z')}</>;
const rocket = (body: ReactNode) => <>{A('M8 43h32v3H8z')}{body}</>;
const whale = (extra: ReactNode) => <>{B('M3 26c0-10 12-14 24-12 8 1 12 6 14 10 2-3 1-8 4-9 3 2 2 12-3 16-6 5-16 7-24 6C8 36 3 34 3 26z')}{A('M4 29c8 4 18 5 26 3-4 4-10 5-14 5C9 36 5 34 4 29z')}{dot(10, 25, 1.5, 'k')}{extra}</>;

const SMALL: Record<string, ReactNode> = {
  panda: <>{dot(13, 13, 6, '1')}{dot(35, 13, 6, '1')}{C('M24 9c12 0 18 8 18 17S36 42 24 42 6 35 6 26 12 9 24 9z')}{A('M16 20c4 0 5 3 4 6s-5 5-8 3 0-9 4-9zM32 20c-4 0-5 3-4 6s5 5 8 3 0-9-4-9z')}{K('M21 31h6l-3 4z')}</>,
  moa: <>{B('M14 22c8-6 20-4 24 4s-2 14-12 14-18-6-18-10 2-6 6-8z')}{L('M34 26C42 18 38 12 36 8', '2', 5)}{B('M31 5h8l5 4-12 2z')}{L('M20 39l-2 7M29 39l2 7', '1', 3)}{dot(37, 7, 1, 'k')}</>,
  piano: <>{B('M6 26c0-12 10-20 22-18 8 1 6 8 14 10v8z')}{C('M6 26h36v5H6z')}{L('M12 31v13M38 31v13M24 31v10', '1', 3)}{L('M12 28.5h24', 'k', 1.5)}</>,
  croc: <>{B('M2 30c8-8 14-8 20-6 8-4 14-2 18 2l6 2c-4 4-8 6-14 6H12z')}{C('M28 34h16l-3-2-3 2-3-2-3 2-3-2z')}{A('M10 33h5v6h-5zM24 34h5v5h-5zM6 26l3-5 3 4 3-5 3 4z')}{dot(33, 25, 1.6, 'k')}</>,
  car: <>{B('M3 26l6-2 6-9h16l7 9 7 2v9H3z')}{C('M17 18h6v6h-9zM25 18h5l4 6h-9z')}{dot(13, 35, 5, '1')}{dot(35, 35, 5, '1')}{dot(13, 35, 2, '3')}{dot(35, 35, 2, '3')}</>,
  rhino: <>{B('M4 24c2-10 14-12 24-10 8 0 14 4 18 14l-2 5-8-1-4 4H8c-4-2-5-6-4-12z')}{C('M46 28l2-11-6 7zM38 21l1-6-4 4z')}{A('M9 34h6v9H9zM25 34h6v9h-6z')}{dot(38, 25, 1.4, 'k')}</>,
  seal: <>{B('M4 42c0-16 8-18 14-22 2-10 12-14 20-9 5 3 6 8 4 11-6 2-8 3-8 9 4 4 8 6 10 11z')}{A('M18 30c6 0 8 6 6 12h-8z')}{C('M40 13c5 0 6 6 2 9l-4-3z')}{L('M30 15l5 2', 'k', 2)}{dot(32, 18, 1.4, 'k')}</>,
  elephant: <>{B('M4 22c0-10 10-14 22-13 12 0 18 6 18 16l1 12c0 4-5 4-5 0l-1-8-5-1v15h-7v-9H16v9H8V31c-3-2-4-5-4-9z')}{A('M24 13c8-2 11 4 10 11-5 3-11 0-12-5z')}{C('M37 28l-4 6-2-3z')}{dot(38, 18, 1.4, 'k')}</>,
  trex: <>{B('M27 4h14c4 0 5 3 4 8H33l1 4c4 8 2 14-2 18l2 10h-8l-2-8-6 1-1 7h-7l2-12C8 30 4 26 2 18c8 4 14 2 18-4 2-6 3-10 7-10z')}{L('M32 21h5v3', '1', 2.5)}{C('M34 12h10l-2 2-2-2-2 2-2-2z')}{dot(33, 7.5, 1.4, 'k')}</>,
  hubble: <>{B('M14 14l20 8v10L14 34z')}{A('M34 20h6v14h-6z')}{C('M18 3h10v13H18zM18 32h10v13H18z')}{L('M14 14L8 8', '2', 3)}{L('M18 8h10M18 38h10', '1', 1.5)}</>,
  bus: <>{B('M5 8c0-2 1-3 3-3h32c2 0 3 1 3 3v30H5z')}{C('M8 9h7v7H8zM17 9h7v7h-7zM26 9h7v7h-7zM8 22h7v7H8zM17 22h7v7h-7zM35 9h5v7h-5zM28 22h12v14H28z')}{dot(13, 39, 4.5, '1')}{dot(35, 39, 4.5, '1')}</>,
  shark: <>{B('M2 25c10-9 24-10 34-4l9-9c0 8-2 12-3 14 1 2 3 6 3 12l-9-8c-10 6-26 5-34-5z')}{B('M18 18l6-9 4 9z')}{[[12, 23], [18, 21], [24, 24], [18, 27], [30, 23], [30, 27]].map(([x, y]) => dot(x!, y!, 1.2, '3'))}{dot(7, 25, 1.2, 'k')}</>,
  humpback: whale(<>{C('M14 32l10 12 3-9z')}{L('M6 31l8 3M7 33l6 2', '3', 1)}</>),
  sperm: <>{B('M3 18c0-5 6-6 16-6 10 1 16 5 20 10l6-6c1 6-1 12-5 14-6 4-12 5-18 5H6c-3 0-3-6-3-17z')}{A('M4 30h16v4H7z')}{L('M8 10c-2-4 0-6-2-8M8 10c2-4 4-4 4-7', '3', 2)}{dot(14, 26, 1.4, 'k')}</>,
  blue: whale(L('M8 12c-1-4-4-4-5-8M8 12c1-4 4-4 5-8M8 12V2', '3', 2)),
  truck: <>{B('M2 12h29v22H2z')}{C('M33 18h7l5 8v8H33z')}{K('M36 21h3l3 5h-6z')}{[9, 17, 37].map((x) => dot(x, 37, 4, '1'))}{L('M2 17h29', '1', 1.5)}</>,
  tank: <>{B('M14 15h16l4 8H10z')}{L('M30 18h16', '2', 3)}{A('M4 24h40l-4 14H8z')}{[12, 20, 28, 36].map((x) => dot(x, 32, 3, '3'))}</>,
  orbiter: <>{C('M6 30c4-8 12-12 24-12h8l5-9h3l-2 24H8z')}{A('M20 33l14-9h10v9z')}{K('M10 25l4-3h4l-2 3z')}{L('M24 22h10', '1', 1.5)}</>,
  loco: <>{B('M3 14h30l10 8v12H3z')}{C('M34 17l6 5h-6zM7 18h8v6H7zM18 18h8v6h-8z')}{[9, 17, 31, 39].map((x) => dot(x, 37, 3.6, '1'))}{L('M3 29h40', '3', 1.5)}</>,
  a380: plane(true), jumbo: <>{plane(false)}{B('M25 14c8-3 13-1 16 4l-14 1z')}</>, antonov: <>{plane(false)}{B('M1 7h4v14H1z')}{L('M2 9h12', '2', 3)}{L('M30 26h6M33 23h6', '1', 3)}</>,
  iss, stack: <>{[38, 31, 24, 17, 10].map((y, i) => <path key={y} className={`t${(i % 3) + 1}`} d={`M${4 + i * 3} ${y}h${40 - i * 6}v6H${4 + i * 3}z`} />)}</>,
  tree: <>{A('M18 46c2-12 2-24 3-32h6c1 8 1 20 3 32z')}{B('M24 2c8 0 10 6 8 10 6 2 5 10-1 11H17c-6-1-7-9-1-11-2-4 0-10 8-10z')}{C('M22 8c3-2 6 0 6 2zM18 17c3-2 6 0 6 2z')}</>,
  shuttle: rocket(<>{A('M20 8c0-4 8-4 8 0v34h-8z')}{C('M11 14c0-3 6-3 6 0v28h-6zM31 14c0-3 6-3 6 0v28h-6z')}{B('M24 14c4 2 4 10 4 16l5 10H15l5-10c0-6 0-14 4-16z')}</>),
  saturn: rocket(<>{C('M23 2h2v5h-2zM21 7h6l2 7H19z')}{B('M18 14h12v12H18zM16 28h16v15H16z')}{L('M18 18h12M16 33h16', '1', 2)}{A('M12 43l4-7v7zM36 43l-4-7v7z')}</>),
  starship: rocket(<>{B('M24 2c5 4 6 9 6 14v5H18v-5c0-5 1-10 6-14z')}{C('M18 22h12v21H18z')}{A('M14 21l4-7v7zM34 21l-4-7v7z')}{L('M18 25h12', '1', 2)}</>),
  eiffel, skytower,
  liner: <>{B('M2 28h44l-5 12H8z')}{C('M9 21h29v7H9z')}{[12, 19, 26, 33].map((x) => <path key={x} className="t1" d={`M${x} 10l4 1v10h-4z`} />)}{L('M1 43c4-3 8-3 12 0s8 3 12 0 8-3 12 0 7 2 10 0', '1', 2)}</>,
  torch: <>{C('M24 2c5 5 6 9 3 13h-6c-3-4-1-8 3-13z')}{B('M17 15h14l-3 6h-8z')}{B('M21 21h6l-1 14h-4z')}{A('M17 34h14v12H17z')}</>,
  burj: <>{B('M23 2h2l1 12h2v10h3v10h4v12H13V34h4V24h3V14h2z')}{L('M24 14v30', '3', 1.5)}</>,
  cone: peak('M24 8l22 35H2z', 'M24 8l7 11-4-1-3 3-3-3-4 1z'), aoraki: peak('M18 8l6 8 5-5 17 32H2z', 'M18 8l6 8 5-5 4 8-5 3-4-3-5 4-5-5z'),
  kili: peak('M16 18h16l15 25H1z', 'M16 18h16l4 6-4-1-4 4-4-3-5 3-4-4-3 1z'), everest: peak('M22 5l8 10 4-2 13 30H1l10-22z', 'M22 5l8 10-3 5-4-3-5 5-3-5z'),
  airliner: plane(false), olympus: <>{dot(24, 24, 20, '1')}{B('M6 32c8-2 10-12 14-12h8c4 0 6 10 14 12-6 8-30 8-36 0z')}{C('M19 20h10l-3 3h-4z')}</>,
  capsule: <>{dot(24, 14, 12, '3')}{L('M15 22l5 14M33 22l-5 14', '1', 1.5)}{B('M18 35h12l3 10H15z')}{dot(24, 40, 2.5, 'k')}</>,
  space: <>{A('M0 34c14-10 34-10 48 0v12H0z')}{L('M0 32c14-10 34-10 48 0', '3', 2)}{[[10, 10], [24, 5], [38, 12], [17, 18], [32, 20]].map(([x, y]) => dot(x!, y!, 1.5, '3'))}</>,
  orbit: <>{dot(24, 24, 11, '2')}<ellipse className="l3" cx="24" cy="24" rx="21" ry="8" strokeWidth="2" transform="rotate(-25 24 24)" />{dot(42, 14, 3, '3')}</>,
  tally: <>{L('M9 10v28M17 10v28M25 10v28M33 10v28', '2', 4)}{L('M4 34L40 14', '3', 4)}</>,
  heart: <>{B('M24 43C8 31 3 24 5 15c2-8 14-9 19 0 5-9 17-8 19 0 2 9-3 16-19 28z')}{L('M7 25h9l4-8 6 15 4-7h11', '3', 2.5)}</>,
  chair: <>{B('M12 4h6v24h-6z')}{C('M12 26h24v5H12z')}{L('M14 31v14M34 31v14', '1', 4)}</>,
  sofa: <>{B('M9 12h30v16H9z')}{C('M11 25h26v8H11z')}{A('M3 20h8v18H3zM37 20h8v18h-8zM11 33h26v5H11z')}</>,
  arm: <>{B('M6 38c0-12 4-20 8-28 2-4 9-4 10 0l-2 8c4 0 4 4 2 6 6-4 16-2 18 6 2 10-8 12-18 12-8 0-18 2-18-4z')}{L('M22 30c4-4 10-4 13 0', '3', 2.5)}</>,
  clock: <>{dot(24, 24, 20, '2')}{dot(24, 24, 15, '1')}{L('M24 14v10l7 5', '3', 3)}</>,
  crown: <>{B('M5 14l10 8 9-14 9 14 10-8-4 24H9z')}{C('M9 35h30v5H9z')}{dot(24, 27, 3, '3')}</>,

  'trophy-pip': <>{dot(24, 24, 18, '2')}<circle className="l3" cx="24" cy="24" r="13" strokeWidth="2" />{L('M8 32L40 14', '1', 3)}<text className="t3" x="24" y="31" fontSize="18" fontWeight="700" textAnchor="middle">6</text></>,
  'trophy-sevenknots': <>{L('M8 40C4 20 22 8 30 16s-6 20-14 12 4-20 20-12c8 4 6 18-2 24', '2', 5)}{L('M8 40l-4 5M34 40l4 5', '3', 4)}</>,
  'trophy-brasswick': <><circle className="l2" cx="24" cy="12" r="8" strokeWidth="5" />{B('M22 20h5v26h-5z')}{C('M27 34h8v4h-8zM27 41h6v4h-6z')}</>,
  'trophy-bramblehide': <>{L('M6 30c10-8 26-8 36 0M7 36c10-9 24-9 34 0', '1', 4)}{L('M10 28l-3-8M18 25l-1-9M30 25l2-9M38 28l4-7', '2', 3)}{[[24, 15], [19, 19], [29, 19], [21, 24], [27, 24]].map(([x, y]) => dot(x!, y!, 4, '3'))}{dot(24, 20, 3, 'k')}</>,
  'trophy-gorrik': <>{B('M8 8h26c5 0 8 4 8 8H34v4H8z')}{A('M19 20h7v26h-7z')}{C('M8 8h26c3 0 5 1 6 3H8z')}</>,
  'trophy-basalta': <>{L('M24 24v22M24 38c5-1 9-4 10-8M24 42c-5-1-8-4-9-7', '1', 3.5)}{B('M24 3l11 6 1 11-12 9-12-9 1-11z')}{C('M24 8l6 4v6l-6 5-6-5v-6z')}{B('M24 12l3 2v3l-3 2-3-2v-3z')}</>,
  'trophy-ondrax': <>{dot(24, 24, 21, 'k')}<circle className="l2" cx="24" cy="24" r="19" strokeWidth="3" /><circle className="l1" cx="24" cy="24" r="12" strokeWidth="2" />{dot(24, 24, 4, '3')}</>,
  'trophy-drawbridge': <>{L('M9 44V18C9 2 39 2 39 18v26', '2', 5)}{L('M17 12v32M24 10v34M31 12v32M9 22h30M9 33h30', '3', 2.5)}</>,
  'trophy-pendulum': <>{L('M6 42L42 6', '2', 5)}{C('M30 18c8-8 14-8 16-16-10 0-16 4-18 12zM20 28c-8 8-14 8-16 16 10 0 16-4 18-12z')}{dot(24, 24, 4, '1')}</>,
  'trophy-tidewarden': <>{A('M16 14c-8 4-10 12-10 18 0 10 8 13 18 13s18-3 18-13c0-6-2-14-10-18z')}{B('M18 5h12v9H18z')}{A('M19 2h10v4H19z')}{C('M24 18c6 6 6 10 4 14h-8c-2-4-2-8 4-14z')}{L('M18 35h12', '3', 3)}</>,
  'trophy-you': <>{A('M6 5h36v38H6z')}{C('M10 9h28v24H10z')}{B('M24 12c4 0 6 3 6 6s-2 6-6 6-6-3-6-6 2-6 6-6zM13 33c0-5 5-7 11-7s11 2 11 7z')}</>,
  dumbbell: <>{L('M14 24h20', '3', 5)}{B('M8 12h8v24H8zM32 12h8v24h-8z')}{A('M3 17h5v14H3zM40 17h5v14h-5z')}</>,
  shelf: <>{B('M3 34h42v5H3z')}{A('M8 39h5v7H8zM35 39h5v7h-5z')}{C('M11 22h8v12h-8z')}{dot(31, 27, 7, '2')}</>,
  sound: <>{B('M5 18h8l11-9v30l-11-9H5z')}{L('M30 17c4 4 4 10 0 14M36 11c8 7 8 19 0 26', '3', 3.5)}</>,
  swatch: <>{B('M6 6h24v24H6z')}{C('M18 18h24v24H18z')}{A('M18 18h12v12H18z')}</>,
  moon: <>{C('M30 4C14 6 6 18 10 30s18 16 28 8C20 38 16 18 30 4z')}{dot(36, 14, 2, '3')}{dot(41, 24, 1.5, '3')}</>,
  wall: <>{A('M4 4h40v40H4z')}{Array.from({ length: 25 }, (_, i) => dot(10 + (i % 5) * 7, 10 + Math.floor(i / 5) * 7, 2.2, String(2 + (i * 7) % 2)))}</>,
  pip: <g transform="scale(.4)">{BOSS.pip}</g>, letter: <>{C('M4 11h40v27H4z')}{L('M5 13l19 15 19-15', '1', 3)}</>, number: <text className="t2" x="24" y="37" fontSize="36" fontWeight="800" textAnchor="middle">24</text>,
  replay: <>{L('M38 14a18 18 0 1 0 4 12', '2', 5)}{B('M30 14l14 3-2-14z')}{C('M19 16l14 8-14 8z')}</>,
  tower: <>{B('M14 8h20v38H14z')}{A('M12 5h24v5H12z')}{[14, 21, 28, 35].flatMap((y) => [17, 22.5, 28].map((x) => <path key={`${x}${y}`} className="t3" d={`M${x} ${y}h3v4h-3z`} />))}</>,
  reunion: <>{dot(14, 18, 7, '1')}{dot(34, 18, 7, '1')}{dot(24, 22, 8, '2')}{A('M2 42c0-10 4-15 12-15M46 42c0-10-4-15-12-15')}{B('M10 44c0-9 5-13 14-13s14 4 14 13z')}</>,
  recital: <>{dot(14, 36, 6, '2')}{dot(35, 32, 6, '2')}{L('M18.5 36V10L39.5 6v26', '3', 3.5)}</>, title: <>{B('M4 14h40v18H4z')}{A('M4 32l8 8v-8zM44 32l-8 8v-8z')}{L('M11 21h26M16 27h16', '3', 2.5)}</>,
  dial: <>{dot(24, 24, 20, '2')}{dot(24, 24, 13, '1')}{C('M22 4h4v10h-4z')}</>, forge: <>{B('M3 14h30c0 5 5 6 12 6-1 6-6 8-12 9v4l5 8H13l5-8v-4C10 28 4 22 3 14z')}{C('M3 14h30l1 3H4z')}</>,
  lighthouse: <>{B('M18 18h12l4 28H14z')}{C('M19 9h10v9H19z')}{A('M16 9l8-7 8 7zM17 26h14l1 6H16z')}</>, credits: <>{B('M4 18h40v24H4z')}{A('M4 8l38-5 2 8-40 6z')}{L('M14 7l4 8M26 5l4 8', '3', 3)}</>, door: <>{B('M10 46V16C10 2 38 2 38 16v30z')}{K('M15 46V18c0-9 18-9 18 0v28z')}{C('M33 12L22 20v28l11-4z')}</>,

  plant: <>{A('M14 30h20l-3 16H17z')}{L('M24 30V16', '2', 3)}{B('M24 20C12 20 8 12 8 6c10 0 16 6 16 14zM24 24c12 0 16-8 16-14-10 0-16 6-16 14z')}{C('M14 30h20v4H14z')}</>,
  lamp: <>{A('M12 42h24v4H12z')}{L('M24 42V20', '2', 3)}{B('M14 4h20l6 16H8z')}{C('M14 22h20l4 12H10z')}</>,
  mug: <><circle className="l1" cx="35" cy="26" r="7" strokeWidth="4" />{B('M8 12h26v30H8z')}{C('M8 12h10l3 5 4-5h9v5H8z')}{L('M14 28h14M14 34h9', '3', 2.5)}</>,
  bench: <>{B('M4 24h40v7H4z')}{C('M4 24h40v2.5H4z')}{A('M9 31h5v13H9zM34 31h5v13h-5z')}</>,
  globe: <>{A('M10 38h28l3 8H7z')}{dot(24, 22, 18, '2')}{A('M14 34l10-14 10 14z')}{[[14, 16], [24, 10], [33, 17], [18, 23], [30, 25]].map(([x, y]) => dot(x!, y!, 1.7, '3'))}</>,
  fish: <>{dot(24, 26, 19, '1')}{A('M14 6h20v5H14z')}{B('M8 20c10-4 22-4 32 0 3 14-5 23-16 23S5 34 8 20z')}{C('M15 30c4-6 12-6 16-1l5-4v10l-5-4c-4 5-12 5-16-1z')}{dot(19, 29, 1.2, 'k')}</>,
  teapot: <>{B('M10 22c0-6 28-6 28 0 3 8 0 18-5 20H15c-5-2-8-12-5-20z')}{L('M38 26c8-2 8 10 0 11M10 34C4 32 6 24 2 22', '1', 4)}{C('M13 18h22v3H13z')}{dot(24, 14, 3, '3')}</>,
  boat: <>{A('M4 34h40l-8 10H12z')}{L('M23 34V4', '1', 2)}{B('M25 6l15 24H25z')}{C('M21 10v20H8z')}</>,
  cactus: <>{A('M14 34h20l-2 12H16z')}{B('M19 34V10c0-6 10-6 10 0v24z')}{L('M14 18v6c0 4 3 4 6 4M35 14v6c0 4-3 4-7 4', '2', 5)}{L('M24 12v3M24 20v3M24 28v3', '3', 2)}{dot(24, 5, 3, '3')}</>,
  radio: <>{L('M12 14L34 2', '1', 2)}{B('M4 14h40v28H4z')}{dot(16, 28, 8, '1')}{dot(16, 28, 3.5, '3')}{C('M28 20h12v5H28z')}{dot(31, 33, 2.6, '3')}{dot(38, 33, 2.6, '3')}</>,
  cushion: <>{B('M6 10c12 4 24 4 36 0-3 10-3 18 0 28-12-4-24-4-36 0 3-10 3-18 0-28z')}{L('M14 18l20 12M34 18L14 30', '3', 2)}{dot(24, 24, 3, '1')}</>,
  cat: <>{B('M12 46c-4-14 0-22 6-26L16 6l7 5h4l7-5-1 14c4 4 8 12 4 26z')}{L('M37 44c10 0 8-12 4-14', '2', 4)}{dot(21, 17, 1.7, '3')}{dot(29, 17, 1.7, '3')}{C('M20 34c0-5 9-5 9 0v12h-9z')}{K('M23.5 20h3l-1.5 2z')}</>,

  closed: <>{B('M4 18h40v26H4z')}{A('M2 8h44v11H2z')}{C('M20 8h8v36h-8z')}{K('M21 20h6v7h-6z')}</>, medal: <>{A('M12 2h9l5 14H16zM36 2h-9l-5 14h10z')}{dot(24, 30, 15, '2')}{dot(24, 30, 9, '3')}</>,

  snail: <>{B('M30 10c10 0 14 8 12 16s-12 10-18 6-4-14 2-15 8 6 4 8')}{C('M4 34c4-6 6-8 6-14h4c0 8 4 14 10 14h18v5H8c-3 0-5-2-4-5z')}{L('M10 20l-3-6M13 20l2-6', '3', 2)}{L('M36 12V2', '1', 2)}{C('M36 2l8 3-8 3z')}</>,
  moths: <>{L('M24 2v10', '1', 2)}{C('M17 12h14l3 12H14z')}{B('M10 30c-8-4-8 8-2 8-4 6 6 6 6 0 4 4 8-2 4-5 4-4-4-9-8-3zM38 30c8-4 8 8 2 8 4 6-6 6-6 0-4 4-8-2-4-5-4-4 4-9 8-3z')}</>,
  gargoyle: <>{A('M4 20c6-2 8 2 10 6M44 20c-6-2-8 2-10 6')}{A('M3 14l14 12-8 8zM45 14L31 26l8 8z')}{B('M15 12l-3-8 8 5h8l8-5-3 8c3 8 0 14-3 16l4 12H14l4-12c-3-2-6-8-3-16z')}{dot(20, 17, 2, '3')}{dot(28, 17, 2, '3')}{L('M20 23h8', 'k', 2)}{C('M9 41h30v5H9z')}</>,
  giraffe: <>{B('M24 6h10c6 0 10 3 10 6H33l-2 34H20z')}{L('M26 6V1M30 6V1', '1', 2)}{C('M20 24h13l1 6H20zM21 30h6v10h-6z')}{dot(35, 9, 1.4, 'k')}{dot(25, 16, 2, '1')}{dot(29, 38, 2, '1')}</>,
  boot: <>{B('M14 3h16v24l12 6c3 2 3 8 0 8H14z')}{A('M12 41h33v5H12z')}{L('M14 10h16M14 17h16', '3', 3)}</>,
};
const SCOUT_ART: Record<string, string> = { 8: 'snail', 10.5: 'moths', 11.5: 'gargoyle', 20.5: 'giraffe', 23: 'boot' };
export const scoutArt = (kg: number): string => SCOUT_ART[kg] ?? 'dumbbell';
/** What each crate looks like once open. */
export const CRATE_ART = ['shelf', 'sound', 'swatch', 'moon', 'wall', 'pip', 'swatch', 'letter', 'number', 'replay', 'tower', 'reunion', 'recital', 'title', 'dial', 'forge', 'letter', 'lighthouse', 'credits', 'door'];

/* One mark in the middle of each badge, 24 across. */
const MARK: Record<string, string> = {
  'first-plate': 'M12 4a8 8 0 1 0 .01 0M12 10a2 2 0 1 0 .01 0', 'full-week': 'M5 7v10M12 7v10M19 7v10', 'both-sides': 'M12 4a8 8 0 1 0 .01 0M12 4v16', 'click-up': 'M12 19V5M6 11l6-6 6 6',
  mondays: 'M5 19V6l7 8 7-8v13', 'ten-down': 'M6 6v12M11 9v6c0 4 7 4 7 0V9c0-4-7-4-7 0z', 'giant-slayer': 'M5 19L19 5M14 5h5v5M6 14l4 4', 'the-set': 'M7 8h.01M17 8h.01M12 17h.01M7 8h10l-5 9z',
  'quarter-year': 'M12 4a8 8 0 1 0 8 8h-8z', 'whole-dial': 'M12 4a8 8 0 1 0 .01 0M12 4v4M20 12h-4M12 20v-4M4 12h4', 'wise-call': 'M4 18h16M6 18v-6h12v6M8 12V8h5v4', 'plan-b': 'M8 4v16M8 4h5a4 4 0 0 1 0 8H8h6a4 4 0 0 1 0 8H8',
  'welcome-back': 'M20 12H6M11 6l-6 6 6 6', 'ice-cold': 'M12 3v18M4 7.5l16 9M20 7.5l-16 9', manual: 'M12 7c-2-2-5-2-8-2v13c3 0 6 0 8 2 2-2 5-2 8-2V5c-3 0-6 0-8 2zv13', symmetry: 'M12 4v16M9 7l-5 5 5 5M15 7l5 5-5 5',
  'long-way': 'M3 19h5v-5h4v-5h4V4h5', 'one-hit': 'M13 3L6 13h6l-1 8 7-11h-6z', palindrome: 'M8 7l-4 5 4 5M16 7l4 5-4 5M9 12h6', 'round-trip': 'M5 5v8a7 7 0 0 0 14 0V6M15 9l4-4 3 4',
  'deep-breath': 'M4 9h10a3 3 0 1 0-3-3M4 14h14a3 3 0 1 1-3 3', 'nice-hat': 'M3 17h18M7 17V7h10v10M7 13h10', 'full-house': 'M4 11l8-7 8 7v9H4zM10 20v-5h4v5',
};

export function SmallArt({ id, size = 48, hidden, className = '' }: { id: string; size?: number; hidden?: boolean; className?: string }) {
  const drawing = SMALL[id.startsWith('scout-') ? scoutArt(Number(id.slice(6))) : id];
  return <svg className={`art ${hidden ? 'hidden-art' : ''} ${className}`} viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">{drawing}</svg>;
}

export function BadgeArt({ id, got, size = 56 }: { id: string; got: boolean; size?: number }) {
  return (
    <svg className={`art badge-art${got ? '' : ' not-yet'}`} viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      {dot(24, 24, 22, '1')}<circle className="l2" cx="24" cy="24" r="20" strokeWidth="2.5" />
      <g transform="translate(12 12)"><path className="l3" strokeWidth="2.2" d={MARK[id] ?? 'M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 18h.01'} /></g>
    </svg>
  );
}

/** A tower with one window for each session, up to 100. Later it gains a lighthouse and an open door. */
export function Tower({ lit = 100, lighthouse, door, size = 200 }: { lit?: number; lighthouse?: boolean; door?: boolean; size?: number }) {
  return (
    <svg className="art tower" viewBox="0 0 100 200" height={size} width={size / 2} aria-hidden="true">
      {lighthouse ? <g transform="translate(26 -4) scale(.4)">{BOSS.tidewarden}</g> : <>{L('M50 22V4', '2', 2)}{C('M50 4l12 4-12 4z')}</>}
      {A('M12 34h76v160H12z')}{B('M8 28h84v8H8z')}{A('M2 192h96v6H2z')}
      {Array.from({ length: 100 }, (_, i) => {
        const [x, y] = [i % 10, 9 - Math.floor(i / 10)];
        return <path key={i} className={i < lit ? 't3 window' : 'tk'} style={{ animationDelay: `${i * 22}ms` }} d={`M${16.5 + x * 7} ${42 + y * 12}h4v7h-4z`} />;
      })}
      {door ? <>{C('M40 194v-22c0-10 20-10 20 0v22z')}<g transform="translate(43 178) scale(.3)" className="gold">{SMALL.dumbbell}</g></> : <>{B('M40 194v-22c0-10 20-10 20 0v22z')}{dot(56, 182, 1.5, '3')}</>}
    </svg>
  );
}
