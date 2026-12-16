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

export const Snow = ({ gone }: { gone: boolean }) => (
  <svg className={`snow${gone ? ' gone' : ''}`} viewBox="0 0 240 46" preserveAspectRatio="none" aria-hidden="true">
    <path d="M4 46C20 20 70 2 120 2s100 18 116 44c-8-2-12-12-22-12s-12 6-22 2-14-14-26-12-12 8-22 4-12-8-24-8-14 10-26 8-12-6-24-2-10 14-22 12-12-4-20 2-14 2-24 8z" />
  </svg>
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
