import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import type { FinishId } from '../config/finishes';

const STEP = 24; // Degrees between settings.
const GIVE = 8; // How far the dial can be pulled past either end.

interface Props {
  weights: readonly number[];
  kg: number;
  onChange: (kg: number) => void;
  /** Hides the numbers, for resting and for exercises with nothing to turn. */
  locked: boolean;
  /** 0 to 1 while resting. */
  rest: number | null;
  finish: FinishId;
  children: ReactNode;
}

export function Dial({ weights, kg, onChange, locked, rest, finish, children }: Props) {
  const ring = useRef<HTMLDivElement>(null);
  const turn = useRef<{ from: number; degrees: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const index = Math.max(0, weights.indexOf(kg));
  const last = weights.length - 1;

  const angle = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI;
  };
  const down = (e: PointerEvent<HTMLElement>) => {
    if (locked) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    // Catch the dial wherever it is, even halfway through springing back.
    const m = new DOMMatrixReadOnly(getComputedStyle(ring.current!).transform);
    const shown = (Math.atan2(m.b, m.a) * 180) / Math.PI;
    const settled = -index * STEP;
    const degrees = settled + ((((shown - settled + 180) % 360) + 360) % 360) - 180;
    turn.current = { from: angle(e), degrees };
    setDragging(true);
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    const t = turn.current;
    if (!t) return;
    const now = angle(e);
    const delta = ((((now - t.from + 180) % 360) + 360) % 360) - 180;
    t.from = now;
    t.degrees = Math.min(GIVE, Math.max(-last * STEP - GIVE, t.degrees + delta));
    // Straight to the element, so the dial keeps up with the finger without waiting for a render.
    ring.current!.style.transform = `rotate(${t.degrees}deg)`;
    const near = Math.min(last, Math.max(0, Math.round(-t.degrees / STEP)));
    if (weights[near] !== kg) onChange(weights[near]!);
  };
  const up = () => {
    if (!turn.current) return;
    turn.current = null;
    setDragging(false);
    ring.current!.style.transform = `rotate(${-index * STEP}deg)`;
  };

  const resting = rest !== null;
  return (
    <div className={`dial${locked ? ' locked' : ''}${resting ? ' resting' : ''}${dragging ? ' dragging' : ''}`} data-finish={finish}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="dial-pill" aria-hidden="true" />
      <div ref={ring} className="dial-ring" aria-hidden="true"
        style={{ transform: `rotate(${turn.current ? turn.current.degrees : -index * STEP}deg)` }}>
        <div className="dial-ticks" />
        {weights.map((w, i) => (
          <div key={w} className={`dial-mark${i === index ? ' on' : ''}`} style={{ transform: `rotate(${i * STEP}deg)` }}>
            {w || 'Body'}
          </div>
        ))}
      </div>
      <svg className="dial-timer" aria-hidden="true" viewBox="0 0 300 300">
        <circle cx="150" cy="150" r="143" className="track" />
        <circle cx="150" cy="150" r="143" className="left" pathLength="1" strokeDasharray="1"
          strokeDashoffset={1 - Math.min(1, rest ?? 0)} transform="rotate(-90 150 150)" />
      </svg>
      <div className="dial-text">{children}</div>
    </div>
  );
}
