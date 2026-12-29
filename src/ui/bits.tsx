import { Mover } from './Mover';
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import type { Exercise, ExerciseId } from '../config/exercises';
import { reducedMotion } from '../app/hooks';

const PATHS = {
  back: 'M15 5l-7 7 7 7', minus: 'M5 12h14', plus: 'M12 5v14M5 12h14',
  home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z',
  chart: 'M5 20v-7M12 20V5M19 20v-10', dumbbell: 'M3 12h18M6 7v10M18 7v10',
  list: 'M4 7h16M4 12h16M4 17h10', pushup: 'M4 19h16M7 15l5-5 5 5M12 10v-5', stretch: 'M12 4.6v.1M12 9v6M5 6l7 3.5L19 6M12 15l-6 5M12 15l6 5',
  sound: 'M4 10v4h4l5 4V6L8 10zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11', silent: 'M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4',
  glove: 'M8 20v-3.6C5.6 15 4 12.800 4 10a6 6 0 0 1 6-6h3a6 6 0 0 1 6 6v2.500a5 5 0 0 1-2 4V20zM8 16.500h9M19 10.500c0-2.200-1.400-3.500-3-3.500s-3 1.200-3 3H9.500',
  up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', next: 'M9 5l7 7-7 7',
  settings: 'M4 8h9M19 8h1M4 16h1M11 16h9M16 5.5v5M8 13.5v5',
} as const;

export function Icon({ name, size = 24 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[name]} /></svg>
  );
}

const CLOSE_MS = 420;

/** Picks what to do in place of an exercise, for this workout only. */
export function SwapSheet({ from, options, onPick, onClose }: {
  from: Exercise; options: readonly Exercise[]; onPick: (id: ExerciseId) => void; onClose: () => void;
}) {
  return (
    <Sheet title={`Swap ${from.name.toLowerCase()}`} onClose={onClose}>
      <ul className="list">
        {options.map((ex) => (
          <li key={ex.id}>
            <i className="thumb"><Mover id={ex.id} /></i>
            <button className="list-main" onClick={() => onPick(ex.id)}>
              <strong>{ex.name}</strong><span className="quiet">{ex.sets} × {ex.lo}–{ex.hi}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="quiet small">For this workout only. To change it for good, <a className="tall" href="#/plan">edit your workouts</a>.</p>
    </Sheet>
  );
}

/** Slides up from the bottom. Drag the top down, tap outside or press Escape to close. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ y: number; at: number } | null>(null);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
  }, []);

  const close = () => {
    if (closing) return;
    setClosing(true);
    ref.current!.style.transform = '';
    setTimeout(onClose, reducedMotion() ? 0 : CLOSE_MS - 60);
  };
  const down = (e: PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { y: e.clientY, at: e.timeStamp };
    ref.current!.style.transition = 'none';
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    if (drag.current) ref.current!.style.transform = `translateY(${Math.max(0, e.clientY - drag.current.y)}px)`;
  };
  const up = (e: PointerEvent<HTMLElement>) => {
    if (!drag.current) return;
    const moved = e.clientY - drag.current.y;
    const speed = moved / Math.max(1, e.timeStamp - drag.current.at);
    drag.current = null;
    ref.current!.style.transition = '';
    if (moved > 110 || (moved > 30 && speed > 0.5)) close();
    else ref.current!.style.transform = '';
  };
  return (
    <dialog ref={ref} className={`sheet${closing ? ' closing' : ''}`} aria-label={title}
      onCancel={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); close(); } }}
      onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="sheet-in">
        <header className="sheet-head" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <h2>{title}</h2>
          <button className="chip" onClick={close}>Close</button>
        </header>
        <div className="sheet-body">{children}</div>
      </div>
    </dialog>
  );
}

/** 0 to 10. Starts empty, so a score is never assumed. */
export function PainScale({ id, label, value, onChange }:
  { id: string; label: string; value: number | null; onChange: (v: number) => void }) {
  const commit = (e: { currentTarget: HTMLInputElement }) => onChange(Number(e.currentTarget.value));
  const shown = value ?? 0;
  return (
    <div className="pain">
      <div className="row baseline">
        <label htmlFor={id}>{label}</label>
        <div><span className="pain-n">{value ?? '–'}</span><span className="quiet"> of 10</span></div>
      </div>
      <input id={id} type="range" min="0" max="10" step="1" value={shown}
        className={value === null ? 'unset' : ''} aria-valuetext={value === null ? 'Not set' : `${value} of 10`}
        style={{ '--at': shown / 10 } as React.CSSProperties} onChange={commit}
        onPointerUp={commit} onKeyUp={(e) => { if (e.key !== 'Tab') commit(e); }} />
    </div>
  );
}

/** The new value slides up each time it changes. */
export const Rolling = ({ value, className = '' }: { value: string | number; className?: string }) =>
  <span key={value} className={`rolling ${className}`}>{value}</span>;
