import { useEffect, useRef } from 'react';
import { reducedMotion } from '../app/hooks';
import type { ExerciseId } from '../config/exercises';
import { boxerFrame, type Drill as DrillName } from '../figure/boxer';
import { frame, MOVES, viewOf, type Move } from '../figure/moves';
import { ease, HEIGHT, WIDTH, type Shape } from '../figure/rig';

/** Lifts quickly, waits, lowers slowly, waits. */
const LIFT = 1000, TOP = 350, LOWER = 1750, REST = 400;
export function repAt(ms: number): number {
  const t = ms % (LIFT + TOP + LOWER + REST);
  if (t < LIFT) return ease(t / LIFT);
  if (t < LIFT + TOP) return 1;
  if (t < LIFT + TOP + LOWER) return 1 - ease((t - LIFT - TOP) / LOWER);
  return 0;
}
const swingAt = (ms: number) => (1 - Math.cos((ms / 2600) * Math.PI)) / 2;

/** Redraws the same shapes many times a second without going through React. */
export function useDrawing(at: ((ms: number) => Shape[]) | null) {
  const ref = useRef<SVGGElement>(null);
  const draw = useRef(at);
  draw.current = at;
  const on = at !== null;
  useEffect(() => {
    if (!on || reducedMotion()) return;
    const paths = ref.current!.children;
    let next = 0;
    const began = performance.now();
    const tick = (now: number) => {
      draw.current?.(Math.max(0, now - began)).forEach((s, i) => paths[i]?.setAttribute('d', s.d));
      next = requestAnimationFrame(tick);
    };
    next = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(next);
  }, [on]);
  return ref;
}

export const Shapes = ({ shapes }: { shapes: readonly Shape[] }) => <>{shapes.map((s, i) => <path key={i} className={`f-${s.tone}`} d={s.d} />)}</>;

/** A person doing the exercise, with the muscles it trains picked out. `close` fills a small picture with them. */
export function Mover({ id, playing = false, at, close = !playing && at === undefined }: { id: ExerciseId; playing?: boolean; at?: number; close?: boolean }) {
  const move: Move | undefined = MOVES[id as keyof typeof MOVES];
  const ref = useDrawing(playing && move ? (ms) => frame(move, move.swing ? swingAt(ms) : repAt(ms)) : null);
  if (!move) return null;
  const still = at ?? (move.swing ? 0.9 : 0.85);
  return (
    <svg className={`mover${close ? ' close' : ''}`} viewBox={close ? (playing ? viewOf(move, 0, 1) : viewOf(move, still, still)) : `0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
      <g ref={ref}><Shapes shapes={frame(move, still)} /></g>
    </svg>
  );
}
export const hasMove = (id: ExerciseId): boolean => id in MOVES;

/** A warm-up move with nothing in the hands and no bag. */
export function Drill({ name, seated = false, playing = false }: { name: DrillName; seated?: boolean; playing?: boolean }) {
  const b = { hits: [], beat: 1000, every: 1000, drill: name, seated };
  const ref = useDrawing(playing ? (ms) => boxerFrame(b, ms) : null);
  return <svg className="mover close" viewBox={DRILL_VIEW} aria-hidden="true"><g ref={ref}><Shapes shapes={boxerFrame(b, 500)} /></g></svg>;
}
/** Round one person standing on their own. */
export const DRILL_VIEW = '26 -12 150 186';
