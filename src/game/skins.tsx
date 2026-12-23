/*
 * SPOILERS. Owner: please close this file. It holds looks the app will show you in time.
 */
import { memo, type ReactNode } from 'react';
import { BossArt } from './art';

const RUNES = ['M0-8V8M0-8l6 5-6 4', 'M-4-8V8M4-8V8M-4-3l8 6', 'M0-8V8M0-2l-6-6M0-2l6-6', 'M-4-8V8l8-5-8-5', 'M-5-7L5 7M5-7L-5 7', 'M-4 8V-8l8 6V8', 'M0-8V8M-5 0L0-5l5 5', 'M4-8l-8 8 8 8', 'M0-8l6 8-6 8-6-8z', 'M-5-8h10M0-8V8M-4 2h8'];
/** Digits drawn as runes. */
export const Rune = ({ n }: { n: number }) => <path className="rune" d={RUNES[n % RUNES.length]} />;

const ring = (count: number, radius: number, draw: (i: number) => ReactNode) => Array.from({ length: count }, (_, i) => (
  <g key={i} transform={`rotate(${(i * 360) / count} 150 150) translate(150 ${150 - radius})`}>{draw(i)}</g>
));

/** Turns with the dial. */
export const DialSkin = memo(({ finish }: { finish: string }) => (
  finish === 'mythril' ? <svg viewBox="0 0 300 300">{ring(24, 105, (i) => <g transform="scale(.72)" style={{ animationDelay: `${-(i * 7) % 6}s` }}><Rune n={i * 3 + 1} /></g>)}</svg>
  : finish === 'starforged' ? (
    <svg viewBox="0 0 300 300">
      {ring(45, 96, (i) => <circle r={i % 5 === 0 ? 2.6 : 1.3} fill={i % 3 ? '#E9EBFF' : '#FFD9A0'} />)}
      {ring(34, 0, (i) => <circle cy={-(20 + (i * 53) % 120)} r=".9" fill="#8F8BC9" />)}
    </svg>
  ) : finish === 'obsidian' ? (
    <svg viewBox="0 0 300 300" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 96L60 112 72 98 98 118 92 140M60 112l-4 22M240 262l-18-34 12-16-20-26" stroke="#FF5A1F" strokeOpacity=".3" strokeWidth="6" />
      <path d="M22 96L60 112 72 98 98 118 92 140M60 112l-4 22M240 262l-18-34 12-16-20-26" stroke="#FF9A52" strokeWidth="1.6" />
    </svg>
  ) : finish === 'unmoved' ? <svg viewBox="0 0 300 300"><path d="M150 50v16" stroke="#F2C14E" strokeWidth="4" strokeLinecap="round" /></svg>
  : null
));

/** Stays still, or moves by itself. */
export const DialStill = memo(({ finish }: { finish: string }) => {
  if (finish !== 'worldbearer') return null;
  const land = 'M20 90c20-24 56-20 70 0s-8 40-30 40-18 30-38 24-22-40-2-64zM130 190c26-12 60 4 54 30s-36 34-50 20-26-40-4-50zM190 60c20-14 52-6 60 14s-14 34-34 28-44-28-26-42zM250 150c14-8 34 0 34 18s-22 24-32 14-14-24-2-32z';
  return <svg viewBox="0 0 600 300" preserveAspectRatio="none"><path d={land} fill="#2B6B4C" /><path d={land} transform="translate(300 0)" fill="#2B6B4C" /></svg>;
});

/* The snow follows the rim: thin at both ends, and never lower than the top of the numbers. Two pieces, so it can break in the middle. */
const SNOW_ENDS = 46;
const SNOW_BREAK = 5;
const around = (radius: number, degrees: number) => {
  const a = (degrees * Math.PI) / 180;
  return `${(150 + radius * Math.sin(a)).toFixed(1)} ${(150 - radius * Math.cos(a)).toFixed(1)}`;
};
const snowPiece = (from: number, to: number): string => {
  const steps = Array.from({ length: Math.round(Math.abs(to - from)) + 1 }, (_, i) => from + i * Math.sign(to - from));
  const depth = (d: number) => Math.sqrt(Math.max(0, 1 - (d / SNOW_ENDS) ** 2));
  const top = steps.map((d) => around(148 + depth(d) * (9 + 1.6 * Math.sin(d * 0.21 + 1) + 0.9 * Math.sin(d * 0.47)), d));
  const under = steps.map((d) => around(148 - depth(d) * (4.6 + 2 * Math.sin(d * 0.36 + 2) + 1.3 * Math.sin(d * 0.83)), d)).reverse();
  return `M${[...top, ...under].join('L')}Z`;
};
const SNOW = [snowPiece(-SNOW_ENDS, SNOW_BREAK), snowPiece(SNOW_BREAK, SNOW_ENDS)];

/** Settles on the rim, and slides off both ways when the dial is turned. */
export const Snow = memo(({ gone }: { gone: boolean }) => (
  <svg className={`snow${gone ? ' gone' : ''}`} viewBox="0 0 300 300" aria-hidden="true">
    <defs>
      <linearGradient id="snow-lit" gradientUnits="userSpaceOnUse" x1="0" y1="-10" x2="0" y2="46">
        <stop offset="0" stopColor="#FFFFFF" /><stop offset=".45" stopColor="#EAF2FB" /><stop offset="1" stopColor="#AFC6E0" />
      </linearGradient>
    </defs>
    {SNOW.map((d, i) => (
      <g key={i} className={i ? 'right' : 'left'}>
        <path d={d} fill="#04101F" opacity=".38" transform="translate(0 2.5)" /><path d={d} fill="url(#snow-lit)" />
        {(i ? [[24, 152], [35, 150]] : [[-31, 151], [-17, 154], [-4, 151]]).map(([deg, r]) => (
          <path key={deg} className="glint" style={{ animationDelay: `${deg! / 9}s` }} d="M0-3.4Q.5-.5 3.4 0 .5.5 0 3.4-.5.5-3.4 0-.5-.5 0-3.4z" transform={`translate(${around(r!, deg!)})`} />
        ))}
      </g>
    ))}
  </svg>
));

const FLAKES = Array.from({ length: 16 }, (_, i) => ({
  left: (i * 61) % 100, size: 2 + ((i * 7) % 5) * 0.8, time: 9 + ((i * 5) % 8), wait: -((i * 29) % 17), sway: 8 + ((i * 11) % 14),
}));

/** Falls inside the dial, behind the numbers. During a rest it gathers at the bottom: `left` runs from 1 to 0. */
export const Snowfall = ({ left }: { left: number | null }) => (
  <div className="snowfall" aria-hidden="true">
    {FLAKES.map((f, i) => (
      <i key={i} style={{ left: `${f.left}%`, animationDuration: `${f.time}s`, animationDelay: `${f.wait}s` }}>
        <b style={{ width: f.size, height: f.size, animationDuration: `${f.time / 3}s`, ['--sway' as string]: `${f.sway}px` }} />
      </i>
    ))}
    {left !== null && (
      <svg viewBox="0 0 300 300" aria-hidden="true" style={{ transform: `translateY(${(left * 24).toFixed(2)}%)` }}>
        <path d="M0 232C46 214 88 238 132 230S214 208 300 228V360H0z" fill="#6F8BAB" />
        <path d="M0 246C60 232 104 252 156 242S246 232 300 246V360H0z" fill="#B9CDE2" />
        <path d="M0 262C44 250 110 264 168 256S262 254 300 262V360H0z" fill="#EAF2FB" />
      </svg>
    )}
  </div>
);

/** What fills the dial during a rest. `left` runs from 1 to 0. */
export function RestScene({ scene, left }: { scene: string; left: number }) {
  if (scene === 'moon') {
    // The lit part is drawn from its two edges, so it fills from right to left.
    const bulge = 78 * (2 * left - 1);
    return (
      <div className="scene"><svg viewBox="0 0 300 300" width="100%" height="100%" aria-hidden="true">
        {[[60, 70], [236, 84], [214, 236], [84, 246], [150, 28], [40, 160]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.8" fill="#AEB8CB" />)}
        <circle cx="150" cy="150" r="78" fill="#1A2130" />
        <path className="lit" d={`M150 72A78 78 0 0 1 150 228A${Math.abs(bulge) || 0.01} 78 0 0 ${bulge > 0 ? 0 : 1} 150 72z`} />
      </svg></div>
    );
  }
  if (scene === 'tide') {
    return (
      <div className="scene"><div className="sea" style={{ transform: `translateY(${12 + left * 76}%)` }}>
        <svg viewBox="0 0 300 300" width="100%" height="100%" aria-hidden="true"><path d="M0 18c25-16 50-16 75 0s50 16 75 0 50-16 75 0 50 16 75 0v282H0z" /></svg>
      </div></div>
    );
  }
  if (scene === 'recital') return <div className="scene"><div className="singer"><BossArt id="basalta" size={92} /></div></div>;
  return null;
}
