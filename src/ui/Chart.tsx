import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';

export interface Point { value: number; title: string; detail: string }

interface Props {
  points: Point[];
  label: string;
  /** A dotted line to reach, with words above it. */
  goal?: { value: number; text: string };
  /** Dashed points that have not happened yet. */
  ahead?: number[];
  /** Points where something changed, marked with a thin line and a word. */
  marks?: { at: number; text: string }[];
  ends: [string, string, string?];
}

const PAD = 18;
const HEIGHT = 196;
const TOP = 34;
const BASE = 186;

/** One line over time, spaced by session. Touch or hover to read a value. */
export function LineChart({ points, label, goal, ahead = [], marks = [], ends }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(350);
  const [chosen, setChosen] = useState<number | null>(null);
  const fill = useId();
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setWidth(e!.contentRect.width));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  const all = [...points.map((p) => p.value), ...ahead, ...(goal ? [goal.value] : [])];
  const high = Math.max(...all);
  const low = Math.min(...all);
  const room = Math.max(high - low, high * 0.08, 1);
  const steps = Math.max(1, points.length + ahead.length - 1);
  const x = (i: number) => (points.length + ahead.length === 1 ? width / 2 : PAD + (i * (width - PAD * 2)) / steps);
  const y = (v: number) => TOP + ((high - v) / room) * (BASE - 34 - TOP);
  const line = points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ');
  const last = points.length - 1;
  const gap = (width - PAD * 2) / steps;

  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const at = e.clientX - e.currentTarget.getBoundingClientRect().left;
    setChosen(Math.min(last, Math.max(0, Math.round((at - PAD) / gap))));
  };
  const shown = chosen === null ? null : points[chosen];
  // Words for changes close together would overlap, so keep the newest ones that fit.
  // The same words twice in a row say nothing new.
  let free = Infinity;
  let newer = '';
  const labelled = new Set([...marks].reverse().filter((m) => {
    const fits = x(m.at) + 84 <= free && m.text !== newer;
    if (fits) [free, newer] = [x(m.at), m.text];
    return fits;
  }));
  return (
    <div className="chart panel" ref={box}>
      <svg role="img" aria-label={label} width={width} height={HEIGHT} onPointerDown={pick} onPointerMove={pick}
        onPointerLeave={() => setChosen(null)}>
        <defs><linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--theme-top)" stopOpacity=".42" /><stop offset="1" stopColor="var(--theme-top)" stopOpacity="0" />
        </linearGradient></defs>
        {marks.map((m) => (
          <g key={m.at}>
            <line x1={x(m.at)} x2={x(m.at)} y1={TOP - 10} y2={BASE} className="chart-change" />
            {labelled.has(m) && <text x={Math.min(x(m.at) + 5, width - 56)} y={TOP - 14} className="chart-text">{m.text}</text>}
          </g>
        ))}
        {goal && (
          <>
            <line x1="0" x2={width} y1={y(goal.value)} y2={y(goal.value)} className="chart-goal" />
            {/* Makes way for the value being read. */}
            {!shown && <text x="14" y={y(goal.value) - 9} className="chart-goal-text">{goal.text}</text>}
          </>
        )}
        <g className="chart-data">
          {points.length > 1 && <path d={`M${x(0)},${BASE} L${line.replaceAll(' ', ' L')} L${x(last)},${BASE} Z`} fill={`url(#${fill})`} />}
          {ahead.length > 0 && (
            <polyline className="chart-ahead" points={[`${x(last)},${y(points[last]!.value)}`, ...ahead.map((v, i) => `${x(last + 1 + i)},${y(v)}`)].join(' ')} />
          )}
          <polyline className="chart-line" points={line} />
          {points.map((p, i) => i < last && gap > 12 && <circle key={i} cx={x(i)} cy={y(p.value)} r="4.5" className="chart-dot" />)}
          {ahead.map((v, i) => <circle key={i} cx={x(last + 1 + i)} cy={y(v)} r="4.5" className="chart-dot-ahead" />)}
          <circle cx={x(last)} cy={y(points[last]!.value)} r="7" className="chart-last" />
        </g>
        {chosen !== null && shown && (
          <>
            <line x1={x(chosen)} x2={x(chosen)} y1={y(shown.value)} y2={BASE} className="chart-cross" />
            <circle cx={x(chosen)} cy={y(shown.value)} r="7" className="chart-last" />
          </>
        )}
      </svg>
      {chosen !== null && shown && (
        <div className="chart-tip" style={{ left: Math.min(width - 84, Math.max(84, x(chosen))) }}>
          <strong>{shown.detail}</strong><span>{shown.title}</span>
        </div>
      )}
      <div className="chart-ends">{ends.map((e, i) => <span key={i}>{e}</span>)}</div>
    </div>
  );
}

export function WeekBars({ weeks }: { weeks: { label: string; count: number }[] }) {
  const most = Math.max(3, ...weeks.map((w) => w.count));
  return (
    <div className="bars" role="img" aria-label={`Finished sessions each week: ${weeks.map((w) => `${w.label}, ${w.count}`).join('; ')}`}>
      {weeks.map((w, i) => (
        <div key={w.label} className={i === weeks.length - 1 ? 'now' : ''}>
          <span className="bar-n">{w.count || ''}</span>
          <div className="bar-track"><div style={{ transform: `scaleY(${w.count / most})` }} /></div>
          <span className="bar-label">{w.label.replace(' ', '\n')}</span>
        </div>
      ))}
    </div>
  );
}
