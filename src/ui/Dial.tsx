import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { prepareSound } from '../app/sound';
import { DialSkin, DialStill, RestScene, Snow, Snowfall } from '../game/skins';

const STEP = 24; // Degrees between settings.
const HOLD_MS = 3000;
const GIVE = 8; // How far the dial can be pulled past either end.

interface Props {
  weights: readonly number[];
  kg: number;
  onChange: (kg: number) => void;
  /** Hides the numbers, for resting and for exercises with nothing to turn. */
  locked: boolean;
  /** 0 to 1 while resting. */
  rest: number | null;
  finish: string;
  /** How the big number is drawn, the sound of a click, and what a rest looks like. */
  number?: string;
  sound?: boolean;
  scene?: string;
  snow?: boolean;
  /** Called after holding the middle for three seconds, if there is anything to show. */
  onHold?: () => void;
  children: ReactNode;
}

export function Dial({ weights, kg, onChange, locked, rest, finish, number = 'plain', sound = false, scene = 'ring', snow = false, onHold, children }: Props) {
  const skin = useRef<HTMLDivElement>(null);
  const hold = useRef<{ x: number; y: number; timer: ReturnType<typeof setTimeout> } | null>(null);
  const letGo = () => { clearTimeout(hold.current?.timer); hold.current = null; };
  const [melted, setMelted] = useState(false);
  useEffect(() => letGo, []);
  const ring = useRef<HTMLDivElement>(null);
  const turn = useRef<{ from: number; degrees: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const index = Math.max(0, weights.indexOf(kg));
  const last = weights.length - 1;

  const angle = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI;
  };
  const lastKg = useRef(kg);
  useEffect(() => {
    if (lastKg.current === kg) return;
    lastKg.current = kg;
    setMelted(true);
  }, [kg]);
  // Fresh snow settles while resting. After the check above, as the weight often changes at the same moment.
  const resting = rest !== null;
  useEffect(() => { if (resting) setMelted(false); }, [resting]);
  const show = (degrees: number) => {
    // Straight to the elements, so the dial keeps up with the finger without waiting for a render.
    for (const el of [ring.current!, skin.current!]) el.style.transform = `rotate(${degrees}deg)`;
  };
  const down = (e: PointerEvent<HTMLElement>) => {
    if (sound) prepareSound();
    const box = e.currentTarget.getBoundingClientRect();
    const middle = Math.hypot(e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2) < box.width * 0.3;
    if (onHold && middle && rest === null) {
      hold.current = { x: e.clientX, y: e.clientY, timer: setTimeout(() => { up(); onHold(); }, HOLD_MS) };
    }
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
    if (hold.current) {
      // A finger resting near the middle wobbles, and there a tiny move is a large turn.
      if (Math.hypot(e.clientX - hold.current.x, e.clientY - hold.current.y) < 12) { t.from = now; return; }
      letGo();
    }
    const delta = ((((now - t.from + 180) % 360) + 360) % 360) - 180;
    t.from = now;
    t.degrees = Math.min(GIVE, Math.max(-last * STEP - GIVE, t.degrees + delta));
    show(t.degrees);
    const near = Math.min(last, Math.max(0, Math.round(-t.degrees / STEP)));
    if (weights[near] !== kg) onChange(weights[near]!);
  };
  const up = () => {
    letGo();
    if (!turn.current) return;
    turn.current = null;
    setDragging(false);
    show(-index * STEP);
  };

  const transform = `rotate(${turn.current ? turn.current.degrees : -index * STEP}deg)`;
  return (
    <div className={`dial${locked ? ' locked' : ''}${resting ? ' resting' : ''}${dragging ? ' dragging' : ''}`} data-finish={finish} data-number={number} data-scene={resting ? scene : undefined}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div ref={skin} className="dial-skin" aria-hidden="true" style={{ transform }}><DialSkin finish={finish} /></div>
      <div className="dial-still" aria-hidden="true"><DialStill finish={finish} /></div>
      <div className="dial-hub" aria-hidden="true" />
      {snow && (!resting || scene === 'ring') && <Snowfall left={resting ? Math.min(1, rest) : null} />}
      <div className="dial-pill" aria-hidden="true" />
      <div ref={ring} className="dial-ring" aria-hidden="true"
        style={{ transform }}>
        <div className="dial-ticks" />
        {weights.map((w, i) => (
          <div key={w} className={`dial-mark${i === index ? ' on' : ''}`} style={{ transform: `rotate(${i * STEP}deg)` }}>
            {w || 'Body'}
          </div>
        ))}
      </div>
      {resting && <RestScene scene={scene} left={Math.min(1, rest)} />}
      {snow && <Snow gone={melted || dragging} />}
      <svg className="dial-timer" aria-hidden="true" viewBox="0 0 300 300">
        <circle cx="150" cy="150" r="143" className="track" />
        <circle cx="150" cy="150" r="143" className="left" pathLength="1" strokeDasharray="1"
          strokeDashoffset={1 - Math.min(1, rest ?? 0)} transform="rotate(-90 150 150)" />
      </svg>
      <div className="dial-text">{children}</div>
    </div>
  );
}
