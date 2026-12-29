import { useMemo } from 'react';
import { useToday } from '../app/hooks';
import { useRewards } from '../app/rewards';
import { historyOf, useApp } from '../app/store';
import { levelFor, xpForLevel } from '../game/levels';
import { Medal } from '../game/art';
import { occasion } from '../game/show';
import { streak } from '../logic/streak';
import { Icon } from './bits';
import { stars } from './Collection';
import { Hat, Lodger } from './Extras';
import { SyncLine } from './SyncPanel';

const LINKS = [['', 'Today', 'home'], ['boxing', 'Boxing', 'glove'], ['stretch', 'Stretch', 'stretch'], ['progress', 'Progress', 'chart'],
  ['exercises', 'Exercises', 'dumbbell'], ['history', 'History', 'list'], ['pushups', 'Pushups', 'pushup'], ['settings', 'Settings', 'settings']] as const;
const UNDER: Record<string, string> = { exercise: 'progress', session: 'history', plan: 'settings', collection: '-' };

/** The left menu on a tablet or computer. */
export function Side({ page }: { page: string }) {
  const app = useApp();
  const today = useToday();
  const { journey, shown } = useRewards();
  const { level, into, toNext, weeks, freezes } = useMemo(() => {
    const history = historyOf(app);
    return { ...levelFor(journey.xp), ...streak(history, today) };
  }, [app, journey, today]);
  const on = app.settings.extras !== 'off';
  const birthday = occasion(today, journey.began).birthday > 0;
  return (
    <div className="side">
      <div className="side-level">
        {on && shown.ranks.length > 0 && <Medal rank={shown.ranks.at(-1)!.id} size={96} />}
        {on ? <a className="plain level-link" href="#/collection"><strong>Level {level}{stars(level)}</strong>{shown.fresh.length > 0 && <i className="dot" role="img" aria-label="Something new" />}{birthday && <Hat />}<Lodger today={today} /></a>
          : <strong>Level {level}</strong>}
        {on && app.settings.title.length === 2 && <p className="title-now">{app.settings.title.join(' ')}</p>}
        <div className="bar"><div style={{ transform: `scaleX(${into / (xpForLevel(level + 1) - xpForLevel(level))})` }} /></div>
        <p className="quiet">{toNext.toLocaleString('en-GB')} XP to level {level + 1}</p>
        {weeks > 0 && <p className="quiet">{weeks}-week streak{freezes > 0 && <><br />{freezes} {freezes === 1 ? 'freeze' : 'freezes'} saved</>}</p>}
      </div>
      <nav aria-label="Main">
        {LINKS.map(([path, label, icon]) => (
          <a key={path} href={`#/${path}`} aria-current={(UNDER[page] ?? page) === path ? 'page' : undefined}><Icon name={icon} />{label}</a>
        ))}
      </nav>
      <SyncLine />
    </div>
  );
}
