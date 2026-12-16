import { useRewards } from '../app/rewards';
import { historyOf, useApp, useExercise } from '../app/store';
import { MUSCLES, type Muscle } from '../config/exercises';
import { legsResting, muscleLevel } from '../game/muscles';
import { ALL_MUSCLES, MUSCLE_NAMES } from '../game/secrets';

const AREA: Record<Muscle, string> = {
  chest: 'M69 62c-9 0-16 3-17 11 1 9 8 13 17 11zM71 62c9 0 16 3 17 11-1 9-8 13-17 11z',
  back: 'M58 46l-8 10h40l-8-10zM51 88c-2 8 0 18 5 25l3-21zM89 88c2 8 0 18-5 25l-3-21z',
  shoulders: 'M50 57c-12 0-19 7-19 19 7 0 14-4 18-9zM90 57c12 0 19 7 19 19-7 0-14-4-18-9z',
  arms: 'M30 80c-3 14-6 24-10 34-3 8-5 16-5 24h8c2-10 6-16 10-24 5-10 8-22 9-34zM110 80c3 14 6 24 10 34 3 8 5 16 5 24h-8c-2-10-6-16-10-24-5-10-8-22-9-34z',
  core: 'M62 90h16l2 40-10 8-10-8z',
  legs: 'M52 134l16 10-2 46-3 50H52l-3-46c-2-20-1-42 3-60zM88 134l-16 10 2 46 3 50h11l3-46c2-20 1-42-3-60z',
};
const NAMES: Record<Muscle, string> = { chest: 'Chest', back: 'Back', shoulders: 'Shoulders', arms: 'Arms', legs: 'Legs', core: 'Core' };

/** Each part glows more as its level rises. */
export function Body() {
  const app = useApp();
  const exercise = useExercise();
  const { journey, shown } = useRewards();
  const resting = legsResting(historyOf(app), (id) => exercise(id).muscle === 'legs');
  const all = MUSCLES.map((m) => ({ m, ...muscleLevel(journey.points[m]) }));
  const awake = shown.has.has('muscles:10');
  const joined = shown.has.has('muscles:25');
  return (
    <section className="panel stack body-panel">
      <div><h2>Muscle levels</h2>{(awake || joined) && <p className="quiet">{ALL_MUSCLES[joined ? 25 : 10]}</p>}</div>
      <div className="body-row">
        <svg viewBox="0 0 140 250" className={`body${awake ? ' awake' : ''}`} aria-hidden="true">
          <path className="body-edge" d="M70 8c10 0 15 7 15 16s-4 18-8 20v6l16 6c14 1 19 10 20 22l12 36c3 10 4 18 4 28H113L99 104l-5 26c5 22 6 44 4 66l-3 46H75l-4-92h-2l-4 92H45l-3-46c-2-22-1-44 4-66l-5-26-14 38H11c0-10 1-18 4-28l12-36c1-12 6-21 20-22l16-6v-6c-4-2-8-9-8-20S60 8 70 8z" />
          {all.map(({ m, level }) => <path key={m} d={AREA[m]} className={`area${m === 'legs' && resting ? ' at-rest' : ''}`} style={{ '--glow-part': Math.min(1, 0.16 + level / 32) } as React.CSSProperties} />)}
          {joined && <path className="joined" d="M70 48V72M70 72L42 64M70 72l28-8M42 64L26 110M98 64l16 46M70 72v46M70 118L58 160M70 118l12 42M58 160v60M82 160v60" />}
        </svg>
        <ul className="muscles">
          {all.map(({ m, level, into, cost }) => {
            const names = MUSCLE_NAMES[m]!;
            const name = [50, 25, 10].find((l) => level >= l);
            const paused = m === 'legs' && resting;
            return (
              <li key={m}>
                <div className="row baseline"><strong>{NAMES[m]}</strong><span>{level}</span></div>
                <div className="bar" style={{ flex: 'none' }}><div style={{ transform: `scaleX(${into / cost})` }} /></div>
                {(name || paused) && <span className="quiet small">{paused ? 'Resting' : names[name!]}</span>}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
