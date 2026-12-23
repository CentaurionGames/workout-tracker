import { useEffect, useRef } from 'react';
import { reducedMotion } from '../app/hooks';
import type { Limb, Pose, Stretch } from '../config/stretches';

type Point = readonly [number, number];
const between = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function line(from: Limb, to: Limb, t: number): string {
  const p = from.at.map((a, i) => between(a, to.at[i]!, t).map((n) => n.toFixed(1)).join(' '));
  return from.curve ? `M${p[0]}Q${p[1]} ${p[2]}` : `M${p.join('L')}`;
}

const MOVE_MS = 6000;
const SETTLE_MS = 2600;

/**
 * A simple person doing a stretch, with the part that should feel it picked out.
 * It shows the finished position. When playing, holds ease in and then breathe, and moves go back and forth.
 */
export function Figure({ stretch, playing = false, flip = false }: { stretch: Stretch; playing?: boolean; flip?: boolean }) {
  const ref = useRef<SVGGElement>(null);
  const { from, to } = stretch;

  useEffect(() => {
    if (!playing || reducedMotion()) return;
    const g = ref.current!;
    const paths = [...g.querySelectorAll('path')];
    const head = g.querySelector('circle')!;
    const draw = (t: number) => {
      from.limbs.forEach((limb, i) => paths[i]!.setAttribute('d', line(limb, to.limbs[i]!, t)));
      const [x, y] = between(from.head, to.head, t);
      head.setAttribute('cx', String(x));
      head.setAttribute('cy', String(y));
    };
    let frame = 0;
    const began = performance.now();
    const tick = (now: number) => {
      const ms = Math.max(0, now - began);
      const wave = (every: number) => (1 - Math.cos((ms / every) * 2 * Math.PI)) / 2;
      const settle = Math.min(1, ms / SETTLE_MS);
      draw(stretch.kind === 'move' ? wave(MOVE_MS) : (1 - (1 - settle) ** 3) * (1 - 0.07 * wave(5000)));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); draw(1); };
  }, [stretch, playing]);

  return (
    <svg className="figure" viewBox="0 0 200 150" aria-hidden="true">
      <g ref={ref} transform={flip ? 'translate(200 0) scale(-1 1)' : undefined}>
        {stretch.scene === 'floor' && <rect className="ground" x="8" y="130" width="184" height="5" rx="2.5" />}
        {stretch.scene === 'above' && <rect className="mat" x="6" y="8" width="188" height="134" rx="12" />}
        {stretch.scene === 'bench' && <><rect className="ground" x="44" y="101" width={stretch.id === 'seated-hamstring' ? 46 : 112} height="9" rx="4.5" /><rect className="ground" x="8" y="139" width="184" height="4" rx="2" /></>}
        <Body pose={to} />
      </g>
    </svg>
  );
}

function Body({ pose }: { pose: Pose }) {
  return (
    <>
      {pose.limbs.map((limb, i) => <path key={i} className={limb.as ?? 'near'} strokeWidth={limb.wide ?? 11} d={line(limb, limb, 0)} />)}
      <circle className="near-head" cx={pose.head[0]} cy={pose.head[1]} r="10.5" />
    </>
  );
}
